import React, { useEffect, useState } from 'react';
import { Clock, ExternalLink, MapPin, MessageSquare, Phone } from 'lucide-react';
import { BUSINESS_CONFIG } from '../config/business';
import {
  buildWhatsAppEnquiryMessage,
  buildWhatsAppUrl,
  validateEnquiryForm,
  type EnquiryValidationErrors,
} from '../utils/commerce';

interface ContactSectionProps {
  preselectedTopic?: string;
}

const ENQUIRY_TOPICS = [
  'AC Selection & Installation',
  'AC Servicing & Maintenance',
  'CCTV Planning & Setup',
  'Both AC & CCTV',
  'General Product Enquiry',
];

export function ContactSection({ preselectedTopic }: ContactSectionProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [topic, setTopic] = useState(ENQUIRY_TOPICS[0]);
  const [area, setArea] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<EnquiryValidationErrors>({});
  const [preparedUrl, setPreparedUrl] = useState<string | null>(null);
  const [preparedMessage, setPreparedMessage] = useState<string>('');

  useEffect(() => {
    if (preselectedTopic && ENQUIRY_TOPICS.includes(preselectedTopic)) {
      setTopic(preselectedTopic);
    }
  }, [preselectedTopic]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateEnquiryForm({ name, phone, topic, area, message });
    setErrors(validation);
    if (Object.keys(validation).length > 0) {
      return;
    }

    const formatted = buildWhatsAppEnquiryMessage({
      companyName: BUSINESS_CONFIG.companyName,
      name,
      phone,
      topic,
      area,
      message,
    });
    const url = buildWhatsAppUrl(BUSINESS_CONFIG.whatsappNumber, formatted);
    setPreparedMessage(formatted);
    setPreparedUrl(url);
  };

  const serviceAreaText = BUSINESS_CONFIG.serviceArea.trim()
    ? BUSINESS_CONFIG.serviceArea
    : 'Service city / localities placeholder — confirm coverage on enquiry';

  return (
    <section
      id="contact"
      className="scroll-mt-16 py-16 sm:py-20 bg-[linear-gradient(150deg,#0A1D45_0%,#1A275A_55%,#5F1023_100%)] text-white border-b border-white/10"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Business Contact Information */}
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold tracking-[0.06em] text-[#FCA5A5] mb-2">
              Contact Me
            </p>
            <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold tracking-tight text-white [text-wrap:balance]">
              Ask about sizing, site setup, or availability
            </h2>
            <p className="mt-4 text-base text-[#DBEAFE] leading-relaxed">
              Share your room dimensions, number of entry points, or preferred unit. Enquiries go directly to our WhatsApp desk for confirmation.
            </p>

            <div className="mt-8 rounded-2xl bg-[#071430]/85 border border-white/15 p-6 space-y-5">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#DC2626] text-white flex items-center justify-center shrink-0">
                  <Phone className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-medium text-[#93C5FD]">Phone &amp; WhatsApp</p>
                  <a
                    href={`tel:${BUSINESS_CONFIG.phoneDisplay.replace(/\s+/g, '')}`}
                    className="font-[family-name:var(--font-mono)] tabular-nums text-base font-semibold text-white hover:text-[#FCA5A5] transition-colors"
                  >
                    {BUSINESS_CONFIG.phoneDisplay}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#1D4ED8] text-white flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-medium text-[#93C5FD]">Service Area</p>
                  <p className="text-sm font-medium text-white leading-snug">
                    {serviceAreaText}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#DC2626] text-white flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-medium text-[#93C5FD]">Enquiry Hours</p>
                  <p className="text-sm font-medium text-white">
                    {BUSINESS_CONFIG.businessHours}
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-white/12">
                <a
                  href={`https://wa.me/${BUSINESS_CONFIG.whatsappNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 w-full px-4 py-3 rounded-xl bg-[#DC2626] text-white text-sm font-semibold hover:bg-[#EF4444] transition-colors"
                >
                  <MessageSquare className="w-4 h-4" aria-hidden="true" />
                  <span>Chat Directly on WhatsApp</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-80" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          {/* Enquiry Form */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl bg-[#FFFFFF] text-[#0F172A] border border-white/20 p-6 sm:p-8 card-depth-shadow">
              <h3 className="font-[family-name:var(--font-display)] text-xl font-bold text-[#0F172A] mb-1">
                Quick Enquiry Builder
              </h3>
              <p className="text-sm text-[#475569] mb-6">
                Fill out your requirement below to prepare a formatted WhatsApp message.
              </p>

              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="enquiry-name"
                      className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                    >
                      Your Name <span className="text-[#DC2626]">*</span>
                    </label>
                    <input
                      id="enquiry-name"
                      name="name"
                      type="text"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                      }}
                      placeholder="e.g. Rohan Verma"
                      aria-invalid={Boolean(errors.name)}
                      className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#0F172A] placeholder:text-[#64748B]"
                    />
                    {errors.name && (
                      <p className="mt-1.5 text-xs font-medium text-[#DC2626]" role="alert">
                        {errors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="enquiry-phone"
                      className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                    >
                      Phone Number <span className="text-[#DC2626]">*</span>
                    </label>
                    <input
                      id="enquiry-phone"
                      name="phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                      }}
                      placeholder="10-digit mobile number"
                      aria-invalid={Boolean(errors.phone)}
                      className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#0F172A] placeholder:text-[#64748B]"
                    />
                    {errors.phone && (
                      <p className="mt-1.5 text-xs font-medium text-[#DC2626]" role="alert">
                        {errors.phone}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="enquiry-topic"
                      className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                    >
                      Enquiry Topic
                    </label>
                    <select
                      id="enquiry-topic"
                      name="topic"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#0F172A]"
                    >
                      {ENQUIRY_TOPICS.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="enquiry-area"
                      className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                    >
                      Locality / Area (Optional)
                    </label>
                    <input
                      id="enquiry-area"
                      name="area"
                      type="text"
                      value={area}
                      onChange={(e) => setArea(e.target.value)}
                      placeholder="Neighbourhood or landmark"
                      className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#0F172A] placeholder:text-[#64748B]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="enquiry-message"
                    className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                  >
                    Requirement Details <span className="text-[#DC2626]">*</span>
                  </label>
                  <textarea
                    id="enquiry-message"
                    name="message"
                    rows={3}
                    value={message}
                    onChange={(e) => {
                      setMessage(e.target.value);
                      if (errors.message) setErrors((prev) => ({ ...prev, message: undefined }));
                    }}
                    placeholder="e.g. Looking for a 1.5 Ton AC for a 160 sq ft bedroom, or 4-camera CCTV setup for a shop entrance."
                    aria-invalid={Boolean(errors.message)}
                    className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#0F172A] placeholder:text-[#64748B]"
                  />
                  {errors.message && (
                    <p className="mt-1.5 text-xs font-medium text-[#DC2626]" role="alert">
                      {errors.message}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] transition-colors cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4" aria-hidden="true" />
                  <span>Prepare WhatsApp Enquiry</span>
                </button>
              </form>

              {preparedUrl && (
                <div
                  data-testid="enquiry-whatsapp-ready"
                  className="mt-6 rounded-xl bg-[#0B1D44] text-white border border-[#1D4ED8]/30 p-5 space-y-3"
                >
                  <p className="text-sm font-semibold text-white">
                    Your enquiry message is ready for WhatsApp
                  </p>
                  <pre className="whitespace-pre-wrap font-[family-name:var(--font-mono)] text-xs text-[#DBEAFE] bg-[#061028] rounded-lg p-3 border border-white/10">
                    {preparedMessage}
                  </pre>
                  <p className="text-xs text-[#DBEAFE]">
                    Clicking below opens WhatsApp with this message pre-filled. Please tap Send in WhatsApp to submit your enquiry.
                  </p>
                  <a
                    href={preparedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#DC2626] text-white text-sm font-bold hover:bg-[#EF4444] transition-colors"
                  >
                    <span>Open WhatsApp to Send Enquiry</span>
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
