import { ArrowRight, Box, Check, Shield, Sparkles, Wind } from 'lucide-react';
import { HERO_TABS, type ProductCategory } from '../data/products';
import { TiltCard } from './TiltCard';
import { ProductImage } from './ProductImage';

interface HeroSectionProps {
  activeTab: ProductCategory;
  onSelectTab: (tab: ProductCategory) => void;
  onBrowseCategory: (category: ProductCategory) => void;
}

export function HeroSection({
  activeTab,
  onSelectTab,
  onBrowseCategory,
}: HeroSectionProps) {
  const current = HERO_TABS[activeTab];

  return (
    <section
      id="home"
      className="scroll-mt-16 relative overflow-hidden border-b border-white/15 bg-[linear-gradient(135deg,#071533_0%,#123273_48%,#7A1226_100%)] text-white"
    >
      {/* 3D Perspective Architectural Depth Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(147, 197, 253, 0.25) 1px, transparent 1px), linear-gradient(to bottom, rgba(248, 113, 113, 0.25) 1px, transparent 1px)',
          backgroundSize: '52px 52px',
          transform: 'perspective(900px) rotateX(45deg) scale(1.35) translateY(-10%)',
          transformOrigin: 'center top',
        }}
      />

      {/* Ambient Blue & Red depth glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 w-[28rem] h-[28rem] rounded-full opacity-50 blur-3xl"
        style={{
          background: 'radial-gradient(circle, rgba(37, 99, 235, 0.55), transparent 70%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-0 w-[30rem] h-[30rem] rounded-full opacity-55 blur-3xl"
        style={{
          background: 'radial-gradient(circle, rgba(220, 38, 38, 0.52), transparent 72%)',
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
        {/* Interactive Domain Tabs */}
        <div
          role="tablist"
          aria-label="Solution focus"
          className="inline-flex items-center p-1.5 rounded-xl bg-[#071430]/85 border border-white/15 mb-8"
        >
          <button
            type="button"
            role="tab"
            id="hero-tab-ac"
            aria-selected={activeTab === 'AC'}
            aria-controls="hero-tabpanel"
            onClick={() => onSelectTab('AC')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'AC'
                ? 'bg-[#DC2626] text-white shadow-sm'
                : 'text-[#DBEAFE] hover:text-white'
            }`}
          >
            <Wind className="w-4 h-4" aria-hidden="true" />
            <span>Air Conditioning</span>
          </button>

          <button
            type="button"
            role="tab"
            id="hero-tab-cctv"
            aria-selected={activeTab === 'CCTV'}
            aria-controls="hero-tabpanel"
            onClick={() => onSelectTab('CCTV')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'CCTV'
                ? 'bg-[#2563EB] text-white shadow-sm'
                : 'text-[#DBEAFE] hover:text-white'
            }`}
          >
            <Shield className="w-4 h-4" aria-hidden="true" />
            <span>CCTV Security</span>
          </button>
        </div>

        <div
          id="hero-tabpanel"
          role="tabpanel"
          aria-labelledby={activeTab === 'AC' ? 'hero-tab-ac' : 'hero-tab-cctv'}
          className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch"
        >
          {/* Left Copy Column */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-semibold tracking-[0.06em] text-[#FCA5A5] mb-3">
              {current.kicker}
            </p>

            <h1 className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl lg:text-[3.35rem] font-bold tracking-tight leading-[1.08] text-white [text-wrap:balance]">
              {current.heading}
            </h1>

            <p className="mt-5 text-base sm:text-lg leading-relaxed text-[#DBEAFE] max-w-xl">
              {current.description}
            </p>

            <ul className="mt-6 space-y-2.5 text-sm text-[#EFF6FF]">
              {current.highlights.map((item) => (
                <li key={item} className="flex items-center gap-2.5">
                  <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-[#DC2626] text-white shrink-0">
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-wrap items-center gap-3 sm:gap-4">
              <button
                type="button"
                onClick={() => onBrowseCategory(activeTab)}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#DC2626] text-white text-sm font-semibold hover:bg-[#EF4444] transition-all shadow-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{current.primaryCta}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <a
                href="#ai-advisor"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-[#1D4ED8] border border-white/25 text-white text-sm font-semibold hover:bg-[#2563EB] transition-colors whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>Ask AI Advisor</span>
              </a>

              <a
                href="#studio-3d"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-[#071533]/80 border border-white/25 text-white text-sm font-semibold hover:bg-[#0F2554] transition-colors whitespace-nowrap shrink-0"
              >
                <Box className="w-4 h-4" aria-hidden="true" />
                <span>Inspect in 3D</span>
              </a>
            </div>
          </div>

          {/* Right 3D Perspective Visual Column */}
          <div className="lg:col-span-6 flex items-center">
            <TiltCard
              maxTiltDeg={5.5}
              className="w-full rounded-2xl bg-[linear-gradient(145deg,rgba(29,78,216,0.38),rgba(220,38,38,0.34))] p-3 border border-white/25 card-depth-shadow animate-float-3d"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#09193D]">
                <ProductImage
                  src={current.image}
                  alt={current.imageAlt}
                  category={activeTab}
                  title={current.label}
                  className="transition-transform duration-500 ease-out hover:scale-[1.03]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#071533]/90 via-[#071533]/40 to-transparent"
                />
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-4 text-white">
                  <div>
                    <p className="text-xs font-semibold text-[#FCA5A5]">
                      {activeTab === 'AC'
                        ? 'Split Inverter Range'
                        : 'Surveillance Systems'}
                    </p>
                    <p className="text-sm sm:text-base font-semibold text-white">
                      {activeTab === 'AC'
                        ? '1.0 Ton to 1.5 Ton 5-Star Models'
                        : 'Indoor Wi-Fi, Bullet & 4-Cam DVR Kits'}
                    </p>
                  </div>
                  <span className="font-[family-name:var(--font-mono)] tabular-nums text-xs sm:text-sm font-bold px-3 py-1.5 rounded-lg bg-[#DC2626] text-white shrink-0 shadow">
                    {activeTab === 'AC' ? 'From ₹34,990' : 'From ₹2,490'}
                  </span>
                </div>
              </div>
            </TiltCard>
          </div>
        </div>
      </div>
    </section>
  );
}
