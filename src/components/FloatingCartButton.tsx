import { ArrowRight, ShoppingBag } from 'lucide-react';
import { formatINR } from '../utils/commerce';

interface FloatingCartButtonProps {
  itemCount: number;
  subtotal: number;
  isCartOpen: boolean;
  onOpenCart: () => void;
}

export function FloatingCartButton({
  itemCount,
  subtotal,
  isCartOpen,
  onOpenCart,
}: FloatingCartButtonProps) {
  if (isCartOpen) {
    return null;
  }

  return (
    <div className="fixed bottom-5 right-5 z-40">
      <button
        type="button"
        data-testid="floating-cart-button"
        onClick={onOpenCart}
        aria-label={`Open cart drawer, ${itemCount} ${
          itemCount === 1 ? 'item' : 'items'
        }`}
        className="animate-cart-pop inline-flex items-center gap-3 px-4 sm:px-5 py-3 rounded-xl bg-[linear-gradient(135deg,#DC2626_0%,#B91C1C_52%,#1D4ED8_100%)] text-white border border-white/25 shadow-2xl hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer"
      >
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white/15 shrink-0">
          <ShoppingBag className="w-4 h-4 text-white" aria-hidden="true" />
        </span>

        <span className="text-left leading-tight">
          <span className="block text-xs font-semibold text-white/90">
            {itemCount > 0 ? `${itemCount} in Cart` : 'Quick Cart'}
          </span>
          <span className="block font-[family-name:var(--font-mono)] tabular-nums text-sm font-bold text-white">
            {itemCount > 0 ? formatINR(subtotal) : 'Order Now'}
          </span>
        </span>

        <ArrowRight className="w-4 h-4 text-white/90 shrink-0" aria-hidden="true" />
      </button>
    </div>
  );
}
