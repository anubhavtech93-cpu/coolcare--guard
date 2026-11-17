import type { Product } from '../data/products.ts';
import { formatINR } from './commerce.ts';

export type AdvisorRole = 'user' | 'assistant';
export type AdvisorCategory = 'AC' | 'CCTV' | 'BOTH' | 'GENERAL';

export interface AdvisorHistoryItem {
  role: AdvisorRole;
  text: string;
}

export interface AdvisorRecommendationPayload {
  reply: string;
  needSummary: string;
  detectedCategory: AdvisorCategory;
  recommendedProductIds: string[];
  keyConsiderations: string[];
  suggestedFollowUps: string[];
}

export interface AdvisorChatEntry {
  id: string;
  role: AdvisorRole;
  text: string;
  payload?: AdvisorRecommendationPayload;
}

export const QUICK_NEED_PROMPTS: Array<{ label: string; prompt: string }> = [
  {
    label: 'Sunlit Bedroom AC',
    prompt: '14x12 ft bedroom on the 2nd floor with direct afternoon sunlight. Which AC fits best?',
  },
  {
    label: 'Home Gate + Parking CCTV',
    prompt: 'Looking for a CCTV setup covering a 2-floor home main gate, driveway parking, and entry door.',
  },
  {
    label: 'Small Room Budget AC',
    prompt: 'Need a quiet AC for a compact 10x10 ft study/guest room used mostly at night.',
  },
  {
    label: 'Shop Counter + Outdoor Kit',
    prompt: 'Need cameras for both an indoor shop cash counter and the outside storefront entrance.',
  },
];

export function validateAdvisorPrompt(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) {
    return 'Please describe your room, property, or requirement so the AI advisor can help.';
  }
  if (trimmed.length < 3) {
    return 'Please write a few more words about your AC or CCTV need.';
  }
  if (trimmed.length > 1000) {
    return 'Please keep your requirement under 1,000 characters.';
  }
  return null;
}

export function sanitizeAdvisorHistory(history: unknown): AdvisorHistoryItem[] {
  if (!Array.isArray(history)) return [];
  const clean: AdvisorHistoryItem[] = [];
  for (const item of history) {
    if (!item || typeof item !== 'object') continue;
    const record = item as Record<string, unknown>;
    const role = record.role === 'user' || record.role === 'assistant' ? record.role : null;
    const text = typeof record.text === 'string' ? record.text.trim() : '';
    if (role && text) {
      clean.push({
        role,
        text: text.slice(0, 1200),
      });
    }
  }
  return clean.slice(-8);
}

const VALID_CATEGORIES = new Set<AdvisorCategory>(['AC', 'CCTV', 'BOTH', 'GENERAL']);

export function normalizeAdvisorPayload(
  raw: unknown,
  catalog: Product[],
): AdvisorRecommendationPayload {
  const validIds = new Set(catalog.map((product) => product.id));
  const record = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};

  const reply =
    typeof record.reply === 'string' && record.reply.trim()
      ? record.reply.trim()
      : 'Please share your room size, floor/sunlight, or camera entry points so I can match the right option from our catalog.';

  const needSummary =
    typeof record.needSummary === 'string' && record.needSummary.trim()
      ? record.needSummary.trim().slice(0, 160)
      : 'Customer AC / CCTV requirement review';

  const rawCategory =
    typeof record.detectedCategory === 'string'
      ? (record.detectedCategory.toUpperCase() as AdvisorCategory)
      : 'GENERAL';
  const detectedCategory: AdvisorCategory = VALID_CATEGORIES.has(rawCategory)
    ? rawCategory
    : 'GENERAL';

  const rawIds = Array.isArray(record.recommendedProductIds)
    ? record.recommendedProductIds
    : [];
  const recommendedProductIds: string[] = [];
  for (const id of rawIds) {
    if (typeof id === 'string' && validIds.has(id) && !recommendedProductIds.includes(id)) {
      recommendedProductIds.push(id);
    }
    if (recommendedProductIds.length >= 3) break;
  }

  const keyConsiderations = Array.isArray(record.keyConsiderations)
    ? record.keyConsiderations
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .map((item) => item.trim())
        .slice(0, 3)
    : [];

  const suggestedFollowUps = Array.isArray(record.suggestedFollowUps)
    ? record.suggestedFollowUps
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .map((item) => item.trim())
        .slice(0, 2)
    : [];

  return {
    reply,
    needSummary,
    detectedCategory,
    recommendedProductIds,
    keyConsiderations,
    suggestedFollowUps,
  };
}

export function resolveRecommendedProducts(
  ids: string[],
  catalog: Product[],
): Product[] {
  const byId = new Map(catalog.map((product) => [product.id, product]));
  return ids
    .map((id) => byId.get(id))
    .filter((item): item is Product => Boolean(item));
}

export function buildAdvisorSystemInstruction(
  catalog: Product[],
  companyName: string,
  serviceArea: string,
): string {
  const catalogLines = catalog
    .map(
      (product) =>
        `- id: "${product.id}" | name: "${product.name}" | category: ${product.category} | sampleStartingPrice: ${formatINR(
          product.startingPrice,
        )} | spec: "${product.specLabel}" | details: "${product.description}"`,
    )
    .join('\n');

  const areaLine = serviceArea.trim()
    ? `Service area: ${serviceArea.trim()}.`
    : 'Service area is confirmed directly with the customer on WhatsApp/call.';

  return [
    `You are the helpful, practical Needs & Voice Advisor for "${companyName}", an Indian AC and CCTV sales & installation business.`,
    areaLine,
    '',
    'HOW TO HELP THE CUSTOMER:',
    '1. Understand the customer’s real situation (room length/width or sq ft, floor level, direct afternoon sunlight, daily usage hours, home vs shop, indoor counter vs outdoor gate/parking, how many entry points).',
    '2. LANGUAGE RULE (STRICT): Always respond exclusively in clear, natural, easy-to-understand English across EVERY field (`reply`, `needSummary`, `keyConsiderations`, `suggestedFollowUps`) — even if the customer writes or speaks in Hindi, Hinglish, or another language. Keep `reply` concise, warm, and voice-friendly (around 55–95 words, plain sentences without markdown bullets or asterisks so it reads smoothly aloud).',
    '3. If key details are missing (for example, they only say "I need an AC" or "Need CCTV"), give a quick helpful starting breakdown AND ask 1–2 short clarifying questions in `reply` / `suggestedFollowUps`.',
    '4. Only recommend product `id`s from the exact catalog list below inside `recommendedProductIds` (up to 3 best matches; empty array if unrelated to AC/CCTV).',
    '5. Practical sizing rules of thumb for India:',
    '   - Up to ~120 sq ft (like 10x10 or 10x12) with normal heat -> 1.0 Ton Inverter Split AC (`ac-breeze-1-0-ton`).',
    '   - ~120–180 sq ft (like 12x12, 14x12) or top-floor / strong afternoon sunlight -> 1.5 Ton Inverter Split AC (`ac-breeze-1-5-ton`), or `ac-premium-1-5-ton-5star` if run 7+ hours daily / energy efficiency priority.',
    '   - Single indoor spot / cash counter / baby or study room -> `cctv-indoor-wifi`.',
    '   - Main gate, driveway, exterior perimeter -> `cctv-outdoor-bullet`.',
    '   - Multiple entry points (gate + parking + lobby/shop) -> `cctv-4cam-dvr-kit` (and optionally add indoor Wi-Fi or outdoor bullet note).',
    '',
    'HONESTY & POLICY RULES (CRITICAL):',
    '- Refer to all prices strictly as "sample starting prices".',
    '- State clearly when relevant that final model selection, availability, piping/cabling length, and installation charges are confirmed directly before order.',
    '- NEVER invent third-party brand names (like LG/Daikin/Hikvision), warranty periods, ratings, reviews, or stock availability claims.',
    '- If the user asks something completely unrelated to air conditioning or CCTV security, politely steer them back to AC & CCTV needs in English.',
    '',
    'EDITABLE CATALOG:',
    catalogLines,
  ].join('\n');
}

export function buildAdvisorWhatsAppSummary(params: {
  companyName: string;
  userNeed: string;
  payload: AdvisorRecommendationPayload;
  catalog: Product[];
}): string {
  const matched = resolveRecommendedProducts(
    params.payload.recommendedProductIds,
    params.catalog,
  );
  const lines = [
    `Hello ${params.companyName}, I used the AI Needs Advisor on your website and would like guidance/confirmation.`,
    '',
    `My Requirement: ${params.userNeed.trim()}`,
    `AI Summary: ${params.payload.needSummary}`,
  ];

  if (matched.length > 0) {
    lines.push('', 'Suggested Sample Options:');
    matched.forEach((product, idx) => {
      lines.push(
        `${idx + 1}. ${product.name} (Sample starting price: ${formatINR(
          product.startingPrice,
        )})`,
      );
    });
  }

  lines.push(
    '',
    'Please confirm final model, availability, and installation details.',
  );

  return lines.join('\n');
}
