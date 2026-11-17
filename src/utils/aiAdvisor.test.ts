import test from 'node:test';
import assert from 'node:assert/strict';
import { PRODUCTS } from '../data/products';
import {
  buildAdvisorSystemInstruction,
  buildAdvisorWhatsAppSummary,
  normalizeAdvisorPayload,
  sanitizeAdvisorHistory,
  validateAdvisorPrompt,
} from './aiAdvisor';

test('validateAdvisorPrompt enforces non-empty and bounded input', () => {
  assert.ok(validateAdvisorPrompt('   '));
  assert.ok(validateAdvisorPrompt('hi'));
  assert.equal(validateAdvisorPrompt('14x12 bedroom AC chahiye'), null);
  assert.ok(validateAdvisorPrompt('a'.repeat(1001)));
});

test('sanitizeAdvisorHistory keeps valid recent messages only', () => {
  const history = [
    { role: 'user', text: '  Need AC for bedroom  ' },
    { role: 'system', text: 'ignore me' },
    { role: 'assistant', text: 'What is the room size?' },
    { role: 'user', text: '' },
  ];
  const sanitized = sanitizeAdvisorHistory(history);
  assert.equal(sanitized.length, 2);
  assert.deepEqual(sanitized[0], { role: 'user', text: 'Need AC for bedroom' });
  assert.deepEqual(sanitized[1], { role: 'assistant', text: 'What is the room size?' });
});

test('normalizeAdvisorPayload filters out invalid or hallucinated product IDs', () => {
  const payload = normalizeAdvisorPayload(
    {
      reply: '1.5 Ton Split AC is right for your 14x12 sunlit room.',
      needSummary: '14x12 sunlit bedroom -> 1.5 Ton AC',
      detectedCategory: 'ac',
      recommendedProductIds: [
        'ac-breeze-1-5-ton',
        'fake-hallucinated-id',
        'ac-premium-1-5-ton-5star',
        'ac-breeze-1-5-ton',
      ],
      keyConsiderations: ['Check copper pipe route', ''],
      suggestedFollowUps: ['Is 5-star worth it?'],
    },
    PRODUCTS,
  );

  assert.equal(payload.detectedCategory, 'AC');
  assert.deepEqual(payload.recommendedProductIds, [
    'ac-breeze-1-5-ton',
    'ac-premium-1-5-ton-5star',
  ]);
  assert.deepEqual(payload.keyConsiderations, ['Check copper pipe route']);
  assert.deepEqual(payload.suggestedFollowUps, ['Is 5-star worth it?']);
});

test('buildAdvisorSystemInstruction includes all catalog IDs, company name, and English-only rule', () => {
  const instruction = buildAdvisorSystemInstruction(
    PRODUCTS,
    'CoolCare & Guard',
    'Jaipur',
  );
  assert.match(instruction, /CoolCare & Guard/);
  assert.match(instruction, /Jaipur/);
  assert.match(instruction, /exclusively in clear, natural, easy-to-understand English/);
  for (const product of PRODUCTS) {
    assert.ok(instruction.includes(product.id));
  }
});

test('buildAdvisorWhatsAppSummary formats requirement and matched products cleanly', () => {
  const summary = buildAdvisorWhatsAppSummary({
    companyName: 'CoolCare & Guard',
    userNeed: 'Shop counter aur gate ke liye camera chahiye',
    payload: {
      reply: 'Starter kit covers both.',
      needSummary: 'Shop counter + exterior gate CCTV',
      detectedCategory: 'CCTV',
      recommendedProductIds: ['cctv-4cam-dvr-kit'],
      keyConsiderations: [],
      suggestedFollowUps: [],
    },
    catalog: PRODUCTS,
  });
  assert.match(summary, /Shop counter aur gate ke liye camera chahiye/);
  assert.match(summary, /4-Camera DVR CCTV Starter Kit/);
  assert.match(summary, /₹10,990/);
});
