import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { BUSINESS_CONFIG } from '../config/business';
import {
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  calculateCartSummary,
  formatINR,
  generateOrderReference,
  validateCheckoutForm,
  type CartItem,
  type CheckoutValidationErrors,
} from '../utils/commerce';
import { ProductImage } from './ProductImage';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQuantity: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
}

export function CartDrawer({
  isOpen,
  items,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
}: CartDrawerProps) {
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [deliveryArea, setDeliveryArea] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<CheckoutValidationErrors>({});
  const [checkoutOrder, setCheckoutOrder] = useState<{
    orderRef: string;
    message: string;
    whatsappUrl: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const checkoutReadyRef = useRef<HTMLDivElement>(null);

  const summary = calculateCartSummary(items);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    setCheckoutOrder(null);
  }, [items]);

  useEffect(() => {
    if (checkoutOrder && checkoutReadyRef.current) {
      checkoutReadyRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [checkoutOrder]);

  if (!isOpen) {
    return null;
  }

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;

    const validation = validateCheckoutForm({
      customerName,
      phone,
      deliveryArea,
      notes,
    });
    setErrors(validation);
    if (Object.keys(validation).length > 0) {
      return;
    }

    const orderRef = generateOrderReference();
    const message = buildWhatsAppOrderMessage({
      orderRef,
      companyName: BUSINESS_CONFIG.companyName,
      customerName,
      phone,
      deliveryArea,
      notes,
      items,
      subtotal: summary.subtotal,
    });
    const whatsappUrl = buildWhatsAppUrl(BUSINESS_CONFIG.whatsappNumber, message);
    setCheckoutOrder({ orderRef, message, whatsappUrl });
  };

  const handleCopyMessage = async () => {
    if (!checkoutOrder) return;
    try {
      await navigator.clipboard.writeText(checkoutOrder.message);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className="fixed inset-0 bg-[#040B1D]/70 backdrop-blur-[2px]"
      />

      {/* Drawer Panel */}
      <div className="relative z-10 w-full max-w-lg bg-[#F8FAFC] text-[#0F172A] h-full flex flex-col border-l border-[#1D4ED8]/20 shadow-2xl">
        {/* Drawer Header */}
        <div className="px-6 py-5 border-b border-white/15 flex items-center justify-between gap-4 bg-[linear-gradient(135deg,#071533_0%,#1D4ED8_55%,#B91C1C_100%)] text-white">
          <div className="flex items-center gap-3">
            <ShoppingBag className="w-5 h-5 text-white" aria-hidden="true" />
            <div>
              <h2
                id="cart-drawer-title"
                className="font-[family-name:var(--font-display)] text-lg font-bold text-white"
              >
                Your Cart
              </h2>
              <p className="text-xs text-[#DBEAFE]">
                <span className="font-[family-name:var(--font-mono)] tabular-nums">
                  {summary.itemCount}
                </span>{' '}
                {summary.itemCount === 1 ? 'item' : 'items'} selected
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart drawer"
            className="w-10 h-10 rounded-lg border border-white/20 bg-[#071533]/80 text-white flex items-center justify-center hover:bg-[#DC2626] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 pb-8 space-y-6">
          {items.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-[#EFF6FF] border border-[#1D4ED8]/20 flex items-center justify-center text-[#1D4ED8]">
                <ShoppingBag className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="font-[family-name:var(--font-display)] text-xl font-semibold text-[#0F172A]">
                Your cart is empty
              </h3>
              <p className="text-sm text-[#475569] max-w-xs mx-auto">
                Add split inverter ACs or CCTV cameras from the catalog to build your WhatsApp order enquiry.
              </p>
              <a
                href="#shop"
                onClick={onClose}
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#DC2626] text-white text-sm font-semibold hover:bg-[#B91C1C] transition-colors"
              >
                Browse Products
              </a>
            </div>
          ) : (
            <>
              {/* Item List */}
              <ul className="space-y-4" aria-label="Cart items">
                {items.map((entry) => {
                  const lineTotal = entry.product.startingPrice * entry.quantity;
                  return (
                    <li
                      key={entry.product.id}
                      className="rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] p-4 flex gap-4 shadow-sm"
                    >
                      <div className="w-20 h-16 rounded-lg overflow-hidden bg-[#E2E8F0] shrink-0">
                        <ProductImage
                          src={entry.product.image}
                          alt={entry.product.imageAlt}
                          category={entry.product.category}
                          title={entry.product.name}
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-semibold text-[#0F172A] leading-snug">
                            {entry.product.name}
                          </h3>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(entry.product.id)}
                            aria-label={`Remove ${entry.product.name} from cart`}
                            className="p-1.5 rounded-md text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>

                        <p className="text-xs text-[#475569] mt-0.5">
                          Starting price:{' '}
                          <span className="font-[family-name:var(--font-mono)] tabular-nums">
                            {formatINR(entry.product.startingPrice)}
                          </span>
                        </p>

                        <div className="mt-3 flex items-center justify-between gap-3">
                          <div className="inline-flex items-center rounded-lg border border-[#CBD5E1] bg-[#F8FAFC]">
                            <button
                              type="button"
                              onClick={() => onUpdateQuantity(entry.product.id, -1)}
                              aria-label={`Decrease quantity of ${entry.product.name}`}
                              className="w-8 h-8 flex items-center justify-center text-[#0F172A] hover:bg-[#E2E8F0] rounded-l-lg transition-colors cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <span
                              data-testid={`cart-qty-${entry.product.id}`}
                              className="font-[family-name:var(--font-mono)] tabular-nums px-3 text-xs font-semibold text-[#0F172A]"
                            >
                              {entry.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQuantity(entry.product.id, 1)}
                              aria-label={`Increase quantity of ${entry.product.name}`}
                              className="w-8 h-8 flex items-center justify-center text-[#0F172A] hover:bg-[#E2E8F0] rounded-r-lg transition-colors cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>

                          <p className="font-[family-name:var(--font-mono)] tabular-nums text-sm font-bold text-[#1D4ED8]">
                            {formatINR(lineTotal)}
                          </p>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {/* Estimated Summary */}
              <div className="rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] p-4 space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#1E3A8A] font-medium">Estimated Subtotal</span>
                  <span
                    data-testid="cart-subtotal"
                    className="font-[family-name:var(--font-mono)] tabular-nums text-lg font-bold text-[#0F172A]"
                  >
                    {formatINR(summary.subtotal)}
                  </span>
                </div>
                <p className="text-xs text-[#334155] leading-relaxed">
                  Based on sample starting prices. Final model, stock availability, and installation charges will be confirmed on WhatsApp before your order is placed.
                </p>
                <button
                  type="button"
                  onClick={onClearCart}
                  className="text-xs font-semibold text-[#DC2626] hover:underline pt-1 cursor-pointer"
                >
                  Clear all items
                </button>
              </div>

              {/* Checkout Form or Prepared WhatsApp Order */}
              {!checkoutOrder ? (
                <form
                  onSubmit={handleCheckoutSubmit}
                  noValidate
                  className="rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] p-5 space-y-4 shadow-sm"
                >
                  <div>
                    <h3 className="font-[family-name:var(--font-display)] text-base font-bold text-[#0F172A]">
                      WhatsApp Order Details
                    </h3>
                    <p className="text-xs text-[#475569] mt-1">
                      WhatsApp will open with your order summary ready. You will need to tap <strong>Send</strong> in WhatsApp to place the order—no automatic messages or online payments occur here.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-name"
                      className="block text-xs font-semibold text-[#0F172A] mb-1"
                    >
                      Customer Name <span className="text-[#DC2626]">*</span>
                    </label>
                    <input
                      id="checkout-name"
                      name="customerName"
                      type="text"
                      value={customerName}
                      onChange={(e) => {
                        setCustomerName(e.target.value);
                        if (errors.customerName) {
                          setErrors((prev) => ({ ...prev, customerName: undefined }));
                        }
                      }}
                      placeholder="Your full name"
                      aria-invalid={Boolean(errors.customerName)}
                      className="w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0F172A]"
                    />
                    {errors.customerName && (
                      <p className="mt-1 text-xs font-medium text-[#DC2626]" role="alert">
                        {errors.customerName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-phone"
                      className="block text-xs font-semibold text-[#0F172A] mb-1"
                    >
                      Phone Number <span className="text-[#DC2626]">*</span>
                    </label>
                    <input
                      id="checkout-phone"
                      name="phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (errors.phone) {
                          setErrors((prev) => ({ ...prev, phone: undefined }));
                        }
                      }}
                      placeholder="10-digit mobile number"
                      aria-invalid={Boolean(errors.phone)}
                      className="w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0F172A]"
                    />
                    {errors.phone && (
                      <p className="mt-1 text-xs font-medium text-[#DC2626]" role="alert">
                        {errors.phone}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-area"
                      className="block text-xs font-semibold text-[#0F172A] mb-1"
                    >
                      Delivery Area / Address (Optional)
                    </label>
                    <input
                      id="checkout-area"
                      name="deliveryArea"
                      type="text"
                      value={deliveryArea}
                      onChange={(e) => setDeliveryArea(e.target.value)}
                      placeholder="Locality, landmark, or address"
                      className="w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0F172A]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-notes"
                      className="block text-xs font-semibold text-[#0F172A] mb-1"
                    >
                      Installation / Preference Note (Optional)
                    </label>
                    <input
                      id="checkout-notes"
                      name="notes"
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="e.g. Need site visit before installation"
                      className="w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0F172A]"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 px-4 rounded-xl bg-[linear-gradient(135deg,#DC2626_0%,#1D4ED8_100%)] text-white text-sm font-semibold hover:brightness-110 transition-all cursor-pointer"
                  >
                    Prepare WhatsApp Order
                  </button>
                </form>
              ) : (
                <div
                  ref={checkoutReadyRef}
                  data-testid="whatsapp-checkout-ready"
                  className="rounded-xl bg-[#071533] text-white border border-[#1D4ED8]/40 p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-[#93C5FD]">
                        Order Message Ready
                      </p>
                      <h3 className="font-[family-name:var(--font-display)] text-lg font-bold mt-0.5">
                        Ref: {checkoutOrder.orderRef}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCheckoutOrder(null)}
                      className="text-xs text-[#DBEAFE] hover:text-[#FCA5A5] underline cursor-pointer"
                    >
                      Edit details
                    </button>
                  </div>

                  <p className="text-xs text-[#DBEAFE] leading-relaxed">
                    Tap the button below to open WhatsApp ({BUSINESS_CONFIG.phoneDisplay}) with your order pre-filled. Please tap <strong>Send</strong> inside WhatsApp to place your order.
                  </p>

                  <pre className="max-h-48 overflow-y-auto whitespace-pre-wrap font-[family-name:var(--font-mono)] text-[11px] leading-relaxed bg-[#040B1D] text-[#EFF6FF] rounded-lg p-3 border border-white/15">
                    {checkoutOrder.message}
                  </pre>

                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <a
                      data-testid="whatsapp-send-link"
                      href={checkoutOrder.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#DC2626] text-white text-sm font-bold hover:bg-[#EF4444] transition-colors"
                    >
                      <span>Open WhatsApp &amp; Send</span>
                      <ExternalLink className="w-4 h-4" aria-hidden="true" />
                    </a>

                    <button
                      type="button"
                      onClick={handleCopyMessage}
                      className="inline-flex items-center justify-center gap-1.5 py-3 px-4 rounded-xl bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-[#2563EB] transition-colors cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="w-4 h-4" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" aria-hidden="true" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
