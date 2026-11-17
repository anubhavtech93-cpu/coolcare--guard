import { ArrowRight, CheckCircle2, ShieldCheck, Wind } from 'lucide-react';
import { TiltCard } from './TiltCard';

interface ServicesSectionProps {
  onSelectEnquiryTopic: (topic: string) => void;
}

const SERVICE_PILLARS = [
  {
    index: '01.',
    title: 'Air Conditioning Sales, Installation & Care',
    topic: 'AC Selection & Installation',
    icon: Wind,
    accentColor: 'bg-[#1D4ED8]',
    summary:
      'Guidance on matching room size and sun exposure to the right tonnage and star rating, followed by neat installation and periodic servicing.',
    items: [
      'Room-size tonnage selection & model comparison',
      'New split AC supply & standard wall-mount installation',
      'Copper piping, drain routing & outdoor bracket alignment',
      'Seasonal servicing, filter cleaning & performance checks',
    ],
    ctaLabel: 'Enquire for AC Service',
  },
  {
    index: '02.',
    title: 'CCTV Camera Planning, Setup & Support',
    topic: 'CCTV Planning & Setup',
    icon: ShieldCheck,
    accentColor: 'bg-[#DC2626]',
    summary:
      'Practical coverage planning for homes, offices, and storefronts—choosing indoor Wi-Fi units or multi-camera DVR kits without blind spots.',
    items: [
      'Entryway, gate & indoor blind-spot camera planning',
      'Supply of indoor Wi-Fi cameras, outdoor bullets & DVR kits',
      'Concealed cabling, weather-sealed junctions & DVR mounting',
      'Mobile app viewing setup & recording retention walkthrough',
    ],
    ctaLabel: 'Enquire for CCTV Setup',
  },
];

export function ServicesSection({ onSelectEnquiryTopic }: ServicesSectionProps) {
  return (
    <section
      id="services"
      className="scroll-mt-16 py-16 sm:py-20 bg-[linear-gradient(135deg,#5A0E20_0%,#1B1A4A_52%,#091A3E_100%)] text-white border-b border-white/10"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-semibold tracking-[0.06em] text-[#93C5FD] mb-2">
            End-to-End Support
          </p>
          <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold tracking-tight text-white [text-wrap:balance]">
            Practical planning, clean installation, and ongoing care
          </h2>
          <p className="mt-4 text-base text-[#DBEAFE] leading-relaxed">
            Hardware works best when sized and mounted properly. We assist from initial selection through installation and routine maintenance.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {SERVICE_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <TiltCard
                key={pillar.index}
                maxTiltDeg={3.5}
                className="h-full rounded-2xl bg-[#0B1D44]/90 border border-white/15 p-6 sm:p-8 card-depth-shadow flex flex-col"
              >
                <div className="flex items-center justify-between gap-4 mb-5">
                  <span className="font-[family-name:var(--font-mono)] text-sm font-semibold text-[#FCA5A5]">
                    {pillar.index}
                  </span>
                  <div
                    className={`inline-flex items-center justify-center w-11 h-11 rounded-xl ${pillar.accentColor} text-white shadow`}
                  >
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                </div>

                <h3 className="font-[family-name:var(--font-display)] text-2xl font-bold text-white leading-snug">
                  {pillar.title}
                </h3>

                <p className="mt-3 text-sm sm:text-base text-[#DBEAFE] leading-relaxed">
                  {pillar.summary}
                </p>

                <ul className="mt-6 space-y-3 flex-1">
                  {pillar.items.map((point) => (
                    <li
                      key={point}
                      className="flex items-start gap-2.5 text-sm text-[#EFF6FF]"
                    >
                      <CheckCircle2
                        className="w-4 h-4 text-[#93C5FD] mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-8 pt-5 border-t border-white/12">
                  <a
                    href="#contact"
                    onClick={() => onSelectEnquiryTopic(pillar.topic)}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#FCA5A5] hover:text-white transition-colors"
                  >
                    <span>{pillar.ctaLabel}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </a>
                </div>
              </TiltCard>
            );
          })}
        </div>
      </div>
    </section>
  );
}
