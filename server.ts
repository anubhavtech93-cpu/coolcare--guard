import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { BUSINESS_CONFIG } from './src/config/business.ts';
import { PRODUCTS } from './src/data/products.ts';
import {
  buildAdvisorSystemInstruction,
  normalizeAdvisorPayload,
  sanitizeAdvisorHistory,
  validateAdvisorPrompt,
} from './src/utils/aiAdvisor.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);

const advisorResponseSchema = {
  type: Type.OBJECT,
  properties: {
    reply: {
      type: Type.STRING,
      description:
        'Clear, friendly, voice-ready advisor explanation strictly in English.',
    },
    needSummary: {
      type: Type.STRING,
      description:
        'Short 1-line summary in English of the customer need understood by the advisor (max 120 chars).',
    },
    detectedCategory: {
      type: Type.STRING,
      description: 'One of AC, CCTV, BOTH, or GENERAL.',
    },
    recommendedProductIds: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        'Up to 3 matching product id strings strictly from the provided catalog.',
    },
    keyConsiderations: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        '2 to 3 short practical installation, sizing, or placement tips in English.',
    },
    suggestedFollowUps: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        'Up to 2 short follow-up questions in English the customer might ask next.',
    },
  },
  required: [
    'reply',
    'needSummary',
    'detectedCategory',
    'recommendedProductIds',
    'keyConsiderations',
    'suggestedFollowUps',
  ],
};

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '8mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/ai/advise', async (req, res) => {
    const rawMessage =
      typeof req.body?.message === 'string' ? req.body.message : '';
    const validationError = validateAdvisorPrompt(rawMessage);
    if (validationError) {
      res.status(400).json({ error: validationError });
      return;
    }

    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'AI Advisor requires GEMINI_API_KEY in Settings > Secrets. You can still browse the catalog or message us directly on WhatsApp.',
      });
      return;
    }

    const history = sanitizeAdvisorHistory(req.body?.history);
    const systemInstruction = buildAdvisorSystemInstruction(
      PRODUCTS,
      BUSINESS_CONFIG.companyName,
      BUSINESS_CONFIG.serviceArea,
    );

    const contents = [
      ...history.map((turn) => ({
        role: turn.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: turn.text }],
      })),
      {
        role: 'user',
        parts: [{ text: rawMessage.trim() }],
      },
    ];

    const startedAt = Date.now();
    try {
      const callWithAbort = async <T>(
        fn: (signal: AbortSignal) => Promise<T>,
        ms: number,
        label: string,
      ): Promise<T> => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), ms);
        try {
          return await Promise.race([
            fn(controller.signal),
            new Promise<never>((_, reject) => {
              controller.signal.addEventListener('abort', () => {
                reject(
                  Object.assign(new Error(`${label} timed out after ${ms}ms.`), {
                    status: 504,
                  }),
                );
              });
            }),
          ]);
        } finally {
          clearTimeout(timer);
        }
      };

      const callModel = async () => {
        try {
          return await callWithAbort(
            (abortSignal) =>
              ai.models.generateContent({
                model: 'gemini-4-hydrogen',
                contents,
                config: {
                  abortSignal,
                  systemInstruction,
                  responseMimeType: 'application/json',
                  responseSchema: advisorResponseSchema,
                  thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
                },
              }),
            8000,
            'Primary AI model',
          );
        } catch (primaryErr) {
          const primaryStatus =
            typeof (primaryErr as { status?: number })?.status === 'number'
              ? (primaryErr as { status: number }).status
              : 500;
          if (primaryStatus === 503 || primaryStatus === 504) {
            console.warn(
              `[AI Advisor] gemini-4-hydrogen unavailable (${primaryStatus}); using gemini-3.1-flash-lite`,
            );
            return await callWithAbort(
              (abortSignal) =>
                ai.models.generateContent({
                  model: 'gemini-3.1-flash-lite',
                  contents,
                  config: {
                    abortSignal,
                    systemInstruction,
                    responseMimeType: 'application/json',
                    responseSchema: advisorResponseSchema,
                    thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
                  },
                }),
              15000,
              'AI service',
            );
          }
          throw primaryErr;
        }
      };

      const response = await callModel();

      console.log(`[AI Advisor] Gemini responded in ${Date.now() - startedAt}ms`);

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({
          error:
            'The AI advisor returned an empty response. Please try phrasing your requirement again.',
        });
        return;
      }

      let parsedJson: unknown;
      try {
        parsedJson = JSON.parse(rawText);
      } catch {
        res.status(502).json({
          error:
            'The AI advisor returned an unexpected format. Please try sending your question again.',
        });
        return;
      }

      const payload = normalizeAdvisorPayload(parsedJson, PRODUCTS);
      res.json(payload);
    } catch (error) {
      const statusCode =
        typeof (error as { status?: number })?.status === 'number'
          ? (error as { status: number }).status
          : 500;
      const rawErrMsg =
        error instanceof Error ? error.message : 'Unable to reach AI advisor.';
      console.error(
        `[AI Advisor] Error after ${Date.now() - startedAt}ms (${statusCode}): ${rawErrMsg}`,
      );

      let friendlyUpstreamMsg = rawErrMsg;
      try {
        const maybeJson = JSON.parse(rawErrMsg);
        if (typeof maybeJson?.error?.message === 'string') {
          friendlyUpstreamMsg = maybeJson.error.message;
        }
      } catch {
        // Keep raw message if not JSON
      }

      if (statusCode === 403 || statusCode === 400) {
        res.status(statusCode).json({
          error:
            'AI service rejected the request or API key. Please check GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      if (statusCode === 429 || statusCode === 503 || statusCode === 504) {
        res.status(statusCode).json({
          error:
            'AI Advisor is taking longer than expected right now. Please tap Try Again in a moment, or message us directly on WhatsApp.',
        });
        return;
      }

      res.status(statusCode >= 400 && statusCode < 600 ? statusCode : 500).json({
        error: `AI advisor error: ${friendlyUpstreamMsg}`,
      });
    }
  });

  app.post('/api/ai/transcribe', async (req, res) => {
    const audioBase64 =
      typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64.trim() : '';
    const rawMimeType =
      typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim() : 'audio/webm';
    const cleanMimeType = rawMimeType.split(';')[0] || 'audio/webm';

    if (!audioBase64) {
      res.status(400).json({ error: 'No audio recording was received.' });
      return;
    }

    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Voice transcription requires GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    try {
      const audioPart = {
        inlineData: {
          mimeType: cleanMimeType,
          data: audioBase64,
        },
      };
      const promptPart = {
        text: 'Transcribe the spoken customer AC or CCTV requirement accurately into plain text. Return only the spoken words.',
      };

      let transcript = '';
      try {
        const response = await ai.models.generateContent({
          model: 'gemini-3.5-transcribe',
          contents: { parts: [audioPart, promptPart] },
        });
        transcript = (response.text ?? '').trim();
      } catch (transcribeErr) {
        console.warn('[AI Transcribe] Primary transcribe failed; falling back to gemini-3.1-flash-lite:', transcribeErr instanceof Error ? transcribeErr.message : transcribeErr);
      }

      if (!transcript) {
        const fallbackResp = await ai.models.generateContent({
          model: 'gemini-3.1-flash-lite',
          contents: { parts: [audioPart, promptPart] },
        });
        transcript = (fallbackResp.text ?? '').trim();
      }

      if (!transcript) {
        res.status(422).json({
          error:
            'Could not detect clear speech in the recording. Please try speaking closer to the mic or type your question.',
        });
        return;
      }

      res.json({ transcript });
    } catch (error) {
      const statusCode =
        typeof (error as { status?: number })?.status === 'number'
          ? (error as { status: number }).status
          : 500;
      const errMsg =
        error instanceof Error ? error.message : 'Unable to transcribe audio.';
      console.error(`[AI Transcribe] Error (${statusCode}): ${errMsg}`);
      res.status(statusCode >= 400 && statusCode < 600 ? statusCode : 500).json({
        error: 'Voice transcription is unavailable right now. Please try typing your requirement.',
      });
    }
  });

  app.post('/api/ai/speak', async (req, res) => {
    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!rawText) {
      res.status(400).json({ error: 'No text provided for speech synthesis.' });
      return;
    }

    const cleanText = rawText.slice(0, 750);
    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Voice playback requires GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: cleanText,
                speechMetadata: {
                  style: 'Warm, clear, helpful product advisor speaking natural English',
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      });

      const inlineAudio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      const base64Audio = inlineAudio?.data;
      const mimeType = inlineAudio?.mimeType || 'audio/wav';

      if (!base64Audio) {
        res.status(502).json({
          error: 'Voice synthesis returned no audio.',
        });
        return;
      }

      res.json({ audioBase64: base64Audio, mimeType });
    } catch (error) {
      const statusCode =
        typeof (error as { status?: number })?.status === 'number'
          ? (error as { status: number }).status
          : 500;
      const errMsg =
        error instanceof Error ? error.message : 'Unable to generate voice audio.';
      console.error(`[AI Speak] Error (${statusCode}): ${errMsg}`);
      res.status(statusCode >= 400 && statusCode < 600 ? statusCode : 500).json({
        error: 'Voice audio is temporarily busy. Please read the reply above or try again.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
