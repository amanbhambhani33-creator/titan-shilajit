export const BRAND_CONTACT = {
  name: 'Titan Shilajit',
  tagline: 'Raw Geological Gold of the High Himalayas',
  phone: '+91 99584 74229',
  phoneRaw: '919958474229',
  phoneDisplay: '99584 74229',
  whatsappNumber: '919958474229',
  email: 'concierge@titanshilajit.com',
  instagram: '@srtwellbeing.official',
  instagramUrl: 'https://www.instagram.com/srtwellbeing.official?gwpx=NGV3OWgxOHVybnJy',
  facebookUrl: 'https://facebook.com/titanshilajit',
  location: 'Delhi, India',
  address: 'Shri Ram Traders, Delhi, India - 110006',
  hours: 'Monday – Saturday: 9:00 AM – 8:00 PM IST',
  shippingTime: 'Dispatched within 24 hours across India (2–4 business days delivery)'
};

/**
 * Returns dynamic contact values configured in Admin with fallback to default BRAND_CONTACT
 */
export function getStoredBrandContact() {
  try {
    const raw = localStorage.getItem('titan_store_content_v6');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.contact) {
        const storedIg = parsed.contact.instagramUrl;
        const igUrl =
          !storedIg || storedIg === 'https://instagram.com/titan_shilajit'
            ? BRAND_CONTACT.instagramUrl
            : storedIg;
        return {
          ...BRAND_CONTACT,
          ...parsed.contact,
          phoneRaw: parsed.contact.phoneRaw || parsed.contact.whatsappNumber || BRAND_CONTACT.phoneRaw,
          phoneDisplay: parsed.contact.phoneDisplay || parsed.contact.phone || BRAND_CONTACT.phoneDisplay,
          address: (parsed.contact.address || parsed.contact.location || BRAND_CONTACT.address).replace(/Shiv Ram Traders/gi, 'Shri Ram Traders'),
          instagram:
            !parsed.contact.instagram || parsed.contact.instagram === '@titan_shilajit'
              ? BRAND_CONTACT.instagram
              : parsed.contact.instagram,
          instagramUrl: igUrl,
          facebookUrl: parsed.contact.facebookUrl || BRAND_CONTACT.facebookUrl,
        };
      }
    }
  } catch {}
  return BRAND_CONTACT;
}

export const TRUST_STRIP_ITEMS = [
  {
    title: '16,000+ FT HIGH HARVEST',
    subtitle: 'Wild-gathered from sheer granite fissures in Kashmir & Ladakh peaks'
  },
  {
    title: 'TRIPHALA PURIFICATION',
    subtitle: 'Slow-filtered through pristine Triphala decoction and sun-cured over 40 days'
  },
  {
    title: '74.4% FULVIC ACID (RESIN COA)',
    subtitle: 'Batch HHC-SRSR-09/26-01 Titrimetric result (spec NLT 70.0%)'
  },
  {
    title: 'BATCH COA PUBLISHED (ICP-MS)',
    subtitle: 'Herbified Healthcare COAs complying with arsenic, lead, mercury & cadmium limits'
  }
];

export const SHILAJIT_BENEFITS = [
  {
    id: 'energy',
    title: 'Cellular ATP Surge',
    tagline: 'Mitochondrial Awakening',
    description: 'Fulvic molecules act as biological conduits, carrying ionic micro-minerals straight to your cells to ignite natural, calm energy that never crashes.'
  },
  {
    id: 'stamina',
    title: 'Unbreakable Stamina',
    tagline: 'Mountain Resilience',
    description: 'Revered for three thousand years by Himalayan yogis and warriors to maintain relentless physical endurance and sustained lung capacity.'
  },
  {
    id: 'strength',
    title: 'Deep Muscular Vigor',
    tagline: 'Dense Bio-Minerals',
    description: 'Supplies 84+ elemental trace minerals that nourish deep skeletal tissues, accelerate workout recovery, and maintain core physical power.'
  },
  {
    id: 'focus',
    title: 'Razor-Sharp Cognitive Calm',
    tagline: 'Lucid Mind',
    description: 'Active dibenzo-alpha-pyrones soothe everyday neurological fatigue, fostering deep flow states and crystal-clear decision making.'
  },
  {
    id: 'wellness',
    title: 'Peak Nutrient Assimilation',
    tagline: 'Ayurvedic Yogavahi',
    description: 'Classical Ayurvedic texts praise Shilajit as the ultimate "Yogavahi"—a potent catalyst that amplifies the absorption of every meal and nutrient.'
  },
  {
    id: 'stress',
    title: 'Adaptogenic Hormonal Balance',
    tagline: 'Stress Shield',
    description: 'A sovereign Rasayana that recalibrates your cortisol response, shielding the nervous system from modern sensory overload and burnout.'
  },
  {
    id: 'recovery',
    title: 'Rapid Tissue Restoration',
    tagline: 'Post-Exertion Care',
    description: 'Instantly replenishes depleted ionic electrolytes and trace minerals, reducing morning stiffness and revitalizing exhausted muscle fibers.'
  },
  {
    id: 'vitality',
    title: 'Raw Prana & Prime Drive',
    tagline: 'Foundational Vitality',
    description: 'Awakens natural reproductive and metabolic fire, restoring peak morning vigor, confidence, and enduring primal vitality.'
  }
];

export const SOURCING_STEPS = [
  {
    step: '01',
    title: '16,000+ Ft Alpine Rock Harvest',
    tag: 'Extreme Altitude',
    description: 'During peak summer heat, our native harvesters ascend the sheer granite cliffs of Ladakh where golden rock resin seeps naturally from geological fractures.'
  },
  {
    step: '02',
    title: 'Glacial Spring Shodhana',
    tag: 'Natural Extraction',
    description: 'Crude resin rocks are dissolved in pristine mountain spring water, allowing natural gravitational separation of sediments without harsh chemicals.'
  },
  {
    step: '03',
    title: 'Traditional Triphala Purification',
    tag: 'Authentic Ayurvedic Shodhana',
    description: 'Slow-purified using traditional Triphala herbal decoction and naturally sun-cured beneath pristine Himalayan sunshine to enhance bioavailability.'
  },
  {
    step: '04',
    title: 'Published Batch COA Testing',
    tag: 'ICP-MS Heavy Metal Check',
    description: 'Published in-house Certificates of Analysis from Herbified Healthcare report ICP-MS heavy metal compliance, pH, solubility, and Fulvic Acid (74.4% w/w on Resin Batch HHC-SRSR-09/26-01).'
  }
];

export const SOURCING_JOURNEY = [
  {
    step: '01',
    title: 'The Great Himalayan Massif',
    subtitle: '16,000 to 18,000 Feet Altitude',
    description: 'Our traditional collectors scale vertical rock faces where extreme solar radiation melts millions of years of compressed botanical bio-matter into thick golden-black resin.'
  },
  {
    step: '02',
    title: 'Sustainably Hand-Chiseled',
    subtitle: 'Reverent Wild Foraging',
    description: 'Harvested in micro-batches with manual chisels, preserving delicate high-alpine ecosystems without industrial quarrying.'
  },
  {
    step: '03',
    title: 'Classical Spring Shodhana',
    subtitle: 'Purification in Mountain Water',
    description: 'Dissolved exclusively in wild glacial spring water and repeatedly decanted to eliminate all inert sand and rock silt naturally.'
  },
  {
    step: '04',
    title: '40-Day Triphala Purification & Curing',
    subtitle: 'Traditional Bio-Potent Shodhana',
    description: 'Purified with authentic Triphala decoction and slow cured under gentle mountain sun, keeping bioactive 70%+ fulvic acid complexes maximally intact.'
  },
  {
    step: '05',
    title: 'Obsidian Amber Glass Vault',
    subtitle: 'UV Light Shielding',
    description: 'Packaged directly into heavy UV-impervious amber glass jars to protect its raw molecular integrity from oxidation until you break the gold seal.'
  },
  {
    step: '06',
    title: 'The Morning Titan Ritual',
    subtitle: 'Pure Daily Awakening',
    description: 'Dispatched fresh to your hands with our precision stainless measuring spoon and dedicated customer care guidance.'
  }
];

export const INSTAGRAM_POSTS = [
  {
    id: 'ig-1',
    image: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=85',
    caption: '16,000 feet above the noise. Where ancient power is preserved by nature. #TitanShilajit #HimalayanPurity',
    likes: '1.2k'
  },
  {
    id: 'ig-2',
    image: 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=800&q=85',
    caption: 'Grade-A resin, measured to perfection with the Titan stainless steel ritual spoon. #MorningRoutine #TitanVitality',
    likes: '980'
  },
  {
    id: 'ig-3',
    image: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=800&q=85',
    caption: 'No synthetic caffeine. Just pure cellular energy and natural minerals for the modern warrior. #UnleashTheTitan',
    likes: '2.1k'
  },
  {
    id: 'ig-4',
    image: 'https://images.unsplash.com/photo-1511381939415-e44015466834?auto=format&fit=crop&w=800&q=85',
    caption: 'The midday dip conquered. Titan Shilajit Honey Sticks with 70% raw cacao. #DarkChocolate #VitalityOnTheGo',
    likes: '1.4k'
  },
  {
    id: 'ig-5',
    image: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=800&q=85',
    caption: 'Single-origin wild Himalayan forest honey meets high-potency Shilajit. Squeeze, stir, conquer. #HoneySticks',
    likes: '1.8k'
  },
  {
    id: 'ig-6',
    image: 'https://images.unsplash.com/photo-1464965911861-746a04b4bca6?auto=format&fit=crop&w=800&q=85',
    caption: 'Wild Himalayan Strawberry notes. Natural wellness that tastes as vibrant as it feels. #WildStrawberry #TitanWellness',
    likes: '1.1k'
  }
];

export const FAQS = [
  {
    question: 'How do I consume Titan Shilajit Resin?',
    answer: 'Using the provided measuring spoon, dissolve a pea-sized portion (300mg to 500mg) in 100ml of lukewarm water, warm milk, or herbal tea. Consume once daily in the morning on an empty stomach for best results.'
  },
  {
    question: 'What is the difference between Resin and Honey Sticks?',
    answer: 'The Resin is 100% pure, unflavored, concentrated Shilajit for traditional morning rituals at home. The Honey Sticks combine purified Shilajit with raw Himalayan honey and natural flavors (Classic, Dark Chocolate, Strawberry) in pre-measured single-serve sticks for on-the-go convenience and pleasant taste.'
  },
  {
    question: 'How long should I take Titan Shilajit to notice a difference?',
    answer: 'Shilajit is a natural mineral-rich resin that works progressively as part of a consistent lifestyle. Individual experiences vary; a steady daily routine of 60 to 90 days alongside balanced nutrition and sleep is generally recommended.'
  },
  {
    question: 'Is Titan Shilajit tested for heavy metals?',
    answer: 'Yes. Batch-wise Certificates of Analysis (COA) issued by Herbified Healthcare (New Delhi) test for heavy metals (Arsenic, Lead, Mercury, Cadmium) via ICP-MS, pH, water solubility, and — for Shilajit Resin — Fulvic Acid (74.4% w/w on Batch HHC-SRSR-09/26-01) and microbiological parameters. View and download each product’s COA directly on its product page.'
  },
  {
    question: 'How do I place an order?',
    answer: 'Select your preferred Shilajit resin or honey sticks pack on our store, click "ADD TO CART" or "BUY NOW", and proceed through our fast 1-page checkout. We provide instant Cash on Delivery (COD) as well as secure prepaid options (UPI / Card / NetBanking) with complimentary Pan-India Delhivery express dispatch.'
  },
  {
    question: 'Can women take Titan Shilajit?',
    answer: 'Yes. Shilajit is traditionally used by both men and women for natural mineral replenishment, energy support, and healthy vitality. (Note: Not recommended during pregnancy or breastfeeding without prior doctor consultation).'
  },
  {
    question: 'Can gym athletes take Shilajit alongside protein powder as a natural pre-workout booster?',
    answer: 'Yes. Many active adults dissolve 250mg–500mg of Titan Pure Himalayan Shilajit Resin in lukewarm water or take one Dark Chocolate Honey Stick (600mg Shilajit) before workouts as part of their nutrition routine. Its natural Fulvic Acid and trace minerals complement daily protein intake and hydration.'
  },
  {
    question: 'How does Titan Shilajit compare to Kapiva or HealthKart Shilajit?',
    answer: 'Titan Shilajit focuses on 16,000+ ft Himalayan Gold Grade resin purified through a traditional 40-day Surya Tapi Triphala Shodhana process, packaged in UV-shielding amber glass, and backed by published batch Certificates of Analysis (COA) from Herbified Healthcare showing 74.4% w/w Fulvic Acid and ICP-MS heavy metals compliance.'
  },
  {
    question: 'Does Titan Shilajit support men’s daily energy and physical endurance?',
    answer: 'Pure Shilajit is traditionally valued in Ayurveda as a mineral-rich daily vitality supplement. Taken consistently alongside exercise, hydration, and balanced nutrition over a 60–90 day routine, it supports everyday energy, stamina, and active endurance. Individual results vary.'
  }
];
