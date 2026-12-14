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
} from 'lucide-react';
import { useStoreContent, DEFAULT_NEW_YEAR_SALE } from '../context/StoreContentContext';
import { useCart } from '../context/CartContext';
import { Product, ProductPack, NewYearSaleProductItem } from '../types';
import { getProductPacks } from '../utils/productPacks';
import { normalizeImageUrl, handleImageError, getProductFallbackImage } from '../utils/imageUrl';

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

export const NewYearSalePage: React.FC = () => {
  const navigate = useNavigate();
  const { content, products } = useStoreContent();
  const { addToCart, closeCart } = useCart();

  const saleConfig = content.newYearSale || DEFAULT_NEW_YEAR_SALE;
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [addedKey, setAddedKey] = useState<string | null>(null);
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

  // When Admin hides the New Year Sale page, remove it cleanly by navigating home
  if (!saleConfig.enabled || saleConfig.isHidden) {
    return <Navigate to="/" replace />;
  }

  const countdown = computeCountdown(saleConfig.startTime, saleConfig.endTime, nowMs);

  const resolvedSaleItems = useMemo(() => {
    return (saleConfig.products || []).map((saleItem) => {
      const baseProduct =
        products.find((p) => p.id === saleItem.productId || p.slug === saleItem.productId) ||
        products[0];
      const packs = baseProduct ? getProductPacks(baseProduct) : [];
      const basePack =
        packs.find((pk) => pk.id === saleItem.packId) ||
        packs.find((pk) => pk.isPopular) ||
        packs[0];
      return {
        saleItem,
        baseProduct,
        basePack,
      };
    });
  }, [saleConfig.products, products]);

  const buildCartPayload = (
    saleItem: NewYearSaleProductItem,
    baseProduct?: Product,
    basePack?: ProductPack
  ): { product: Product; pack: ProductPack } => {
    const product: Product = baseProduct
      ? {
          ...baseProduct,
          price: saleItem.salePrice,
          mrp: saleItem.mrp,
          image: normalizeImageUrl(saleItem.image || baseProduct.image || ''),
        }
      : {
          id: saleItem.productId || saleItem.id,
          name: saleItem.name,
          slug: saleItem.productId || saleItem.id,
          category: 'resin',
          tagline: saleItem.subtitle || 'New Year Festive Release',
          price: saleItem.salePrice,
          mrp: saleItem.mrp,
          size: saleItem.packLabel || 'Festive Pack',
          servings: '30–60 Servings',
          rating: 4.9,
          reviewCount: 210,
          inStock: true,
          images: [normalizeImageUrl(saleItem.image)],
          shortDescription: saleItem.subtitle || '',
          description: saleItem.subtitle || '',
          origin: 'High Himalayas (16,000+ ft)',
          elevation: '16,000+ ft',
          fulvicAcidContent: '70%+ Active Fulvic Acid',
          ingredients: ['Purified Himalayan Shilajit'],
          benefits: [],
          usage: [],
          qualityNotes: [],
          safetyNotes: 'Store in a cool dry place.',
        };

    const pack: ProductPack = {
      ...(basePack || {
        id: saleItem.packId || 'popular',
        name: saleItem.packLabel || 'New Year Sale Pack',
        quantityText: saleItem.packLabel || product.size,
        price: saleItem.salePrice,
        mrp: saleItem.mrp,
        image: normalizeImageUrl(saleItem.image || product.image || ''),
      }),
      id: saleItem.packId || basePack?.id || 'popular',
      name: saleItem.packLabel || basePack?.name || 'New Year Pack',
      quantityText: saleItem.packLabel || basePack?.quantityText || product.size,
      price: saleItem.salePrice,
      mrp: saleItem.mrp,
      image: normalizeImageUrl(saleItem.image || basePack?.image || product.image || ''),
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
    basePack?: ProductPack
  ) => {
    const { product, pack } = buildCartPayload(saleItem, baseProduct, basePack);
    addToCart(product, 1, pack, 'add');
    setAddedKey(saleItem.id);
    setTimeout(() => setAddedKey(null), 1800);
  };

  const handleExpressCheckout = (
    saleItem: NewYearSaleProductItem,
    baseProduct?: Product,
    basePack?: ProductPack
  ) => {
    const { product, pack } = buildCartPayload(saleItem, baseProduct, basePack);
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
    <div id="new-year-sale-page" className="min-h-screen bg-[#F7F5EF] text-[#292D29]">
      {/* Festive New Year & Christmas Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#13301E] via-[#183D27] to-[#4A121D] text-[#F7F5EF] border-b border-[#D4B66A]/35">
        {/* Crisp geometric holiday star/garland accents */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 18% 24%, rgba(212,182,106,0.38) 0, transparent 38%), radial-gradient(circle at 86% 18%, rgba(155,28,46,0.5) 0, transparent 42%)',
          }}
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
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

            {/* Fixed Countdown Timer Vault Card */}
            <div className="lg:col-span-5">
              <div className="bg-[#0F2618]/90 border border-[#D4B66A]/40 rounded-2xl p-6 space-y-4 shadow-xl">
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

                <div className="grid grid-cols-4 gap-2.5 text-center tabular-nums">
                  {[
                    { label: 'Days', value: pad(countdown.days) },
                    { label: 'Hours', value: pad(countdown.hours) },
                    { label: 'Mins', value: pad(countdown.minutes) },
                    { label: 'Secs', value: pad(countdown.seconds) },
                  ].map((unit) => (
                    <div
                      key={unit.label}
                      className="bg-white/10 border border-[#D4B66A]/25 rounded-xl py-3 px-2"
                    >
                      <div className="font-serif text-2xl sm:text-3xl font-semibold text-white">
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
                    <span>{saleConfig.promoCodeNote || 'Use code FIRST50 + Extra ₹50 OFF Prepaid UPI/Card'}</span>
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
      </section>

      {/* Festive Products Grid — Direct to Cart & Instant Billing */}
      <section id="sale-vault-products" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-12 sm:py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#E8E6DE]">
          <div className="space-y-1.5">
            <div className="text-xs font-medium text-[#9B1C2E]">
              Seasonal Release · Limited Batch Allocation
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 pt-8">
            {resolvedSaleItems.map(({ saleItem, baseProduct, basePack }) => {
              const discountPct =
                saleItem.mrp > saleItem.salePrice
                  ? Math.round(((saleItem.mrp - saleItem.salePrice) / saleItem.mrp) * 100)
                  : 0;
              const stockLimit = Number(saleItem.stockLimit || 30);
              const claimed = Math.min(stockLimit - 1, Number(saleItem.claimedCount || 0));
              const remaining = Math.max(1, stockLimit - claimed);
              const progressPct = Math.min(95, Math.max(15, Math.round((claimed / stockLimit) * 100)));
              const imgUrl = normalizeImageUrl(
                saleItem.image || basePack?.image || baseProduct?.image || ''
              );
              const isJustAdded = addedKey === saleItem.id;
              const canPurchase = countdown.status !== 'ended';

              return (
                <article
                  key={saleItem.id}
                  className="bg-white rounded-2xl border border-[#E8E6DE] overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div>
                    <div className="aspect-[4/3] bg-[#F7F5EF] p-6 relative overflow-hidden">
                      <img
                        src={imgUrl}
                        alt={saleItem.name}
                        referrerPolicy="no-referrer"
                        onError={(e) =>
                          handleImageError(
                            e,
                            getProductFallbackImage(baseProduct?.slug || 'titan-shilajit-resin')
                          )
                        }
                        className="w-full h-full object-contain"
                      />
                    </div>

                    <div className="p-5 sm:p-6 space-y-3">
                      <div className="flex items-center justify-between text-xs text-[#747970]">
                        <span className="font-semibold text-[#9B1C2E]">
                          {saleItem.badge || 'Festive Offer'}
                        </span>
                        <span className="tabular-nums">
                          {saleItem.packLabel || basePack?.quantityText || 'Limited Edition'}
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
                      onClick={() => handleExpressCheckout(saleItem, baseProduct, basePack)}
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
                      onClick={() => handleDirectToCart(saleItem, baseProduct, basePack)}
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

        {/* Bottom Assurance & Navigation Strip */}
        <div className="mt-12 p-6 rounded-2xl bg-white border border-[#E8E6DE] flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-xs sm:text-sm text-[#292D29]">
            <ShieldCheck className="w-5 h-5 text-[#183D27] shrink-0" />
            <span>
              All New Year Sale orders include NABL Purity Certification, GST Invoice, Extra ₹50 OFF Prepaid, and Free Delhivery Express Delivery.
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
