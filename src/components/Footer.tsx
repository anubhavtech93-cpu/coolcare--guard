import { BUSINESS_CONFIG } from '../config/business';

export function Footer() {
  return (
    <footer className="bg-[#040B1D] text-white py-12 border-t border-[#EF4444]/40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-8 pb-8 border-b border-white/12">
          <div className="max-w-sm">
            <p className="font-[family-name:var(--font-display)] text-xl font-bold tracking-tight text-white">
              {BUSINESS_CONFIG.companyName}
            </p>
            <p className="mt-2 text-sm text-[#DBEAFE] leading-relaxed">
              {BUSINESS_CONFIG.tagline}
            </p>
            <p className="mt-3 text-xs text-[#93C5FD]/75 leading-relaxed">
              Sample starting prices only. Final model, stock availability, and installation charges are confirmed on WhatsApp before order placement.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-8 text-sm">
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-[#FCA5A5]">Navigate</p>
              <ul className="space-y-2 text-[#DBEAFE]">
                <li>
                  <a href="#home" className="hover:text-white transition-colors">
                    Home
                  </a>
                </li>
                <li>
                  <a href="#ai-advisor" className="hover:text-white transition-colors">
                    AI Advisor
                  </a>
                </li>
                <li>
                  <a href="#studio-3d" className="hover:text-white transition-colors">
                    3D View
                  </a>
                </li>
                <li>
                  <a href="#shop" className="hover:text-white transition-colors">
                    Shop
                  </a>
                </li>
                <li>
                  <a href="#services" className="hover:text-white transition-colors">
                    Services
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-[#FCA5A5]">About</p>
              <ul className="space-y-2 text-[#DBEAFE]">
                <li>
                  <a href="#founder" className="hover:text-white transition-colors">
                    Founder &amp; Story
                  </a>
                </li>
                <li>
                  <a href="#contact" className="hover:text-white transition-colors">
                    Contact Me
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5 col-span-2 sm:col-span-1">
              <p className="text-xs font-semibold text-[#FCA5A5]">Direct Desk</p>
              <ul className="space-y-2 text-[#DBEAFE]">
                <li>
                  <a
                    href={`tel:${BUSINESS_CONFIG.phoneDisplay.replace(/\s+/g, '')}`}
                    className="font-[family-name:var(--font-mono)] tabular-nums hover:text-white transition-colors"
                  >
                    {BUSINESS_CONFIG.phoneDisplay}
                  </a>
                </li>
                <li>
                  <a
                    href={`https://wa.me/${BUSINESS_CONFIG.whatsappNumber}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#FCA5A5] transition-colors"
                  >
                    WhatsApp Order Desk
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#93C5FD]/75">
          <p>
            © {new Date().getFullYear()} {BUSINESS_CONFIG.companyName}. All rights reserved.
          </p>
          <p>No online payments processed · Enquiries confirmed via WhatsApp</p>
        </div>
      </div>
    </footer>
  );
}
