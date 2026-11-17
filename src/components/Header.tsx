import { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { BUSINESS_CONFIG } from '../config/business';

interface HeaderProps {
  cartItemCount: number;
  onOpenCart: () => void;
}

const NAV_ITEMS = [
  { label: 'Home', href: '#home' },
  { label: 'AI Advisor', href: '#ai-advisor' },
  { label: '3D View', href: '#studio-3d' },
  { label: 'Shop', href: '#shop' },
  { label: 'Services', href: '#services' },
  { label: 'Founder & Story', href: '#founder' },
  { label: 'Contact Me', href: '#contact' },
];

export function Header({ cartItemCount, onOpenCart }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = () => {
    setMobileMenuOpen(false);
  };

  return (
    <>
      <div className="bg-[#B91C1C] text-white text-xs leading-tight py-2 px-4 text-center border-b border-white/15">
        <p className="max-w-6xl mx-auto font-medium tracking-[0.01em] text-white/95">
          {BUSINESS_CONFIG.announcementText}
        </p>
      </div>

      <header className="sticky top-0 z-40 bg-[#071533]/95 backdrop-blur-md border-b border-[#EF4444]/35">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 sm:gap-6">
          {/* Zone 1: Single text element wordmark */}
          <a
            href="#home"
            className="font-[family-name:var(--font-display)] text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 hover:text-[#93C5FD] transition-colors"
          >
            {BUSINESS_CONFIG.companyName}
          </a>

          {/* Zone 2: Single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-4 xl:gap-6 text-sm font-medium text-[#DBEAFE]"
          >
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="relative py-1 whitespace-nowrap shrink-0 hover:text-white transition-colors after:absolute after:left-0 after:bottom-0 after:h-[2px] after:w-0 after:bg-[#EF4444] hover:after:w-full after:transition-all after:duration-200"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Zone 3: Popping Cart button + mobile menu button */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Open shopping cart, ${cartItemCount} ${
                cartItemCount === 1 ? 'item' : 'items'
              }`}
              className="animate-cart-pop inline-flex items-center gap-2.5 px-4 py-2.5 rounded-lg bg-[linear-gradient(135deg,#DC2626_0%,#B91C1C_100%)] text-white text-sm font-semibold hover:bg-[#EF4444] border border-white/20 active:scale-[0.99] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-white" aria-hidden="true" />
              <span>Cart</span>
              <span
                data-testid="header-cart-count"
                className="font-[family-name:var(--font-mono)] tabular-nums inline-flex items-center justify-center min-w-[1.5rem] h-6 px-1.5 rounded bg-[#1D4ED8] text-white text-xs font-bold"
              >
                {cartItemCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-menu"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-white/20 text-white bg-[#0F2554] hover:bg-[#1D4ED8] transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile drawer menu */}
        {mobileMenuOpen && (
          <nav
            id="mobile-nav-menu"
            aria-label="Mobile navigation"
            className="lg:hidden border-t border-[#EF4444]/30 bg-[#071533] px-4 py-4 space-y-1"
          >
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={handleNavClick}
                className="block px-3 py-3 rounded-lg text-base font-medium text-[#DBEAFE] hover:bg-[#0F2554] hover:text-white transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>
        )}
      </header>
    </>
  );
}
