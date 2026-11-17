import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  ArrowRight,
  Bot,
  Box,
  Check,
  MessageCircle,
  Mic,
  RotateCcw,
  Send,
  ShoppingBag,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { BUSINESS_CONFIG } from '../config/business';
import { PRODUCTS, type Product } from '../data/products';
import {
  buildAdvisorWhatsAppSummary,
  QUICK_NEED_PROMPTS,
  resolveRecommendedProducts,
  validateAdvisorPrompt,
  type AdvisorChatEntry,
  type AdvisorRecommendationPayload,
} from '../utils/aiAdvisor';
import { buildWhatsAppUrl, formatINR } from '../utils/commerce';
import { ProductImage } from './ProductImage';

interface AiAdvisorSectionProps {
  onAddToCart: (product: Product) => void;
}

const CATEGORY_LABELS: Record<AdvisorRecommendationPayload['detectedCategory'], string> = {
  AC: 'Air Conditioning Match',
  CCTV: 'CCTV Security Match',
  BOTH: 'AC & CCTV Match',
  GENERAL: 'Requirement Guidance',
};

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read recorded audio.'));
    reader.readAsDataURL(blob);
  });
}

function formatSeconds(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function AiAdvisorSection({ onAddToCart }: AiAdvisorSectionProps) {
  const [messages, setMessages] = useState<AdvisorChatEntry[]>([]);
  const [input, setInput] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});

  // Voice assistant states
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [loadingAudioId, setLoadingAudioId] = useState<string | null>(null);
  const [playingEntryId, setPlayingEntryId] = useState<string | null>(null);

  const feedRef = useRef<HTMLDivElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<BlobPart[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const cancelRecordingRef = useRef(false);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);

  const stopAudioPlayback = () => {
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current.src = '';
      activeAudioRef.current = null;
    }
    setPlayingEntryId(null);
    setLoadingAudioId(null);
  };

  const cleanupRecordingStream = () => {
    if (recordTimerRef.current !== null) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    mediaRecorderRef.current = null;
    audioChunksRef.current = [];
    setIsRecording(false);
    setRecordingSeconds(0);
  };

  useEffect(() => {
    return () => {
      stopAudioPlayback();
      cleanupRecordingStream();
    };
  }, []);

  const handleAddRecommended = (product: Product) => {
    onAddToCart(product);
    setAddedIds((prev) => ({ ...prev, [product.id]: true }));
    window.setTimeout(() => {
      setAddedIds((prev) => ({ ...prev, [product.id]: false }));
    }, 1400);
  };

  const scrollFeedToBottom = () => {
    window.requestAnimationFrame(() => {
      if (feedRef.current) {
        feedRef.current.scrollTop = feedRef.current.scrollHeight;
      }
    });
  };

  const scrollLatestReplyIntoView = () => {
    window.requestAnimationFrame(() => {
      if (!feedRef.current) return;
      const replies = feedRef.current.querySelectorAll('[data-testid="ai-advisor-reply"]');
      const latest = replies[replies.length - 1] as HTMLElement | undefined;
      if (latest) {
        feedRef.current.scrollTop = Math.max(0, latest.offsetTop - 12);
      } else {
        feedRef.current.scrollTop = feedRef.current.scrollHeight;
      }
    });
  };

  const speakReplyText = async (entryId: string, text: string) => {
    if (playingEntryId === entryId) {
      stopAudioPlayback();
      return;
    }

    stopAudioPlayback();
    setVoiceError(null);
    setLoadingAudioId(entryId);

    try {
      const response = await fetch('/api/ai/speak', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });

      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.audioBase64) {
        const message =
          data && typeof data.error === 'string'
            ? data.error
            : 'Unable to play voice reply right now.';
        setVoiceError(message);
        setLoadingAudioId(null);
        return;
      }

      const mimeType = typeof data.mimeType === 'string' ? data.mimeType : 'audio/wav';
      const audio = new Audio(`data:${mimeType};base64,${data.audioBase64}`);
      activeAudioRef.current = audio;

      audio.onended = () => {
        if (activeAudioRef.current === audio) {
          activeAudioRef.current = null;
        }
        setPlayingEntryId(null);
      };
      audio.onerror = () => {
        if (activeAudioRef.current === audio) {
          activeAudioRef.current = null;
        }
        setPlayingEntryId(null);
        setVoiceError('Audio playback could not start on this browser.');
      };

      setLoadingAudioId(null);
      setPlayingEntryId(entryId);
      await audio.play().catch(() => {
        setPlayingEntryId(null);
      });
    } catch {
      setLoadingAudioId(null);
      setVoiceError('Could not load voice audio. You can still read the English guide above.');
    }
  };

  const submitPrompt = async (
    promptText: string,
    appendUserTurn = true,
    forceVoiceReply = false,
  ) => {
    const error = validateAdvisorPrompt(promptText);
    if (error) {
      setValidationError(error);
      return;
    }

    const trimmed = promptText.trim();
    setValidationError(null);
    setApiError(null);
    setVoiceError(null);
    setLastFailedPrompt(null);

    const historySnapshot = messages.map((entry) => ({
      role: entry.role,
      text: entry.text,
    }));

    if (appendUserTurn) {
      const userEntry: AdvisorChatEntry = {
        id: `user-${Date.now()}`,
        role: 'user',
        text: trimmed,
      };
      setMessages((prev) => [...prev, userEntry]);
      setInput('');
      scrollFeedToBottom();
    }

    setIsLoading(true);

    try {
      const response = await fetch('/api/ai/advise', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: historySnapshot,
        }),
      });

      const data = await response.json().catch(() => null);
      if (!response.ok) {
        const message =
          data && typeof data.error === 'string'
            ? data.error
            : `Unable to reach the AI advisor (status ${response.status}).`;
        setApiError(message);
        setLastFailedPrompt(trimmed);
        return;
      }

      const payload = data as AdvisorRecommendationPayload;
      const assistantId = `assistant-${Date.now()}`;
      const assistantEntry: AdvisorChatEntry = {
        id: assistantId,
        role: 'assistant',
        text: payload.reply,
        payload,
      };
      setMessages((prev) => [...prev, assistantEntry]);
      scrollLatestReplyIntoView();

      if (autoSpeak || forceVoiceReply) {
        void speakReplyText(assistantId, payload.reply);
      }
    } catch {
      setApiError(
        'Could not connect to the AI advisor right now. Please try again or reach us on WhatsApp.',
      );
      setLastFailedPrompt(trimmed);
    } finally {
      setIsLoading(false);
    }
  };

  const startVoiceRecording = async () => {
    if (isLoading || isTranscribing || isRecording) return;
    setVoiceError(null);
    setValidationError(null);
    stopAudioPlayback();

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setVoiceError(
        'Voice input is not supported in this browser. Please type your requirement below.',
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      cancelRecordingRef.current = false;

      const preferredTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];
      const mimeType = preferredTypes.find((type) => MediaRecorder.isTypeSupported(type));
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const wasCancelled = cancelRecordingRef.current;
        const chunks = [...audioChunksRef.current];
        const recordedMime = recorder.mimeType || 'audio/webm';
        cleanupRecordingStream();

        if (wasCancelled || chunks.length === 0) {
          return;
        }

        const audioBlob = new Blob(chunks, { type: recordedMime });
        setIsTranscribing(true);

        try {
          const audioBase64 = await blobToBase64(audioBlob);
          const response = await fetch('/api/ai/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              audioBase64,
              mimeType: recordedMime,
            }),
          });

          const data = await response.json().catch(() => null);
          if (!response.ok || !data?.transcript) {
            const msg =
              data && typeof data.error === 'string'
                ? data.error
                : 'Could not transcribe your voice message. Please try again or type below.';
            setVoiceError(msg);
            setIsTranscribing(false);
            return;
          }

          setIsTranscribing(false);
          void submitPrompt(data.transcript, true, true);
        } catch {
          setIsTranscribing(false);
          setVoiceError(
            'Could not send voice audio right now. Please try speaking again or type your question.',
          );
        }
      };

      recorder.start();
      setIsRecording(true);
      setRecordingSeconds(0);
      recordTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch {
      cleanupRecordingStream();
      setVoiceError(
        'Microphone access was denied or unavailable. Please allow mic permission or type your requirement below.',
      );
    }
  };

  const stopAndSubmitVoice = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      cancelRecordingRef.current = false;
      mediaRecorderRef.current.stop();
    }
  };

  const cancelVoiceRecording = () => {
    cancelRecordingRef.current = true;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else {
      cleanupRecordingStream();
    }
  };

  const handleFormSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (isLoading || isTranscribing) return;
    void submitPrompt(input, true);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (!isLoading && !isTranscribing) {
        void submitPrompt(input, true);
      }
    }
  };

  const handleReset = () => {
    stopAudioPlayback();
    cancelVoiceRecording();
    setMessages([]);
    setInput('');
    setValidationError(null);
    setApiError(null);
    setVoiceError(null);
    setLastFailedPrompt(null);
  };

  const fallbackWhatsAppUrl = buildWhatsAppUrl(
    BUSINESS_CONFIG.whatsappNumber,
    `Hello ${BUSINESS_CONFIG.companyName}, I need help choosing the right AC or CCTV setup.${
      lastFailedPrompt ? `\n\nMy Requirement: ${lastFailedPrompt}` : ''
    }`,
  );

  return (
    <section
      id="ai-advisor"
      className="scroll-mt-16 relative overflow-hidden py-16 sm:py-20 bg-[linear-gradient(155deg,#071430_0%,#112C68_52%,#5E1022_100%)] text-white border-b border-white/15"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-8 w-80 h-80 rounded-full opacity-35 blur-3xl"
        style={{
          background: 'radial-gradient(circle, rgba(220, 38, 38, 0.55), transparent 70%)',
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left Guidance & Quick Prompts Column */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.06em] text-[#FCA5A5] mb-2">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>AI &amp; Voice Assistant · English Replies</span>
              </p>
              <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold tracking-tight text-white [text-wrap:balance]">
                Speak or type your need — AI understands and replies in English.
              </h2>
              <p className="mt-3 text-base text-[#DBEAFE] leading-relaxed">
                Share your room dimensions, floor, afternoon sunlight, daily hours, or shop and gate
                camera spots by voice or text. Our assistant responds in clear English and matches
                suitable catalog options with sample starting prices.
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold tracking-wide text-[#93C5FD] mb-3">
                Tap an example need to try instantly:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
                {QUICK_NEED_PROMPTS.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    disabled={isLoading || isTranscribing}
                    onClick={() => void submitPrompt(item.prompt, true)}
                    className="text-left p-3.5 rounded-xl bg-[#0B1F4D]/85 border border-white/15 hover:border-[#FCA5A5]/70 hover:bg-[#102B66] transition-all cursor-pointer disabled:opacity-60"
                  >
                    <span className="flex items-center justify-between gap-2 text-xs font-bold text-[#FCA5A5]">
                      <span>{item.label}</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    </span>
                    <span className="mt-1 block text-xs sm:text-sm text-[#EFF6FF] leading-snug">
                      {item.prompt}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Interactive AI & Voice Advisor Console */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl bg-white text-[#0F172A] border border-[#BFDBFE] card-depth-shadow overflow-hidden">
              {/* Console Header */}
              <div className="px-5 py-4 bg-[linear-gradient(135deg,#0C2357_0%,#1D4ED8_58%,#B91C1C_100%)] text-white flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white/15 border border-white/20 shrink-0">
                    <Bot className="w-5 h-5 text-white" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="font-[family-name:var(--font-display)] text-base sm:text-lg font-bold leading-tight">
                      {BUSINESS_CONFIG.companyName} AI &amp; Voice Guide
                    </h3>
                    <p className="text-xs text-[#DBEAFE]">
                      English voice &amp; text guidance for AC sizing and CCTV planning
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-testid="ai-voice-toggle"
                    aria-pressed={autoSpeak}
                    onClick={() => {
                      if (autoSpeak) {
                        stopAudioPlayback();
                      }
                      setAutoSpeak((prev) => !prev);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      autoSpeak
                        ? 'bg-white text-[#0F2554]'
                        : 'bg-white/15 text-white hover:bg-white/25'
                    }`}
                  >
                    {autoSpeak ? (
                      <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{autoSpeak ? 'Voice On' : 'Voice Off'}</span>
                  </button>

                  {messages.length > 0 && (
                    <button
                      type="button"
                      onClick={handleReset}
                      aria-label="Start a new AI advisor conversation"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-semibold text-white transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>New Chat</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Conversation Thread */}
              <div
                ref={feedRef}
                data-testid="ai-advisor-feed"
                className="relative min-h-[270px] max-h-[620px] overflow-y-auto p-5 sm:p-6 space-y-5 bg-[#F8FAFC]"
              >
                {messages.length === 0 && !isLoading && !isTranscribing && !apiError && (
                  <div className="rounded-xl bg-white border border-[#E2E8F0] p-5 text-sm text-[#334155] space-y-3">
                    <p className="font-semibold text-[#0F172A]">
                      Tap the microphone to speak or type what you want to cool or monitor:
                    </p>
                    <ul className="space-y-1.5 text-xs sm:text-sm text-[#475569]">
                      <li>
                        • <strong className="text-[#0F172A]">For AC:</strong> Room dimensions (e.g.
                        12x12 ft), top floor or afternoon sun, and daily usage hours.
                      </li>
                      <li>
                        • <strong className="text-[#0F172A]">For CCTV:</strong> Home or shop, indoor
                        counters vs outdoor gate/parking, and number of entry points.
                      </li>
                    </ul>
                  </div>
                )}

                {messages.map((entry, index) => {
                  if (entry.role === 'user') {
                    return (
                      <div key={entry.id} className="flex justify-end">
                        <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-[#1D4ED8] text-white px-4 py-3 text-sm leading-relaxed shadow-sm">
                          {entry.text}
                        </div>
                      </div>
                    );
                  }

                  const payload = entry.payload;
                  const matchedProducts = payload
                    ? resolveRecommendedProducts(payload.recommendedProductIds, PRODUCTS)
                    : [];
                  const previousUserText =
                    index > 0 && messages[index - 1]?.role === 'user'
                      ? messages[index - 1].text
                      : 'AC / CCTV Requirement';
                  const isThisPlaying = playingEntryId === entry.id;
                  const isThisAudioLoading = loadingAudioId === entry.id;

                  return (
                    <div
                      key={entry.id}
                      data-testid="ai-advisor-reply"
                      className="rounded-2xl rounded-tl-sm bg-white border border-[#DBEAFE] p-4 sm:p-5 shadow-sm space-y-4"
                    >
                      {payload && (
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
                          <div className="text-xs text-[#1E3A8A] font-semibold">
                            <span className="text-[#B91C1C] font-bold">Understood Need: </span>
                            {payload.needSummary}
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void speakReplyText(entry.id, entry.text)}
                              disabled={isThisAudioLoading}
                              aria-label={
                                isThisPlaying ? 'Stop voice playback' : 'Listen to English reply'
                              }
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer ${
                                isThisPlaying
                                  ? 'bg-[#DC2626] text-white'
                                  : 'bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] hover:bg-[#DBEAFE]'
                              }`}
                            >
                              {isThisPlaying ? (
                                <>
                                  <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                                  <span>Stop Audio</span>
                                </>
                              ) : (
                                <>
                                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>{isThisAudioLoading ? 'Loading...' : 'Listen'}</span>
                                </>
                              )}
                            </button>
                            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]">
                              {CATEGORY_LABELS[payload.detectedCategory]}
                            </span>
                          </div>
                        </div>
                      )}

                      <p className="text-sm sm:text-[15px] leading-relaxed text-[#0F172A] whitespace-pre-line">
                        {entry.text}
                      </p>

                      {matchedProducts.length > 0 && (
                        <div className="space-y-2.5 pt-1">
                          <p className="text-xs font-bold tracking-wide text-[#475569]">
                            Matching Catalog Options (Sample Starting Prices):
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {matchedProducts.map((product) => {
                              const isAdded = Boolean(addedIds[product.id]);
                              return (
                                <div
                                  key={product.id}
                                  className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 gap-3"
                                >
                                  <div className="flex items-start gap-3">
                                    <div className="w-14 h-14 rounded-lg overflow-hidden bg-white border border-[#E2E8F0] shrink-0">
                                      <ProductImage
                                        src={product.image}
                                        alt={product.imageAlt}
                                        category={product.category}
                                        title={product.name}
                                      />
                                    </div>
                                    <div className="min-w-0">
                                      <p className="text-xs font-bold text-[#0F172A] leading-snug">
                                        {product.name}
                                      </p>
                                      <p className="text-[11px] text-[#475569] mt-0.5">
                                        {product.specLabel}
                                      </p>
                                      <p className="font-[family-name:var(--font-mono)] tabular-nums text-sm font-bold text-[#B91C1C] mt-1">
                                        {formatINR(product.startingPrice)}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => handleAddRecommended(product)}
                                      className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                                        isAdded
                                          ? 'bg-[#1D4ED8] text-white'
                                          : 'bg-[#DC2626] text-white hover:bg-[#B91C1C]'
                                      }`}
                                    >
                                      {isAdded ? (
                                        <>
                                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                          <span>Added</span>
                                        </>
                                      ) : (
                                        <>
                                          <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                                          <span>Add to Cart</span>
                                        </>
                                      )}
                                    </button>
                                    <a
                                      href="#studio-3d"
                                      className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[#1E3A8A] text-xs font-semibold hover:bg-[#EFF6FF] transition-colors"
                                      title="Inspect 3D hardware studio"
                                    >
                                      <Box className="w-3.5 h-3.5" aria-hidden="true" />
                                      <span>3D</span>
                                    </a>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {payload && payload.keyConsiderations.length > 0 && (
                        <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3.5">
                          <p className="text-xs font-bold text-[#991B1B] mb-1.5">
                            Practical Check Before Finalizing:
                          </p>
                          <ul className="space-y-1 text-xs text-[#7F1D1D]">
                            {payload.keyConsiderations.map((note) => (
                              <li key={note}>• {note}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {payload && (
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          {payload.suggestedFollowUps.length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                              {payload.suggestedFollowUps.map((followUp) => (
                                <button
                                  key={followUp}
                                  type="button"
                                  disabled={isLoading || isTranscribing}
                                  onClick={() => void submitPrompt(followUp, true)}
                                  className="px-3 py-1.5 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1E3A8A] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                                >
                                  {followUp}
                                </button>
                              ))}
                            </div>
                          ) : (
                            <span />
                          )}

                          <a
                            href={buildWhatsAppUrl(
                              BUSINESS_CONFIG.whatsappNumber,
                              buildAdvisorWhatsAppSummary({
                                companyName: BUSINESS_CONFIG.companyName,
                                userNeed: previousUserText,
                                payload,
                                catalog: PRODUCTS,
                              }),
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F2554] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors shrink-0"
                          >
                            <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Discuss on WhatsApp</span>
                          </a>
                        </div>
                      )}
                    </div>
                  );
                })}

                {(isLoading || isTranscribing) && (
                  <div
                    role="status"
                    className="rounded-2xl rounded-tl-sm bg-white border border-[#BFDBFE] px-4 py-3.5 text-sm text-[#1E3A8A] font-medium flex items-center gap-2.5"
                  >
                    <span
                      aria-hidden="true"
                      className="w-4 h-4 rounded-full border-2 border-[#1D4ED8] border-t-transparent animate-spin shrink-0"
                    />
                    <span>
                      {isTranscribing
                        ? 'Listening & transcribing your voice requirement...'
                        : 'Understanding your requirement & preparing English guidance...'}
                    </span>
                  </div>
                )}

                {apiError && (
                  <div
                    role="alert"
                    data-testid="ai-advisor-error"
                    className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-4 space-y-3"
                  >
                    <p className="text-sm font-medium text-[#991B1B]">{apiError}</p>
                    <div className="flex flex-wrap items-center gap-2.5">
                      {lastFailedPrompt && (
                        <button
                          type="button"
                          onClick={() => void submitPrompt(lastFailedPrompt, false)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Try Again</span>
                        </button>
                      )}
                      <a
                        href={fallbackWhatsAppUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold"
                      >
                        <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Ask Directly on WhatsApp</span>
                      </a>
                    </div>
                  </div>
                )}
              </div>

              {/* Input & Voice Recording Bar */}
              <form
                onSubmit={handleFormSubmit}
                noValidate
                className="border-t border-[#E2E8F0] bg-white p-4 sm:p-5 space-y-2.5"
              >
                <label htmlFor="ai-advisor-input" className="sr-only">
                  Describe your room size, AC need, or CCTV camera requirement
                </label>

                {isRecording ? (
                  <div
                    role="status"
                    data-testid="voice-recording-bar"
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3"
                  >
                    <div className="flex items-center gap-2.5 text-sm font-semibold text-[#991B1B]">
                      <span
                        aria-hidden="true"
                        className="w-2.5 h-2.5 rounded-full bg-[#DC2626] animate-ping shrink-0"
                      />
                      <span>Listening... Speak your AC or CCTV need</span>
                      <span className="font-[family-name:var(--font-mono)] tabular-nums text-xs px-2 py-0.5 rounded bg-white border border-[#FECACA]">
                        {formatSeconds(recordingSeconds)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={cancelVoiceRecording}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[#334155] text-xs font-semibold hover:bg-[#F1F5F9] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Cancel</span>
                      </button>
                      <button
                        type="button"
                        onClick={stopAndSubmitVoice}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer"
                      >
                        <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                        <span>Stop &amp; Ask AI</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <textarea
                      id="ai-advisor-input"
                      rows={2}
                      value={input}
                      onChange={(e) => {
                        setInput(e.target.value);
                        if (validationError) setValidationError(null);
                      }}
                      onKeyDown={handleKeyDown}
                      placeholder="E.g. 14x12 bedroom on 2nd floor with afternoon sun, or CCTV cameras for shop counter and gate..."
                      className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] text-sm text-[#0F172A] placeholder:text-[#64748B] resize-none focus:bg-white"
                    />

                    <div className="flex items-stretch gap-2 shrink-0">
                      <button
                        type="button"
                        data-testid="ai-voice-mic-button"
                        disabled={isLoading || isTranscribing}
                        onClick={() => void startVoiceRecording()}
                        aria-label="Speak your requirement with microphone"
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl border border-[#1D4ED8]/30 bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1E3A8A] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                      >
                        <Mic className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
                        <span>Speak</span>
                      </button>

                      <button
                        type="submit"
                        disabled={isLoading || isTranscribing}
                        className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[linear-gradient(135deg,#DC2626_0%,#B91C1C_100%)] hover:brightness-110 text-white text-sm font-semibold transition-all cursor-pointer disabled:opacity-60"
                      >
                        <Send className="w-4 h-4" aria-hidden="true" />
                        <span>{isLoading ? 'Thinking...' : 'Ask AI'}</span>
                      </button>
                    </div>
                  </div>
                )}

                {validationError && (
                  <p role="alert" className="text-xs font-medium text-[#B91C1C]">
                    {validationError}
                  </p>
                )}

                {voiceError && (
                  <p role="alert" data-testid="ai-voice-error" className="text-xs font-medium text-[#B91C1C]">
                    {voiceError}
                  </p>
                )}

                <p className="text-[11px] text-[#475569]">
                  AI replies in English using sample starting prices for guidance only. Final
                  model, availability, and installation charges are confirmed before order.
                </p>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
