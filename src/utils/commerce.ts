import type { Product, ProductCategory } from '../data/products';

export type CatalogFilter = 'All' | ProductCategory;

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface CartSummary {
  itemCount: number;
  subtotal: number;
}

export interface CheckoutFormInput {
  customerName: string;
  phone: string;
  deliveryArea?: string;
  notes?: string;
}

export interface CheckoutValidationErrors {
  customerName?: string;
  phone?: string;
}

export interface EnquiryFormInput {
  name: string;
  phone: string;
  topic: string;
  area?: string;
  message: string;
}

export interface EnquiryValidationErrors {
  name?: string;
  phone?: string;
  message?: string;
}

export function formatINR(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(safeAmount);
}

export function filterProducts(products: Product[], filter: CatalogFilter): Product[] {
  if (filter === 'All') {
    return products;
  }
  return products.filter((item) => item.category === filter);
}

export function addItemToCart(items: CartItem[], product: Product): CartItem[] {
  const existing = items.find((entry) => entry.product.id === product.id);
  if (existing) {
    return items.map((entry) =>
      entry.product.id === product.id
        ? { ...entry, quantity: entry.quantity + 1 }
        : entry,
    );
  }
  return [...items, { product, quantity: 1 }];
}

export function updateItemQuantity(
  items: CartItem[],
  productId: string,
  delta: number,
): CartItem[] {
  return items
    .map((entry) =>
      entry.product.id === productId
        ? { ...entry, quantity: entry.quantity + delta }
        : entry,
    )
    .filter((entry) => entry.quantity > 0);
}

export function removeItemFromCart(items: CartItem[], productId: string): CartItem[] {
  return items.filter((entry) => entry.product.id !== productId);
}

export function calculateCartSummary(items: CartItem[]): CartSummary {
  return items.reduce<CartSummary>(
    (acc, entry) => ({
      itemCount: acc.itemCount + entry.quantity,
      subtotal: acc.subtotal + entry.product.startingPrice * entry.quantity,
    }),
    { itemCount: 0, subtotal: 0 },
  );
}

export function generateOrderReference(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const randomSuffix = String(Math.floor(1000 + Math.random() * 9000));
  return `CCG-${year}${month}${day}-${randomSuffix}`;
}

export function sanitizeDigits(input: string): string {
  return input.replace(/\D/g, '');
}

export function validateCheckoutForm(input: CheckoutFormInput): CheckoutValidationErrors {
  const errors: CheckoutValidationErrors = {};
  if (!input.customerName.trim() || input.customerName.trim().length < 2) {
    errors.customerName = 'Please enter your full name.';
  }
  const phoneDigits = sanitizeDigits(input.phone);
  if (phoneDigits.length < 10 || phoneDigits.length > 13) {
    errors.phone = 'Please enter a valid 10-digit mobile number.';
  }
  return errors;
}

export function validateEnquiryForm(input: EnquiryFormInput): EnquiryValidationErrors {
  const errors: EnquiryValidationErrors = {};
  if (!input.name.trim() || input.name.trim().length < 2) {
    errors.name = 'Please enter your name.';
  }
  const phoneDigits = sanitizeDigits(input.phone);
  if (phoneDigits.length < 10 || phoneDigits.length > 13) {
    errors.phone = 'Please enter a valid 10-digit phone number.';
  }
  if (!input.message.trim() || input.message.trim().length < 6) {
    errors.message = 'Please share a brief note about your AC or CCTV requirement.';
  }
  return errors;
}

export function buildWhatsAppOrderMessage(params: {
  orderRef: string;
  companyName: string;
  customerName: string;
  phone: string;
  deliveryArea?: string;
  notes?: string;
  items: CartItem[];
  subtotal: number;
}): string {
  const {
    orderRef,
    companyName,
    customerName,
    phone,
    deliveryArea,
    notes,
    items,
    subtotal,
  } = params;

  const lines: string[] = [
    `Hello ${companyName}, I would like to place an order enquiry.`,
    '',
    `Order Reference: ${orderRef}`,
    `Customer Name: ${customerName.trim()}`,
    `Phone: ${phone.trim()}`,
  ];

  if (deliveryArea && deliveryArea.trim()) {
    lines.push(`Delivery Area / Address: ${deliveryArea.trim()}`);
  }

  lines.push('', 'Items Selected (Sample Starting Prices):');

  items.forEach((entry, index) => {
    const lineTotal = entry.product.startingPrice * entry.quantity;
    lines.push(
      `${index + 1}. ${entry.product.name} — Qty: ${entry.quantity} × ${formatINR(
        entry.product.startingPrice,
      )} = ${formatINR(lineTotal)}`,
    );
  });

  lines.push('', `Estimated Subtotal: ${formatINR(subtotal)}`);

  if (notes && notes.trim()) {
    lines.push(`Additional Note: ${notes.trim()}`);
  }

  lines.push(
    '',
    'Note: Please confirm final model, availability, and installation charges before confirming this order.',
  );

  return lines.join('\n');
}

export function buildWhatsAppEnquiryMessage(params: {
  companyName: string;
  name: string;
  phone: string;
  topic: string;
  area?: string;
  message: string;
}): string {
  const lines = [
    `Hello ${params.companyName}, I have an enquiry.`,
    '',
    `Name: ${params.name.trim()}`,
    `Phone: ${params.phone.trim()}`,
    `Service / Interest: ${params.topic}`,
  ];
  if (params.area && params.area.trim()) {
    lines.push(`Area / Locality: ${params.area.trim()}`);
  }
  lines.push(`Requirement: ${params.message.trim()}`);
  return lines.join('\n');
}

export function buildWhatsAppUrl(whatsappNumber: string, message: string): string {
  const digits = sanitizeDigits(whatsappNumber);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export const CART_STORAGE_KEY = 'coolcare_guard_cart_v1';

export function serializeCart(items: CartItem[]): string {
  return JSON.stringify(
    items.map((entry) => ({
      productId: entry.product.id,
      quantity: entry.quantity,
    })),
  );
}

export function deserializeCart(raw: string | null, catalog: Product[]): CartItem[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const byId = new Map(catalog.map((p) => [p.id, p]));
    const restored: CartItem[] = [];
    for (const row of parsed) {
      if (!row || typeof row.productId !== 'string') continue;
      const product = byId.get(row.productId);
      const qty = typeof row.quantity === 'number' ? Math.floor(row.quantity) : 0;
      if (product && qty > 0) {
        restored.push({ product, quantity: qty });
      }
    }
    return restored;
  } catch {
    return [];
  }
}
