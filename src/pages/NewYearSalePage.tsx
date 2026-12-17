import React, { useState, useEffect, useMemo } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  ArrowRight,
  Clock,
  ShieldCheck,
  Truck,
  CheckCircle2,
  Bell,
  Lock,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  useStoreContent,
  DEFAULT_NEW_YEAR_SALE,
  resolveMainShopTrialImage,
} from '../context/StoreContentContext';
import { useCart } from '../context/CartContext';
import { Product, ProductPack, NewYearSaleProductItem } from '../types';
import { getProductPacks } from '../utils/productPacks';
import {
  normalizeImageUrl,
  handleImageError,
  getProductFallbackImage,
  isBrokenOrExpiredImageUrl,
} from '../utils/imageUrl';

interface CountdownParts {
  status: 'upcoming' | 'live' | 'ended';
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function computeCountdown(startIso: string, endIso: string, nowMs: number): CountdownParts {
  const startMs = startIso ? new Date(startIso).getTime() : 0;
  const endMs = endIso ? new Date(endIso).getTime() : 0;

  if (Number.isFinite(startMs) && startMs > 0 && nowMs < startMs) {
    const diff = Math.max(0, startMs - nowMs);
    return {
      status: 'upcoming',
      days: Math.floor(diff / 86_400_000),
      hours: Math.floor((diff % 86_400_000) / 3_600_000),
      minutes: Math.floor((diff % 3_600_000) / 60_000),
      seconds: Math.floor((diff % 60_000) / 1000),
    };
  }

  if (Number.isFinite(endMs) && endMs > 0 && nowMs >= endMs) {
    return { status: 'ended', days: 0, hours: 0, minutes: 0, seconds: 0 };
  }

  const targetEnd = Number.isFinite(endMs) && endMs > 0 ? endMs : nowMs + 7 * 86_400_000;
  const diff = Math.max(0, targetEnd - nowMs);
  return {
    status: 'live',
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor((diff % 86_400_000) / 3_600_000),
    minutes: Math.floor((diff % 3_600_000) / 60_000),
    seconds: Math.floor((diff % 60_000) / 1000),
  };
}

const SNOWFLAKES = [
  { left: '4%', size: 4, duration: '11s', delay: '-2s', drift: '18px', opacity: 0.75 },
  { left: '10%', size: 3, duration: '14s', delay: '-6s', drift: '-14px', opacity: 0.55 },
  { left: '16%', size: 5, duration: '10s', delay: '-4s', drift: '22px', opacity: 0.8 },
  { left: '23%', size: 3, duration: '15s', delay: '-9s', drift: '-18px', opacity: 0.5 },
  { left: '31%', size: 4, duration: '12s', delay: '-1s', drift: '16px', opacity: 0.65 },
  { left: '39%', size: 6, duration: '13s', delay: '-7s', drift: '-22px', opacity: 0.72 },
  { left: '47%', size: 3, duration: '16s', delay: '-3s', drift: '12px', opacity: 0.45 },
  { left: '54%', size: 5, duration: '11.5s', delay: '-8s', drift: '-16px', opacity: 0.78 },
  { left: '62%', size: 4, duration: '14.5s', delay: '-5s', drift: '20px', opacity: 0.62 },
  { left: '70%', size: 3, duration: '12.5s', delay: '-10s', drift: '-12px', opacity: 0.52 },
  { left: '78%', size: 5, duration: '10.5s', delay: '-1.5s', drift: '24px', opacity: 0.8 },
  { left: '85%', size: 4, duration: '13.5s', delay: '-6.5s', drift: '-20px', opacity: 0.68 },
  { left: '92%', size: 3, duration: '15.5s', delay: '-4.5s', drift: '15px', opacity: 0.55 },
  { left: '97%', size: 4, duration: '11s', delay: '-7.5s', drift: '-16px', opacity: 0.7 },
];

const GentleSnowfall: React.FC<{ variant?: 'light' | 'subtle' }> = ({ variant = 'light' }) => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 overflow-hidden select-none z-0"
  >
    {SNOWFLAKES.map((flake, idx) => (
      <span
        key={idx}
        className="animate-snowfall absolute -top-4 rounded-full"
        style={
          {
            left: flake.left,
            width: `${flake.size}px`,
            height: `${flake.size}px`,
            background:
              variant === 'light'
                ? 'radial-gradient(circle, rgba(255,255,255,0.98) 0%, rgba(247,243,232,0.55) 65%, transparent 100%)'
                : 'radial-gradient(circle, rgba(212,182,106,0.55) 0%, rgba(184,138,50,0.2) 70%, transparent 100%)',
            boxShadow:
              variant === 'light'
                ? '0 0 8px rgba(255, 255, 255, 0.45)'
                : '0 0 6px rgba(212, 182, 106, 0.25)',
            animationDuration: flake.duration,
            animationDelay: flake.delay,
            '--snow-drift': flake.drift,
            '--snow-opacity': String(variant === 'light' ? flake.opacity : flake.opacity * 0.65),
          } as React.CSSProperties
        }
      />
    ))}
  </div>
);

const ElegantChristmasTree: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 260 320"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={className}
  >
    <defs>
      <linearGradient id="treePineDeep" x1="130" y1="36" x2="130" y2="270" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#265A3B" />
        <stop offset="55%" stopColor="#183D27" />
        <stop offset="100%" stopColor="#0D2416" />
      </linearGradient>
      <linearGradient id="treeGoldTrim" x1="60" y1="20" x2="200" y2="290" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#F5E4AE" />
        <stop offset="50%" stopColor="#D4B66A" />
        <stop offset="100%" stopColor="#A97D28" />
      </linearGradient>
      <radialGradient id="starAura" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#F8E7B4" stopOpacity="0.8" />
        <stop offset="60%" stopColor="#D4B66A" stopOpacity="0.2" />
        <stop offset="100%" stopColor="#D4B66A" stopOpacity="0" />
      </radialGradient>
    </defs>

    {/* Warm North Star Glow */}
    <circle cx="130" cy="30" r="28" fill="url(#starAura)" />

    {/* Refined 8-Point Gold Star */}
    <path
      d="M130 12 L133.2 25.5 L146 29 L133.2 32.5 L130 46 L126.8 32.5 L114 29 L126.8 25.5 Z"
      fill="url(#treeGoldTrim)"
    />
    <path
      d="M122 21 L128.5 27.5 M138 21 L131.5 27.5 M122 37 L128.5 30.5 M138 37 L131.5 30.5"
      stroke="#F8E7B4"
      strokeWidth="1.2"
      strokeLinecap="round"
    />

    {/* Layered Himalayan Pine Silhouettes with Subtle Gold Edge Filigree */}
    <path
      d="M130 42 L86 108 C108 114 152 114 174 108 Z"
      fill="url(#treePineDeep)"
      stroke="url(#treeGoldTrim)"
      strokeWidth="1.1"
    />
    <path
      d="M130 82 L64 166 C98 175 162 175 196 166 Z"
      fill="url(#treePineDeep)"
      stroke="url(#treeGoldTrim)"
      strokeWidth="1.15"
    />
    <path
      d="M130 126 L44 226 C88 238 172 238 216 226 Z"
      fill="url(#treePineDeep)"
      stroke="url(#treeGoldTrim)"
      strokeWidth="1.2"
    />
    <path
      d="M130 174 L28 272 C82 286 178 286 232 272 Z"
      fill="url(#treePineDeep)"
      stroke="url(#treeGoldTrim)"
      strokeWidth="1.25"
    />

    {/* Delicate Snow Frosting Along Boughs */}
    <path
      d="M100 109 Q130 117 160 109 M78 167 Q130 177 182 167 M56 227 Q130 240 204 227"
      stroke="#F7F5EF"
      strokeOpacity="0.48"
      strokeWidth="1.8"
      strokeLinecap="round"
    />

    {/* Sweeping Champagne-Gold Garland Ribbons */}
    <path
      d="M105 85 Q132 104 156 90 M84 143 Q130 164 176 146 M62 200 Q130 225 198 202 M44 252 Q130 278 216 252"
      stroke="url(#treeGoldTrim)"
      strokeWidth="1.2"
      strokeDasharray="2 3"
      strokeLinecap="round"
    />

    {/* Crimson & Ivory Bauble Ornaments */}
    <circle cx="114" cy="96" r="4" fill="#9B1C2E" stroke="#F5E4AE" strokeWidth="0.9" />
    <circle cx="144" cy="92" r="3.2" fill="#F7F5EF" stroke="#D4B66A" strokeWidth="0.9" />
    <circle cx="96" cy="148" r="4.5" fill="#D4B66A" />
    <circle cx="134" cy="156" r="4.8" fill="#9B1C2E" stroke="#F5E4AE" strokeWidth="0.9" />
    <circle cx="164" cy="144" r="3.6" fill="#F7F5EF" stroke="#D4B66A" strokeWidth="0.9" />
    <circle cx="78" cy="208" r="4.6" fill="#9B1C2E" stroke="#F5E4AE" strokeWidth="0.9" />
    <circle cx="116" cy="216" r="3.8" fill="#F7F5EF" stroke="#D4B66A" strokeWidth="0.9" />
    <circle cx="152" cy="214" r="4.8" fill="#D4B66A" />
    <circle cx="186" cy="204" r="4" fill="#9B1C2E" stroke="#F5E4AE" strokeWidth="0.9" />
    <circle cx="66" cy="258" r="5" fill="#D4B66A" />
    <circle cx="102" cy="266" r="5.2" fill="#9B1C2E" stroke="#F5E4AE" strokeWidth="1" />
    <circle cx="146" cy="264" r="4.2" fill="#F7F5EF" stroke="#D4B66A" strokeWidth="0.9" />
    <circle cx="192" cy="258" r="5" fill="#9B1C2E" stroke="#F5E4AE" strokeWidth="1" />

    {/* Trunk & Alpine Snow Mound Base */}
    <rect x="119" y="274" width="22" height="22" rx="2" fill="#4A3322" stroke="#D4B66A" strokeWidth="0.9" />
    <path
      d="M24 300 Q76 286 130 294 Q186 286 238 300 Q186 308 130 306 Q76 308 24 300 Z"
      fill="#F7F5EF"
      fillOpacity="0.9"
    />

    {/* Subtle Gift Silhouettes Under Tree */}
    <rect x="74" y="274" width="26" height="20" rx="2" fill="#9B1C2E" stroke="#F5E4AE" strokeWidth="0.9" />
    <path d="M87 274 V294 M74 284 H100" stroke="#F5E4AE" strokeWidth="1.1" />
    <rect x="162" y="276" width="24" height="18" rx="2" fill="#183D27" stroke="#D4B66A" strokeWidth="0.9" />
    <path d="M174 276 V294 M162 285 H186" stroke="#D4B66A" strokeWidth="1.1" />
  </svg>
);

export const NewYearSalePage: React.FC = () => {
  const navigate = useNavigate();
  const { content, products } = useStoreContent();
  const { addToCart, closeCart } = useCart();

  const saleConfig = content.newYearSale || DEFAULT_NEW_YEAR_SALE;
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [addedKey, setAddedKey] = useState<string | null>(null);
  const [expandedCardIds, setExpandedCardIds] = useState<Record<string, boolean>>({});
  const [alertSubscribed, setAlertSubscribed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('titan_cookie_consent_status') === 'accepted';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const interval = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const resolvedSaleItems = useMemo(() => {
    return (saleConfig.products || []).map((saleItem) => {
      const baseProduct = products.find(
        (p) => p.id === saleItem.productId || p.slug === saleItem.productId
      );
      const packs = baseProduct ? getProductPacks(baseProduct) : [];
      const basePack =
        packs.find((pk) => pk.id === saleItem.packId) ||
        packs.find((pk) => pk.id === 'trial') ||
        packs[0];
      const trialImage = resolveMainShopTrialImage(saleItem.productId, products);
      const validCustom =
        saleItem.customImage && saleItem.image && !isBrokenOrExpiredImageUrl(saleItem.image)
          ? normalizeImageUrl(saleItem.image)
          : '';
      const validItemImage =
        saleItem.image && !isBrokenOrExpiredImageUrl(saleItem.image)
          ? normalizeImageUrl(saleItem.image)
          : '';
      const resolvedImage = normalizeImageUrl(
        validCustom || trialImage || validItemImage || basePack?.image || baseProduct?.image || ''
      );
      return {
        saleItem,
        baseProduct,
        basePack,
        trialImage,
        resolvedImage,
      };
    });
  }, [saleConfig.products, products]);

  // When Admin hides the New Year Sale page, remove it cleanly by navigating home
  if (!saleConfig.enabled || saleConfig.isHidden) {
    return <Navigate to="/" replace />;
  }

  const countdown = computeCountdown(saleConfig.startTime, saleConfig.endTime, nowMs);

  const toggleCardDetails = (id: string) => {
    setExpandedCardIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const buildCartPayload = (
    saleItem: NewYearSaleProductItem,
    baseProduct?: Product,
    basePack?: ProductPack,
    resolvedImage?: string
  ): { product: Product; pack: ProductPack } => {
    const finalImg = normalizeImageUrl(
      resolvedImage || saleItem.image || baseProduct?.image || ''
    );
    const displayQty =
      saleItem.qty !== undefined
        ? saleItem.qty
        : saleItem.packLabel ?? basePack?.quantityText ?? baseProduct?.size ?? '';
    const displayDetails =
      saleItem.details !== undefined
        ? saleItem.details
        : saleItem.subtitle ?? baseProduct?.shortDescription ?? '';

    const product: Product = baseProduct
      ? {
          ...baseProduct,
          name: saleItem.name !== undefined ? saleItem.name : baseProduct.name,
          size: displayQty,
          servings: saleItem.servings !== undefined ? saleItem.servings : baseProduct.servings,
          shortDescription: displayDetails,
          description:
            saleItem.details !== undefined ? saleItem.details : baseProduct.description,
          origin: saleItem.origin !== undefined ? saleItem.origin : baseProduct.origin,
          fulvicAcidContent:
            saleItem.fulvicContent !== undefined
              ? saleItem.fulvicContent
              : baseProduct.fulvicAcidContent,
          safetyNotes:
            saleItem.safetyNote !== undefined ? saleItem.safetyNote : baseProduct.safetyNotes,
          price: saleItem.salePrice,
          mrp: saleItem.mrp,
          image: finalImg,
        }
      : {
          id: saleItem.productId || saleItem.id,
          name: saleItem.name,
          slug: saleItem.productId || saleItem.id,
          category: 'resin',
          tagline: saleItem.subtitle ?? '',
          price: saleItem.salePrice,
          mrp: saleItem.mrp,
          size: displayQty,
          servings: saleItem.servings ?? '',
          rating: 4.9,
          reviewCount: 210,
          inStock: true,
          images: finalImg ? [finalImg] : [],
          image: finalImg,
          shortDescription: displayDetails,
          description: saleItem.details ?? saleItem.subtitle ?? '',
          origin: saleItem.origin ?? '',
          elevation: '',
          fulvicAcidContent: saleItem.fulvicContent ?? '',
          ingredients: saleItem.ingredients
            ? saleItem.ingredients.split(',').map((s) => s.trim()).filter(Boolean)
            : [],
          benefits: [],
          usage: saleItem.dosage ? [{ step: '1. Daily Dosage', instruction: saleItem.dosage }] : [],
          qualityNotes: [],
          safetyNotes: saleItem.safetyNote ?? '',
        };

    const pack: ProductPack = {
      ...(basePack || {
        id: saleItem.packId || 'trial',
        name: saleItem.packLabel || 'New Year Sale Pack',
        quantityText: displayQty,
        price: saleItem.salePrice,
        mrp: saleItem.mrp,
        image: finalImg,
      }),
      id: saleItem.packId || basePack?.id || 'trial',
      name: saleItem.packLabel || basePack?.name || 'New Year Pack',
      quantityText: displayQty,
      price: saleItem.salePrice,
      mrp: saleItem.mrp,
      image: finalImg,
      isNewYearSale: true,
      savings:
        saleItem.mrp > saleItem.salePrice
          ? `Save ₹${saleItem.mrp - saleItem.salePrice}`
          : undefined,
    };

    return { product, pack };
  };

  const handleDirectToCart = (
    saleItem: NewYearSaleProductItem,
    baseProduct?: Product,
    basePack?: ProductPack,
    resolvedImage?: string
  ) => {
    const { product, pack } = buildCartPayload(saleItem, baseProduct, basePack, resolvedImage);
    addToCart(product, 1, pack, 'add');
    setAddedKey(saleItem.id);
    setTimeout(() => setAddedKey(null), 1800);
  };

  const handleExpressCheckout = (
    saleItem: NewYearSaleProductItem,
    baseProduct?: Product,
    basePack?: ProductPack,
    resolvedImage?: string
  ) => {
    const { product, pack } = buildCartPayload(saleItem, baseProduct, basePack, resolvedImage);
    addToCart(product, 1, pack, 'add');
    closeCart();
    navigate('/checkout');
  };

  const handleEnablePushAlerts = async () => {
    let perm: NotificationPermission | 'default' = 'default';
    if (typeof Notification !== 'undefined') {
      try {
        perm = await Notification.requestPermission();
      } catch {
        perm = 'default';
      }
    }
    try {
      const visitorId =
        localStorage.getItem('titan_visitor_cookie_id') ||
        `tv_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      localStorage.setItem('titan_visitor_cookie_id', visitorId);
      localStorage.setItem('titan_cookie_consent_status', 'accepted');
      const secureFlag =
        window.location.protocol === 'https:' ? '; SameSite=None; Secure' : '; SameSite=Lax';
      document.cookie = `titan_visitor_id=${encodeURIComponent(visitorId)}; Max-Age=31536000; Path=/${secureFlag}`;
      document.cookie = `titan_cookie_consent=accepted; Max-Age=31536000; Path=/${secureFlag}`;

      if ('serviceWorker' in navigator) {
        await navigator.serviceWorker.register('/sw.js').catch(() => null);
      }
      await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          visitorId,
          cookieConsent: true,
          notificationPermission: perm,
          landingPath: '/new-year-sale',
        }),
      }).catch(() => null);
      setAlertSubscribed(true);
    } catch {}
  };

  const handleExploreHome = () => {
    try {
      sessionStorage.setItem('titan_browse_home_direct', '1');
    } catch {}
  };

  const pad = (n: number) => String(n).padStart(2, '0');

  return (
    <div id="new-year-sale-page" className="relative min-h-screen bg-[#F7F5EF] text-[#292D29] overflow-x-clip">
      {/* Subtle golden winter snow over parchment backdrop */}
      <GentleSnowfall variant="subtle" />

      {/* Festive New Year & Christmas Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#0F2618] via-[#183D27] to-[#4A121D] text-[#F7F5EF] border-b border-[#D4B66A]/35">
        {/* Crisp Winter Snowfall Layer */}
        <GentleSnowfall variant="light" />

        {/* Warm Candlelight & Holiday Garland Radial Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'radial-gradient(circle at 18% 24%, rgba(212,182,106,0.42) 0, transparent 38%), radial-gradient(circle at 84% 22%, rgba(155,28,46,0.5) 0, transparent 42%)',
          }}
        />

        {/* Delicate Silhouette Pine Tree Accent on Left Edge (Desktop) */}
        <div
          aria-hidden="true"
          className="pointer-events-none hidden xl:block absolute -left-8 bottom-0 w-44 opacity-20"
        >
          <ElegantChristmasTree className="w-full h-auto" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium tracking-wide text-[#D4B66A]">
                <span>{saleConfig.badgeText}</span>
                <span aria-hidden="true">·</span>
                <span>Winter Solstice &amp; New Year Reserve</span>
              </div>

              <h1 className="font-serif text-3xl sm:text-5xl font-normal tracking-tight text-white leading-[1.12] max-w-2xl">
                {saleConfig.headline}
              </h1>

              <p className="text-sm sm:text-base text-[#F7F5EF]/85 max-w-xl leading-relaxed">
                {saleConfig.subheadline}
              </p>

              <p className="text-xs sm:text-sm text-[#D4B66A] font-medium max-w-xl">
                {saleConfig.curiosityTeaser}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href="#sale-vault-products"
                  className="px-6 py-3 rounded-lg bg-[#9B1C2E] hover:bg-[#821525] text-white text-xs font-semibold uppercase tracking-widest flex items-center gap-2 transition-colors shadow-sm"
                >
                  <ShoppingBag className="w-4 h-4 text-[#D4B66A]" />
                  <span>Shop Festive Vault</span>
                </a>

                <Link
                  to="/"
                  state={{ skipSaleRedirect: true }}
                  onClick={handleExploreHome}
                  className="px-5 py-3 rounded-lg bg-white/10 hover:bg-white/20 text-[#F7F5EF] border border-[#D4B66A]/40 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 transition-colors"
                >
                  <span>Explore Main Store</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#D4B66A]" />
                </Link>

                {!alertSubscribed && (
                  <button
                    type="button"
                    onClick={handleEnablePushAlerts}
                    className="px-4 py-3 rounded-lg border border-white/25 hover:border-[#D4B66A] text-[#F7F5EF] text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Bell className="w-3.5 h-3.5 text-[#D4B66A]" />
                    <span>Notify Me of Flash Drops</span>
                  </button>
                )}
              </div>
            </div>

            {/* Bespoke Christmas Tree & Countdown Timer Vault Composition */}
            <div className="lg:col-span-6 relative">
              <div className="relative flex flex-col sm:flex-row items-center lg:items-end justify-end gap-4">
                <div className="w-36 sm:w-44 md:w-48 lg:w-52 shrink-0 -mb-2 sm:-mb-4 drop-shadow-[0_12px_28px_rgba(0,0,0,0.45)]">
                  <ElegantChristmasTree className="w-full h-auto" />
                </div>

                <div className="w-full flex-1 bg-[#0F2618]/92 backdrop-blur-sm border border-[#D4B66A]/40 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xl">
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#D4B66A]">
                      <Clock className="w-4 h-4" />
                      <span>
                        {countdown.status === 'upcoming'
                          ? 'Festive Vault Opens In'
                          : countdown.status === 'ended'
                          ? 'Festive Window Closed'
                          : 'Festive Pricing Ends In'}
                      </span>
                    </div>
                    <span className="text-[11px] font-medium text-[#F7F5EF]/75 tabular-nums">
                      {countdown.status === 'live' ? 'Active Release' : countdown.status === 'upcoming' ? 'Scheduled' : 'Closed'}
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-2 text-center tabular-nums">
                    {[
                      { label: 'Days', value: pad(countdown.days) },
                      { label: 'Hours', value: pad(countdown.hours) },
                      { label: 'Mins', value: pad(countdown.minutes) },
                      { label: 'Secs', value: pad(countdown.seconds) },
                    ].map((unit) => (
                      <div
                        key={unit.label}
                        className="bg-white/10 border border-[#D4B66A]/25 rounded-xl py-2.5 px-1.5"
                      >
                        <div className="font-serif text-2xl sm:text-[26px] font-semibold text-white">
                          {unit.value}
                        </div>
                        <div className="text-[10px] uppercase tracking-widest text-[#D4B66A] mt-1">
                          {unit.label}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="text-[11px] text-[#F7F5EF]/80 leading-relaxed pt-1 flex flex-col gap-1.5">
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#D4B66A] shrink-0" />
                      <span>
                        {saleConfig.promoCodeNote &&
                        !(
                          /combine festive savings|extra\s*₹?\s*50\s*off\s*prepaid|code\s*first50\s*on\s*your\s*first\s*order/i.test(
                            saleConfig.promoCodeNote
                          ) && !/no\s+coupon/i.test(saleConfig.promoCodeNote)
                        )
                          ? saleConfig.promoCodeNote
                          : 'No coupon codes (including FIRST50) or extra prepaid discounts are applicable on New Year & Christmas Sale items.'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Truck className="w-3.5 h-3.5 text-[#D4B66A] shrink-0" />
                      <span>Free Pan-India Delhivery Express + Cash on Delivery</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Festive Products Grid — Direct to Cart & Instant Billing */}
      <section id="sale-vault-products" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-12 sm:py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#E8E6DE]">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-medium text-[#9B1C2E]">
              <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" fill="none" aria-hidden="true">
                <path
                  d="M12 2L14.8 7.5L12 7L16.8 13.5H13.5L18.5 19H5.5L10.5 13.5H7.2L12 7L9.2 7.5L12 2Z"
                  fill="#183D27"
                  stroke="#B88A32"
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                />
                <rect x="10.8" y="19" width="2.4" height="3" fill="#4A3322" />
              </svg>
              <span>Seasonal Release · Limited Batch Allocation</span>
            </div>
            <h2 className="font-serif text-2xl sm:text-4xl font-normal text-[#292D29]">
              New Year &amp; Christmas Exclusive Packs
            </h2>
          </div>
          <div className="text-xs text-[#747970] flex items-center gap-3">
            <span>Razorpay UPI / Cards</span>
            <span aria-hidden="true">·</span>
            <span>Cash on Delivery</span>
            <span aria-hidden="true">·</span>
            <span>GST Tax Invoice</span>
          </div>
        </div>

        {resolvedSaleItems.length === 0 ? (
          <div className="py-16 text-center space-y-4">
            <p className="text-sm text-[#747970]">
              New Year Sale products are being refreshed. Explore our full Himalayan collection in the meantime.
            </p>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#183D27] text-white text-xs font-semibold uppercase tracking-wider"
            >
              <span>Browse Full Store</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div
            className={`grid grid-cols-1 md:grid-cols-2 ${
              resolvedSaleItems.length % 3 === 0
                ? 'lg:grid-cols-3'
                : 'lg:grid-cols-2 max-w-5xl mx-auto'
            } gap-6 sm:gap-8 pt-8`}
          >
            {resolvedSaleItems.map(({ saleItem, baseProduct, basePack, trialImage, resolvedImage }) => {
              const discountPct =
                saleItem.mrp > saleItem.salePrice
                  ? Math.round(((saleItem.mrp - saleItem.salePrice) / saleItem.mrp) * 100)
                  : 0;
              const stockLimit = Number(saleItem.stockLimit || 30);
              const claimed = Math.min(stockLimit - 1, Number(saleItem.claimedCount || 0));
              const remaining = Math.max(1, stockLimit - claimed);
              const progressPct = Math.min(95, Math.max(15, Math.round((claimed / stockLimit) * 100)));
              const imgUrl = resolvedImage;
              const isJustAdded = addedKey === saleItem.id;
              const canPurchase = countdown.status !== 'ended';
              const isDetailsOpen = Boolean(expandedCardIds[saleItem.id]);
              const displayQty =
                saleItem.qty !== undefined
                  ? saleItem.qty
                  : saleItem.packLabel ?? basePack?.quantityText ?? baseProduct?.size ?? '';
              const displayServings =
                saleItem.servings !== undefined ? saleItem.servings : baseProduct?.servings;

              return (
                <article
                  key={saleItem.id}
                  className="bg-white rounded-2xl border border-[#E8E6DE] overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div>
                    <div className="aspect-[4/3] bg-[#F7F5EF] p-6 relative overflow-hidden flex items-center justify-center">
                      {imgUrl ? (
                        <img
                          key={imgUrl}
                          src={imgUrl}
                          alt={saleItem.name}
                          referrerPolicy="no-referrer"
                          onError={(e) =>
                            handleImageError(
                              e,
                              trialImage ||
                                (baseProduct?.slug ? getProductFallbackImage(baseProduct.slug) : '')
                            )
                          }
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <div className="text-center px-4 text-[#747970] text-xs font-medium">
                          {saleItem.name}
                        </div>
                      )}
                    </div>

                    <div className="p-5 sm:p-6 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-[#747970]">
                        <span className="font-semibold text-[#9B1C2E]">
                          {saleItem.badge || 'Festive Offer'}
                        </span>
                        <span className="tabular-nums">
                          {saleItem.packLabel || basePack?.name || 'Trial Pack'}
                        </span>
                      </div>

                      <h3 className="font-serif text-xl font-normal text-[#292D29] leading-snug">
                        {saleItem.name}
                      </h3>

                      {saleItem.subtitle && (
                        <p className="text-xs text-[#747970] leading-relaxed">
                          {saleItem.subtitle}
                        </p>
                      )}

                      {/* Unboxed Qty, Servings & Dosage Info */}
                      {(displayQty || displayServings) && (
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#292D29]/85 border-y border-[#E8E6DE] py-2 tabular-nums">
                          {displayQty && (
                            <span>
                              <strong className="font-semibold text-[#183D27]">Qty:</strong> {displayQty}
                            </span>
                          )}
                          {displayQty && displayServings && (
                            <span aria-hidden="true" className="text-[#747970]">·</span>
                          )}
                          {displayServings && (
                            <span>
                              <strong className="font-semibold text-[#183D27]">Servings:</strong> {displayServings}
                            </span>
                          )}
                        </div>
                      )}

                      {saleItem.dosage && (
                        <p className="text-xs text-[#292D29]/85 leading-relaxed">
                          <strong className="font-semibold text-[#183D27]">Dosage:</strong>{' '}
                          {saleItem.dosage}
                        </p>
                      )}

                      {/* Expandable Product Details, Ingredients & Origin */}
                      {(saleItem.details ||
                        saleItem.ingredients ||
                        saleItem.fulvicContent ||
                        saleItem.origin ||
                        saleItem.safetyNote) && (
                        <div className="pt-0.5">
                          <button
                            type="button"
                            onClick={() => toggleCardDetails(saleItem.id)}
                            aria-expanded={isDetailsOpen}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#183D27] hover:text-[#9B1C2E] transition-colors cursor-pointer"
                          >
                            <span>
                              {isDetailsOpen
                                ? 'Hide Product Details'
                                : 'Product Details, Ingredients & Dosage'}
                            </span>
                            {isDetailsOpen ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>

                          {isDetailsOpen && (
                            <div className="mt-2.5 pt-2.5 border-t border-[#E8E6DE] space-y-1.5 text-xs text-[#747970] leading-relaxed">
                              {saleItem.details && (
                                <p>
                                  <strong className="text-[#292D29]">Details:</strong>{' '}
                                  {saleItem.details}
                                </p>
                              )}
                              {saleItem.fulvicContent && (
                                <p>
                                  <strong className="text-[#292D29]">Potency:</strong>{' '}
                                  {saleItem.fulvicContent}
                                </p>
                              )}
                              {saleItem.ingredients && (
                                <p>
                                  <strong className="text-[#292D29]">Ingredients:</strong>{' '}
                                  {saleItem.ingredients}
                                </p>
                              )}
                              {saleItem.origin && (
                                <p>
                                  <strong className="text-[#292D29]">Origin:</strong>{' '}
                                  {saleItem.origin}
                                </p>
                              )}
                              {saleItem.safetyNote && (
                                <p>
                                  <strong className="text-[#292D29]">Note:</strong>{' '}
                                  {saleItem.safetyNote}
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Price Row */}
                      <div className="flex items-baseline gap-2.5 pt-1 tabular-nums">
                        <span className="font-serif text-2xl font-semibold text-[#183D27]">
                          ₹{saleItem.salePrice}
                        </span>
                        {saleItem.mrp > saleItem.salePrice && (
                          <span className="text-sm text-[#747970] line-through">
                            ₹{saleItem.mrp}
                          </span>
                        )}
                        {discountPct > 0 && (
                          <span className="text-xs font-semibold text-[#9B1C2E]">
                            {discountPct}% OFF
                          </span>
                        )}
                      </div>

                      {/* Stock Curiosity Meter */}
                      <div className="space-y-1.5 pt-1">
                        <div className="flex items-center justify-between text-[11px] text-[#747970] tabular-nums">
                          <span>Festive batch reserved: {claimed}/{stockLimit}</span>
                          <span className="font-semibold text-[#9B1C2E]">Only {remaining} left</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-[#F7F5EF] overflow-hidden border border-[#E8E6DE]">
                          <div
                            className="h-full bg-gradient-to-r from-[#183D27] to-[#9B1C2E]"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Direct to Cart + Instant Checkout Actions */}
                  <div className="p-5 sm:p-6 pt-0 space-y-2.5">
                    <button
                      type="button"
                      disabled={!canPurchase}
                      onClick={() => handleExpressCheckout(saleItem, baseProduct, basePack, imgUrl)}
                      className="w-full py-3.5 px-4 rounded-xl bg-[#183D27] hover:bg-[#112c1c] text-white text-xs font-semibold uppercase tracking-widest flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer tabular-nums"
                    >
                      <Lock className="w-3.5 h-3.5 text-[#D4B66A]" />
                      <span>
                        {countdown.status === 'ended'
                          ? 'Sale Window Ended'
                          : `Buy Now · ₹${saleItem.salePrice}`}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#D4B66A]" />
                    </button>

                    <button
                      type="button"
                      disabled={!canPurchase}
                      onClick={() => handleDirectToCart(saleItem, baseProduct, basePack, imgUrl)}
                      className="w-full py-2.5 px-4 rounded-xl border border-[#183D27]/25 bg-[#F7F5EF] hover:bg-[#E8E6DE]/60 text-[#183D27] text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      {isJustAdded ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-[#183D27]" />
                          <span>Added to Cart</span>
                        </>
                      ) : (
                        <>
                          <ShoppingBag className="w-4 h-4" />
                          <span>Add Direct to Cart</span>
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* New Year & Christmas Sale Terms & Conditions */}
        <div className="mt-12 p-6 sm:p-7 rounded-2xl bg-white border border-[#E8E6DE] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E8E6DE] pb-3">
            <h3 className="font-serif text-lg sm:text-xl font-normal text-[#292D29]">
              New Year &amp; Christmas Sale — Terms &amp; Conditions
            </h3>
            <Link
              to="/terms-and-conditions"
              onClick={handleExploreHome}
              className="text-xs font-semibold text-[#183D27] underline hover:text-[#9B1C2E]"
            >
              Read Full Terms &amp; Conditions
            </Link>
          </div>
          <ul className="text-xs text-[#747970] space-y-1.5 list-disc pl-4 leading-relaxed">
            <li>
              <strong className="text-[#292D29]">No Coupon Codes or Prepaid Discounts Applicable:</strong>{' '}
              New Year &amp; Christmas Sale products are already offered at special festive vault pricing. No coupon codes (including FIRST50 or any promotional discount code) and no extra prepaid discounts are applicable on New Year Sale items.
            </li>
            <li>
              <strong className="text-[#292D29]">Limited Timing &amp; Batch Stock:</strong>{' '}
              Festive pricing remains valid only while the countdown timer is active and allocated batch stock lasts.
            </li>
            <li>
              <strong className="text-[#292D29]">Shipping, Cancellation &amp; Returns:</strong>{' '}
              All festive orders include free Pan-India Delhivery Express shipping, GST Tax Invoice, 6-hour order cancellation window, and 24-hour transit-damage return coverage.
            </li>
          </ul>
        </div>

        {/* Bottom Assurance & Navigation Strip */}
        <div className="mt-6 p-6 rounded-2xl bg-white border border-[#E8E6DE] flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-xs sm:text-sm text-[#292D29]">
            <ShieldCheck className="w-5 h-5 text-[#183D27] shrink-0" />
            <span>
              All New Year Sale orders include NABL Purity Certification, GST Invoice, and Free Delhivery Express Delivery (no coupon codes or extra prepaid discounts apply).
            </span>
          </div>
          <Link
            to="/shop"
            onClick={handleExploreHome}
            className="whitespace-nowrap shrink-0 px-5 py-2.5 rounded-lg border border-[#183D27] text-[#183D27] hover:bg-[#183D27] hover:text-white text-xs font-semibold uppercase tracking-wider transition-colors"
          >
            View All Products
          </Link>
        </div>
      </section>
    </div>
  );
};
