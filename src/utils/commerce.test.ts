import test from 'node:test';
import assert from 'node:assert/strict';
import { PRODUCTS } from '../data/products';
import {
  addItemToCart,
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  calculateCartSummary,
  deserializeCart,
  filterProducts,
  formatINR,
  removeItemFromCart,
  serializeCart,
  updateItemQuantity,
  validateCheckoutForm,
} from './commerce';

test('formatINR formats Indian rupee amounts with Indian grouping', () => {
  assert.equal(formatINR(34990), '₹34,990');
  assert.equal(formatINR(2490), '₹2,490');
  assert.equal(formatINR(125000), '₹1,25,000');
});

test('filterProducts filters by All, AC, and CCTV accurately', () => {
  assert.equal(filterProducts(PRODUCTS, 'All').length, 6);
  const acItems = filterProducts(PRODUCTS, 'AC');
  assert.equal(acItems.length, 3);
  assert.ok(acItems.every((p) => p.category === 'AC'));

  const cctvItems = filterProducts(PRODUCTS, 'CCTV');
  assert.equal(cctvItems.length, 3);
  assert.ok(cctvItems.every((p) => p.category === 'CCTV'));
});

test('cart operations add, increment, decrement, remove, and summarize totals', () => {
  const ac = PRODUCTS[1]; // ₹42,990
  const cam = PRODUCTS[3]; // ₹2,490

  let cart = addItemToCart([], ac);
  cart = addItemToCart(cart, cam);
  cart = updateItemQuantity(cart, ac.id, 1); // AC qty = 2

  const summary = calculateCartSummary(cart);
  assert.equal(summary.itemCount, 3);
  assert.equal(summary.subtotal, 42990 * 2 + 2490);

  cart = updateItemQuantity(cart, cam.id, -1); // removes cam when qty hits 0
  assert.equal(cart.length, 1);

  cart = removeItemFromCart(cart, ac.id);
  assert.equal(cart.length, 0);
});

test('cart serialization round-trips safely against catalog', () => {
  const original = addItemToCart(addItemToCart([], PRODUCTS[0]), PRODUCTS[4]);
  const serialized = serializeCart(original);
  const restored = deserializeCart(serialized, PRODUCTS);
  assert.equal(restored.length, 2);
  assert.equal(restored[0].product.id, PRODUCTS[0].id);
  assert.equal(restored[1].product.id, PRODUCTS[4].id);
  assert.deepEqual(deserializeCart('not-valid-json', PRODUCTS), []);
});

test('validateCheckoutForm enforces customer name and valid phone while keeping address optional', () => {
  const bad = validateCheckoutForm({ customerName: ' ', phone: '123' });
  assert.ok(bad.customerName);
  assert.ok(bad.phone);

  const ok = validateCheckoutForm({
    customerName: 'Aarav Sharma',
    phone: '+91 98765 43210',
    deliveryArea: '',
  });
  assert.deepEqual(ok, {});
});

test('buildWhatsAppOrderMessage and buildWhatsAppUrl format a clean wa.me/917987705900 link', () => {
  const items = [
    { product: PRODUCTS[1], quantity: 2 },
    { product: PRODUCTS[3], quantity: 1 },
  ];
  const { subtotal } = calculateCartSummary(items);
  const message = buildWhatsAppOrderMessage({
    orderRef: 'CCG-20261117-1234',
    companyName: 'CoolCare & Guard',
    customerName: 'Aarav Sharma',
    phone: '9876543210',
    deliveryArea: 'Indiranagar, Bengaluru',
    items,
    subtotal,
  });

  assert.match(message, /Order Reference: CCG-20261117-1234/);
  assert.match(message, /Breeze 1.5 Ton Inverter Split AC/);
  assert.match(message, /Qty: 2/);
  assert.match(message, /₹85,980/);
  assert.match(message, /Estimated Subtotal: ₹88,470/);

  const url = buildWhatsAppUrl('+91 7987705900', message);
  assert.ok(url.startsWith('https://wa.me/917987705900?text='));
  assert.ok(decodeURIComponent(url).includes('CCG-20261117-1234'));
});
