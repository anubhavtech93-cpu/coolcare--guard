export type ProductCategory = 'AC' | 'CCTV';

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  startingPrice: number;
  specLabel: string;
  description: string;
  image: string;
  imageAlt: string;
}

export const CATALOG_PRICING_NOTE =
  'Prices shown are sample starting prices for reference. Final model selection, availability, piping or cabling length, and installation charges are confirmed directly before your order is finalized.';

/**
 * EDITABLE PRODUCT CATALOG
 * Edit product names, descriptions, image paths, or starting prices here.
 */
export const PRODUCTS: Product[] = [
  {
    id: 'ac-breeze-1-0-ton',
    name: 'Breeze 1.0 Ton Inverter Split AC',
    category: 'AC',
    startingPrice: 34990,
    specLabel: '1.0 Ton · Compact Room Cooling',
    description:
      'Designed for bedrooms and compact study spaces with quiet inverter operation and balanced airflow.',
    image: '/src/assets/images/product_ac_1ton_1794926969858.jpg',
    imageAlt: 'Breeze 1.0 Ton Inverter Split AC wall-mounted indoor unit',
  },
  {
    id: 'ac-breeze-1-5-ton',
    name: 'Breeze 1.5 Ton Inverter Split AC',
    category: 'AC',
    startingPrice: 42990,
    specLabel: '1.5 Ton · Everyday Living Spaces',
    description:
      'Sized for standard master bedrooms, living rooms, and offices requiring steady summer cooling.',
    image: '/src/assets/images/product_ac_15ton_1794926970277.jpg',
    imageAlt: 'Breeze 1.5 Ton Inverter Split AC indoor unit with subtle digital display',
  },
  {
    id: 'ac-premium-1-5-ton-5star',
    name: 'Premium 1.5 Ton 5-Star Inverter AC',
    category: 'AC',
    startingPrice: 56990,
    specLabel: '1.5 Ton · 5-Star Efficiency Tier',
    description:
      'Built for long daily runtimes where lower power draw and refined indoor finish matter most.',
    image: '/src/assets/images/product_ac_premium_1794926970140.jpg',
    imageAlt: 'Premium 1.5 Ton 5-Star Inverter AC matte-pearl indoor unit',
  },
  {
    id: 'cctv-indoor-wifi',
    name: 'Indoor Wi-Fi Security Camera',
    category: 'CCTV',
    startingPrice: 2490,
    specLabel: 'Indoor · App Viewing & Pan-Tilt',
    description:
      'Compact indoor camera for entryways, home offices, reception desks, and shop counters.',
    image: '/src/assets/images/product_cctv_indoor_1794926970045.jpg',
    imageAlt: 'Compact white Indoor Wi-Fi Security Camera on travertine surface',
  },
  {
    id: 'cctv-outdoor-bullet',
    name: 'Outdoor Bullet CCTV Camera',
    category: 'CCTV',
    startingPrice: 2990,
    specLabel: 'Outdoor · Weather-Sealed Housing',
    description:
      'Weather-resistant perimeter bullet camera suited for gates, driveways, parking bays, and storefronts.',
    image: '/src/assets/images/product_cctv_bullet_1794926970531.jpg',
    imageAlt: 'Weatherproof white Outdoor Bullet CCTV Camera with mounting bracket',
  },
  {
    id: 'cctv-4cam-dvr-kit',
    name: '4-Camera DVR CCTV Starter Kit',
    category: 'CCTV',
    startingPrice: 10990,
    specLabel: '4 Channels · Complete Starter Bundle',
    description:
      'Complete four-camera DVR starter package for small homes, retail shops, or office suites.',
    image: '/src/assets/images/product_cctv_kit_1794926971489.jpg',
    imageAlt: '4-Camera DVR CCTV Starter Kit with DVR recorder, cameras, and power cables',
  },
];

export const HERO_TABS = {
  AC: {
    id: 'AC' as const,
    label: 'Air Conditioning',
    kicker: 'Home & Office Climate',
    heading: 'Quiet inverter cooling sized right for Indian summers.',
    description:
      'From compact 1.0 Ton bedrooms to high-efficiency 5-Star living spaces, explore sample starting units paired with clean site selection, installation, and servicing.',
    primaryCta: 'Browse AC Units',
    secondaryCta: 'Explore AC Services',
    image: '/src/assets/images/hero_ac_interior_1794926968744.jpg',
    imageAlt: 'Sunlit modern Indian living room with wall-mounted split inverter AC',
    highlights: [
      'Sample starting prices from ₹34,990',
      'Room tonnage & placement guidance',
      'Sales, installation & routine servicing',
    ],
  },
  CCTV: {
    id: 'CCTV' as const,
    label: 'CCTV Security',
    kicker: 'Perimeter & Indoor Monitoring',
    heading: 'Practical CCTV coverage planned around your entry points.',
    description:
      'Single indoor Wi-Fi cameras, weather-sealed outdoor bullets, and 4-camera DVR starter kits with camera angle planning, neat cabling, and mobile app setup.',
    primaryCta: 'Browse CCTV Kits',
    secondaryCta: 'Plan Camera Setup',
    image: '/src/assets/images/hero_cctv_exterior_1794926969096.jpg',
    imageAlt: 'Modern Indian residence veranda entrance with overhead CCTV security camera',
    highlights: [
      'Sample starting units from ₹2,490',
      'Entryway, gate & shop layout planning',
      'DVR/NVR setup & phone viewing walkthrough',
    ],
  },
};
