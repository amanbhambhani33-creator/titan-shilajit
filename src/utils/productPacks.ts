import { Product, ProductPack } from '../types';
import { normalizeImageUrl } from './imageUrl';

export function getProductPacks(product: Product): ProductPack[] {
  const hp = product.homepageImages;
  const hpTrial = hp?.trialImage ? normalizeImageUrl(hp.trialImage) : '';
  const hpPopular = hp?.popularImage ? normalizeImageUrl(hp.popularImage) : '';
  const hpCover = hp?.coverImage ? normalizeImageUrl(hp.coverImage) : '';
  const cleanImages = (product.images || []).filter(Boolean).map((img) => normalizeImageUrl(img));
  const primaryImg = hpCover || (product.image ? normalizeImageUrl(product.image) : '') || cleanImages[0] || '';

  const resolvePackImg = (pack: Partial<ProductPack> | undefined, idx: number, fallback: string): string => {
    if (idx === 0 && hpTrial) return hpTrial;
    if (idx === 1 && hpPopular) return hpPopular;
    if (pack?.image) return normalizeImageUrl(pack.image);
    return fallback;
  };

  if (product.packs && product.packs.length > 0) {
    return product.packs.map((p, idx) => {
      let packImg = p.image || '';
      if (typeof packImg === 'string' && packImg.includes('/uploads/')) {
        packImg = packImg.substring(packImg.indexOf('/uploads/'));
      }
      return {
        ...p,
        image: resolvePackImg(p, idx, packImg ? normalizeImageUrl(packImg) : (cleanImages[idx] || primaryImg)),
      };
    });
  }

  const getPackImg = (idx: number) => {
    if (idx === 0 && hpTrial) return hpTrial;
    if (idx === 1 && hpPopular) return hpPopular;
    return cleanImages[idx] || primaryImg;
  };

  if (product.slug === 'titan-shilajit-resin') {
    return [
      {
        id: 'trial',
        name: 'Trial Pack',
        label: 'Trial Pack',
        quantityText: '10g Glass Jar',
        price: 549,
        mrp: 999,
        discount: '45% OFF',
        image: getPackImg(0),
        badge: 'STARTER TRIAL',
        savings: 'Save ₹450',
      },
      {
        id: 'popular',
        name: 'Popular Pack',
        label: 'Popular Pack',
        quantityText: '10g Jar x 2 + Steel Spoon',
        price: 949,
        mrp: 1998,
        discount: '52% OFF',
        image: getPackImg(1),
        badge: 'MOST POPULAR • BESTSELLER',
        savings: 'Save ₹1,049',
        isPopular: true,
      },
      {
        id: 'supersaver',
        name: 'Value Pack',
        label: 'Value Pack',
        quantityText: '10g Jar x 3 + Steel Spoon',
        price: 1299,
        mrp: 2997,
        discount: '57% OFF',
        image: getPackImg(2),
        badge: 'VALUE PACK • MAX SAVINGS',
        savings: 'Save ₹1,698',
      },
    ];
  }

  if (product.slug === 'titan-honey-sticks-classic') {
    return [
      {
        id: 'trial',
        name: 'Trial Pack',
        label: 'Trial Pack',
        quantityText: '30 Sticks Box',
        price: 749,
        mrp: 1299,
        discount: '42% OFF',
        image: getPackImg(0),
        badge: 'STARTER PACK',
        savings: 'Save ₹550',
      },
      {
        id: 'popular',
        name: 'Popular Pack',
        label: 'Popular Pack',
        quantityText: '60 Sticks (30 x 2)',
        price: 1349,
        mrp: 2598,
        discount: '48% OFF',
        image: getPackImg(1),
        badge: 'MOST POPULAR',
        savings: 'Save ₹1,249',
        isPopular: true,
      },
      {
        id: 'supersaver',
        name: 'Value Pack',
        label: 'Value Pack',
        quantityText: '90 Sticks (30 x 3)',
        price: 1899,
        mrp: 3897,
        discount: '51% OFF',
        image: getPackImg(2),
        badge: 'VALUE PACK • MAX SAVINGS',
        savings: 'Save ₹1,998',
      },
    ];
  }

  if (
    product.slug === 'titan-honey-sticks-dark-chocolate' ||
    product.slug === 'titan-honey-sticks-strawberry'
  ) {
    return [
      {
        id: 'trial',
        name: 'Trial Pack',
        label: 'Trial Pack',
        quantityText: '30 Sticks Box',
        price: 899,
        mrp: 1599,
        discount: '44% OFF',
        image: getPackImg(0),
        badge: 'TRIAL PACK',
        savings: 'Save ₹700',
      },
      {
        id: 'popular',
        name: 'Popular Pack',
        label: 'Popular Pack',
        quantityText: '60 Sticks Box',
        price: 1649,
        mrp: 3198,
        discount: '48% OFF',
        image: getPackImg(1),
        badge: 'MOST POPULAR',
        savings: 'Save ₹1,549',
        isPopular: true,
      },
      {
        id: 'supersaver',
        name: 'Value Pack',
        label: 'Value Pack',
        quantityText: '90 Sticks Box',
        price: 2349,
        mrp: 4797,
        discount: '51% OFF',
        image: getPackImg(2),
        badge: 'VALUE PACK',
        savings: 'Save ₹2,448',
      },
    ];
  }

  const basePrice = Number(product.price) || 899;
  const baseMrp = Number(product.mrp) || Math.round(basePrice * 1.4);
  const trialPrice = basePrice;
  const trialMrp = baseMrp;
  const popularPrice = Math.round(basePrice * 1.75);
  const popularMrp = Math.round(baseMrp * 1.9);
  const supersaverPrice = Math.round(basePrice * 2.45);
  const supersaverMrp = Math.round(baseMrp * 2.75);

  return [
    {
      id: 'trial',
      name: 'Trial Pack',
      label: 'Trial Pack',
      quantityText: `${product.size || 'Standard'} (Trial)`,
      price: trialPrice,
      mrp: trialMrp,
      discount: `${Math.round(((trialMrp - trialPrice) / trialMrp) * 100)}% OFF`,
      image: getPackImg(0),
      badge: 'STARTER TRIAL',
      savings: `Save ₹${trialMrp - trialPrice}`,
    },
    {
      id: 'popular',
      name: 'Popular Pack',
      label: 'Popular Pack',
      quantityText: `2x ${product.size || 'Standard'} (Popular)`,
      price: popularPrice,
      mrp: popularMrp,
      discount: `${Math.round(((popularMrp - popularPrice) / popularMrp) * 100)}% OFF`,
      image: getPackImg(1),
      badge: 'MOST POPULAR',
      savings: `Save ₹${popularMrp - popularPrice}`,
      isPopular: true,
    },
    {
      id: 'supersaver',
      name: 'Value Pack',
      label: 'Value Pack',
      quantityText: `3x ${product.size || 'Standard'} (Value)`,
      price: supersaverPrice,
      mrp: supersaverMrp,
      discount: `${Math.round(((supersaverMrp - supersaverPrice) / supersaverMrp) * 100)}% OFF`,
      image: getPackImg(2),
      badge: 'VALUE PACK',
      savings: `Save ₹${supersaverMrp - supersaverPrice}`,
    },
  ];
}

export function syncPacksToProductPrice(product: Product, newPrice: number, newMrp?: number): ProductPack[] {
  const currentPacks =
    product.packs && product.packs.length > 0 ? [...product.packs] : getProductPacks(product);
  const safeMrp = newMrp || Math.round(newPrice * 1.4);

  return currentPacks.map((pack, idx) => {
    if (idx === 0) {
      const discountVal =
        safeMrp > newPrice ? `${Math.round(((safeMrp - newPrice) / safeMrp) * 100)}% OFF` : pack.discount || '30% OFF';
      return {
        ...pack,
        price: newPrice,
        mrp: safeMrp,
        discount: discountVal,
        savings: safeMrp > newPrice ? `Save ₹${safeMrp - newPrice}` : pack.savings,
      };
    } else if (pack.isPopular || idx === 1) {
      const popPrice = Math.round(newPrice * 1.75);
      const popMrp = Math.round(safeMrp * 2);
      return {
        ...pack,
        price: popPrice,
        mrp: popMrp,
        discount: popMrp > popPrice ? `${Math.round(((popMrp - popPrice) / popMrp) * 100)}% OFF` : pack.discount,
        savings: popMrp > popPrice ? `Save ₹${popMrp - popPrice}` : pack.savings,
        isPopular: true,
      };
    } else {
      const valPrice = Math.round(newPrice * 2.45);
      const valMrp = Math.round(safeMrp * 3);
      return {
        ...pack,
        price: valPrice,
        mrp: valMrp,
        discount: valMrp > valPrice ? `${Math.round(((valMrp - valPrice) / valMrp) * 100)}% OFF` : pack.discount,
        savings: valMrp > valPrice ? `Save ₹${valMrp - valPrice}` : pack.savings,
      };
    }
  });
}

export function getPackShortBadge(badge?: string, idx: number = 0): string {
  if (!badge) {
    if (idx === 0) return 'STARTER';
    if (idx === 1) return 'POPULAR';
    return 'VALUE PACK';
  }
  const firstPart = badge.split('•')[0].trim();
  if (firstPart.includes('POPULAR')) return 'POPULAR';
  if (firstPart.includes('TRIAL') || firstPart.includes('STARTER') || firstPart.includes('SAMPLER')) return 'STARTER';
  if (firstPart.includes('SUPERSAVER') || firstPart.includes('SAVINGS') || firstPart.includes('VALUE')) return 'VALUE PACK';
  return firstPart.length > 12 ? firstPart.slice(0, 11) : firstPart;
}

export function getPackShortName(pack: ProductPack, idx: number = 0): string {
  if (pack.id === 'trial' || idx === 0) return 'Trial Pack';
  if (pack.id === 'popular' || idx === 1) return 'Popular Pack';
  if (pack.id === 'supersaver' || idx === 2) return 'Value Pack';
  return pack.name.replace(/ Pack$/i, '') + ' Pack';
}

export function getPackShortQuantity(quantityText: string): string {
  if (!quantityText) return '';
  if (quantityText.includes('10g Jar x 2')) return '10g x 2 + Spoon';
  if (quantityText.includes('10g Jar x 3')) return '10g x 3 + Spoon';
  if (quantityText.includes('10g Glass Jar')) return '10g Glass Jar';
  if (quantityText.includes('30 Sticks')) return '30 Sticks';
  if (quantityText.includes('60 Sticks')) return '60 Sticks';
  if (quantityText.includes('90 Sticks')) return '90 Sticks';
  const base = quantityText.split('(')[0].trim();
  return base.length > 16 ? base.slice(0, 15) : base;
}
