import { BUSINESS_CONFIG } from './src/config/business.ts';
import { PRODUCTS } from './src/data/products.ts';
import {
  buildAdvisorSystemInstruction,
  normalizeAdvisorPayload,
  sanitizeAdvisorHistory,
  validateAdvisorPrompt,
} from './src/utils/aiAdvisor.ts';

interface AssetsBinding {
  fetch(input: Request | string): Promise<Response>;
}

export interface WorkerEnv {
  ASSETS?: AssetsBinding;
  GEMINI_API_KEY?: string;
}

const ADVISOR_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    reply: {
      type: 'STRING',
      description: 'Clear, friendly, voice-ready advisor explanation strictly in English.',
    },
    needSummary: {
      type: 'STRING',
      description:
        'Short 1-line summary in English of the customer need understood by the advisor (max 120 chars).',
    },
    detectedCategory: {
      type: 'STRING',
      description: 'One of AC, CCTV, BOTH, or GENERAL.',
    },
    recommendedProductIds: {
      type: 'ARRAY',
      items: { type: 'STRING' },
      description: 'Up to 3 matching product id strings strictly from the provided catalog.',
    },
    keyConsiderations: {
      type: 'ARRAY',
      items: { type: 'STRING' },
      description: '2 to 3 short practical installation, sizing, or placement tips in English.',
    },
    suggestedFollowUps: {
      type: 'ARRAY',
      items: { type: 'STRING' },
      description: 'Up to 2 short follow-up questions in English the customer might ask next.',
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

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

async function readJsonBody(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const parsed = await request.json();
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

interface GeminiCallResult {
  ok: boolean;
  status: number;
  data?: Record<string, unknown>;
  errorText?: string;
}

async function callGeminiRest(
  apiKey: string,
  model: string,
  payload: Record<string, unknown>,
  timeoutMs: number,
): Promise<GeminiCallResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model,
      )}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      },
    );

    const text = await response.text();
    let parsed: Record<string, unknown> | undefined;
    try {
      parsed = JSON.parse(text) as Record<string, unknown>;
    } catch {
      parsed = undefined;
    }

    if (!response.ok) {
      const apiErr = parsed?.error as { message?: string } | undefined;
      return {
        ok: false,
        status: response.status,
        data: parsed,
        errorText: apiErr?.message || text || `HTTP ${response.status}`,
      };
    }

    return { ok: true, status: response.status, data: parsed };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return {
      ok: false,
      status: isAbort ? 504 : 502,
      errorText: isAbort
        ? `Model ${model} timed out after ${timeoutMs}ms.`
        : err instanceof Error
          ? err.message
          : 'Network error calling Gemini API.',
    };
  } finally {
    clearTimeout(timer);
  }
}

function extractFirstText(data: Record<string, unknown> | undefined): string {
  const candidates = Array.isArray(data?.candidates) ? data.candidates : [];
  const first = candidates[0] as { content?: { parts?: Array<{ text?: string }> } } | undefined;
  const parts = Array.isArray(first?.content?.parts) ? first.content.parts : [];
  return parts
    .map((p) => (typeof p?.text === 'string' ? p.text : ''))
    .join('')
    .trim();
}

function extractFirstInlineAudio(
  data: Record<string, unknown> | undefined,
): { data: string; mimeType: string } | null {
  const candidates = Array.isArray(data?.candidates) ? data.candidates : [];
  const first = candidates[0] as
    | { content?: { parts?: Array<{ inlineData?: { data?: string; mimeType?: string } }> } }
    | undefined;
  const parts = Array.isArray(first?.content?.parts) ? first.content.parts : [];
  for (const part of parts) {
    if (part?.inlineData?.data) {
      return {
        data: part.inlineData.data,
        mimeType: part.inlineData.mimeType || 'audio/wav',
      };
    }
  }
  return null;
}

function wrapPcmBase64AsWav(base64Pcm: string, sampleRate = 24000): string {
  const binary = atob(base64Pcm);
  const pcmLen = binary.length;
  const wavBytes = new Uint8Array(44 + pcmLen);
  const view = new DataView(wavBytes.buffer);

  const writeAscii = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i += 1) {
      wavBytes[offset + i] = str.charCodeAt(i);
    }
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + pcmLen, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(36, 'data');
  view.setUint32(40, pcmLen, true);

  for (let i = 0; i < pcmLen; i += 1) {
    wavBytes[44 + i] = binary.charCodeAt(i);
  }

  let out = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < wavBytes.length; i += chunkSize) {
    out += String.fromCharCode(...wavBytes.subarray(i, i + chunkSize));
  }
  return btoa(out);
}

async function handleAdvise(request: Request, env: WorkerEnv): Promise<Response> {
  const body = await readJsonBody(request);
  const rawMessage = typeof body?.message === 'string' ? body.message : '';
  const validationError = validateAdvisorPrompt(rawMessage);
  if (validationError) {
    return jsonResponse({ error: validationError }, 400);
  }

  const apiKey = env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return jsonResponse(
      {
        error:
          'AI Advisor needs GEMINI_API_KEY added in Cloudflare Workers > Settings > Variables and Secrets. You can still browse products or message us directly on WhatsApp.',
      },
      503,
    );
  }

  const history = sanitizeAdvisorHistory(body?.history);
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

  const attempts: Array<{
    model: string;
    timeoutMs: number;
    thinkingLevel?: 'LOW' | 'MINIMAL';
  }> = [
    { model: 'gemini-4-hydrogen', timeoutMs: 8000, thinkingLevel: 'LOW' },
    { model: 'gemini-3.1-flash-lite', timeoutMs: 11000, thinkingLevel: 'MINIMAL' },
    { model: 'gemini-2.5-flash', timeoutMs: 12000 },
  ];

  let lastResult: GeminiCallResult = { ok: false, status: 503 };

  for (const attempt of attempts) {
    const generationConfig: Record<string, unknown> = {
      responseMimeType: 'application/json',
      responseSchema: ADVISOR_RESPONSE_SCHEMA,
    };
    if (attempt.thinkingLevel) {
      generationConfig.thinkingConfig = { thinkingLevel: attempt.thinkingLevel };
    }

    lastResult = await callGeminiRest(
      apiKey,
      attempt.model,
      {
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents,
        generationConfig,
      },
      attempt.timeoutMs,
    );

    if (lastResult.ok) {
      break;
    }

    if (lastResult.status === 401 || lastResult.status === 403) {
      break;
    }
  }

  if (!lastResult.ok) {
    if (lastResult.status === 401 || lastResult.status === 403) {
      return jsonResponse(
        {
          error:
            'GEMINI_API_KEY was rejected by the AI service. Please verify the key in your deployment environment variables.',
        },
        403,
      );
    }

    if (lastResult.status === 429 || lastResult.status === 503 || lastResult.status === 504) {
      return jsonResponse(
        {
          error:
            'AI Advisor is taking longer than expected right now. Please tap Try Again in a moment, or message us directly on WhatsApp.',
        },
        lastResult.status,
      );
    }

    return jsonResponse(
      {
        error: `AI advisor error: ${lastResult.errorText || 'Unable to reach AI advisor.'}`,
      },
      lastResult.status >= 400 && lastResult.status < 600 ? lastResult.status : 502,
    );
  }

  const rawText = extractFirstText(lastResult.data);
  if (!rawText) {
    return jsonResponse(
      {
        error:
          'The AI advisor returned an empty response. Please try phrasing your requirement again.',
      },
      502,
    );
  }

  try {
    const parsedJson = JSON.parse(rawText);
    return jsonResponse(normalizeAdvisorPayload(parsedJson, PRODUCTS));
  } catch {
    return jsonResponse(
      {
        error:
          'The AI advisor returned an unexpected format. Please try sending your question again.',
      },
      502,
    );
  }
}

async function handleTranscribe(request: Request, env: WorkerEnv): Promise<Response> {
  const body = await readJsonBody(request);
  const audioBase64 =
    typeof body?.audioBase64 === 'string' ? body.audioBase64.trim() : '';
  const rawMimeType =
    typeof body?.mimeType === 'string' ? body.mimeType.trim() : 'audio/webm';
  const cleanMimeType = rawMimeType.split(';')[0] || 'audio/webm';

  if (!audioBase64) {
    return jsonResponse({ error: 'No audio recording was received.' }, 400);
  }

  const apiKey = env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return jsonResponse(
      {
        error:
          'Voice transcription requires GEMINI_API_KEY in Cloudflare Workers > Settings > Variables and Secrets.',
      },
      503,
    );
  }

  const requestBody = {
    contents: [
      {
        role: 'user',
        parts: [
          {
            inlineData: {
              mimeType: cleanMimeType,
              data: audioBase64,
            },
          },
          {
            text: 'Transcribe the spoken customer AC or CCTV requirement accurately into plain text. Return only the spoken words.',
          },
        ],
      },
    ],
  };

  for (const model of ['gemini-3.5-transcribe', 'gemini-3.1-flash-lite', 'gemini-2.5-flash']) {
    const result = await callGeminiRest(apiKey, model, requestBody, 12000);
    if (result.ok) {
      const transcript = extractFirstText(result.data);
      if (transcript) {
        return jsonResponse({ transcript });
      }
    }
    if (result.status === 401 || result.status === 403) {
      return jsonResponse(
        { error: 'Voice transcription rejected GEMINI_API_KEY. Please verify your API key.' },
        403,
      );
    }
  }

  return jsonResponse(
    {
      error:
        'Could not detect clear speech in the recording. Please try speaking closer to the mic or type your question.',
    },
    422,
  );
}

async function handleSpeak(request: Request, env: WorkerEnv): Promise<Response> {
  const body = await readJsonBody(request);
  const rawText = typeof body?.text === 'string' ? body.text.trim() : '';
  if (!rawText) {
    return jsonResponse({ error: 'No text provided for speech synthesis.' }, 400);
  }

  const apiKey = env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return jsonResponse(
      {
        error:
          'Voice playback requires GEMINI_API_KEY in Cloudflare Workers > Settings > Variables and Secrets.',
      },
      503,
    );
  }

  const cleanText = rawText.slice(0, 750);
  const attempts: Array<{ model: string; withMetadata: boolean }> = [
    { model: 'gemini-3.8-flash-lite-tts', withMetadata: true },
    { model: 'gemini-2.5-flash-preview-tts', withMetadata: false },
  ];

  for (const attempt of attempts) {
    const textPart: Record<string, unknown> = { text: cleanText };
    if (attempt.withMetadata) {
      textPart.speechMetadata = {
        style: 'Warm, clear, helpful product advisor speaking natural English',
      };
    }

    const result = await callGeminiRest(
      apiKey,
      attempt.model,
      {
        contents: [{ role: 'user', parts: [textPart] }],
        generationConfig: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      },
      12000,
    );

    if (result.ok) {
      const audio = extractFirstInlineAudio(result.data);
      if (audio) {
        const lowerMime = audio.mimeType.toLowerCase();
        if (lowerMime.includes('pcm') || lowerMime.includes('l16')) {
          return jsonResponse({
            audioBase64: wrapPcmBase64AsWav(audio.data),
            mimeType: 'audio/wav',
          });
        }
        return jsonResponse({
          audioBase64: audio.data,
          mimeType: audio.mimeType,
        });
      }
    }
  }

  return jsonResponse(
    {
      error: 'Voice audio is temporarily busy. Please read the reply above or try again.',
    },
    502,
  );
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/health' && request.method === 'GET') {
      return jsonResponse({
        ok: true,
        runtime: 'cloudflare-worker',
        aiConfigured: Boolean(env.GEMINI_API_KEY?.trim()),
      });
    }

    if (url.pathname === '/api/ai/advise') {
      if (request.method !== 'POST') {
        return jsonResponse({ error: 'Method not allowed.' }, 405);
      }
      return handleAdvise(request, env);
    }

    if (url.pathname === '/api/ai/transcribe') {
      if (request.method !== 'POST') {
        return jsonResponse({ error: 'Method not allowed.' }, 405);
      }
      return handleTranscribe(request, env);
    }

    if (url.pathname === '/api/ai/speak') {
      if (request.method !== 'POST') {
        return jsonResponse({ error: 'Method not allowed.' }, 405);
      }
      return handleSpeak(request, env);
    }

    if (!env.ASSETS) {
      return new Response('Static assets binding not configured.', { status: 404 });
    }

    const assetResponse = await env.ASSETS.fetch(request);
    if (
      assetResponse.status === 404 &&
      request.method === 'GET' &&
      !url.pathname.includes('.')
    ) {
      return env.ASSETS.fetch(new Request(new URL('/index.html', request.url), request));
    }

    return assetResponse;
  },
};
