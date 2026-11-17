export interface FounderDetails {
  /** Leave blank ("") to display the tasteful placeholder until you add your real details. */
  name: string;
  role: string;
  photoUrl: string;
  story: string;
}

export interface BusinessConfig {
  companyName: string;
  tagline: string;
  announcementText: string;
  /** Digits only for wa.me URLs (e.g. "917987705900"). */
  whatsappNumber: string;
  /** Readable phone number displayed in the UI. */
  phoneDisplay: string;
  /** Optional email address; leave blank to show an editable placeholder note. */
  email: string;
  /** Editable city / locality coverage text. */
  serviceArea: string;
  businessHours: string;
  founder: FounderDetails;
}

/**
 * EDITABLE BUSINESS DETAILS
 * Update your company name, contact info, service area, and founder profile here.
 */
export const BUSINESS_CONFIG: BusinessConfig = {
  companyName: 'CoolCare & Guard',
  tagline: 'Split Inverter Air Conditioning & CCTV Surveillance',
  announcementText:
    'Sample starting prices shown · Final model, availability & installation confirmed before order',
  whatsappNumber: '917987705900',
  phoneDisplay: '+91 7987705900',
  email: '',
  serviceArea: '',
  businessHours: 'Mon – Sat · 9:30 AM – 7:30 PM',
  founder: {
    name: '',
    role: '',
    photoUrl: '',
    story: '',
  },
};
