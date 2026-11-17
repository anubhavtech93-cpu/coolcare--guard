import { useState } from 'react';
import { Check, Info, Plus } from 'lucide-react';
import { CATALOG_PRICING_NOTE, PRODUCTS, type Product } from '../data/products';
import {
  filterProducts,
  formatINR,
  type CatalogFilter,
} from '../utils/commerce';
import { TiltCard } from './TiltCard';
import { ProductImage } from './ProductImage';

interface ShopSectionProps {
  activeFilter: CatalogFilter;
  onChangeFilter: (filter: CatalogFilter) => void;
  onAddToCart: (product: Product) => void;
}

const FILTERS: { value: CatalogFilter; label: string }[] = [
  { value: 'All', label: 'All' },
  { value: 'AC', label: 'AC' },
  { value: 'CCTV', label: 'CCTV' },
];

export function ShopSection({
  activeFilter,
  onChangeFilter,
  onAddToCart,
}: ShopSectionProps) {
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);
  const visibleProducts = filterProducts(PRODUCTS, activeFilter);

  const handleAdd = (product: Product) => {
    onAddToCart(product);
    setRecentlyAddedId(product.id);
    window.setTimeout(() => {
      setRecentlyAddedId((current) => (current === product.id ? null : current));
    }, 1200);
  };

  return (
    <section
      id="shop"
      className="scroll-mt-16 py-16 sm:py-20 bg-[linear-gradient(160deg,#0A1D45_0%,#132B63_55%,#4B0F23_100%)] text-white border-b border-white/10"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div>
            <p className="text-xs font-semibold tracking-[0.06em] text-[#FCA5A5] mb-2">
              Sample Product Catalog
            </p>
            <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold tracking-tight text-white [text-wrap:balance]">
              Air conditioners &amp; CCTV hardware
            </h2>
          </div>

          {/* Category Filter Segmented Controls */}
          <div
            role="group"
            aria-label="Filter products by category"
            className="inline-flex items-center p-1 rounded-xl bg-[#071430] border border-white/15 self-start md:self-auto"
          >
            {FILTERS.map((filter) => {
              const count = filterProducts(PRODUCTS, filter.value).length;
              const isActive = activeFilter === filter.value;
              return (
                <button
                  key={filter.value}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => onChangeFilter(filter.value)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#DC2626] text-white shadow-sm'
                      : 'text-[#DBEAFE] hover:text-white'
                  }`}
                >
                  <span>{filter.label}</span>
                  <span
                    className={`font-[family-name:var(--font-mono)] tabular-nums text-xs ${
                      isActive ? 'text-white' : 'text-[#93C5FD]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Sample Pricing & Order Confirmation Notice */}
        <div className="flex items-start gap-3 rounded-xl bg-[#071430]/80 border border-white/15 px-4 py-3.5 mb-10 text-sm text-[#DBEAFE]">
          <Info className="w-4 h-4 text-[#F87171] mt-0.5 shrink-0" aria-hidden="true" />
          <p className="leading-relaxed">{CATALOG_PRICING_NOTE}</p>
        </div>

        {/* 3-Column Product Grid with 3D Tilt Cards */}
        <div
          data-testid="product-grid"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7"
        >
          {visibleProducts.map((product) => {
            const isAdded = recentlyAddedId === product.id;
            return (
              <TiltCard
                key={product.id}
                maxTiltDeg={4.5}
                className="h-full rounded-2xl bg-[#FFFFFF] border border-[#1D4ED8]/25 card-depth-shadow hover:card-depth-shadow-hover transition-shadow duration-200 flex flex-col overflow-hidden"
              >
                <div className="p-3 pb-0">
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#E2E8F0]">
                    <ProductImage
                      src={product.image}
                      alt={product.imageAlt}
                      category={product.category}
                      title={product.name}
                      className="transition-transform duration-300 ease-out hover:scale-[1.05]"
                    />
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  {/* Unboxed clean metadata */}
                  <div className="flex items-center gap-2 text-xs font-medium text-[#475569] mb-2">
                    <span
                      className={`font-bold ${
                        product.category === 'AC' ? 'text-[#1D4ED8]' : 'text-[#DC2626]'
                      }`}
                    >
                      {product.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{product.specLabel}</span>
                  </div>

                  <h3 className="font-[family-name:var(--font-display)] text-lg font-semibold text-[#0F172A] leading-snug">
                    {product.name}
                  </h3>

                  <p className="mt-2 text-sm text-[#475569] leading-relaxed flex-1">
                    {product.description}
                  </p>

                  <div className="mt-5 pt-4 border-t border-[#0F172A]/10 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-[11px] font-medium text-[#475569]">
                        Sample starting price
                      </p>
                      <p className="font-[family-name:var(--font-mono)] tabular-nums text-lg font-bold text-[#0F172A]">
                        {formatINR(product.startingPrice)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAdd(product)}
                      aria-label={`Add ${product.name} to cart`}
                      className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                        isAdded
                          ? 'bg-[#1D4ED8] text-white scale-[1.03]'
                          : 'bg-[#DC2626] text-white hover:bg-[#B91C1C]'
                      }`}
                    >
                      {isAdded ? (
                        <>
                          <Check className="w-4 h-4" aria-hidden="true" />
                          <span>Added</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-4 h-4" aria-hidden="true" />
                          <span>Add to Cart</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </TiltCard>
            );
          })}
        </div>
      </div>
    </section>
  );
}
