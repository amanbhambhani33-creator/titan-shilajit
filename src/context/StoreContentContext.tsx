import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { Product, BenefitCard, QualityTrustCard, QualityTrustConfig, HeroSlideImage, OrderRecord, Review, BrandLogoConfig, FaqItem, ThemeFontConfig, ContactConfig, HomepageProductImageConfig, StoreOffersConfig, NewYearSaleConfig, NewYearSaleProductItem } from '../types';
import { PRODUCTS as DEFAULT_PRODUCTS } from '../data/products';
import { REVIEWS as DEFAULT_REVIEWS } from '../data/reviews';
import { TRUST_STRIP_ITEMS, BRAND_CONTACT, getStoredBrandContact } from '../data/content';
import { normalizeImageUrl, isBrokenOrExpiredImageUrl } from '../utils/imageUrl';
import { useAuth } from './AuthContext';
import { authFetch } from '../utils/authSession';

export type { BenefitCard, QualityTrustCard, QualityTrustConfig, HeroSlideImage, BrandLogoConfig, FaqItem, ThemeFontConfig, ContactConfig, HomepageProductImageConfig, StoreOffersConfig, NewYearSaleConfig, NewYearSaleProductItem };

export const DEFAULT_STORE_OFFERS: StoreOffersConfig = {
  freeShippingEnabled: true,
  shippingFee: 0,
  shippingCarrier: 'Delhivery One',
  prepaidDiscountEnabled: true,
  prepaidDiscountAmount: 50,
  firstOrderCouponCode: 'FIRST50',
  firstOrderDiscountAmount: 50,
  supportPhone: '+91 99584 74229',
  supportEmail: 'concierge@titanshilajit.com',
  announcementText: 'PURE 16,000+ FT HIMALAYAN GOLD SHILAJIT • FREE EXPRESS DELHIVERY • EXTRA ₹50 OFF PREPAID & FIRST50',
};

export interface HeroBannerConfig {
  kicker: string;
  headlineLine1: string;
  headlineLine2: string;
  headlineLine3: string;
  description: string;
  shopButtonText: string;
  guideButtonText: string;
  bgImageUrl: string;
  productCardImageUrl: string;
  purityPercent: string;
  purityLabel: string;
  gradeBadge: string;
  imagePosition?: 'right' | 'left' | 'center';
  // Picture transition configuration
  showWords?: boolean; // Set to false: "no words required only picture transistion req"
  autoplayInterval?: number; // In milliseconds (e.g. 4500)
  transitionEffect?: 'fade' | 'slide';
  pictures?: HeroSlideImage[];
  // Automatic mobile banner adjustment settings
  mobileFit?: 'auto' | 'contain' | 'cover';
  mobileAspectRatio?: 'auto' | '16/9' | '4/3' | '1/1' | '4/5';
}

export interface LaunchBannerConfig {
  enabled: boolean;
  badge: string;
  title: string;
  subtitle: string;
  description: string;
  offerTag: string;
  imageUrl: string;
  priceText: string;
  mrpText: string;
  buttonText: string;
  buttonLink: string;
  features: string[];
}

export interface AnnouncementBarConfig {
  enabled: boolean;
  text: string;
  linkText: string;
  linkUrl: string;
}

export interface BrandStoryConfig {
  kicker: string;
  title: string;
  quote: string;
  paragraph1: string;
  paragraph2: string;
  paragraph3: string;
  imageUrl: string;
  badgeTitle: string;
  badgeSubtitle: string;
}

export interface PageContentConfig {
  logo?: BrandLogoConfig;
  announcement: AnnouncementBarConfig;
  hero: HeroBannerConfig;
  launchBanner: LaunchBannerConfig;
  brandStory: BrandStoryConfig;
  trustStrip: Array<{ title: string; subtitle: string }>;
  benefitsHeader: { kicker: string; title: string; description: string };
  productBenefits: BenefitCard[];
  qualityTrust: QualityTrustConfig;
  cta: { kicker: string; titleLine1: string; titleLine2: string; description: string; shopBtnText: string; whatsappBtnText: string };
  footer: { 
    aboutText: string; 
    creditText: string; 
    location: string; 
    phoneDisplay: string; 
    email: string; 
    tagline?: string; 
    designedBy?: string;
    address?: string;
    instagramUrl?: string;
    facebookUrl?: string;
  };
  contact: ContactConfig;
  faqs?: FaqItem[];
  themeFont?: ThemeFontConfig;
  homepageProducts?: Record<string, HomepageProductImageConfig>;
  newYearSale?: NewYearSaleConfig;
}

export const DEFAULT_PRODUCT_BENEFITS: BenefitCard[] = [
  {
    id: 'peak-strength',
    title: 'Peak Muscle Strength',
    subtitle: 'Physical Power & Recovery',
    description: 'Helps boost physical power & muscle recovery with nutrient-rich Shilajit for a stronger, leaner you.',
    imageUrl: 'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?auto=format&fit=crop&w=800&q=85',
    tag: 'POWER & MUSCLE',
  },
  {
    id: 'enhanced-endurance',
    title: 'Enhanced Endurance',
    subtitle: 'Intense Workout Support',
    description: 'Elevate your stamina and lift heavier with natural energy that supports intense workout sessions.',
    imageUrl: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=800&q=85',
    tag: 'ENDURANCE & LIFT',
  },
  {
    id: 'stamina-agility',
    title: 'Stamina & Agility',
    subtitle: 'Speed & Sustained Vitality',
    description: 'Fuel your speed and performance. Stay active and energized throughout the day with natural vitality.',
    imageUrl: 'https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fit=crop&w=800&q=85',
    tag: 'SPEED & VIGOR',
  },
  {
    id: 'immunity-metabolism',
    title: 'Immunity & Metabolism',
    subtitle: 'Cellular Defense & Health',
    description: 'Shilajit helps regulate metabolism and boosts immune response, ensuring you stay resilient and healthy year-round.',
    imageUrl: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=800&q=85',
    tag: 'IMMUNITY & METABOLISM',
  },
];

export const DEFAULT_QUALITY_TRUST: QualityTrustConfig = {
  kicker: 'QUALITY & TRUST',
  title: 'Quality You Can See. Trust You Can Feel.',
  description: 'At Titan Shilajit, we believe that true wellness begins with purity, transparency, and responsible quality practices. Hand-gathered above 16,000 ft, authentic Triphala purified, and third-party NABL lab certified.',
  cards: [
    {
      id: 'qt-1',
      title: '16,000+ FT High Sourced',
      subtitle: 'Virgin Himalayan Granite Ridges',
      description: 'Hand-gathered from sheer Himalayan granite crevices above 16,000 feet in Ladakh and Kashmir during peak solar heat.',
      imageUrl: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=800&q=85',
      badge: 'HIGH ALTITUDE',
      tag: '01. SOURCE',
    },
    {
      id: 'qt-2',
      title: 'Triphala Purification Process',
      subtitle: 'Traditional Ayurvedic Shodhana',
      description: 'Purified with authentic Triphala decoctions and slow-cured beneath open mountain sunlight, preserving delicate live enzymes and 70%+ fulvic acid.',
      imageUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=85',
      badge: 'TRIPHALA PURITY',
      tag: '02. PROCESS',
    },
    {
      id: 'qt-3',
      title: 'NABL Lab Certified',
      subtitle: 'Chromatography Purity Verified',
      description: 'Rigorous third-party laboratory assay testing for heavy metals, fulvic potency, safety, and 100% absence of synthetic adulterants.',
      imageUrl: 'https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?auto=format&fit=crop&w=800&q=85',
      badge: 'LAB VERIFIED',
      tag: '03. TESTING',
    },
    {
      id: 'qt-4',
      title: 'Obsidian Amber Glass Vault',
      subtitle: 'Sealed for Maximum Bio-Potency',
      description: 'Encased in heavy UV-impervious obsidian glass to guard against light degradation, accompanied by stainless measurement wand.',
      imageUrl: 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=800&q=85',
      badge: 'PREMIUM VAULT',
      tag: '04. PACKAGING',
    },
  ],
};

export const DEFAULT_HERO_PICTURES: HeroSlideImage[] = [
  {
    id: 'pic-1',
    imageUrl: 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=1920&q=85',
    title: 'Titan Pure Himalayan Shilajit Resin (10g Jar)',
    linkUrl: '/product/titan-shilajit-resin',
    altText: 'Titan Pure Himalayan Shilajit Resin Jar',
  },
  {
    id: 'pic-2',
    imageUrl: 'https://images.unsplash.com/photo-1587049352851-8d4e89133924?auto=format&fit=crop&w=1920&q=85',
    title: 'Titan Shilajit Honey Sticks — Classic Raw Honey',
    linkUrl: '/product/titan-honey-sticks-classic',
    altText: 'Titan Shilajit Classic Raw Honey Sticks',
  },
  {
    id: 'pic-3',
    imageUrl: 'https://images.unsplash.com/photo-1511381939415-e44015466834?auto=format&fit=crop&w=1920&q=85',
    title: 'Titan Shilajit Honey Sticks — 70% Dark Cacao',
    linkUrl: '/product/titan-honey-sticks-dark-chocolate',
    altText: 'Titan Shilajit Dark Chocolate Honey Sticks',
  },
  {
    id: 'pic-4',
    imageUrl: 'https://images.unsplash.com/photo-1464965911861-746a04b4bca6?auto=format&fit=crop&w=1920&q=85',
    title: 'Titan Shilajit Honey Sticks — Wild Strawberry',
    linkUrl: '/product/titan-honey-sticks-strawberry',
    altText: 'Titan Shilajit Wild Strawberry Honey Sticks',
  },
  {
    id: 'pic-5',
    imageUrl: 'https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?auto=format&fit=crop&w=1920&q=85',
    title: 'The Titan Vitality Ritual Box (Resin + Spoon + Sticks)',
    linkUrl: '/product/titan-vitality-ritual-box',
    altText: 'The Titan Vitality Ritual Box with Measuring Wand',
  },
  {
    id: 'pic-6',
    imageUrl: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=1920&q=85',
    title: 'Titan Honey Sticks Discovery Trio (30-Stick Variety Pack)',
    linkUrl: '/product/titan-honey-sticks-trio',
    altText: 'Titan Honey Sticks Discovery Trio Pack',
  },
];

const DEFAULT_HERO: HeroBannerConfig = {
  kicker: '16,000+ FT HIGH HIMALAYAN HARVEST',
  headlineLine1: 'SACRED MOUNTAIN RESIN.',
  headlineLine2: 'UNTOUCHED GEOLOGICAL GOLD.',
  headlineLine3: 'UNLEASH THE TITAN.',
  description: 'Pure high-altitude rock exudate, hand-gathered from extreme Ladakh crevices and purified with traditional Triphala in glacial spring water. Rich in 84+ ionic bio-minerals and 70%+ active Fulvic Acid.',
  shopButtonText: 'ACQUIRE TITAN RESIN',
  guideButtonText: 'THE ANCIENT HARVEST STORY',
  bgImageUrl: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?ixlib=rb-4.0.3&auto=format&fit=crop&w=2000&q=80',
  productCardImageUrl: 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=1200&q=85',
  purityPercent: '98.4% Pure',
  purityLabel: 'NABL Lab Certified',
  gradeBadge: 'GRADE-A HIGH ROCK RESIN',
  imagePosition: 'right',
  showWords: false, // Strict user instruction: "no words required only picture transistion req"
  autoplayInterval: 7500,
  transitionEffect: 'fade',
  pictures: DEFAULT_HERO_PICTURES,
  mobileFit: 'auto',
  mobileAspectRatio: 'auto',
};

const DEFAULT_LAUNCH_BANNER: LaunchBannerConfig = {
  enabled: true,
  badge: 'ROYAL HARVEST EDITION 2026',
  title: 'Titan Shilajit Swarna Gold Edition',
  subtitle: 'Infused with 24K Ayurvedic Gold Bhasma & Hand-Picked Kashmiri Saffron',
  description: 'Our most elevated single-origin harvest above 18,000 feet in the Karakoram massif, meticulously blended with classical Swarna Bhasma for deep cellular regeneration, profound stamina, and radiant ojas.',
  offerTag: 'LIMITED HARVEST LAUNCH • RESERVE WITH 25% PRIVILEGE',
  imageUrl: 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=1200&q=85',
  priceText: '₹2,499',
  mrpText: '₹3,299',
  buttonText: 'View Swarna Gold Reserve',
  buttonLink: '/shop',
  features: [
    'Wild-harvested above 18,000 ft in virgin Karakoram granite fissures',
    'Standardized >80% active Fulvic Acid bio-transporters',
    'Accompanied by hand-cast solid brass ritual measurement wand',
    'Sealed in UV-impervious obsidian glass vault with wax seal',
  ],
};

const DEFAULT_ANNOUNCEMENT: AnnouncementBarConfig = {
  enabled: true,
  text: 'PURE 16,000+ FT HIMALAYAN GOLD SHILAJIT • EXPRESS DISPATCH ACROSS INDIA • NABL LAB CERTIFIED',
  linkText: 'Explore Catalog',
  linkUrl: '/shop',
};

const DEFAULT_BRAND_STORY: BrandStoryConfig = {
  kicker: 'The Sacred Mountain Lineage',
  title: 'ANCIENT HIMALAYAN RESILIENCE. RECLAIMED FOR MODERN LIFE.',
  quote: '"Shilajit is neither herb nor stone; it is the compressed life-memory of ancient primeval forests, distilled through millennia under extreme Himalayan tectonic pressure."',
  paragraph1: 'Titan Shilajit was born from a singular vow: to restore the unadulterated purity of high-altitude Himalayan rock resin without industrial boiling, chemical bleaching, or artificial dilution.',
  paragraph2: 'Our native foraging families ascend beyond 16,000 feet into the pristine granite ridges of Ladakh and Kashmir. Under the scorching high-altitude summer sun, raw crude exudate melts from rock cracks. We purify this nectar using time-honored Ayurvedic Shodhana—slowly filtering with authentic Triphala decoctions and curing for over 40 days beneath open mountain sunlight to keep vital bio-enzymes intact.',
  paragraph3: 'Encased in heavy UV-shielding dark amber glass and single-serve forest honey sticks, Titan Shilajit delivers raw mineral vitality, razor-sharp focus, and primal physical vigor directly to your morning cup.',
  imageUrl: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=1200&q=85',
  badgeTitle: '16,000+ FT HIGH HARVEST',
  badgeSubtitle: 'Granite Ridge Wild Foraging',
};

export const LOCAL_OFFICIAL_LOGO_PATH = '/assets/titan_official_logo.jpg';

export const PERMANENT_OFFICIAL_LOGO_URL = LOCAL_OFFICIAL_LOGO_PATH;

export const DEFAULT_BRAND_LOGO: BrandLogoConfig = {
  imageUrl: PERMANENT_OFFICIAL_LOGO_URL,
  useCustomImage: true,
  symbolText: 'SRT',
  titlePrefix: 'TITAN ',
  titleSuffix: 'SHILAJIT',
  tagline: 'Himalayan Apothecary',
  heightPx: 48,
  showSymbol: false,
};

export const DEFAULT_THEME_FONT: ThemeFontConfig = {
  serifFont: 'Lora',
  sansFont: 'DM Sans',
  displayFont: 'Lora',
};

export const DEFAULT_FAQS: FaqItem[] = [
  {
    id: 'faq-1',
    question: 'What is Himalayan Shilajit?',
    answer: 'Himalayan Shilajit is a potent, mineral-dense botanical exudate formed over millennia by the natural compression of high-altitude alpine forests in sheer Himalayan granite rock ridges above 16,000 feet in Ladakh and Kashmir. It naturally contains 84+ ionic trace minerals and 70%+ active fulvic acid bio-carriers.',
    category: 'purity',
    isAeoPriority: true,
  },
  {
    id: 'faq-2',
    question: 'What is Shilajit resin?',
    answer: 'Shilajit resin is the traditional, semi-solid pure form of Shilajit. Unlike modern tablets or powders that require high-heat drying and binders, authentic resin preserves delicate live enzymes and active fulvic compounds, providing maximum bio-availability and instant cellular absorption.',
    category: 'purity',
    isAeoPriority: true,
  },
  {
    id: 'faq-3',
    question: 'How is Titan Shilajit sourced?',
    answer: 'Titan Shilajit is hand-gathered by indigenous local harvesters exclusively from virgin Himalayan granite crevices above 16,000 feet during intense mid-summer solar cycles. We harvest ethically without explosives or heavy machinery to protect the fragile Himalayan ecology.',
    category: 'purity',
    isAeoPriority: true,
  },
  {
    id: 'faq-4',
    question: 'Is your Shilajit lab tested?',
    answer: 'Yes. Every batch of Titan Shilajit undergoes third-party NABL-accredited laboratory assay testing and ICP-MS chromatography analysis. We rigorously test for heavy metals (Lead, Arsenic, Cadmium, Mercury), microbial safety, and independently verify 70%+ natural Fulvic Acid density.',
    category: 'safety',
    isAeoPriority: true,
  },
  {
    id: 'faq-5',
    question: 'What is the fulvic acid content?',
    answer: 'Titan Shilajit is certified to contain 70%+ natural fulvic acid bio-density. Fulvic acid is an ultra-nano biological carrier molecule that transports vital minerals, electrolytes, and antioxidants directly through human cellular walls for sustained ATP cellular energy.',
    category: 'purity',
    isAeoPriority: true,
  },
  {
    id: 'faq-6',
    question: 'How do you ensure product purity?',
    answer: 'We purify our harvest through classical Ayurvedic Triphala Shodhana: slow filtration with traditional Triphala decoctions, followed by 40+ days of natural mountain solar curing. We add zero maltodextrin, sugar, synthetic binders, artificial colors, or preservatives.',
    category: 'purity',
    isAeoPriority: true,
  },
  {
    id: 'faq-7',
    question: 'How should Shilajit resin be stored?',
    answer: 'Store your Obsidian Amber Glass Jar in a cool, dry place away from direct sunlight. Authentic Shilajit is naturally thermo-reactive: it softens in warm temperatures and hardens in cold weather. If too firm to scoop, place the sealed jar in lukewarm water for 2 minutes.',
    category: 'safety',
    isAeoPriority: true,
  },
  {
    id: 'faq-8',
    question: 'How do I use Shilajit resin?',
    answer: 'Using the stainless steel precision measuring wand included in every box, scoop a pea-sized portion (300mg to 500mg). Stir thoroughly into a cup of lukewarm water, warm milk, almond milk, or green tea until completely dissolved. Drink in the morning.',
    category: 'dosage',
    isAeoPriority: true,
  },
  {
    id: 'faq-9',
    question: 'What is the recommended serving size?',
    answer: 'The recommended daily serving is 300mg to 500mg (a pea-sized amount). For optimal wellness and physical adaptation, we recommend a consistent daily routine for 60 to 90 consecutive days.',
    category: 'dosage',
    isAeoPriority: true,
  },
  {
    id: 'faq-10',
    question: 'What is your Shilajit packaging and shelf life?',
    answer: 'Titan Shilajit is packaged in heavy, UV-impervious obsidian amber pharmaceutical glass jars with an airtight vacuum seal to shield against photo-oxidation. The sealed shelf life is 36 months from the date of manufacture.',
    category: 'safety',
    isAeoPriority: true,
  },
  {
    id: 'faq-11',
    question: 'How can customers verify authenticity?',
    answer: 'Authentic Titan Shilajit dissolves 100% in warm water without leaving sandy residue, produces zero smoke when subjected to heat, and has a rich, smoky-herbal aroma. Batch-specific NABL certificates are accessible on our site and via WhatsApp concierge.',
    category: 'purity',
    isAeoPriority: true,
  },
  {
    id: 'faq-12',
    question: 'What is your return & cancellation policy?',
    answer: 'Customers can cancel any order within 6 hours of placement directly from their official order slip. If a delivered product arrives damaged or with a broken seal, an immediate 24-hour return and replacement window applies with complimentary reverse courier pickup.',
    category: 'shipping',
    isAeoPriority: true,
  },
  {
    id: 'faq-13',
    question: 'Is Shilajit resin better than capsules or tablets?',
    answer: 'Yes. Pure resin is the gold standard of Ayurvedic Shilajit. Capsules and tablets typically require artificial fillers, anti-caking agents, and spray-drying heat that destroy delicate bioactive enzymes. Pure resin delivers pristine bioavailability and rapid cellular uptake.',
    category: 'dosage',
    isAeoPriority: true,
  },
  {
    id: 'faq-14',
    question: 'How does Titan Shilajit compare with other brands (Kapiva, Upakarma, Dabur, Patanjali)?',
    answer: 'While commercial brands often use low-altitude harvests and industrial boiling vats, Titan Shilajit is strictly hand-gathered above 16,000 ft in virgin Himalayan cliffs, authenticated for 70%+ natural fulvic acid density, and sun-purified with authentic Triphala without maltodextrin or sugar.',
    category: 'purity',
    isAeoPriority: true,
  },
  {
    id: 'faq-15',
    question: 'What are the shipping charges and delivery timeframes across India?',
    answer: 'We provide 100% complimentary Express Pan-India Delivery via Delhivery One. Metro cities (Delhi NCR, Mumbai, Bengaluru, Hyderabad, Chennai, Kolkata) arrive within 24 to 48 hours. Tier-2 and Tier-3 cities arrive in 2 to 4 business days with live SMS tracking.',
    category: 'shipping',
    isAeoPriority: true,
  },
];

export const DEFAULT_CONTACT: ContactConfig = {
  phone: BRAND_CONTACT.phone,
  phoneDisplay: BRAND_CONTACT.phoneDisplay,
  phoneRaw: BRAND_CONTACT.phoneRaw,
  whatsappNumber: BRAND_CONTACT.whatsappNumber || BRAND_CONTACT.phoneRaw,
  whatsappDisplay: BRAND_CONTACT.phone,
  whatsappDefaultMessage: 'Hello Titan Shilajit Team, I would like to inquire about your pure Himalayan Shilajit products.',
  email: BRAND_CONTACT.email,
  address: BRAND_CONTACT.address || 'Shri Ram Traders, Delhi, India - 110006',
  location: BRAND_CONTACT.location,
  instagram: BRAND_CONTACT.instagram,
  instagramUrl: BRAND_CONTACT.instagramUrl,
  facebookUrl: BRAND_CONTACT.facebookUrl || 'https://facebook.com/titanshilajit',
  hours: BRAND_CONTACT.hours,
  ctaWhatsappLink: '',
};

export const STRAWBERRY_NEW_YEAR_SALE_IMAGE =
  '/uploads/products/titan-honey-sticks-strawberry/trial.jpg?v=20261215c';

export const DEFAULT_NEW_YEAR_SALE: NewYearSaleConfig = {
  enabled: true,
  isHidden: false,
  autoOpenOnVisit: true,
  navLabel: 'New Year Sale',
  badgeText: 'Christmas & New Year Limited Release',
  headline: 'New Year & Christmas Vitality Sale',
  subheadline: 'Celebrate the season with pure 16,000+ ft Himalayan Shilajit Resin and Forest Honey Sticks at exclusive festive vault pricing.',
  curiosityTeaser: 'Limited festive allocation — once the countdown closes or vault stock is claimed, standard MRP resumes automatically.',
  promoCodeNote: 'No coupon codes (including FIRST50) or extra prepaid discounts are applicable on New Year & Christmas Sale items.',
  startTime: '2026-12-14T00:00:00+05:30',
  endTime: '2027-01-05T23:59:59+05:30',
  products: [
    {
      id: 'nys-resin-trial',
      productId: 'titan-shilajit-resin',
      packId: 'trial',
      name: 'Titan Pure Himalayan Shilajit Resin',
      subtitle: '10g Amber Glass Jar + Steel Spoon · 70%+ Fulvic Acid',
      packLabel: 'Trial Pack (10g Jar)',
      qty: '10g Glass Jar',
      servings: '20–40 Servings',
      dosage: 'Scoop a pea-sized portion (250mg–500mg) using the steel spoon and dissolve in lukewarm water, milk, or green tea once or twice daily.',
      details: '100% pure Himalayan Gold Grade Shilajit resin harvested above 16,000 ft, purified via 40-day Surya Tapi Triphala decoction and packed in UV-shielding dark amber glass.',
      origin: 'High Himalayas (16,000+ ft)',
      fulvicContent: '70%+ Lab Certified Fulvic Acid · 84+ Trace Minerals',
      ingredients: '100% pure Himalayan Gold Grade Shilajit resin, 84+ ionic trace minerals',
      safetyNote: 'NABL lab certified with zero heavy metals. Store in a cool, dry place.',
      image: '/uploads/products/titan-shilajit-resin/trial.jpg?v=20261215',
      customImage: false,
      salePrice: 499,
      mrp: 999,
      badge: 'New Year Best Value',
      stockLimit: 40,
      claimedCount: 28,
    },
    {
      id: 'nys-honey-classic-trial',
      productId: 'titan-honey-sticks-classic',
      packId: 'trial',
      name: 'Titan Shilajit Honey Sticks — Classic Honey',
      subtitle: '30 Single-Serve Sticks · 600mg Shilajit Each',
      packLabel: 'Trial Pack (30 Sticks)',
      qty: '30 Sticks Box (10g each)',
      servings: '30 Servings',
      dosage: 'Tear open 1 stick daily and squeeze directly into mouth, or stir into warm herbal tea, morning oats, or smoothie bowls.',
      details: 'Pre-portioned single-serve sticks blending 600mg purified Himalayan Shilajit resin with unprocessed raw wild forest honey for effortless daily vitality.',
      origin: 'Himalayan Reserve & Wild Forest Honey',
      fulvicContent: '600mg Purified Himalayan Shilajit per stick',
      ingredients: 'Unprocessed raw wild forest honey, 600mg purified Himalayan Shilajit resin per stick',
      safetyNote: 'Zero refined sugars or artificial additives. Portable on-the-go format.',
      image: '/uploads/products/titan-honey-sticks-classic/trial.jpg?v=20261215b',
      customImage: false,
      salePrice: 679,
      mrp: 1299,
      badge: 'Christmas Special',
      stockLimit: 35,
      claimedCount: 21,
    },
    {
      id: 'nys-honey-choco-trial',
      productId: 'titan-honey-sticks-dark-chocolate',
      packId: 'trial',
      name: 'Titan Shilajit Honey Sticks — Dark Chocolate',
      subtitle: '30 Single-Serve Sticks · Rich Cacao & Wild Honey',
      packLabel: 'Trial Pack (30 Sticks)',
      qty: '30 Sticks Box (10g each)',
      servings: '30 Servings',
      dosage: 'Take 1 stick directly around 30 minutes before workouts or during afternoon slumps for steady energy without caffeine crashes.',
      details: 'Antioxidant-rich dark chocolate fused with raw wild forest honey and 600mg purified Himalayan Shilajit resin per stick.',
      origin: 'Himalayan Forest Honey & Natural Dark Chocolate',
      fulvicContent: '600mg Purified Himalayan Shilajit per stick',
      ingredients: '600mg purified Himalayan Shilajit resin, flavonoid-rich dark chocolate, raw forest honey',
      safetyNote: 'NABL lab verified for heavy metals and purity.',
      image: '/uploads/products/titan-honey-sticks-dark-chocolate/trial.jpg?v=20261215d',
      customImage: false,
      salePrice: 799,
      mrp: 1599,
      badge: 'Holiday Gift Favorite',
      stockLimit: 25,
      claimedCount: 16,
    },
    {
      id: 'nys-honey-strawberry-trial',
      productId: 'titan-honey-sticks-strawberry',
      packId: 'trial',
      name: 'Titan Shilajit Honey Sticks — Strawberry',
      subtitle: '30 Single-Serve Sticks · Natural Strawberry & Forest Honey',
      packLabel: 'Trial Pack (30 Sticks)',
      qty: '30 Sticks Box (10g each)',
      servings: '30 Servings',
      dosage: 'Tear and consume 1 stick directly anytime during the day or pair with light snacks and herbal beverages.',
      details: 'Smooth natural strawberry flavor combined with raw forest honey and 600mg purified Himalayan Shilajit resin for clean everyday stamina.',
      origin: 'Himalayan Forest Honey & Natural Strawberry',
      fulvicContent: '600mg Purified Himalayan Shilajit per stick',
      ingredients: '600mg purified Himalayan Shilajit resin, natural forest honey, light natural strawberry taste',
      safetyNote: 'Zero synthetic colors or fillers. NABL lab verified purity.',
      image: '/uploads/products/titan-honey-sticks-strawberry/trial.jpg?v=20261215c',
      customImage: false,
      salePrice: 799,
      mrp: 1599,
      badge: 'Winter Festive Pick',
      stockLimit: 25,
      claimedCount: 14,
    },
  ],
};

export function resolveMainShopTrialImage(
  productId: string,
  catalogProducts: Product[] = DEFAULT_PRODUCTS
): string {
  const catalogProd =
    catalogProducts.find((p) => p.id === productId || p.slug === productId) ||
    DEFAULT_PRODUCTS.find((p) => p.id === productId || p.slug === productId);
  if (!catalogProd) return '';
  const defaultProd = DEFAULT_PRODUCTS.find((p) => p.id === productId || p.slug === productId);
  const trialPack = catalogProd.packs?.find((pk) => pk.id === 'trial') || catalogProd.packs?.[0];
  const candidates = [
    catalogProd.homepageImages?.trialImage,
    trialPack?.image,
    catalogProd.packs?.[0]?.image,
    catalogProd.images?.[1],
    catalogProd.image,
    catalogProd.images?.[0],
    defaultProd?.homepageImages?.trialImage,
    defaultProd?.packs?.[0]?.image,
    defaultProd?.image,
  ];
  for (const c of candidates) {
    const clean = normalizeImageUrl(c);
    if (clean && !isBrokenOrExpiredImageUrl(clean)) {
      return clean;
    }
  }
  return '';
}

export function normalizeNewYearSaleConfig(
  rawSale?: Partial<NewYearSaleConfig> | null,
  catalogProducts: Product[] = DEFAULT_PRODUCTS
): NewYearSaleConfig {
  const base = DEFAULT_NEW_YEAR_SALE;
  const sourceProducts = Array.isArray(rawSale?.products)
    ? rawSale.products
    : base.products;

  const normalizedProducts: NewYearSaleProductItem[] = sourceProducts.map((item) => {
    const catalogProd =
      catalogProducts.find((p) => p.id === item.productId || p.slug === item.productId) ||
      DEFAULT_PRODUCTS.find((p) => p.id === item.productId || p.slug === item.productId);
    const defaultSaleItem = base.products.find((d) => d.productId === item.productId);
    const trialImg = resolveMainShopTrialImage(item.productId, catalogProducts);

    // Default to matching catalog Trial Product image unless Admin explicitly uploaded/set a custom override
    const rawItemImg = typeof item.image === 'string' ? item.image : '';
    const cleanItemImg = normalizeImageUrl(rawItemImg);
    const legacyPopularUnchanged =
      !item.customImage && rawItemImg.includes('/popular.jpg');
    const brokenThumb = isBrokenOrExpiredImageUrl(rawItemImg) || !cleanItemImg;

    const resolvedCustomImage = Boolean(
      item.customImage && !legacyPopularUnchanged && !brokenThumb
    );
    const resolvedImage =
      !resolvedCustomImage || !cleanItemImg
        ? trialImg || cleanItemImg
        : cleanItemImg;

    const catalogDosage =
      catalogProd?.usage?.map((u) => u.instruction).filter(Boolean).join(' ') || '';

    return {
      ...item,
      image: resolvedImage,
      customImage: resolvedCustomImage,
      qty: item.qty ?? defaultSaleItem?.qty ?? catalogProd?.size ?? item.packLabel ?? '',
      servings: item.servings ?? defaultSaleItem?.servings ?? catalogProd?.servings ?? '',
      dosage: item.dosage ?? defaultSaleItem?.dosage ?? catalogDosage,
      details:
        item.details ??
        defaultSaleItem?.details ??
        catalogProd?.shortDescription ??
        catalogProd?.description ??
        item.subtitle ??
        '',
      origin: item.origin ?? defaultSaleItem?.origin ?? catalogProd?.origin ?? '',
      fulvicContent:
        item.fulvicContent ?? defaultSaleItem?.fulvicContent ?? catalogProd?.fulvicAcidContent ?? '',
      ingredients:
        item.ingredients ??
        defaultSaleItem?.ingredients ??
        (Array.isArray(catalogProd?.ingredients) ? catalogProd.ingredients.join(', ') : ''),
      safetyNote: item.safetyNote ?? defaultSaleItem?.safetyNote ?? catalogProd?.safetyNotes ?? '',
    };
  });

  const rawPromoNote = String(rawSale?.promoCodeNote || '').trim();
  const hasStaleDiscountStackText =
    /combine festive savings|extra\s*₹?\s*50\s*off\s*prepaid|code\s*first50\s*on\s*your\s*first\s*order/i.test(
      rawPromoNote
    ) && !/no\s+coupon/i.test(rawPromoNote);
  const normalizedPromoNote =
    !rawPromoNote ||
    hasStaleDiscountStackText ||
    rawPromoNote === 'No coupon codes (including FIRST50) are applicable on New Year & Christmas Sale items.'
      ? base.promoCodeNote
      : rawPromoNote;

  return {
    ...base,
    ...(rawSale || {}),
    promoCodeNote: normalizedPromoNote,
    products: normalizedProducts,
  };
}

const DEFAULT_PAGE_CONTENT: PageContentConfig = {
  logo: DEFAULT_BRAND_LOGO,
  announcement: DEFAULT_ANNOUNCEMENT,
  hero: DEFAULT_HERO,
  launchBanner: DEFAULT_LAUNCH_BANNER,
  brandStory: DEFAULT_BRAND_STORY,
  trustStrip: TRUST_STRIP_ITEMS,
  benefitsHeader: {
    kicker: 'Natural Power & Vitality',
    title: 'PRODUCT BENEFITS',
    description: 'Each single morning serving of Titan Shilajit delivers concentrated fulvic acid and ionic trace minerals that awaken natural cellular ATP and sustained physical drive.',
  },
  productBenefits: DEFAULT_PRODUCT_BENEFITS,
  qualityTrust: DEFAULT_QUALITY_TRUST,
  cta: {
    kicker: 'The Daily Himalayan Awakening',
    titleLine1: 'YOUR TRUE STRENGTH',
    titleLine2: 'BEGINS AT DAWN.',
    description: 'Claim your pot of authentic high-altitude Himalayan Shilajit resin and experience the clarity, stamina, and deep physical calm revered for millennia.',
    shopBtnText: 'ACQUIRE TITAN SHILAJIT',
    whatsappBtnText: 'ORDER DIRECT ON WHATSAPP',
  },
  footer: {
    aboutText: 'Titan Shilajit brings the primal strength of pure Himalayan rock resin into modern life. 100% natural, authentic Triphala purified, and NABL lab-certified for uncompromising daily vigor.',
    creditText: 'Designed by Supreme Ads',
    designedBy: 'Designed by Supreme Ads',
    tagline: 'Titan Shilajit brings the ancient strength of pure Himalayan Shilajit into the rhythm of modern life. Naturally rich, traditionally purified, and lab-tested for uncompromising daily vitality.',
    location: BRAND_CONTACT.location,
    address: BRAND_CONTACT.address || 'Shri Ram Traders, Delhi, India - 110006',
    phoneDisplay: BRAND_CONTACT.phoneDisplay,
    email: BRAND_CONTACT.email,
    instagramUrl: BRAND_CONTACT.instagramUrl,
    facebookUrl: BRAND_CONTACT.facebookUrl || 'https://facebook.com/titanshilajit',
  },
  contact: DEFAULT_CONTACT,
  faqs: DEFAULT_FAQS,
  themeFont: DEFAULT_THEME_FONT,
  newYearSale: DEFAULT_NEW_YEAR_SALE,
};

interface StoreContentContextType {
  products: Product[];
  content: PageContentConfig;
  storeOffers: StoreOffersConfig;
  updateStoreOffers: (updates: Partial<StoreOffersConfig>) => Promise<boolean>;
  showSplash: boolean;
  isFirebaseSynced: boolean;
  lastSyncTime: string | null;
  triggerSplash: () => void;
  closeSplash: () => void;
  // Product actions
  addProduct: (product: Product) => Promise<boolean>;
  updateProduct: (id: string, updates: Partial<Product>) => Promise<boolean>;
  updateProductStock: (id: string, qty: number) => Promise<boolean>;
  toggleProductInStock: (id: string) => Promise<boolean>;
  deleteProduct: (id: string) => Promise<boolean>;
  resetProductsToDefault: () => void;
  // Inventory alerts
  lowStockProducts: Product[];
  lowStockCount: number;
  // Orders & Customer First-Order validation
  orders: OrderRecord[];
  refreshOrders: () => Promise<OrderRecord[]>;
  recordOrder: (order: Omit<OrderRecord, 'id' | 'createdAt'> & { id?: string; createdAt?: string }) => Promise<string>;
  checkCustomerFirstOrder: (mobileOrEmail: string) => Promise<{ isFirstOrder: boolean; previousOrderCount: number; message?: string }>;
  // Banner, logo and content actions
  updateBrandLogo: (updates: Partial<BrandLogoConfig>) => Promise<boolean>;
  updateHeroBanner: (updates: Partial<HeroBannerConfig>) => Promise<boolean>;
  updateLaunchBanner: (updates: Partial<LaunchBannerConfig>) => Promise<boolean>;
  updateAnnouncementBar: (updates: Partial<AnnouncementBarConfig>) => Promise<boolean>;
  updateBrandStory: (updates: Partial<BrandStoryConfig>) => Promise<boolean>;
  updateTrustStripItem: (index: number, title: string, subtitle: string) => Promise<boolean>;
  updateProductBenefits: (cards: BenefitCard[]) => Promise<boolean>;
  updateBenefitCard: (cardId: string, updates: Partial<BenefitCard>) => Promise<boolean>;
  updateProductBenefitCard: (cardId: string, updates: Partial<BenefitCard>) => Promise<boolean>;
  resetProductBenefitsToDefault: () => Promise<boolean>;
  updateQualityTrust: (updates: Partial<QualityTrustConfig>) => Promise<boolean>;
  updateQualityTrustCard: (cardId: string, updates: Partial<QualityTrustCard>) => Promise<boolean>;
  addQualityTrustCard: (card: Omit<QualityTrustCard, 'id'>) => Promise<boolean>;
  deleteQualityTrustCard: (cardId: string) => Promise<boolean>;
  resetQualityTrustToDefault: () => Promise<boolean>;
  updatePageContent: <K extends keyof PageContentConfig>(section: K, updates: Partial<PageContentConfig[K]>) => Promise<boolean>;
  // Homepage Product Custom Pictures Controller
  updateHomepageProductImages: (productId: string, config: HomepageProductImageConfig) => Promise<boolean>;
  // Contact & Social Links Management
  updateContact: (updates: Partial<ContactConfig>) => Promise<boolean>;
  // FAQs Management (AEO & Search)
  faqs: FaqItem[];
  updateFaqItem: (id: string, updates: Partial<FaqItem>) => Promise<boolean>;
  addFaqItem: (faq: Omit<FaqItem, 'id'>) => Promise<boolean>;
  deleteFaqItem: (id: string) => Promise<boolean>;
  resetFaqsToDefault: () => Promise<boolean>;
  // Theme & Fonts
  updateThemeFont: (updates: Partial<ThemeFontConfig>) => Promise<boolean>;
  // New Year & Christmas Sale Configuration
  updateNewYearSale: (updates: Partial<NewYearSaleConfig>) => Promise<boolean>;
  // Reviews management
  reviews: Review[];
  setReviews: React.Dispatch<React.SetStateAction<Review[]>>;
  addReview: (review: Review) => Promise<boolean>;
  updateReview: (id: string, updates: Partial<Review>) => Promise<boolean>;
  deleteReview: (id: string) => Promise<boolean>;
  resetReviewsToDefault: () => Promise<boolean>;
  refreshReviews: () => Promise<boolean>;
  refreshStoreData: () => Promise<boolean>;
  clearStoreCache: () => Promise<boolean>;
  saveAllToFirebase: () => Promise<boolean>;
  testFirestoreConnection: () => Promise<{ success: boolean; message: string }>;
  pullFromHostinger: (remoteUrl?: string) => Promise<{ success: boolean; message: string; details?: any }>;
  resetAllContent: () => Promise<boolean>;
}

const StoreContentContext = createContext<StoreContentContextType | undefined>(undefined);

const PRODUCTS_STORAGE_KEY = 'titan_store_products_v10';
const CONTENT_STORAGE_KEY = 'titan_store_content_v7';
const REVIEWS_STORAGE_KEY = 'titan_store_reviews_v6';
const STORE_OFFERS_STORAGE_KEY = 'titan_store_offers_v1';
const SPLASH_SEEN_KEY = 'titan_splash_seen_session';
const LAST_SYNC_STORAGE_KEY = 'titan_last_mariadb_sync';

// Immediately purge stale legacy storage keys on boot so live deployments reflect the latest images & edits
try {
  const legacyKeys = [
    'titan_store_products_v1',
    'titan_store_products_v2',
    'titan_store_products_v3',
    'titan_store_products_v4',
    'titan_store_products_v5',
    'titan_store_products_v6',
    'titan_store_products_v7',
    'titan_store_products_v8',
    'titan_store_products_v9',
    'titan_store_content_v1',
    'titan_store_content_v2',
    'titan_store_content_v3',
    'titan_store_content_v4',
    'titan_store_content_v5',
    'titan_store_content_v6',
    'titan_store_reviews_v1',
    'titan_store_reviews_v2',
    'titan_store_reviews_v3',
    'titan_store_reviews_v4',
    'titan_store_reviews_v5',
    'titan_firestore_write_quota_reached',
  ];
  legacyKeys.forEach((key) => localStorage.removeItem(key));
} catch {}

// Utility to ensure stale screenshot logo images are cleaned up and permanent official logo is active
export function sanitizeBrandLogo(logo?: Partial<BrandLogoConfig>): BrandLogoConfig {
  const merged: BrandLogoConfig = { ...DEFAULT_BRAND_LOGO, ...(logo || {}) };
  if (
    !merged.imageUrl ||
    merged.imageUrl.includes('fbcdn.net') ||
    merged.imageUrl.includes('scontent.') ||
    merged.imageUrl.includes('titan_official_logo_large') ||
    merged.imageUrl.includes('image_29351190') ||
    merged.imageUrl.includes('image_db3960dc') ||
    merged.imageUrl.includes('titan_logo_clean') ||
    merged.imageUrl.includes('image_9c620fbf')
  ) {
    merged.imageUrl = PERMANENT_OFFICIAL_LOGO_URL;
    merged.useCustomImage = true;
  }
  return merged;
}

// Utility to sanitize, normalize and preserve all direct image URLs strictly per-product
function sanitizeProductsImages(items: Product[]): Product[] {
  if (!Array.isArray(items)) return [];
  return items.map((p) => {
    const def = DEFAULT_PRODUCTS.find((d) => d.id === p.id || d.slug === p.slug);
    const hadExplicitImagesArray = Array.isArray(p.images);
    const rawImagesList = hadExplicitImagesArray ? p.images : [];
    const hadBrokenLegacyUrl =
      isBrokenOrExpiredImageUrl(p.image) ||
      rawImagesList.some((img) => isBrokenOrExpiredImageUrl(typeof img === 'string' ? img : ''));

    let cleanImgs = rawImagesList
      .map((img) => normalizeImageUrl(typeof img === 'string' ? img : ''))
      .filter(Boolean);

    const explicitCover = p.image ? normalizeImageUrl(p.image) : '';
    const hpCover = p.homepageImages?.coverImage ? normalizeImageUrl(p.homepageImages.coverImage) : '';

    if (cleanImgs.length === 0 && explicitCover) {
      cleanImgs = [explicitCover];
    }

    // Fallback to product defaults only when image list was missing or broken legacy CDN URLs were purged
    if (
      cleanImgs.length === 0 &&
      !explicitCover &&
      !hpCover &&
      (!hadExplicitImagesArray || hadBrokenLegacyUrl) &&
      def &&
      Array.isArray(def.images) &&
      def.images.length > 0
    ) {
      cleanImgs = [...def.images];
    }

    const primaryImg =
      explicitCover ||
      hpCover ||
      cleanImgs[0] ||
      ((!hadExplicitImagesArray || hadBrokenLegacyUrl) ? def?.image || '' : '');

    if (primaryImg && cleanImgs[0] !== primaryImg) {
      cleanImgs = [primaryImg, ...cleanImgs.filter((img) => img !== primaryImg)];
    }

    const explicitHpTrial = p.homepageImages?.trialImage
      ? normalizeImageUrl(p.homepageImages.trialImage)
      : '';
    const explicitHpPopular = p.homepageImages?.popularImage
      ? normalizeImageUrl(p.homepageImages.popularImage)
      : '';

    const cleanPacks = (p.packs || []).map((pk, idx) => {
      const pkImg = typeof pk.image === 'string' ? normalizeImageUrl(pk.image) : '';
      const defPk = def?.packs?.find((dp) => dp.id === pk.id) || def?.packs?.[idx];
      const isTrial = pk.id === 'trial' || idx === 0;
      const isPopular = pk.id === 'popular' || pk.isPopular || idx === 1;
      const hpRoleImg = isTrial ? explicitHpTrial : isPopular ? explicitHpPopular : '';
      const defFallback =
        !hadExplicitImagesArray || isBrokenOrExpiredImageUrl(pk.image) ? defPk?.image || '' : '';
      return {
        ...pk,
        image: pkImg || hpRoleImg || defFallback || primaryImg,
      };
    });

    const resolvedTrialImg =
      cleanPacks[0]?.image ||
      explicitHpTrial ||
      (!hadExplicitImagesArray ? def?.homepageImages?.trialImage || '' : '') ||
      primaryImg;
    const resolvedPopularImg =
      cleanPacks[1]?.image ||
      explicitHpPopular ||
      (!hadExplicitImagesArray ? def?.homepageImages?.popularImage || '' : '') ||
      primaryImg;

    const syncedSafety =
      p.safetyNotes !== undefined
        ? p.safetyNotes
        : p.returnPolicy !== undefined
        ? p.returnPolicy
        : def?.safetyNotes || '';

    return {
      ...p,
      image: primaryImg,
      images: cleanImgs,
      packs: cleanPacks,
      safetyNotes: syncedSafety,
      returnPolicy: syncedSafety,
      homepageImages: {
        ...(p.homepageImages || {}),
        coverImage: primaryImg,
        trialImage: resolvedTrialImg,
        popularImage: resolvedPopularImg,
        galleryImages: cleanImgs,
      },
      usage: Array.isArray(p.usage) ? p.usage : (def?.usage || []),
    };
  });
}

export const StoreContentProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { isAdmin } = useAuth();
  const lastLocalSaveTimeRef = React.useRef<number>(0);
  const lastLocalContentSaveTimeRef = React.useRef<number>(0);
  const lastLocalSaleSaveTimeRef = React.useRef<number>(0);
  const [isFirebaseSynced, setIsFirebaseSynced] = useState<boolean>(false);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(() => {
    try {
      return localStorage.getItem(LAST_SYNC_STORAGE_KEY);
    } catch {
      return null;
    }
  });

  const [storeOffers, setStoreOffers] = useState<StoreOffersConfig>(() => {
    try {
      const saved = localStorage.getItem(STORE_OFFERS_STORAGE_KEY);
      if (saved) return { ...DEFAULT_STORE_OFFERS, ...JSON.parse(saved) };
    } catch {}
    return DEFAULT_STORE_OFFERS;
  });

  // Load reviews with fallback
  const [reviews, setReviews] = useState<Review[]>(() => {
    try {
      const saved = localStorage.getItem(REVIEWS_STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.warn('Failed to load reviews from storage:', e);
    }
    return DEFAULT_REVIEWS;
  });

const DELETED_PRODUCTS_STORAGE_KEY = 'titan_deleted_product_ids_v2';

function getDeletedProductIds(): Set<string> {
  try {
    const raw = localStorage.getItem(DELETED_PRODUCTS_STORAGE_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) return new Set(arr);
    }
  } catch {}
  return new Set();
}

function addDeletedProductId(id: string) {
  try {
    const set = getDeletedProductIds();
    set.add(id);
    localStorage.setItem(DELETED_PRODUCTS_STORAGE_KEY, JSON.stringify(Array.from(set)));
  } catch {}
}

// Load products with fallback (strictly purging generic Unsplash images from memory)
  const [products, setProducts] = useState<Product[]>(() => {
    const deletedIds = getDeletedProductIds();
    try {
      const saved = localStorage.getItem(PRODUCTS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const filtered = parsed.filter((p: Product) => !deletedIds.has(p.id));
          if (filtered.length > 0) {
            return sanitizeProductsImages(filtered);
          }
        }
      }
    } catch (e) {
      console.warn('Failed to load products from storage:', e);
    }
    return sanitizeProductsImages(DEFAULT_PRODUCTS.filter((p) => !deletedIds.has(p.id)));
  });

  // Load content with fallback
  const [content, setContent] = useState<PageContentConfig>(() => {
    try {
      const saved = localStorage.getItem(CONTENT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        const heroData = { ...DEFAULT_PAGE_CONTENT.hero, ...parsed.hero };
        if (!heroData.productCardImageUrl || heroData.productCardImageUrl.includes('photo-1614850523296')) {
          heroData.productCardImageUrl = 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=1200&q=85';
        }
        if (!Array.isArray(heroData.pictures) || heroData.pictures.length === 0) {
          heroData.pictures = DEFAULT_HERO_PICTURES;
        }
        if (heroData.showWords === undefined) {
          heroData.showWords = false; // "no words required only picture transistion req"
        }
        const announcementData = { ...DEFAULT_PAGE_CONTENT.announcement, ...parsed.announcement };
        if (announcementData.text) {
          announcementData.text = announcementData.text.replace(/✨/g, '').trim();
        }

        const productBenefitsData = Array.isArray(parsed.productBenefits) && parsed.productBenefits.length > 0
          ? parsed.productBenefits
          : DEFAULT_PRODUCT_BENEFITS;

        const qualityTrustData = parsed.qualityTrust
          ? {
              ...DEFAULT_QUALITY_TRUST,
              ...parsed.qualityTrust,
              cards: Array.isArray(parsed.qualityTrust.cards) && parsed.qualityTrust.cards.length > 0
                ? parsed.qualityTrust.cards
                : DEFAULT_QUALITY_TRUST.cards,
            }
          : DEFAULT_QUALITY_TRUST;

        const logoData = sanitizeBrandLogo(parsed.logo);

        return {
          ...DEFAULT_PAGE_CONTENT,
          ...parsed,
          logo: logoData,
          hero: heroData,
          launchBanner: { ...DEFAULT_PAGE_CONTENT.launchBanner, ...parsed.launchBanner },
          announcement: announcementData,
          brandStory: { ...DEFAULT_PAGE_CONTENT.brandStory, ...parsed.brandStory },
          productBenefits: productBenefitsData,
          qualityTrust: qualityTrustData,
          footer: {
            ...DEFAULT_PAGE_CONTENT.footer,
            ...parsed.footer,
            address: (parsed.footer?.address || DEFAULT_PAGE_CONTENT.footer.address || '').replace(/Shiv Ram Traders/gi, 'Shri Ram Traders'),
            creditText: 'Designed by Supreme Ads',
            designedBy: 'Designed by Supreme Ads',
          },
          contact: parsed.contact
            ? {
                ...DEFAULT_CONTACT,
                ...parsed.contact,
                address: (parsed.contact.address || DEFAULT_CONTACT.address || '').replace(/Shiv Ram Traders/gi, 'Shri Ram Traders'),
              }
            : DEFAULT_CONTACT,
          faqs: Array.isArray(parsed.faqs) && parsed.faqs.length > 0 ? parsed.faqs : DEFAULT_FAQS,
          themeFont: parsed.themeFont ? { ...DEFAULT_THEME_FONT, ...parsed.themeFont } : DEFAULT_THEME_FONT,
          newYearSale: normalizeNewYearSaleConfig(parsed.newYearSale, DEFAULT_PRODUCTS),
        };
      }
    } catch (e) {
      console.warn('Failed to load content from storage:', e);
    }
    return DEFAULT_PAGE_CONTENT;
  });

  // Splash Screen state (disabled by default on mobile/storefront for instant LCP; still previewable from Admin Desk)
  const [showSplash, setShowSplash] = useState<boolean>(false);

  // Keep mutable refs of latest products & content so background pollers never read stale closures
  const productsRef = React.useRef<Product[]>(products);
  productsRef.current = products;
  const contentRef = React.useRef<PageContentConfig>(content);
  contentRef.current = content;

  // Orders State (loaded from Hostinger MariaDB when authenticated as admin)
  const [orders, setOrders] = useState<OrderRecord[]>([]);

  const applyServerStorePayload = useCallback((data: any, options: { force?: boolean } = {}) => {
    if (!data || !data.success) return;
    const forceApply = Boolean(options.force);
    const now = Date.now();
    const canApplyProducts = forceApply || now - lastLocalSaveTimeRef.current >= 30000;
    const canApplyContent = forceApply || now - lastLocalContentSaveTimeRef.current >= 30000;
    const canApplySale =
      forceApply || now - Math.max(lastLocalSaleSaveTimeRef.current, lastLocalContentSaveTimeRef.current) >= 30000;

    let cleanServerProducts = productsRef.current;
    if (Array.isArray(data.products) && data.products.length > 0) {
      const deletedIds = getDeletedProductIds();
      const active = data.products.filter((p: any) => !deletedIds.has(p.id));
      const clean = sanitizeProductsImages(active);
      if (canApplyProducts) {
        cleanServerProducts = clean;
        productsRef.current = clean;
        setProducts((prev) => (JSON.stringify(prev) === JSON.stringify(clean) ? prev : clean));
        try { localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(clean)); } catch {}
      }
    }
    if (Array.isArray(data.reviews) && data.reviews.length > 0) {
      setReviews((prev) => (JSON.stringify(prev) === JSON.stringify(data.reviews) ? prev : data.reviews));
      try { localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(data.reviews)); } catch {}
    }
    const incomingOffers = data.storeOffers || data.content?.storeOffers;
    if (incomingOffers && typeof incomingOffers === 'object' && canApplyContent) {
      const mergedOffers = { ...DEFAULT_STORE_OFFERS, ...incomingOffers };
      setStoreOffers(mergedOffers);
      try { localStorage.setItem(STORE_OFFERS_STORAGE_KEY, JSON.stringify(mergedOffers)); } catch {}
    }
    if (data.content && typeof data.content === 'object' && canApplyContent) {
      const incomingContact = data.content.contact ? { ...data.content.contact } : undefined;
      if (incomingContact) {
        if (!incomingContact.instagramUrl || incomingContact.instagramUrl === 'https://instagram.com/titan_shilajit') {
          incomingContact.instagramUrl = BRAND_CONTACT.instagramUrl;
        }
        if (!incomingContact.instagram || incomingContact.instagram === '@titan_shilajit') {
          incomingContact.instagram = BRAND_CONTACT.instagram;
        }
        if (incomingContact.address) {
          incomingContact.address = incomingContact.address.replace(/Shiv Ram Traders/gi, 'Shri Ram Traders');
        }
      }
      const incomingFooter = data.content.footer ? { ...data.content.footer } : undefined;
      if (incomingFooter && (!incomingFooter.instagramUrl || incomingFooter.instagramUrl === 'https://instagram.com/titan_shilajit')) {
        incomingFooter.instagramUrl = BRAND_CONTACT.instagramUrl;
      }
      if (incomingFooter?.address) {
        incomingFooter.address = incomingFooter.address.replace(/Shiv Ram Traders/gi, 'Shri Ram Traders');
      }
      const incomingFont = data.content.themeFont;
      const isUntouchedLegacyDefaultFont =
        incomingFont &&
        ((incomingFont.serifFont === 'Cormorant Garamond' &&
          incomingFont.sansFont === 'Plus Jakarta Sans' &&
          incomingFont.displayFont === 'Cinzel') ||
          (incomingFont.serifFont === 'Jost' &&
            incomingFont.sansFont === 'Jost' &&
            incomingFont.displayFont === 'Jost'));

      const productListForSale = cleanServerProducts.length > 0 ? cleanServerProducts : DEFAULT_PRODUCTS;

      const {
        products: _discardedProducts,
        reviews: _discardedReviews,
        storeOffers: _discardedOffers,
        ...cmsPayloadOnly
      } = data.content as Record<string, any>;

      setContent((prev) => ({
        ...prev,
        ...cmsPayloadOnly,
        logo: sanitizeBrandLogo({
          ...(prev.logo || {}),
          ...(cmsPayloadOnly.logo || {}),
        }),
        hero: {
          ...prev.hero,
          ...(cmsPayloadOnly.hero || {}),
        },
        footer: {
          ...prev.footer,
          ...(incomingFooter || {}),
          creditText: 'Designed by Supreme Ads',
          designedBy: 'Designed by Supreme Ads',
        },
        contact: incomingContact
          ? { ...DEFAULT_CONTACT, ...(prev.contact || {}), ...incomingContact }
          : (prev.contact || DEFAULT_CONTACT),
        themeFont: isUntouchedLegacyDefaultFont
          ? DEFAULT_THEME_FONT
          : incomingFont || DEFAULT_THEME_FONT,
        newYearSale: canApplySale
          ? normalizeNewYearSaleConfig(data.content.newYearSale || prev.newYearSale, productListForSale)
          : prev.newYearSale,
      }));
    }
    setIsFirebaseSynced(true);
    const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setLastSyncTime(nowStr);
    try { localStorage.setItem(LAST_SYNC_STORAGE_KEY, nowStr); } catch {}
  }, []);

  const refreshOrders = useCallback(async (): Promise<OrderRecord[]> => {
    if (!isAdmin) return [];
    try {
      const res = await authFetch('/api/orders');
      if (res.ok) {
        const data = await res.json();
        if (data?.success && Array.isArray(data.orders)) {
          setOrders(data.orders);
          return data.orders;
        }
      }
    } catch {}
    return [];
  }, [isAdmin]);

  // Server Synchronization (skips background/focus overwrites while Admin UI is open so active drafts never revert)
  useEffect(() => {
    let dbUnavailable = false;
    const syncStoreContentFromServer = async (force = false, reason: 'mount' | 'poll' | 'focus' = 'poll') => {
      if (typeof window !== 'undefined' && reason !== 'mount') {
        if (window.location.pathname.startsWith('/supreme-titanadmin')) {
          return;
        }
      }
      if (dbUnavailable && !force) return;
      try {
        const res = await fetch('/api/store-content', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (data?.code === 'DB_UNAVAILABLE') {
            dbUnavailable = true;
            if (Date.now() - lastLocalSaleSaveTimeRef.current >= 30000) {
              try {
                const saleRes = await fetch('/api/sale', { cache: 'no-store' });
                if (saleRes.ok) {
                  const saleJson = await saleRes.json();
                  if (saleJson?.sale) {
                    setContent((prev) => ({
                      ...prev,
                      newYearSale: normalizeNewYearSaleConfig(
                        { ...(prev.newYearSale || {}), ...saleJson.sale },
                        productsRef.current
                      ),
                    }));
                  }
                }
              } catch {}
            }
            return;
          }
          dbUnavailable = false;
          applyServerStorePayload(data);
        }
      } catch {
        // Fallback to local state cache if server is offline
      }
    };

    syncStoreContentFromServer(true, 'mount');
    const pollInterval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      syncStoreContentFromServer(false, 'poll');
    }, 120000);

    let lastFocusSyncAt = Date.now();
    const handleWindowFocus = () => {
      if (document.visibilityState === 'hidden') return;
      const now = Date.now();
      if (now - lastFocusSyncAt < 5000) return;
      lastFocusSyncAt = now;
      syncStoreContentFromServer(false, 'focus');
    };
    window.addEventListener('focus', handleWindowFocus);
    document.addEventListener('visibilitychange', handleWindowFocus);

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === PRODUCTS_STORAGE_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) {
            setProducts(sanitizeProductsImages(parsed));
          }
        } catch {}
      }
    };
    window.addEventListener('storage', handleStorageChange);

    return () => {
      clearInterval(pollInterval);
      window.removeEventListener('focus', handleWindowFocus);
      document.removeEventListener('visibilitychange', handleWindowFocus);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [applyServerStorePayload]);

  useEffect(() => {
    if (isAdmin) {
      refreshOrders();
    } else {
      setOrders([]);
    }
  }, [isAdmin, refreshOrders]);

  // Save to localStorage whenever state changes
  useEffect(() => {
    try {
      localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(reviews));
    } catch (e) {
      console.error('Error saving reviews to storage:', e);
    }
  }, [reviews]);

  // Save to localStorage whenever state changes
  useEffect(() => {
    try {
      localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(products));
    } catch (e) {
      console.error('Error saving products to storage:', e);
    }
  }, [products]);

  useEffect(() => {
    try {
      localStorage.setItem(CONTENT_STORAGE_KEY, JSON.stringify(content));
    } catch (e) {
      console.error('Error saving content to storage:', e);
    }
  }, [content]);

  // Helper to sync content changes directly to backend store
  const syncContentToServer = async (newContent: PageContentConfig): Promise<boolean> => {
    lastLocalContentSaveTimeRef.current = Date.now();
    let success = false;
    try {
      const {
        products: _p,
        reviews: _r,
        storeOffers: _o,
        ...cmsOnly
      } = newContent as PageContentConfig & { products?: unknown; reviews?: unknown; storeOffers?: unknown };
      const res = await authFetch('/api/store-content/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: cmsOnly }),
      });
      if (res.ok) success = true;
    } catch {}

    if (success) {
      lastLocalContentSaveTimeRef.current = Date.now();
      setIsFirebaseSynced(true);
      const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setLastSyncTime(nowStr);
      try { localStorage.setItem(LAST_SYNC_STORAGE_KEY, nowStr); } catch {}
    }
    return success;
  };

  const updateStoreOffers = async (updates: Partial<StoreOffersConfig>): Promise<boolean> => {
    const next = { ...storeOffers, ...updates };
    setStoreOffers(next);
    try { localStorage.setItem(STORE_OFFERS_STORAGE_KEY, JSON.stringify(next)); } catch {}
    try {
      const res = await authFetch('/api/store-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(next),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.settings) {
          setStoreOffers({ ...DEFAULT_STORE_OFFERS, ...data.settings });
        }
        return true;
      }
    } catch {}
    return false;
  };

  const saveAllToFirebase = async (): Promise<boolean> => {
    lastLocalSaveTimeRef.current = Date.now();
    lastLocalContentSaveTimeRef.current = Date.now();
    let productsOk = false;
    let contentOk = false;
    let reviewsOk = false;
    try {
      // Persist products sequentially first so store-runtime.json never encounters concurrent read-modify-write races
      const prodRes = await authFetch('/api/store-content/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ products: productsRef.current }),
      });
      if (prodRes.ok) {
        productsOk = true;
        const prodJson = await prodRes.json().catch(() => null);
        if (Array.isArray(prodJson?.products) && prodJson.products.length > 0) {
          const sanitized = sanitizeProductsImages(prodJson.products);
          productsRef.current = sanitized;
          setProducts(sanitized);
          try { localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(sanitized)); } catch {}
        }
      }

      const syncedHomepageProducts: Record<string, HomepageProductImageConfig> = {
        ...(contentRef.current.homepageProducts || {}),
      };
      for (const p of productsRef.current) {
        if (p?.id && p.homepageImages) {
          syncedHomepageProducts[p.id] = p.homepageImages;
        }
      }
      const {
        products: _p,
        reviews: _r,
        storeOffers: _o,
        ...strippedContent
      } = contentRef.current as PageContentConfig & { products?: unknown; reviews?: unknown; storeOffers?: unknown };
      const alignedContent: PageContentConfig = {
        ...strippedContent,
        homepageProducts: syncedHomepageProducts,
        newYearSale: strippedContent.newYearSale
          ? normalizeNewYearSaleConfig(strippedContent.newYearSale, productsRef.current)
          : strippedContent.newYearSale,
      };
      contentRef.current = alignedContent;
      setContent(alignedContent);
      try { localStorage.setItem(CONTENT_STORAGE_KEY, JSON.stringify(alignedContent)); } catch {}

      const saveRes = await authFetch('/api/store-content/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: alignedContent }),
      });
      if (saveRes.ok) contentOk = true;

      const revRes = await authFetch('/api/store-content/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reviews }),
      });
      if (revRes.ok) reviewsOk = true;
    } catch {}

    const allOk = productsOk && contentOk && reviewsOk;
    if (allOk) {
      lastLocalSaveTimeRef.current = Date.now();
      lastLocalContentSaveTimeRef.current = Date.now();
      setIsFirebaseSynced(true);
      const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setLastSyncTime(nowStr);
      try { localStorage.setItem(LAST_SYNC_STORAGE_KEY, nowStr); } catch {}
    }
    return allOk;
  };

  const refreshReviews = async (): Promise<boolean> => {
    try {
      const res = await fetch('/api/store-content', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.reviews) && data.reviews.length > 0) {
          setReviews(data.reviews);
          try { localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(data.reviews)); } catch {}
          return true;
        }
      }
    } catch {}
    return false;
  };

  const refreshStoreData = async (): Promise<boolean> => {
    try {
      const res = await fetch('/api/store-content', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        applyServerStorePayload(data, { force: true });
        return true;
      }
    } catch {}
    return false;
  };

  const clearStoreCache = async (): Promise<boolean> => {
    try {
      [
        PRODUCTS_STORAGE_KEY,
        CONTENT_STORAGE_KEY,
        REVIEWS_STORAGE_KEY,
        STORE_OFFERS_STORAGE_KEY,
        LAST_SYNC_STORAGE_KEY,
      ].forEach((k) => localStorage.removeItem(k));
    } catch {}

    try {
      if (typeof caches !== 'undefined' && caches.keys) {
        const cacheNames = await caches.keys();
        await Promise.all(cacheNames.map((name) => caches.delete(name)));
      }
    } catch {}

    const refreshed = await refreshStoreData();
    if (!refreshed) {
      setProducts((prev) => sanitizeProductsImages(prev));
      setContent((prev) => ({
        ...prev,
        newYearSale: normalizeNewYearSaleConfig(prev.newYearSale, products),
      }));
    }
    return true;
  };

  const testFirestoreConnection = async (): Promise<{ success: boolean; message: string }> => {
    try {
      const res = await fetch('/api/health');
      const data = await res.json().catch(() => ({}));
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      if (res.ok && data?.database === 'connected') {
        setLastSyncTime(timeStr);
        setIsFirebaseSynced(true);
        return {
          success: true,
          message: `Hostinger MariaDB & API connected! Verified at ${timeStr}`,
        };
      }
      return {
        success: false,
        message: data?.reason || 'Hostinger MariaDB is not reachable from this environment.',
      };
    } catch (err: any) {
      return {
        success: false,
        message: `Backend connection error: ${err?.message || 'Unable to reach /api/health'}`,
      };
    }
  };

  const pullFromHostinger = async (_remoteUrl?: string): Promise<{ success: boolean; message: string; details?: any }> => {
    try {
      const [contentOk, fetchedOrders] = await Promise.all([
        refreshStoreData(),
        isAdmin ? refreshOrders() : Promise.resolve([]),
      ]);
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      if (contentOk) {
        return {
          success: true,
          message: `Synced live data from Hostinger MariaDB at ${timeStr}.`,
          details: { ordersCount: fetchedOrders.length },
        };
      }
      return {
        success: false,
        message: 'Could not reach Hostinger MariaDB /api/store-content endpoint.',
      };
    } catch (err: any) {
      return {
        success: false,
        message: err?.message || 'Hostinger sync failed.',
      };
    }
  };

  const triggerSplash = () => setShowSplash(true);
  const closeSplash = () => {
    setShowSplash(false);
    try {
      sessionStorage.setItem(SPLASH_SEEN_KEY, 'true');
    } catch (e) {}
  };

  // Inventory Stock & Low Stock Calculation (< 20 pcs)
  const lowStockProducts = products.filter(
    (p) => (p.stockQty !== undefined && p.stockQty < 20) || !p.inStock
  );
  const lowStockCount = lowStockProducts.length;

  // Product mutations (MariaDB primary via authFetch)
  const addProduct = async (newProduct: Product): Promise<boolean> => {
    lastLocalSaveTimeRef.current = Date.now();
    const sanitizedProduct: Product = {
      ...newProduct,
      inStock: (newProduct.stockQty ?? 50) > 0 ? Boolean(newProduct.inStock) : false,
      stockQty: newProduct.stockQty ?? 50,
    };
    const updated = [sanitizedProduct, ...productsRef.current];
    productsRef.current = updated;
    setProducts(updated);
    try { localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(updated)); } catch {}
    let success = false;
    try {
      const res = await authFetch('/api/store-content/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ products: updated }),
      });
      if (res.ok) {
        success = true;
        const resData = await res.json().catch(() => null);
        if (Array.isArray(resData?.products) && resData.products.length > 0) {
          const sanitized = sanitizeProductsImages(resData.products);
          productsRef.current = sanitized;
          setProducts(sanitized);
          try { localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(sanitized)); } catch {}
        }
      }
    } catch {}
    lastLocalSaveTimeRef.current = Date.now();
    if (success) setIsFirebaseSynced(true);
    return success;
  };

  const updateProduct = async (id: string, updates: Partial<Product>): Promise<boolean> => {
    lastLocalSaveTimeRef.current = Date.now();
    const baseList = productsRef.current;
    const updated = baseList.map((item) => {
      if (item.id !== id) return item;
      const nextStock = updates.stockQty !== undefined ? updates.stockQty : item.stockQty;
      const nextInStock = updates.inStock !== undefined
        ? updates.inStock
        : (nextStock !== undefined ? nextStock > 0 : item.inStock);

      const mergedImages = updates.images !== undefined ? updates.images : item.images;
      const cleanImages = (mergedImages || [])
        .map((img) => normalizeImageUrl(typeof img === 'string' ? img : ''))
        .filter(Boolean);
      const explicitCover = updates.image !== undefined ? normalizeImageUrl(updates.image) : '';
      const primaryImg = explicitCover || cleanImages[0] || '';
      if (primaryImg && cleanImages[0] !== primaryImg) {
        cleanImages.unshift(primaryImg);
      }

      const mergedPacks = updates.packs !== undefined ? updates.packs : item.packs;
      const cleanPacks = (mergedPacks || []).map((pk) => {
        const pkImg = pk.image ? normalizeImageUrl(pk.image) : '';
        return {
          ...pk,
          image: pkImg || primaryImg,
        };
      });

      const resolvedHomepageImages =
        updates.homepageImages !== undefined
          ? {
              ...(item.homepageImages || {}),
              ...updates.homepageImages,
              coverImage: updates.homepageImages.coverImage !== undefined
                ? normalizeImageUrl(updates.homepageImages.coverImage)
                : primaryImg,
              trialImage: updates.homepageImages.trialImage !== undefined
                ? normalizeImageUrl(updates.homepageImages.trialImage)
                : (cleanPacks[0]?.image || primaryImg),
              popularImage: updates.homepageImages.popularImage !== undefined
                ? normalizeImageUrl(updates.homepageImages.popularImage)
                : (cleanPacks[1]?.image || primaryImg),
              galleryImages: Array.isArray(updates.homepageImages.galleryImages)
                ? updates.homepageImages.galleryImages.map((u) => normalizeImageUrl(u)).filter(Boolean)
                : cleanImages,
            }
          : (updates.images !== undefined || updates.image !== undefined || updates.packs !== undefined)
          ? {
              ...(item.homepageImages || {}),
              coverImage: primaryImg,
              trialImage: cleanPacks[0]?.image || primaryImg,
              popularImage: cleanPacks[1]?.image || primaryImg,
              galleryImages: cleanImages,
            }
          : item.homepageImages;

      const resolvedPrimaryImg =
        updates.image !== undefined
          ? explicitCover || cleanImages[0] || ''
          : primaryImg || normalizeImageUrl(item.image) || '';

      const nextSafety =
        updates.safetyNotes !== undefined
          ? updates.safetyNotes
          : updates.returnPolicy !== undefined
          ? updates.returnPolicy
          : item.safetyNotes;

      return {
        ...item,
        ...updates,
        safetyNotes: nextSafety,
        returnPolicy: nextSafety,
        image: resolvedPrimaryImg,
        images: cleanImages,
        packs: cleanPacks,
        homepageImages: resolvedHomepageImages,
        stockQty: nextStock,
        inStock: (nextStock !== undefined && nextStock <= 0) ? false : nextInStock,
      };
    });

    productsRef.current = updated;
    setProducts(updated);
    try { localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(updated)); } catch {}

    // Keep mirrored homepageProducts map & New Year Sale trial photos aligned with product edits
    lastLocalSaleSaveTimeRef.current = Date.now();
    lastLocalContentSaveTimeRef.current = Date.now();
    const updatedTarget = updated.find((u) => u.id === id);
    setContent((prev) => {
      const nextHomepageProducts = updatedTarget?.homepageImages
        ? {
            ...(prev.homepageProducts || {}),
            [id]: updatedTarget.homepageImages,
          }
        : prev.homepageProducts;
      const nextSale = prev.newYearSale
        ? normalizeNewYearSaleConfig(prev.newYearSale, updated)
        : prev.newYearSale;
      const nextContent: PageContentConfig = {
        ...prev,
        homepageProducts: nextHomepageProducts,
        newYearSale: nextSale,
      };
      contentRef.current = nextContent;
      try { localStorage.setItem(CONTENT_STORAGE_KEY, JSON.stringify(nextContent)); } catch {}
      return nextContent;
    });

    let success = false;
    try {
      const res = await authFetch('/api/store-content/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ products: updated }),
      });
      if (res.ok) {
        success = true;
        const resData = await res.json();
        if (Array.isArray(resData?.products) && resData.products.length > 0) {
          const sanitized = sanitizeProductsImages(resData.products);
          productsRef.current = sanitized;
          setProducts(sanitized);
          try { localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(sanitized)); } catch {}
        }
      }
    } catch {}
    lastLocalSaveTimeRef.current = Date.now();
    if (success) setIsFirebaseSynced(true);
    return success;
  };

  const updateProductStock = async (id: string, qty: number): Promise<boolean> => {
    return await updateProduct(id, { stockQty: Math.max(0, qty), inStock: qty > 0 });
  };

  const toggleProductInStock = async (id: string): Promise<boolean> => {
    const target = products.find((p) => p.id === id);
    if (!target) return false;
    return await updateProduct(id, { inStock: !target.inStock });
  };

  const deleteProduct = async (id: string): Promise<boolean> => {
    lastLocalSaveTimeRef.current = Date.now();
    addDeletedProductId(id);
    const updated = productsRef.current.filter((item) => item.id !== id);
    productsRef.current = updated;
    setProducts(updated);
    try { localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(updated)); } catch {}
    let success = false;
    try {
      const res = await authFetch(`/api/store-content/products/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
      });
      if (res.ok) success = true;
    } catch {}
    lastLocalSaveTimeRef.current = Date.now();
    if (success) setIsFirebaseSynced(true);
    return success;
  };

  // Reviews actions (MariaDB API)
  const addReview = async (newReview: Review): Promise<boolean> => {
    const updated = [newReview, ...reviews];
    setReviews(updated);
    try {
      localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(updated));
    } catch {}

    let synced = false;
    try {
      const productSlugOrId = encodeURIComponent(newReview.productId || products[0]?.id || 'titan-shilajit-resin');
      const res = await fetch(`/api/products/${productSlugOrId}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newReview),
      });
      if (res.ok) synced = true;
    } catch {}

    if (synced) setIsFirebaseSynced(true);
    return true;
  };

  const updateReview = async (id: string, updates: Partial<Review>): Promise<boolean> => {
    const updated = reviews.map((r) => (r.id === id ? { ...r, ...updates } : r));
    setReviews(updated);
    let success = false;
    try {
      const res = await authFetch('/api/store-content/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reviews: updated }),
      });
      if (res.ok) success = true;
    } catch {}
    if (success) setIsFirebaseSynced(true);
    return success;
  };

  const deleteReview = async (id: string): Promise<boolean> => {
    const updated = reviews.filter((r) => r.id !== id);
    setReviews(updated);
    let success = false;
    try {
      const res = await authFetch('/api/store-content/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reviews: updated }),
      });
      if (res.ok) success = true;
    } catch {}
    if (success) setIsFirebaseSynced(true);
    return success;
  };

  const resetReviewsToDefault = async (): Promise<boolean> => {
    setReviews(DEFAULT_REVIEWS);
    let success = false;
    try {
      const res = await authFetch('/api/store-content/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reviews: DEFAULT_REVIEWS }),
      });
      if (res.ok) success = true;
    } catch {}
    if (success) setIsFirebaseSynced(true);
    return success;
  };

  // Check if phone or email has placed an order previously via MariaDB endpoint
  const checkCustomerFirstOrder = async (
    mobileOrEmail: string
  ): Promise<{ isFirstOrder: boolean; previousOrderCount: number; message?: string }> => {
    const cleanQuery = mobileOrEmail.trim().toLowerCase().replace(/[^a-z0-9@.]/g, '');
    if (!cleanQuery) {
      return { isFirstOrder: true, previousOrderCount: 0 };
    }

    try {
      const serverRes = await fetch(`/api/orders/check-customer?query=${encodeURIComponent(cleanQuery)}`);
      if (serverRes.ok) {
        const serverData = await serverRes.json();
        const count = Number(serverData?.count || 0);
        if (serverData?.hasPreviousOrders || count > 0) {
          return {
            isFirstOrder: false,
            previousOrderCount: count || 1,
            message: 'Previous order found in Titan records with this mobile number or email ID.',
          };
        }
      }
    } catch {}

    return { isFirstOrder: true, previousOrderCount: 0 };
  };

  // Record server-confirmed order into local context state (MariaDB persistence is handled by POST /api/orders/confirm)
  const recordOrder = async (
    orderInput: Omit<OrderRecord, 'id' | 'createdAt'> & { id?: string; createdAt?: string }
  ): Promise<string> => {
    const newId = orderInput.id || `ord-${Date.now()}`;
    const fullOrder: OrderRecord = {
      ...orderInput,
      id: newId,
      createdAt: orderInput.createdAt || new Date().toISOString(),
    };
    setOrders((prev) => {
      if (prev.some((o) => o.id === newId || o.orderNumber === fullOrder.orderNumber)) {
        return prev;
      }
      return [fullOrder, ...prev];
    });
    return newId;
  };

  const resetProductsToDefault = () => {
    productsRef.current = DEFAULT_PRODUCTS;
    setProducts(DEFAULT_PRODUCTS);
    localStorage.removeItem(PRODUCTS_STORAGE_KEY);
    authFetch('/api/store-content/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ products: DEFAULT_PRODUCTS }),
    }).catch(() => {});
  };

  // Helper that commits content synchronously into ref, state & localStorage before persisting to MariaDB
  const commitContentAndSync = async (
    updater: (curr: PageContentConfig) => PageContentConfig
  ): Promise<boolean> => {
    const newContent = updater(contentRef.current);
    contentRef.current = newContent;
    setContent(newContent);
    try {
      localStorage.setItem(CONTENT_STORAGE_KEY, JSON.stringify(newContent));
    } catch {}
    return await syncContentToServer(newContent);
  };

  // Content mutations (stale-closure safe + MariaDB awaited)
  const updateHeroBanner = (updates: Partial<HeroBannerConfig>): Promise<boolean> =>
    commitContentAndSync((curr) => ({
      ...curr,
      hero: { ...curr.hero, ...updates },
    }));

  const updateLaunchBanner = (updates: Partial<LaunchBannerConfig>): Promise<boolean> =>
    commitContentAndSync((curr) => ({
      ...curr,
      launchBanner: { ...curr.launchBanner, ...updates },
    }));

  const updateAnnouncementBar = (updates: Partial<AnnouncementBarConfig>): Promise<boolean> =>
    commitContentAndSync((curr) => ({
      ...curr,
      announcement: { ...curr.announcement, ...updates },
    }));

  const updateBrandStory = (updates: Partial<BrandStoryConfig>): Promise<boolean> =>
    commitContentAndSync((curr) => ({
      ...curr,
      brandStory: { ...curr.brandStory, ...updates },
    }));

  const updateTrustStripItem = (index: number, title: string, subtitle: string): Promise<boolean> =>
    commitContentAndSync((curr) => {
      const nextStrip = [...(curr.trustStrip || [])];
      if (nextStrip[index]) {
        nextStrip[index] = { title, subtitle };
      }
      return { ...curr, trustStrip: nextStrip };
    });

  const updateProductBenefits = (cards: BenefitCard[]): Promise<boolean> =>
    commitContentAndSync((curr) => ({
      ...curr,
      productBenefits: cards,
    }));

  const updateBenefitCard = async (cardId: string, updates: Partial<BenefitCard>): Promise<boolean> => {
    const updatedCards = (contentRef.current.productBenefits || []).map((card) =>
      card.id === cardId ? { ...card, ...updates } : card
    );
    return await updateProductBenefits(updatedCards);
  };

  const updateProductBenefitCard = updateBenefitCard;

  const resetProductBenefitsToDefault = async (): Promise<boolean> => {
    return await updateProductBenefits(DEFAULT_PRODUCT_BENEFITS);
  };

  const updateQualityTrust = (updates: Partial<QualityTrustConfig>): Promise<boolean> =>
    commitContentAndSync((curr) => ({
      ...curr,
      qualityTrust: {
        ...curr.qualityTrust,
        ...updates,
        cards: updates.cards || curr.qualityTrust.cards,
      },
    }));

  const updateQualityTrustCard = async (cardId: string, updates: Partial<QualityTrustCard>): Promise<boolean> => {
    const updatedCards = (contentRef.current.qualityTrust?.cards || []).map((card) =>
      card.id === cardId ? { ...card, ...updates } : card
    );
    return await updateQualityTrust({ cards: updatedCards });
  };

  const addQualityTrustCard = async (card: Omit<QualityTrustCard, 'id'>): Promise<boolean> => {
    const newCard: QualityTrustCard = {
      ...card,
      id: `qt-${Date.now()}`,
    };
    return await updateQualityTrust({
      cards: [...(contentRef.current.qualityTrust?.cards || DEFAULT_QUALITY_TRUST.cards), newCard],
    });
  };

  const deleteQualityTrustCard = async (cardId: string): Promise<boolean> => {
    return await updateQualityTrust({
      cards: (contentRef.current.qualityTrust?.cards || []).filter((c) => c.id !== cardId),
    });
  };

  const resetQualityTrustToDefault = async (): Promise<boolean> => {
    return await updateQualityTrust(DEFAULT_QUALITY_TRUST);
  };

  const updateBrandLogo = (updates: Partial<BrandLogoConfig>): Promise<boolean> =>
    commitContentAndSync((curr) => ({
      ...curr,
      logo: { ...(curr.logo || DEFAULT_BRAND_LOGO), ...updates },
    }));

  const updatePageContent = <K extends keyof PageContentConfig>(
    section: K,
    updates: Partial<PageContentConfig[K]>
  ): Promise<boolean> =>
    commitContentAndSync((curr) => ({
      ...curr,
      [section]: { ...(curr[section] as object), ...(updates as object) } as PageContentConfig[K],
    }));

  const updateContact = async (updates: Partial<ContactConfig>): Promise<boolean> => {
    return await commitContentAndSync((curr) => {
      let cleanPhoneRaw = updates.phoneRaw;
      if (updates.whatsappNumber && !cleanPhoneRaw) {
        cleanPhoneRaw = updates.whatsappNumber.replace(/[^0-9]/g, '');
      }
      if (updates.phone && !cleanPhoneRaw) {
        cleanPhoneRaw = updates.phone.replace(/[^0-9]/g, '');
      }

      const currentContact = curr.contact || DEFAULT_CONTACT;
      const newContact: ContactConfig = {
        ...currentContact,
        ...updates,
        phoneRaw: cleanPhoneRaw || currentContact.phoneRaw,
        whatsappNumber: updates.whatsappNumber || currentContact.whatsappNumber || cleanPhoneRaw || currentContact.phoneRaw,
      };

      const newFooter = {
        ...curr.footer,
        location: updates.location || updates.address || curr.footer.location,
        phoneDisplay: updates.phoneDisplay || updates.phone || curr.footer.phoneDisplay,
        email: updates.email || curr.footer.email,
        address: updates.address || curr.footer.address || newContact.address,
        instagramUrl: updates.instagramUrl || curr.footer.instagramUrl || newContact.instagramUrl,
        facebookUrl: updates.facebookUrl || curr.footer.facebookUrl || newContact.facebookUrl,
      };

      return {
        ...curr,
        contact: newContact,
        footer: newFooter,
      };
    });
  };

  const updateHomepageProductImages = async (
    productId: string,
    config: HomepageProductImageConfig
  ): Promise<boolean> => {
    lastLocalSaveTimeRef.current = Date.now();
    lastLocalContentSaveTimeRef.current = Date.now();
    lastLocalSaleSaveTimeRef.current = Date.now();
    const currentProducts = productsRef.current;
    const target = currentProducts.find((p) => p.id === productId);
    if (!target) return false;

    const mergedImages: HomepageProductImageConfig = {
      coverImage:
        config.coverImage !== undefined
          ? normalizeImageUrl(config.coverImage)
          : normalizeImageUrl(target.homepageImages?.coverImage || ''),
      trialImage:
        config.trialImage !== undefined
          ? normalizeImageUrl(config.trialImage)
          : normalizeImageUrl(target.homepageImages?.trialImage || ''),
      popularImage:
        config.popularImage !== undefined
          ? normalizeImageUrl(config.popularImage)
          : normalizeImageUrl(target.homepageImages?.popularImage || ''),
      galleryImages:
        config.galleryImages !== undefined
          ? config.galleryImages.map((u) => normalizeImageUrl(u)).filter(Boolean)
          : (target.homepageImages?.galleryImages || []).map((u) => normalizeImageUrl(u)).filter(Boolean),
      customBadge: config.customBadge !== undefined ? config.customBadge : (target.homepageImages?.customBadge || ''),
    };

    // 1. Update product object in state and persist to products store
    const productUpdates: Partial<Product> = {
      homepageImages: mergedImages,
    };
    const extraImages = [
      mergedImages.coverImage,
      mergedImages.trialImage,
      mergedImages.popularImage,
      ...(mergedImages.galleryImages || []),
    ].filter(Boolean);

    if (extraImages.length > 0 || config.galleryImages !== undefined || config.coverImage !== undefined) {
      productUpdates.images = Array.from(new Set(extraImages));
    }
    productUpdates.image = mergedImages.coverImage || extraImages[0] || '';

    if (target.packs && target.packs.length > 0) {
      productUpdates.packs = target.packs.map((pk, idx) => {
        const isTrial = pk.id === 'trial' || idx === 0;
        const isPopular = pk.id === 'popular' || pk.isPopular || idx === 1;
        if (isTrial && config.trialImage !== undefined) {
          return { ...pk, image: mergedImages.trialImage || mergedImages.coverImage || pk.image };
        }
        if (isPopular && config.popularImage !== undefined) {
          return { ...pk, image: mergedImages.popularImage || mergedImages.coverImage || pk.image };
        }
        return pk;
      });
    }

    const productOk = await updateProduct(productId, productUpdates);

    // 2. Also keep a mirrored map in content.homepageProducts for dual-redundant backup
    const currentContent = contentRef.current;
    const newOverrides: Record<string, HomepageProductImageConfig> = {
      ...(currentContent.homepageProducts || {}),
      [productId]: mergedImages,
    };
    const updatedProductsList = productsRef.current.map((p) =>
      p.id === productId
        ? { ...p, ...productUpdates, homepageImages: mergedImages }
        : p
    );
    const newContent: PageContentConfig = {
      ...currentContent,
      homepageProducts: newOverrides,
      newYearSale: currentContent.newYearSale
        ? normalizeNewYearSaleConfig(currentContent.newYearSale, updatedProductsList)
        : currentContent.newYearSale,
    };
    contentRef.current = newContent;
    setContent(newContent);
    try {
      localStorage.setItem(CONTENT_STORAGE_KEY, JSON.stringify(newContent));
    } catch {}
    const contentOk = await syncContentToServer(newContent);

    return productOk && contentOk;
  };

  // Dynamic Font CSS Variables (supports both geometric sans like Jost and classic serifs)
  useEffect(() => {
    const fonts = content.themeFont || DEFAULT_THEME_FONT;
    const sansFonts = new Set([
      'Jost',
      'DM Sans',
      'Plus Jakarta Sans',
      'Outfit',
      'Manrope',
      'Inter',
      'Montserrat',
      'Syne',
    ]);
    const formatFontVar = (name: string) =>
      sansFonts.has(name)
        ? `"${name}", ui-sans-serif, system-ui, -apple-system, sans-serif`
        : `"${name}", Georgia, serif`;

    if (typeof document !== 'undefined') {
      const root = document.documentElement;
      if (fonts.serifFont) {
        root.style.setProperty('--font-serif', formatFontVar(fonts.serifFont));
      }
      if (fonts.sansFont) {
        root.style.setProperty('--font-sans', formatFontVar(fonts.sansFont));
      }
      if (fonts.displayFont) {
        root.style.setProperty('--font-display', formatFontVar(fonts.displayFont));
      }
    }
  }, [content.themeFont]);

  const updateFaqItem = async (id: string, updates: Partial<FaqItem>): Promise<boolean> => {
    const currentFaqs = content.faqs || DEFAULT_FAQS;
    const newFaqs = currentFaqs.map((f) => (f.id === id ? { ...f, ...updates } : f));
    const newContent = { ...content, faqs: newFaqs };
    setContent(newContent);
    try {
      localStorage.setItem(CONTENT_STORAGE_KEY, JSON.stringify(newContent));
    } catch {}
    return await syncContentToServer(newContent);
  };

  const addFaqItem = async (faq: Omit<FaqItem, 'id'>): Promise<boolean> => {
    const currentFaqs = content.faqs || DEFAULT_FAQS;
    const newFaq: FaqItem = {
      ...faq,
      id: `faq-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    };
    const newFaqs = [newFaq, ...currentFaqs];
    const newContent = { ...content, faqs: newFaqs };
    setContent(newContent);
    try {
      localStorage.setItem(CONTENT_STORAGE_KEY, JSON.stringify(newContent));
    } catch {}
    return await syncContentToServer(newContent);
  };

  const deleteFaqItem = async (id: string): Promise<boolean> => {
    const currentFaqs = content.faqs || DEFAULT_FAQS;
    const newFaqs = currentFaqs.filter((f) => f.id !== id);
    const newContent = { ...content, faqs: newFaqs };
    setContent(newContent);
    try {
      localStorage.setItem(CONTENT_STORAGE_KEY, JSON.stringify(newContent));
    } catch {}
    return await syncContentToServer(newContent);
  };

  const resetFaqsToDefault = async (): Promise<boolean> => {
    const newContent = { ...content, faqs: DEFAULT_FAQS };
    setContent(newContent);
    try {
      localStorage.setItem(CONTENT_STORAGE_KEY, JSON.stringify(newContent));
    } catch {}
    return await syncContentToServer(newContent);
  };

  const updateThemeFont = (updates: Partial<ThemeFontConfig>): Promise<boolean> =>
    commitContentAndSync((curr) => ({
      ...curr,
      themeFont: { ...(curr.themeFont || DEFAULT_THEME_FONT), ...updates },
    }));

  const updateNewYearSale = async (updates: Partial<NewYearSaleConfig>): Promise<boolean> => {
    lastLocalSaleSaveTimeRef.current = Date.now();
    lastLocalContentSaveTimeRef.current = Date.now();
    const baseContent = contentRef.current;
    const baseProducts = productsRef.current;
    const currentSale = baseContent.newYearSale || DEFAULT_NEW_YEAR_SALE;
    const nextSale: NewYearSaleConfig = normalizeNewYearSaleConfig(
      { ...currentSale, ...updates },
      baseProducts
    );
    const newContent: PageContentConfig = { ...baseContent, newYearSale: nextSale };
    contentRef.current = newContent;
    setContent(newContent);
    try {
      localStorage.setItem(CONTENT_STORAGE_KEY, JSON.stringify(newContent));
    } catch {}
    let saved = false;
    try {
      const res = await authFetch('/api/sale/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sale: nextSale }),
      });
      if (res.ok) saved = true;
    } catch {}
    const contentSaved = await syncContentToServer(newContent);
    lastLocalSaleSaveTimeRef.current = Date.now();
    lastLocalContentSaveTimeRef.current = Date.now();
    return saved && contentSaved;
  };

  const resetAllContent = async (): Promise<boolean> => {
    contentRef.current = DEFAULT_PAGE_CONTENT;
    setContent(DEFAULT_PAGE_CONTENT);
    localStorage.removeItem(CONTENT_STORAGE_KEY);
    return await syncContentToServer(DEFAULT_PAGE_CONTENT);
  };

  return (
    <StoreContentContext.Provider
      value={{
        products,
        content,
        storeOffers,
        updateStoreOffers,
        showSplash,
        isFirebaseSynced,
        lastSyncTime,
        triggerSplash,
        closeSplash,
        addProduct,
        updateProduct,
        updateProductStock,
        toggleProductInStock,
        deleteProduct,
        resetProductsToDefault,
        lowStockProducts,
        lowStockCount,
        orders,
        refreshOrders,
        recordOrder,
        checkCustomerFirstOrder,
        updateBrandLogo,
        updateHeroBanner,
        updateLaunchBanner,
        updateAnnouncementBar,
        updateBrandStory,
        updateTrustStripItem,
        updateProductBenefits,
        updateBenefitCard,
        updateProductBenefitCard,
        resetProductBenefitsToDefault,
        updateQualityTrust,
        updateQualityTrustCard,
        addQualityTrustCard,
        deleteQualityTrustCard,
        resetQualityTrustToDefault,
        updatePageContent,
        updateHomepageProductImages,
        updateContact,
        faqs: content.faqs || DEFAULT_FAQS,
        updateFaqItem,
        addFaqItem,
        deleteFaqItem,
        resetFaqsToDefault,
        updateThemeFont,
        updateNewYearSale,
        reviews,
        setReviews,
        addReview,
        updateReview,
        deleteReview,
        resetReviewsToDefault,
        refreshReviews,
        refreshStoreData,
        clearStoreCache,
        saveAllToFirebase,
        testFirestoreConnection,
        pullFromHostinger,
        resetAllContent,
      }}
    >
      {children}
    </StoreContentContext.Provider>
  );
};

export const useStoreContent = () => {
  const ctx = useContext(StoreContentContext);
  if (!ctx) {
    throw new Error('useStoreContent must be used within a StoreContentProvider');
  }
  return ctx;
};
