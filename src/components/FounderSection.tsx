import { UserRound } from 'lucide-react';
import { BUSINESS_CONFIG } from '../config/business';

export function FounderSection() {
  const { founder, companyName } = BUSINESS_CONFIG;
  const hasName = founder.name.trim().length > 0;
  const hasRole = founder.role.trim().length > 0;
  const hasPhoto = founder.photoUrl.trim().length > 0;
  const hasStory = founder.story.trim().length > 0;

  return (
    <section
      id="founder"
      className="scroll-mt-16 py-16 sm:py-20 bg-[linear-gradient(145deg,#081533_0%,#102759_60%,#4D0F21_100%)] text-white border-b border-white/10"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Portrait Slot (Tasteful Placeholder until owner adds photoUrl) */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl bg-[#0F2554]/70 border border-white/15 p-4 card-depth-shadow">
              <div className="aspect-[4/3] sm:aspect-[4/4] w-full overflow-hidden rounded-xl bg-[#061028]/80 flex flex-col items-center justify-center text-center p-6">
                {hasPhoto ? (
                  <img
                    src={founder.photoUrl}
                    alt={hasName ? `${founder.name} portrait` : 'Founder portrait'}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-3 max-w-xs">
                    <div className="w-16 h-16 rounded-2xl bg-[#1D4ED8]/30 border border-[#EF4444]/50 flex items-center justify-center text-[#FCA5A5]">
                      <UserRound className="w-8 h-8" aria-hidden="true" />
                    </div>
                    <p className="text-sm font-semibold text-white">
                      Founder Portrait Placeholder
                    </p>
                    <p className="text-xs text-[#DBEAFE]/80 leading-relaxed">
                      A portrait photo can be added in the business configuration when ready.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Story Slot (Blank replaceable placeholders when not set) */}
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold tracking-[0.06em] text-[#FCA5A5] mb-2">
              Founder &amp; Story
            </p>

            <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold tracking-tight text-white [text-wrap:balance]">
              {hasName ? founder.name : 'Founder Name — Placeholder'}
            </h2>

            <p className="mt-2 text-sm font-medium text-[#93C5FD]">
              {hasRole
                ? founder.role
                : `Founder Role / Title — Placeholder · ${companyName}`}
            </p>

            <div className="mt-6 rounded-2xl bg-[#0B1D44]/80 border border-white/15 p-6 sm:p-7">
              {hasStory ? (
                <p className="text-base leading-relaxed text-[#EFF6FF] whitespace-pre-line">
                  {founder.story}
                </p>
              ) : (
                <div className="space-y-3 text-sm sm:text-base text-[#DBEAFE] leading-relaxed">
                  <p>
                    Founder story placeholder: share how {companyName} began, the localities you serve, and your personal approach to honest AC sizing, neat installation, and dependable CCTV setup.
                  </p>
                  <p className="text-xs text-[#93C5FD]/80">
                    This section updates automatically once the founder name, role, portrait, and story fields are filled in.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
