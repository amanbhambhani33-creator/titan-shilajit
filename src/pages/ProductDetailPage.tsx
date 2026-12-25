import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  MessageCircle,
  ShoppingBag,
  ShieldCheck,
  Check,
  Star,
  Mountain,
  Droplet,
  FlaskConical,
  Clock,
  ArrowRight,
  Info,
  Lock,
  CreditCard,
  ZoomIn,
  Maximize2,
  X,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
} from 'lucide-react';
import { useStoreContent } from '../context/StoreContentContext';
import { ProductCard } from '../components/ProductCard';
import { QuickViewModal } from '../components/QuickViewModal';
import { ReturnProductModal } from '../components/ReturnProductModal';
import { ProductHowToUseSection } from '../components/ProductHowToUseSection';
import { useCart } from '../context/CartContext';
import { Product, ProductPack } from '../types';
import { getProductPacks, getPackShortBadge, getPackShortName, getPackShortQuantity } from '../utils/productPacks';
import { AmazonFlipkartBadge } from '../components/AmazonFlipkartBadge';
import { trackViewContent } from '../utils/metaPixel';
import { normalizeImageUrl, handleImageError, getProductFallbackImage } from '../utils/imageUrl';
import { QualityLabVerificationSection } from '../components/QualityLabVerificationSection';

export const ProductDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { addToCart, getItemQuantity } = useCart();
  const { products, reviews } = useStoreContent();

  const product = products.find((p) => p.slug === slug || p.id === slug);
  const packs = product ? getProductPacks(product) : [];

  const [selectedPackIndex, setSelectedPackIndex] = useState(1);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<'overview' | 'how-to-use' | 'lab-testing' | 'return-policy' | 'reviews'>('overview');
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
  const [isAddedToast, setIsAddedToast] = useState(false);


  // Amazon-style Zoom & Fullscreen state
  const [isZooming, setIsZooming] = useState(false);
  const [zoomPos, setZoomPos] = useState({ x: 50, y: 50 });
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  const currentPack: ProductPack = packs[selectedPackIndex] || packs[0];

  // Stock check
  const isOutOfStock = !product || !product.inStock || (product.stockQty !== undefined && product.stockQty <= 0);

  // Cart quantity sync (Requirement 3: sync with cart so increasing sets to new qty rather than summing)
  const cartQty = product ? getItemQuantity(product.id, currentPack?.id) : 0;
  const [quantity, setQuantity] = useState(cartQty > 0 ? cartQty : 1);

  useEffect(() => {
    window.scrollTo(0, 0);
    setSelectedImageIndex(0);
    setSelectedPackIndex(1);
  }, [slug]);

  useEffect(() => {
    if (product) {
      const existing = getItemQuantity(product.id, currentPack?.id);
      if (existing > 0) {
        setQuantity(existing);
      }
      trackViewContent({
        id: product.id,
        name: product.name,
        price: currentPack ? currentPack.price : product.price,
        category: product.category,
        slug: product.slug,
      });
    }
  }, [product?.id, currentPack?.id, getItemQuantity]);

  if (!product) {
    return (
      <div className="min-h-screen pt-14 sm:pt-20 pb-20 bg-[#F7F5EF] text-center px-4">
        <h2 className="font-serif text-3xl font-normal text-[#292D29]">Product Not Found</h2>
        <p className="text-sm text-[#747970] mt-2 mb-6">The requested Titan formulation does not exist.</p>
        <Link
          to="/shop"
          className="inline-block px-6 py-3 rounded-lg bg-[#254735] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#1d392a] transition-colors"
        >
          Return to Shop
        </Link>
      </div>
    );
  }

  // Selected thumbnail tracking
  const [isUserSelectedThumbnail, setIsUserSelectedThumbnail] = useState(false);
  const [hasExplicitVariantClick, setHasExplicitVariantClick] = useState(false);

  const rawProductImages = (product.images || []).map((img) => normalizeImageUrl(img)).filter(Boolean);
  const hp = product.homepageImages;
  const coverImg = hp?.coverImage ? normalizeImageUrl(hp.coverImage) : (product.image ? normalizeImageUrl(product.image) : (rawProductImages[0] || ''));
  const trialImg = hp?.trialImage ? normalizeImageUrl(hp.trialImage) : (packs[0]?.image ? normalizeImageUrl(packs[0].image) : (rawProductImages[0] || ''));
  const popularImg = hp?.popularImage ? normalizeImageUrl(hp.popularImage) : (packs[1]?.image ? normalizeImageUrl(packs[1].image) : (rawProductImages[1] || ''));
  const valueImg = packs[2]?.image ? normalizeImageUrl(packs[2].image) : (rawProductImages[2] || '');

  // Helper to get image corresponding to a pack index
  const getPackVariantImage = (idx: number): string => {
    if (idx === 0) return trialImg || (packs[0]?.image ? normalizeImageUrl(packs[0].image) : '') || coverImg;
    if (idx === 1) return popularImg || (packs[1]?.image ? normalizeImageUrl(packs[1].image) : '') || coverImg;
    if (idx === 2) return valueImg || (packs[2]?.image ? normalizeImageUrl(packs[2].image) : '') || coverImg;
    const pk = packs[idx];
    return (pk?.image ? normalizeImageUrl(pk.image) : '') || rawProductImages[idx] || coverImg;
  };

  // Full deduplicated list of available gallery images with cover image first, then variants and gallery
  const cleanProductImages = Array.from(new Set([
    coverImg,
    trialImg,
    popularImg,
    valueImg,
    ...(hp?.galleryImages || []).map((img) => normalizeImageUrl(img)),
    ...rawProductImages,
    ...packs.map((p) => (p.image ? normalizeImageUrl(p.image) : '')),
  ])).filter(Boolean);

  const activeVariantImg = getPackVariantImage(selectedPackIndex);

  let displayImage = '';
  if (isUserSelectedThumbnail && cleanProductImages[selectedImageIndex]) {
    displayImage = cleanProductImages[selectedImageIndex];
  } else if (hasExplicitVariantClick) {
    displayImage = activeVariantImg || cleanProductImages[selectedImageIndex] || '';
  } else {
    displayImage = coverImg || activeVariantImg || cleanProductImages[0] || '';
  }

  const displayPrice = currentPack ? currentPack.price : product.price;
  const displayMrp = currentPack ? currentPack.mrp : product.mrp;

  const relatedProducts = products.filter((p) => p.id !== product.id).slice(0, 3);
  const matchedReviews = (reviews || []).filter(
    (r) => r.productId === product.id || (r.productName && r.productName.toLowerCase().includes(product.name.toLowerCase()))
  );
  const productReviews = matchedReviews;

  const handleSelectPack = (idx: number) => {
    setSelectedPackIndex(idx);
    setHasExplicitVariantClick(true);
    setIsUserSelectedThumbnail(false);
    const targetVariantImg = getPackVariantImage(idx);
    if (targetVariantImg) {
      const matchedIdx = cleanProductImages.findIndex((img) => img === targetVariantImg);
      if (matchedIdx !== -1) {
        setSelectedImageIndex(matchedIdx);
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setZoomPos({ x, y });
  };

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    addToCart(product, quantity, currentPack, 'set');
    setIsAddedToast(true);
    setTimeout(() => setIsAddedToast(false), 2000);
  };

  const handleBuyNow = () => {
    if (isOutOfStock || !product) return;
    try {
      sessionStorage.removeItem('titan_last_confirmed_order');
    } catch {}
    addToCart(product, quantity, currentPack, 'set');
    navigate('/checkout');
  };

  return (
    <div id="product-detail-page" className="min-h-screen pt-6 sm:pt-10 pb-24 bg-[#F7F5EF] text-[#292D29]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-xs text-[#747970] font-sans mb-6 overflow-x-auto no-scrollbar whitespace-nowrap py-1">
          <Link to="/" className="hover:text-[#254735] transition-colors">Home</Link>
          <span>/</span>
          <Link to="/shop" className="hover:text-[#254735] transition-colors">Shop</Link>
          <span>/</span>
          <span className="text-[#292D29] font-semibold truncate">{product.name}</span>
        </nav>

        {/* Top Product Section: Editorial 7/5 Grid Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 mb-14 items-start">
          {/* Left Gallery (7-cols, large crisp frame) */}
          <div className="lg:col-span-7 flex flex-col gap-4 lg:sticky lg:top-24">
            <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-white border border-[#E8E6DE] shadow-sm flex items-center justify-center p-4 sm:p-8 select-none">
              {displayImage ? (
                <div
                  className="relative w-full h-full overflow-hidden flex items-center justify-center cursor-crosshair"
                  onMouseEnter={() => setIsZooming(true)}
                  onMouseLeave={() => setIsZooming(false)}
                  onMouseMove={handleMouseMove}
                  onClick={() => setIsLightboxOpen(true)}
                >
                  <img
                    key={displayImage}
                    src={displayImage}
                    alt={`${product.name} - ${currentPack?.name}`}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-contain transition-transform duration-150 ${
                      isZooming ? 'scale-[2.3]' : 'scale-100'
                    }`}
                    style={isZooming ? { transformOrigin: `${zoomPos.x}% ${zoomPos.y}%` } : undefined}
                    onError={(e) => handleImageError(e, getProductFallbackImage(product.slug))}
                  />

                  {/* Zoom Hint Badge */}
                  {!isZooming && (
                    <div className="hidden sm:flex absolute bottom-3 left-1/2 -translate-x-1/2 bg-white/95 backdrop-blur-sm text-[#292D29] px-3.5 py-1.5 rounded-lg text-[11px] font-sans font-medium items-center gap-2 pointer-events-none shadow-sm border border-[#E8E6DE] whitespace-nowrap">
                      <ZoomIn className="w-3.5 h-3.5 text-[#254735]" />
                      <span>Roll over image to zoom • Click for full view</span>
                    </div>
                  )}

                  {/* High Res Lightbox Button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsLightboxOpen(true);
                    }}
                    className="absolute top-3 right-3 p-2.5 rounded-lg bg-[#F7F5EF] hover:bg-[#254735] text-[#254735] hover:text-white border border-[#E8E6DE] transition-colors shadow-2xs z-10 cursor-pointer"
                    title="Open Full Screen Lightbox"
                    aria-label="Open Full Screen Lightbox"
                  >
                    <Maximize2 className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-[#F7F5EF] text-[#254735]">
                  <span className="text-xs uppercase tracking-[0.25em] text-[#B89A63] font-bold mb-2">TITAN SHILAJIT</span>
                  <span className="font-serif text-2xl text-[#292D29]">{product.name}</span>
                  <span className="text-xs text-[#747970] mt-3 font-mono">{currentPack?.name || product.size}</span>
                </div>
              )}

              {/* Badges / Tags (Max 1 crisp tag + savings) */}
              <div className="absolute top-3 left-3 sm:top-4 sm:left-4 flex flex-col gap-2 z-10 pointer-events-none">
                {product.badgeTag && product.badgeTag !== 'none' && (
                  <span
                    className={`px-3 py-1 rounded-md text-[10px] sm:text-[11px] font-sans font-bold tracking-wider uppercase shadow-xs flex items-center gap-1 border ${
                      product.badgeTag === 'hot_sell' || product.badgeTag === 'hot_selling'
                        ? 'bg-[#254735] text-white border-[#254735]'
                        : product.badgeTag === 'bestseller'
                        ? 'bg-[#B89A63] text-white border-[#B89A63]'
                        : 'bg-[#254735] text-[#F7F5EF] border-[#254735]'
                    }`}
                  >
                    {(product.badgeTag === 'hot_sell' || product.badgeTag === 'hot_selling') && <span>HOT SELLING</span>}
                    {(product.badgeTag === 'new_arrival' || product.badgeTag === 'new_launch') && <span>NEW LAUNCH</span>}
                    {product.badgeTag === 'bestseller' && <span>BESTSELLER</span>}
                    {product.badgeTag === 'trending' && <span>TRENDING</span>}
                    {!['hot_sell', 'hot_selling', 'new_arrival', 'new_launch', 'bestseller', 'trending'].includes(product.badgeTag) && (
                      <span>{product.badgeTag.replace(/_/g, ' ')}</span>
                    )}
                  </span>
                )}
                {currentPack?.savings ? (
                  <div className="bg-[#A8B59A]/25 text-[#254735] text-[10px] sm:text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-md border border-[#A8B59A]/40 w-fit">
                    {currentPack.savings}
                  </div>
                ) : product.discount ? (
                  <div className="bg-[#A8B59A]/25 text-[#254735] text-[10px] sm:text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-md border border-[#A8B59A]/40 w-fit">
                    {product.discount}
                  </div>
                ) : null}
              </div>
            </div>

            {/* Thumbnail Carousel */}
            {cleanProductImages.length > 1 && (
              <div className="flex items-center gap-3 overflow-x-auto pb-2 no-scrollbar pt-1">
                {cleanProductImages.map((img, idx) => {
                  const isActive = isUserSelectedThumbnail ? selectedImageIndex === idx : displayImage === img;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setSelectedImageIndex(idx);
                        setIsUserSelectedThumbnail(true);
                      }}
                      className={`w-18 h-18 sm:w-20 sm:h-20 rounded-lg overflow-hidden border-2 bg-white transition-all shrink-0 cursor-pointer p-1.5 ${
                        isActive
                          ? 'border-[#254735] shadow-sm ring-1 ring-[#254735]/30'
                          : 'border-[#E8E6DE] opacity-75 hover:opacity-100 hover:border-[#B89A63]'
                      }`}
                    >
                      <img key={img} src={img} alt={`${product.name} thumbnail ${idx + 1}`} referrerPolicy="no-referrer" className="w-full h-full object-contain" onError={(e) => handleImageError(e, getProductFallbackImage(product.slug))} />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Product Buy Box (5 cols) */}
          <div className="lg:col-span-5 flex flex-col justify-between bg-white rounded-xl border border-[#E8E6DE] p-5 sm:p-7 shadow-xs">
            <div>
              {/* Category & Rating */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span className="text-[10px] sm:text-xs uppercase font-bold tracking-[0.16em] text-[#254735] bg-[#F7F5EF] border border-[#E8E6DE] px-2.5 py-1 rounded-md">
                  {product.category.toUpperCase()} • {currentPack?.quantityText || product.size}
                </span>

                <div className="flex items-center gap-1.5 text-xs tabular-nums">
                  <div className="flex text-[#B89A63]">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${
                          i < Math.floor(product.rating) ? 'fill-[#B89A63] text-[#B89A63]' : 'text-[#E8E6DE]'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="font-bold text-[#292D29]">{product.rating}</span>
                  <span className="text-[#747970]">({product.reviewCount} reviews)</span>
                </div>
              </div>

              <h1 className="font-serif text-2xl sm:text-4xl font-normal text-[#292D29] leading-tight mb-2">
                {product.name}
              </h1>

              <p className="font-sans text-xs sm:text-sm text-[#747970] leading-relaxed mb-5">
                {product.shortDescription}
              </p>

              {/* Price Banner */}
              <div className="p-4 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE] flex flex-wrap items-baseline justify-between gap-2 mb-5 tabular-nums">
                <div className="flex items-baseline gap-2.5 flex-wrap">
                  <span className="type-product-price text-[#254735]">
                    ₹{displayPrice * quantity}
                  </span>
                  {displayMrp && (
                    <span className="text-xs sm:text-sm text-[#747970] line-through">
                      MRP ₹{displayMrp * quantity}
                    </span>
                  )}
                  {currentPack?.savings && (
                    <span className="type-badge text-[#254735] bg-[#A8B59A]/25 px-2 py-0.5 rounded-md">
                      {currentPack.savings}
                    </span>
                  )}
                  <span className="text-[10px] sm:text-xs font-semibold text-[#747970] bg-white border border-[#E8E6DE] px-2 py-0.5 rounded-md">
                    Taxes Included
                  </span>
                </div>
                <span className="text-[10px] sm:text-xs text-[#747970] font-semibold uppercase">
                  {currentPack?.quantityText || product.servings}
                </span>
              </div>

              {/* THREE PACK SELECTION BUTTONS */}
              <div className="mb-5 p-4 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE]">
                <div className="flex items-center justify-between mb-2.5 gap-2">
                  <span className="text-[11px] font-bold text-[#292D29] uppercase tracking-wider">
                    CHOOSE PACK CONFIGURATION:
                  </span>
                  <span className="text-[11px] font-bold text-[#254735] bg-white px-2.5 py-0.5 rounded-md border border-[#E8E6DE]">
                    {currentPack?.name}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {packs.map((pack, idx) => {
                    const isSelected = selectedPackIndex === idx;
                    const shortBadge = getPackShortBadge(pack.badge, idx);
                    const shortName = getPackShortName(pack, idx);
                    const shortQuantity = getPackShortQuantity(pack.quantityText);

                    return (
                      <button
                        key={pack.id}
                        type="button"
                        onClick={() => handleSelectPack(idx)}
                        className={`p-2 sm:p-2.5 rounded-lg border text-center transition-all cursor-pointer flex flex-col items-center justify-between min-h-[84px] ${
                          isSelected
                            ? 'bg-[#254735] text-white border-[#254735] shadow-sm ring-1 ring-[#B89A63]'
                            : 'bg-white hover:bg-[#F7F5EF] text-[#292D29] border-[#E8E6DE]'
                        }`}
                      >
                        <div
                          className={`w-full text-[8px] font-bold uppercase tracking-wider px-1 py-0.5 rounded-sm text-center truncate mb-1 ${
                            isSelected
                              ? 'bg-[#B89A63] text-[#292D29]'
                              : 'bg-[#F7F5EF] text-[#747970]'
                          }`}
                        >
                          {shortBadge}
                        </div>
                        <span className={`text-[11px] font-bold uppercase tracking-tight truncate w-full ${isSelected ? 'text-white' : 'text-[#292D29]'}`}>
                          {shortName}
                        </span>
                        <span className={`text-[9.5px] truncate w-full my-0.5 ${isSelected ? 'text-white/80' : 'text-[#747970]'}`}>
                          {shortQuantity}
                        </span>
                        <span className={`text-xs sm:text-[13px] font-bold mt-0.5 tabular-nums ${isSelected ? 'text-[#B89A63]' : 'text-[#254735]'}`}>
                          ₹{pack.price}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Pack Full Details Banner */}
                <div className="mt-2.5 py-2 px-3 rounded-md bg-white border border-[#E8E6DE] flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5 truncate">
                    <span className="font-bold text-[#254735] shrink-0">{currentPack?.name}:</span>
                    <span className="text-[#747970] text-[11px] truncate">{currentPack?.quantityText}</span>
                  </div>
                  {currentPack?.savings && (
                    <span className="text-[10px] font-bold text-[#254735] bg-[#A8B59A]/25 px-2 py-0.5 rounded-md shrink-0 ml-1.5 whitespace-nowrap">
                      {currentPack.savings}
                    </span>
                  )}
                </div>
              </div>

              {/* Quantity Selector */}
              <div className="flex items-center gap-4 mb-5">
                <span className="text-xs font-bold uppercase tracking-wider text-[#292D29]">
                  Select Quantity:
                </span>
                <div className="flex items-center border border-[#E8E6DE] rounded-lg bg-[#F7F5EF]">
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    aria-label="Decrease quantity"
                    className="px-3.5 py-2 text-sm hover:bg-white text-[#292D29] min-w-[38px] min-h-[38px] flex items-center justify-center font-bold rounded-l-lg cursor-pointer"
                  >
                    -
                  </button>
                  <span className="px-4 text-sm font-bold text-[#292D29] tabular-nums">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity(quantity + 1)}
                    aria-label="Increase quantity"
                    className="px-3.5 py-2 text-sm hover:bg-white text-[#292D29] min-w-[38px] min-h-[38px] flex items-center justify-center font-bold rounded-r-lg cursor-pointer"
                  >
                    +
                  </button>
                </div>
                <span className="text-xs text-[#747970] tabular-nums">
                  Total: <strong className="text-[#292D29]">₹{displayPrice * quantity}</strong>
                </span>
              </div>
            </div>

            {/* CTAs */}
            <div className="flex flex-col gap-3">
              {isOutOfStock ? (
                <div className="p-4 rounded-lg bg-[#F7F5EF] text-[#747970] text-center font-bold text-xs uppercase tracking-widest border border-[#E8E6DE]">
                  ⚠️ THIS PRODUCT IS CURRENTLY OUT OF STOCK
                </div>
              ) : (
                <button
                  id="product-detail-buy-now-btn"
                  onClick={handleBuyNow}
                  className="w-full py-4 rounded-lg bg-[#254735] hover:bg-[#1d392a] text-white font-bold text-xs uppercase tracking-[0.18em] flex items-center justify-center gap-2.5 shadow-sm transition-colors min-h-[48px] cursor-pointer tabular-nums"
                >
                  <Lock className="w-4 h-4 text-[#B89A63]" />
                  <span>BUY NOW — PROCEED TO BILLING (₹{displayPrice * quantity})</span>
                  <ArrowRight className="w-4 h-4 text-[#B89A63]" />
                </button>
              )}

              <div className="grid grid-cols-2 gap-3">
                {isOutOfStock ? (
                  <button
                    disabled
                    className="py-3.5 rounded-lg bg-[#E8E6DE] text-[#747970] font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-not-allowed min-h-[44px]"
                  >
                    <span>OUT OF STOCK</span>
                  </button>
                ) : (
                  <button
                    onClick={handleAddToCart}
                    className="py-3.5 rounded-lg bg-[#292D29] hover:bg-[#254735] text-white font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors min-h-[44px] cursor-pointer"
                  >
                    {isAddedToast ? (
                      <>
                        <Check className="w-4 h-4 text-[#B89A63]" />
                        <span className="text-[#B89A63]">
                          {cartQty > 0 ? 'UPDATED!' : 'ADDED!'}
                        </span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="w-4 h-4 text-[#B89A63]" />
                        <span>{cartQty > 0 ? `UPDATE CART (${quantity})` : 'ADD TO CART'}</span>
                      </>
                    )}
                  </button>
                )}

                <Link
                  to="/wellness-assessment"
                  className="py-3.5 rounded-lg border border-[#254735] text-[#254735] hover:bg-[#254735] hover:text-white font-semibold text-xs uppercase tracking-wider text-center flex items-center justify-center transition-colors min-h-[44px] whitespace-nowrap"
                >
                  WELLNESS QUIZ
                </Link>
              </div>

              {/* Payment Methods & Delhivery Dispatch Trust Row */}
              <div className="flex items-center justify-center gap-2 text-[10.5px] font-bold uppercase tracking-wider text-[#747970] pt-1">
                <span>Cash on Delivery</span>
                <span>•</span>
                <span>(upi/card/netbankin)</span>
                <span>•</span>
                <span>Delhivery Express</span>
              </div>

              {/* Key Specs Grid — rendered strictly from product fields */}
              {(product.elevation || product.fulvicAcidContent || product.origin || product.qualityNotes?.[0]) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 text-xs text-[#292D29]">
                  {product.elevation && (
                    <div className="flex items-center gap-2 p-2.5 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE]">
                      <Mountain className="w-4 h-4 text-[#B89A63] shrink-0" />
                      <span>{product.elevation}</span>
                    </div>
                  )}
                  {product.fulvicAcidContent && (
                    <div className="flex items-center gap-2 p-2.5 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE]">
                      <FlaskConical className="w-4 h-4 text-[#254735] shrink-0" />
                      <span>{product.fulvicAcidContent}</span>
                    </div>
                  )}
                  {product.origin && (
                    <div className="flex items-center gap-2 p-2.5 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE]">
                      <Droplet className="w-4 h-4 text-[#254735] shrink-0" />
                      <span>{product.origin}</span>
                    </div>
                  )}
                  {product.qualityNotes?.[0] && (
                    <div className="flex items-center gap-2 p-2.5 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE]">
                      <ShieldCheck className="w-4 h-4 text-[#B89A63] shrink-0" />
                      <span>{product.qualityNotes[0]}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Quick anchor to Quality & Laboratory Verification */}
              <a
                href="#quality-lab-verification"
                className="flex items-center justify-between p-3 rounded-lg bg-[#A8B59A]/20 border border-[#A8B59A]/40 hover:bg-[#A8B59A]/30 transition-colors text-xs text-[#254735]"
              >
                <span className="flex items-center gap-2 font-bold">
                  <FlaskConical className="w-4 h-4 text-[#254735]" />
                  <span>Quality &amp; Laboratory Verification Certificate</span>
                </span>
                <span className="font-bold uppercase text-[10px] tracking-wider flex items-center gap-1 whitespace-nowrap">
                  <span>View &amp; Download</span>
                  <ArrowRight className="w-3 h-3" />
                </span>
              </a>

              {/* Help & Support Link */}
              <div className="mt-0.5 text-center text-[11px] text-[#747970]">
                Need custom advice?{' '}
                <Link
                  to="/faq"
                  className="text-[#254735] font-bold hover:underline inline-flex items-center gap-1"
                >
                  <span>Visit Help &amp; FAQ Desk</span>
                </Link>
              </div>

              {/* Authorized Pan-India Platforms (Amazon & Flipkart) */}
              <AmazonFlipkartBadge variant="full" className="mt-1" />

              {/* Return & Cancellation Policy Guarantee Box */}
              <div className="mt-2 p-4 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE] space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-md bg-[#254735] text-[#B89A63] flex items-center justify-center shrink-0">
                      <RotateCcw className="w-3.5 h-3.5" />
                    </div>
                    <span className="font-serif font-normal text-sm text-[#292D29]">
                      Return &amp; Cancellation Policy
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-white border border-[#E8E6DE] text-[#254735] text-[9.5px] font-bold uppercase tracking-wider">
                    Buyer Protection
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-[#292D29]">
                  <div className="p-2.5 rounded-md bg-white border border-[#E8E6DE] space-y-0.5">
                    <div className="flex items-center gap-1.5 font-bold text-[#254735]">
                      <Clock className="w-3.5 h-3.5" />
                      <span>6-Hour Cancellation</span>
                    </div>
                    <p className="text-[10.5px] text-[#747970]">
                      Cancel anytime within 6 hours of placement directly on your order slip or online form.
                    </p>
                  </div>

                  <div className="p-2.5 rounded-md bg-white border border-[#E8E6DE] space-y-0.5">
                    <div className="flex items-center gap-1.5 font-bold text-[#254735]">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>24-Hour Return Window</span>
                    </div>
                    <p className="text-[10.5px] text-[#747970]">
                      Once delivered by Delhivery, 24 hours to report transit damage or unsealed jars.
                    </p>
                  </div>
                </div>

                <div className="pt-0.5 flex items-center justify-between text-[11px]">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('return-policy');
                      const tabElement = document.getElementById('product-in-depth-tabs');
                      if (tabElement) tabElement.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="text-[#254735] font-bold hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Read Policy Terms</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsReturnModalOpen(true)}
                    className="px-2.5 py-1 rounded-md bg-white hover:bg-[#254735] hover:text-white text-[#254735] border border-[#E8E6DE] font-bold text-[10px] uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    Open Return Form
                  </button>
                </div>
              </div>

              {/* Daily Ritual & How to Use Snapshot — rendered strictly from product.usage */}
              {Array.isArray(product.usage) && product.usage.length > 0 && (
                <div className="mt-2 p-4 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-md bg-[#254735] text-[#B89A63] flex items-center justify-center shrink-0">
                        <Droplet className="w-3.5 h-3.5" />
                      </div>
                      <span className="font-serif font-normal text-sm text-[#292D29]">
                        How to Use &amp; Dosage ({product.usage.length} {product.usage.length === 1 ? 'Step' : 'Steps'})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('how-to-use');
                        const tabElement = document.getElementById('product-in-depth-tabs');
                        if (tabElement) tabElement.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="text-[10px] font-bold text-[#254735] hover:underline uppercase flex items-center gap-1 cursor-pointer"
                    >
                      <span>Full Guide</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-left sm:text-center text-[10px]">
                    {product.usage.slice(0, 3).map((u, idx) => (
                      <div key={idx} className="p-2.5 rounded-md bg-white border border-[#E8E6DE] space-y-0.5">
                        <span className="font-bold text-[#254735] block">
                          {u.step || `Step ${idx + 1}`}
                        </span>
                        <span className="text-[#747970] block leading-tight line-clamp-3">
                          {u.instruction}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Tabbed In-Depth Information */}
        <div id="product-in-depth-tabs" className="bg-white rounded-xl border border-[#E8E6DE] p-5 sm:p-8 lg:p-10 mb-14 shadow-xs">
          {/* Tabs */}
          <div className="flex overflow-x-auto no-scrollbar border-b border-[#E8E6DE] gap-5 sm:gap-8 mb-6 sm:mb-8 whitespace-nowrap">
            {[
              { id: 'overview', label: 'Overview & Profile' },
              { id: 'how-to-use', label: 'How to Use & Dosage' },
              { id: 'lab-testing', label: 'Lab Verification' },
              { id: 'return-policy', label: 'Return & Cancellation (6h / 24h)' },
              { id: 'reviews', label: `Reviews (${product.reviewCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`pb-3.5 font-serif text-sm sm:text-base lg:text-lg font-normal transition-all relative shrink-0 cursor-pointer ${
                  activeTab === tab.id
                    ? 'text-[#254735] border-b-2 border-[#254735]'
                    : 'text-[#747970] hover:text-[#292D29]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Content: Overview */}
          {activeTab === 'overview' && (
            <div className="space-y-6 text-sm text-[#292D29]/90 font-sans leading-relaxed">
              {product.description ? (
                <p className="whitespace-pre-line">{product.description}</p>
              ) : (
                <p className="text-xs text-[#747970]">No overview description set for this product yet.</p>
              )}

              {Array.isArray(product.ingredients) && product.ingredients.length > 0 && (
                <div>
                  <h4 className="font-serif text-lg font-normal text-[#292D29] mb-3">Ingredients</h4>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {product.ingredients.map((ing, i) => (
                      <li key={i} className="flex items-start gap-2.5 p-3 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE] text-xs text-[#292D29]">
                        <Check className="w-4 h-4 text-[#254735] shrink-0 mt-0.5" />
                        <span>{ing}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {Array.isArray(product.benefits) && product.benefits.length > 0 && (
                <div>
                  <h4 className="font-serif text-lg font-normal text-[#292D29] mb-3">Key Bioactive Benefits</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {product.benefits.map((b, i) => (
                      <div key={i} className="flex items-start gap-2.5 p-3.5 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE]">
                        <Check className="w-4 h-4 text-[#254735] shrink-0 mt-0.5" />
                        <span className="text-xs text-[#292D29]">
                          {typeof b === 'string'
                            ? b
                            : [b.title, b.description].filter(Boolean).join(': ')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {product.safetyNotes && (
                <div className="p-4 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE] text-xs text-[#747970] whitespace-pre-line">
                  <strong className="text-[#292D29]">Storage &amp; Safety Notes: </strong>
                  {product.safetyNotes}
                </div>
              )}
            </div>
          )}

          {/* Tab Content: How to Use */}
          {activeTab === 'how-to-use' && (
            <ProductHowToUseSection product={product} variant="full" />
          )}

          {/* Tab Content: Lab Testing */}
          {activeTab === 'lab-testing' && (
            <div className="space-y-6 text-sm text-[#292D29]/90 font-sans leading-relaxed">
              {(product.fulvicAcidContent || product.origin || product.elevation) && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {product.fulvicAcidContent && (
                    <div className="p-4 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE]">
                      <span className="text-[10px] text-[#747970] uppercase font-bold tracking-wider">Potency / Fulvic Acid</span>
                      <div className="font-serif text-lg font-normal text-[#254735] mt-1">{product.fulvicAcidContent}</div>
                    </div>
                  )}
                  {product.origin && (
                    <div className="p-4 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE]">
                      <span className="text-[10px] text-[#747970] uppercase font-bold tracking-wider">Origin</span>
                      <div className="font-serif text-lg font-normal text-[#254735] mt-1">{product.origin}</div>
                    </div>
                  )}
                  {product.elevation && (
                    <div className="p-4 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE]">
                      <span className="text-[10px] text-[#747970] uppercase font-bold tracking-wider">Elevation</span>
                      <div className="font-serif text-lg font-normal text-[#254735] mt-1">{product.elevation}</div>
                    </div>
                  )}
                </div>
              )}

              {Array.isArray(product.qualityNotes) && product.qualityNotes.length > 0 ? (
                <div className="space-y-2">
                  <h4 className="font-serif text-lg font-normal text-[#292D29]">Quality &amp; Verification Notes</h4>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {product.qualityNotes.map((note, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 p-3 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE] text-xs text-[#292D29]">
                        <ShieldCheck className="w-4 h-4 text-[#254735] shrink-0 mt-0.5" />
                        <span>{note}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                !product.fulvicAcidContent && !product.origin && !product.elevation && (
                  <p className="text-xs text-[#747970]">No quality or lab verification notes configured for this product yet.</p>
                )
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE]">
                <p className="text-xs text-[#747970]">
                  Inspect batch lab certificates in the Quality &amp; Laboratory Verification section below.
                </p>
                <a
                  href="#quality-lab-verification"
                  className="px-4 py-2 rounded-lg bg-[#254735] text-white text-[11px] font-bold uppercase tracking-wider shrink-0 whitespace-nowrap hover:bg-[#1d392a] transition-colors"
                >
                  Go to Lab Certificate
                </a>
              </div>
            </div>
          )}

          {/* Tab Content: Return & Cancellation Policy */}
          {activeTab === 'return-policy' && (
            <div className="space-y-6 text-sm text-[#292D29]/90 font-sans leading-relaxed">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* 6-Hour Cancellation */}
                <div className="p-5 rounded-xl bg-[#F7F5EF] border border-[#E8E6DE] space-y-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-[#254735] text-[#B89A63] flex items-center justify-center text-xs font-bold shrink-0">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-[10px] text-white bg-[#254735] px-2 py-0.5 rounded-sm font-bold uppercase tracking-wider">
                        PRE-DISPATCH WINDOW
                      </span>
                      <h4 className="font-serif text-lg font-normal text-[#292D29] leading-tight mt-0.5">
                        6-Hour Instant Order Cancellation
                      </h4>
                    </div>
                  </div>

                  <p className="text-xs text-[#747970] leading-relaxed">
                    We understand that you may change your mind or need to adjust your order. You can cancel your order within <strong>6 hours of placing the order</strong>.
                  </p>

                  <ul className="text-xs space-y-2 text-[#292D29]">
                    <li className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#254735] shrink-0 mt-0.5" />
                      <span><strong>Order Slip Timestamp:</strong> The exact order placement time is clearly printed on your official order slip and tax invoice.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#254735] shrink-0 mt-0.5" />
                      <span><strong>1-Click Online Form:</strong> Use the Return & Cancellation form directly with your Order ID.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#254735] shrink-0 mt-0.5" />
                      <span><strong>100% Refund:</strong> Full refund is immediately initiated to your original payment mode or UPI.</span>
                    </li>
                  </ul>
                </div>

                {/* 24-Hour Return */}
                <div className="p-5 rounded-xl bg-[#F7F5EF] border border-[#E8E6DE] space-y-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-[#254735] text-[#B89A63] flex items-center justify-center text-xs font-bold shrink-0">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-[10px] text-[#254735] bg-[#A8B59A]/30 px-2 py-0.5 rounded-sm font-bold uppercase tracking-wider">
                        POST-DELIVERY WINDOW
                      </span>
                      <h4 className="font-serif text-lg font-normal text-[#292D29] leading-tight mt-0.5">
                        24-Hour Post-Delivery Return Policy
                      </h4>
                    </div>
                  </div>

                  <p className="text-xs text-[#747970] leading-relaxed">
                    Once your order is delivered by Delhivery Express, a strict <strong>24-hour return window</strong> is provided to inspect your sealed package.
                  </p>

                  <ul className="text-xs space-y-2 text-[#292D29]">
                    <li className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#254735] shrink-0 mt-0.5" />
                      <span><strong>Transit Damage &amp; Leaks:</strong> Broken jars, unsealed packaging, or damaged boxes are covered for free replacement.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#254735] shrink-0 mt-0.5" />
                      <span><strong>Doorstep Pickup:</strong> Delhivery reverse-pickup is dispatched to your doorstep within 24 to 48 hours.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#254735] shrink-0 mt-0.5" />
                      <span><strong>Hygiene Standard:</strong> Due to ingestible Ayurvedic safety regulations, opened or consumed jars past 24 hours cannot be returned.</span>
                    </li>
                  </ul>
                </div>
              </div>

              {/* Action Banner */}
              <div className="p-4 rounded-xl bg-[#F7F5EF] border border-[#E8E6DE] flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <span className="font-serif font-normal text-base text-[#254735]">
                    Need to cancel an order or report an issue?
                  </span>
                  <p className="text-xs text-[#747970]">
                    Submit our instant online form or chat directly with our Delhi dispatch desk on WhatsApp.
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsReturnModalOpen(true)}
                    className="px-4 py-2.5 rounded-lg bg-[#254735] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#1d392a] transition-colors cursor-pointer"
                  >
                    Open Return Form
                  </button>

                  <a
                    href="https://wa.me/919958474229"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2.5 rounded-lg bg-[#25D366] hover:bg-[#20bd5a] text-[#292D29] text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp Concierge</span>
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* Tab Content: Reviews */}
          {activeTab === 'reviews' && (
            <div className="space-y-6">
              {productReviews.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {productReviews.map((rev) => (
                    <div key={rev.id} className="p-4 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE]">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex text-[#B89A63]">
                          {[...Array(Math.max(1, Math.min(5, Math.round(Number(rev.rating) || 5))))].map((_, i) => (
                            <Star key={i} className="w-3.5 h-3.5 fill-[#B89A63]" />
                          ))}
                        </div>
                        <span className="text-[10px] text-[#254735] font-bold uppercase">
                          Verified Order
                        </span>
                      </div>
                      <p className="font-serif text-sm italic text-[#292D29] mb-3">
                        "{rev.review}"
                      </p>
                      <div className="text-xs font-semibold text-[#292D29]">{rev.name} • <span className="text-[#747970] font-normal">{rev.location}</span></div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-6 text-center text-sm text-[#747970]">
                  Be among the first to review this Titan formulation. Share your experience with us.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Dedicated Quality & Laboratory Verification Section (Requirement 7) */}
        <QualityLabVerificationSection product={product} />

        {/* Semantic Research & Comparison Strip (Internal Linking) */}
        <section
          aria-label="Product research and comparison links"
          className="mb-14 p-5 sm:p-6 rounded-xl bg-white border border-[#E8E6DE] shadow-2xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="font-serif text-xl sm:text-2xl font-normal text-[#292D29]">
              Compare &amp; Research Before You Buy
            </h2>
            <span className="text-[11px] text-[#747970]">
              Guides &amp; transparency resources for {product.name}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <Link
              to="/shilajit-guide#resin-vs-honey-sticks"
              className="p-3.5 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE] hover:border-[#254735] transition-colors flex flex-col gap-1"
            >
              <span className="font-bold text-[#254735]">Resin vs Honey Sticks</span>
              <span className="text-[#747970] leading-snug">Compare format, 600mg stick dose, taste &amp; pack pricing.</span>
            </Link>
            <Link
              to="/shilajit-guide#how-to-read-coa"
              className="p-3.5 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE] hover:border-[#254735] transition-colors flex flex-col gap-1"
            >
              <span className="font-bold text-[#254735]">How to Read Our COA</span>
              <span className="text-[#747970] leading-snug">Understand ICP-MS heavy metals &amp; Titrimetric Fulvic Acid.</span>
            </Link>
            <Link
              to="/why-titan"
              className="p-3.5 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE] hover:border-[#254735] transition-colors flex flex-col gap-1"
            >
              <span className="font-bold text-[#254735]">Why Titan Shilajit</span>
              <span className="text-[#747970] leading-snug">16,000+ ft sourcing &amp; Triphala Shodhana purification.</span>
            </Link>
            <Link
              to={product.category === 'resin' ? '/product/titan-honey-sticks-classic' : '/product/titan-shilajit-resin'}
              className="p-3.5 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE] hover:border-[#254735] transition-colors flex flex-col gap-1"
            >
              <span className="font-bold text-[#254735]">
                {product.category === 'resin' ? 'Prefer No-Spoon Format?' : 'Prefer Traditional Jar?'}
              </span>
              <span className="text-[#747970] leading-snug">
                {product.category === 'resin'
                  ? 'Explore 600mg Classic Honey Sticks.'
                  : 'Explore Pure Himalayan Shilajit Resin (10g).'}
              </span>
            </Link>
          </div>
          <div className="mt-3 pt-3 border-t border-[#E8E6DE] flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-[#747970]">
            <span className="font-semibold text-[#292D29]">Research Library:</span>
            <Link to="/mens-wellness" className="text-[#254735] hover:underline font-medium">
              Men&apos;s Wellness Hub
            </Link>
            <Link to="/shilajit-scientific-research" className="text-[#254735] hover:underline font-medium">
              Scientific Research &amp; COAs
            </Link>
            <Link to="/shilajit-vs-pre-workout" className="text-[#254735] hover:underline font-medium">
              Shilajit vs Pre-Workout
            </Link>
            <Link to="/shilajit-vs-coffee" className="text-[#254735] hover:underline font-medium">
              Shilajit vs Coffee
            </Link>
          </div>
        </section>

        {/* Related Products */}
        <div>
          <div className="flex items-center justify-between mb-8">
            <h3 className="font-serif text-2xl sm:text-3xl font-normal text-[#292D29]">
              COMPLEMENT YOUR TITAN RITUAL
            </h3>
            <Link to="/shop" className="text-xs font-bold uppercase tracking-widest text-[#254735] hover:underline whitespace-nowrap">
              View All
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {relatedProducts.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                onQuickView={(prod) => setQuickViewProduct(prod)}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Amazon-style High Resolution Fullscreen Lightbox Modal */}
      {isLightboxOpen && displayImage && (
        <div
          id="amazon-lightbox-modal"
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex flex-col justify-between p-4 sm:p-6 animate-in fade-in duration-200"
          onClick={() => setIsLightboxOpen(false)}
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between text-white border-b border-white/10 pb-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3">
              <span className="text-xs uppercase font-mono tracking-widest text-[#D4B66A]">
                TITAN SHILAJIT HIGH-RESOLUTION VIEWER
              </span>
              <span className="hidden sm:inline text-xs text-white/50">|</span>
              <span className="text-xs text-white/80 font-medium truncate max-w-xs sm:max-w-md">
                {product.name} ({selectedImageIndex + 1} of {cleanProductImages.length || 1})
              </span>
            </div>

            <button
              onClick={() => setIsLightboxOpen(false)}
              className="p-2 rounded-full bg-white/10 hover:bg-white/25 text-white transition-all cursor-pointer"
              title="Close (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Centered Large Image */}
          <div className="relative flex-1 flex items-center justify-center p-4 sm:p-8 overflow-hidden" onClick={(e) => e.stopPropagation()}>
            {cleanProductImages.length > 1 && (
              <button
                type="button"
                onClick={() => setSelectedImageIndex((prev) => (prev > 0 ? prev - 1 : cleanProductImages.length - 1))}
                className="absolute left-2 sm:left-6 z-20 p-3 rounded-full bg-black/60 hover:bg-black/90 text-white transition-all border border-white/20 cursor-pointer shadow-xl"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}

            <div className="max-w-4xl max-h-[75vh] w-full h-full flex items-center justify-center">
              <img
                src={displayImage}
                alt={product.name}
                referrerPolicy="no-referrer"
                onError={(e) => handleImageError(e, getProductFallbackImage(product.slug))}
                className="max-w-full max-h-[75vh] object-contain rounded-xs shadow-2xl transition-all"
              />
            </div>

            {cleanProductImages.length > 1 && (
              <button
                type="button"
                onClick={() => setSelectedImageIndex((prev) => (prev < cleanProductImages.length - 1 ? prev + 1 : 0))}
                className="absolute right-2 sm:right-6 z-20 p-3 rounded-full bg-black/60 hover:bg-black/90 text-white transition-all border border-white/20 cursor-pointer shadow-xl"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            )}
          </div>

          {/* Bottom Thumbnails */}
          {cleanProductImages.length > 1 && (
            <div className="flex items-center justify-center gap-3 pt-3 border-t border-white/10 overflow-x-auto no-scrollbar" onClick={(e) => e.stopPropagation()}>
              {cleanProductImages.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImageIndex(idx)}
                  className={`w-14 h-14 sm:w-16 sm:h-16 rounded-xs overflow-hidden border-2 p-1 bg-white shrink-0 cursor-pointer transition-all ${
                    selectedImageIndex === idx ? 'border-[#D4B66A] ring-2 ring-[#D4B66A]/50 scale-105' : 'border-white/20 opacity-60 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt="" referrerPolicy="no-referrer" onError={(e) => handleImageError(e, getProductFallbackImage(product.slug))} className="w-full h-full object-contain" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Quick View Modal */}
      {quickViewProduct && (
        <QuickViewModal
          product={quickViewProduct}
          onClose={() => setQuickViewProduct(null)}
        />
      )}

      {/* Return & Cancellation Policy Modal */}
      <ReturnProductModal
        isOpen={isReturnModalOpen}
        onClose={() => setIsReturnModalOpen(false)}
        initialProductName={product ? product.name : undefined}
        initialRequestType="cancellation_6h"
      />
    </div>
  );
};

