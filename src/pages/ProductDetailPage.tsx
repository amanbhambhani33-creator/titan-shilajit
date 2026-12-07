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
      <div className="min-h-screen pt-14 sm:pt-20 pb-20 bg-[#F7F3E8] text-center px-4">
        <h2 className="font-serif text-3xl font-bold text-[#10110F]">Product Not Found</h2>
        <p className="text-sm text-[#66704B] mt-2 mb-6">The requested Titan formulation does not exist.</p>
        <Link
          to="/shop"
          className="px-6 py-3 rounded-xs bg-[#10110F] text-[#F7F3E8] text-xs font-bold uppercase tracking-wider"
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
  const productReviews = matchedReviews.length > 0 ? matchedReviews : (reviews || []).slice(0, 3);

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
    <div id="product-detail-page" className="min-h-screen pt-8 sm:pt-12 pb-24 bg-[#F7F3E8] text-[#10110F]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-xs text-[#66704B] font-sans mb-6 overflow-x-auto no-scrollbar whitespace-nowrap py-1">
          <Link to="/" className="hover:text-[#10110F]">Home</Link>
          <span>/</span>
          <Link to="/shop" className="hover:text-[#10110F]">Shop</Link>
          <span>/</span>
          <span className="text-[#10110F] font-semibold truncate">{product.name}</span>
        </nav>

        {/* Top Product Section: Amazon-style prominent 7/5 Grid Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 mb-14 items-start">
          {/* Left Gallery (Amazon-style large prominent 7-cols) */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            {/* Main Amazon-style Large Frame with Zoom Lens */}
            <div className="relative aspect-square w-full rounded-sm overflow-hidden bg-white border border-[#10110F]/15 shadow-xl flex items-center justify-center p-3 sm:p-5 select-none">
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

                  {/* Amazon Zoom Hint Badge */}
                  {!isZooming && (
                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-[#10110F]/85 backdrop-blur-md text-[#F7F3E8] px-3.5 py-1.5 rounded-full text-[10px] sm:text-xs font-sans font-medium flex items-center gap-2 pointer-events-none shadow-md border border-[#B88A32]/30">
                      <ZoomIn className="w-3.5 h-3.5 text-[#D4B66A]" />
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
                    className="absolute top-3 right-3 p-2 rounded-xs bg-[#10110F]/80 hover:bg-[#10110F] text-[#D4B66A] transition-all shadow-md z-10 cursor-pointer"
                    title="Open Full Screen Lightbox"
                  >
                    <Maximize2 className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#183D27] via-[#10110F] to-[#183D27]/80 text-[#D4B66A]">
                  <span className="text-xs uppercase tracking-[0.25em] text-[#D4B66A]/80 font-bold mb-2">TITAN SHILAJIT</span>
                  <span className="font-serif text-2xl font-bold text-[#F7F3E8]">{product.name}</span>
                  <span className="text-xs text-[#EEE8D7]/60 mt-3 font-mono">{currentPack?.name || product.size}</span>
                </div>
              )}

              {/* Badges / Tags */}
              <div className="absolute top-3 left-3 sm:top-4 sm:left-4 flex flex-col gap-2 z-10 pointer-events-none">
                {product.badgeTag && product.badgeTag !== 'none' && (
                  <span
                    className={`px-3 py-1 rounded-xs text-[10px] sm:text-xs font-sans font-black tracking-widest uppercase shadow-md flex items-center gap-1 border ${
                      product.badgeTag === 'hot_sell' || product.badgeTag === 'hot_selling'
                        ? 'bg-gradient-to-r from-red-600 to-amber-600 text-white border-amber-300'
                        : product.badgeTag === 'new_arrival' || product.badgeTag === 'new_launch'
                        ? 'bg-gradient-to-r from-emerald-800 to-emerald-600 text-[#F7F3E8] border-emerald-400'
                        : product.badgeTag === 'bestseller'
                        ? 'bg-gradient-to-r from-[#D4B66A] to-[#B88A32] text-[#10110F] border-yellow-200'
                        : 'bg-[#183D27] text-[#D4B66A] border-[#D4B66A]/40'
                    }`}
                  >
                    {(product.badgeTag === 'hot_sell' || product.badgeTag === 'hot_selling') && <span>🔥 HOT SELLING</span>}
                    {(product.badgeTag === 'new_arrival' || product.badgeTag === 'new_launch') && <span>✨ NEW LAUNCH</span>}
                    {product.badgeTag === 'bestseller' && <span>⭐ BESTSELLER</span>}
                    {product.badgeTag === 'trending' && <span>⚡ TRENDING</span>}
                    {!['hot_sell', 'hot_selling', 'new_arrival', 'new_launch', 'bestseller', 'trending'].includes(product.badgeTag) && (
                      <span>{product.badgeTag.replace(/_/g, ' ')}</span>
                    )}
                  </span>
                )}
                {currentPack?.savings ? (
                  <div className="bg-[#183D27] text-[#D4B66A] text-[10px] sm:text-xs font-bold uppercase tracking-widest px-2.5 py-1 rounded-xs border border-[#B88A32]/40 shadow-sm w-fit">
                    {currentPack.savings}
                  </div>
                ) : product.discount ? (
                  <div className="bg-[#183D27] text-[#D4B66A] text-[10px] sm:text-xs font-bold uppercase tracking-widest px-2.5 py-1 rounded-xs border border-[#B88A32]/40 shadow-sm w-fit">
                    {product.discount}
                  </div>
                ) : null}
              </div>
            </div>

            {/* Amazon-style High Resolution Thumbnail Carousel */}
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
                      className={`w-18 h-18 sm:w-22 sm:h-22 rounded-xs overflow-hidden border-2 bg-white transition-all shrink-0 cursor-pointer p-1 ${
                        isActive
                          ? 'border-[#B88A32] shadow-md ring-2 ring-[#B88A32]/30 scale-105'
                          : 'border-black/15 opacity-75 hover:opacity-100 hover:border-black/40'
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
          <div className="lg:col-span-5 flex flex-col justify-between">
            <div>
              {/* Category & Rating */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span className="text-[10px] sm:text-xs uppercase font-bold tracking-[0.2em] text-[#183D27] bg-[#183D27]/10 px-2.5 py-1 rounded-xs">
                  {product.category.toUpperCase()} • {currentPack?.quantityText || product.size}
                </span>

                <div className="flex items-center gap-1.5 text-xs text-[#B88A32]">
                  <div className="flex">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${
                          i < Math.floor(product.rating) ? 'fill-[#B88A32]' : 'text-gray-300'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="font-bold text-[#10110F]">{product.rating}</span>
                  <span className="text-[#66704B]">({product.reviewCount} reviews)</span>
                </div>
              </div>

              <h1 className="font-serif text-2xl sm:text-4xl font-bold text-[#10110F] leading-tight mb-2">
                {product.name}
              </h1>

              <p className="font-sans text-xs sm:text-sm text-[#66704B] leading-relaxed mb-4">
                {product.shortDescription}
              </p>

              {/* THREE PACK SELECTION BUTTONS */}
              <div className="mb-5 p-3.5 rounded-sm bg-white border border-[#10110F]/10 shadow-xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold text-[#10110F] uppercase tracking-wider">
                    CHOOSE PACK CONFIGURATION:
                  </span>
                  <span className="text-[11px] font-bold text-[#183D27] bg-[#183D27]/10 px-2 py-0.5 rounded-xs border border-[#183D27]/15">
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
                        className={`p-2 sm:p-2.5 rounded-xs border text-center transition-all cursor-pointer flex flex-col items-center justify-between min-h-[82px] ${
                          isSelected
                            ? 'bg-[#183D27] text-[#F7F3E8] border-[#B88A32] shadow-sm ring-1 ring-[#B88A32]'
                            : 'bg-[#F7F3E8] hover:bg-[#EEE8D7] text-[#10110F] border-[#10110F]/15'
                        }`}
                      >
                        <div
                          className={`w-full text-[7.5px] sm:text-[8px] font-black uppercase tracking-wider px-1 py-0.5 rounded-xs text-center truncate mb-1 ${
                            isSelected
                              ? 'bg-[#B88A32] text-[#10110F]'
                              : 'bg-[#10110F]/10 text-[#66704B]'
                          }`}
                        >
                          {shortBadge}
                        </div>
                        <span className={`text-[11px] font-bold uppercase tracking-tight truncate w-full ${isSelected ? 'text-[#D4B66A]' : 'text-[#10110F]'}`}>
                          {shortName}
                        </span>
                        <span className={`text-[9.5px] truncate w-full my-0.5 ${isSelected ? 'text-[#EEE8D7]/85' : 'text-[#66704B]'}`}>
                          {shortQuantity}
                        </span>
                        <span className={`text-xs sm:text-[13px] font-black mt-0.5 ${isSelected ? 'text-[#F7F3E8]' : 'text-[#10110F]'}`}>
                          ₹{pack.price}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Pack Full Details Banner */}
                <div className="mt-2.5 py-1.5 px-2.5 rounded-xs bg-[#F7F3E8] border border-[#10110F]/10 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5 truncate">
                    <span className="font-bold text-[#183D27] shrink-0">{currentPack?.name}:</span>
                    <span className="text-[#66704B] text-[11px] truncate">{currentPack?.quantityText}</span>
                  </div>
                  {currentPack?.savings && (
                    <span className="text-[10px] font-bold text-[#183D27] bg-[#183D27]/10 px-2 py-0.5 rounded-xs shrink-0 ml-1.5 whitespace-nowrap">
                      {currentPack.savings}
                    </span>
                  )}
                </div>
              </div>

              {/* Price Banner */}
              <div className="p-3.5 sm:p-4 rounded-xs bg-[#EEE8D7]/80 border border-[#10110F]/10 flex items-baseline justify-between mb-5">
                <div className="flex items-baseline gap-2 sm:gap-3">
                  <span className="font-display text-2xl sm:text-3xl font-bold text-[#10110F]">
                    ₹{displayPrice * quantity}
                  </span>
                  {displayMrp && (
                    <span className="text-xs sm:text-sm text-gray-500 line-through">
                      MRP ₹{displayMrp * quantity}
                    </span>
                  )}
                  {currentPack?.savings && (
                    <span className="text-[10px] sm:text-xs font-bold text-[#183D27] bg-[#183D27]/10 px-2 py-0.5 rounded-xs">
                      {currentPack.savings}
                    </span>
                  )}
                  <span className="text-[10px] sm:text-xs font-bold text-[#66704B] bg-white/70 px-2 py-0.5 rounded-xs">
                    Taxes Included
                  </span>
                </div>
                <span className="text-[10px] sm:text-xs text-[#66704B] font-semibold uppercase">
                  {currentPack?.quantityText || product.servings}
                </span>
              </div>

              {/* Key Specs Pills */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-5 text-xs text-[#10110F]">
                <div className="flex items-center gap-2 p-2.5 rounded-xs bg-white border border-[#10110F]/10">
                  <Mountain className="w-4 h-4 text-[#B88A32] shrink-0" />
                  <span>Harvested at {product.elevation}</span>
                </div>
                <div className="flex items-center gap-2 p-2.5 rounded-xs bg-white border border-[#10110F]/10">
                  <FlaskConical className="w-4 h-4 text-[#183D27] shrink-0" />
                  <span>{product.fulvicAcidContent}</span>
                </div>
                <div className="flex items-center gap-2 p-2.5 rounded-xs bg-white border border-[#10110F]/10">
                  <Droplet className="w-4 h-4 text-[#183D27] shrink-0" />
                  <span>Traditional Sun Purification</span>
                </div>
                <div className="flex items-center gap-2 p-2.5 rounded-xs bg-white border border-[#10110F]/10">
                  <ShieldCheck className="w-4 h-4 text-[#B88A32] shrink-0" />
                  <span>NABL Heavy Metal Certified</span>
                </div>
              </div>

              {/* Quantity Selector */}
              <div className="flex items-center gap-4 mb-5">
                <span className="text-xs font-bold uppercase tracking-wider text-[#10110F]">
                  Select Quantity:
                </span>
                <div className="flex items-center border border-[#10110F]/20 rounded-xs bg-white">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    aria-label="Decrease quantity"
                    className="px-3.5 py-2 text-sm hover:bg-[#EEE8D7] text-[#10110F] min-w-[38px] min-h-[38px] flex items-center justify-center font-bold"
                  >
                    -
                  </button>
                  <span className="px-4 text-sm font-bold text-[#10110F]">{quantity}</span>
                  <button
                    onClick={() => setQuantity(quantity + 1)}
                    aria-label="Increase quantity"
                    className="px-3.5 py-2 text-sm hover:bg-[#EEE8D7] text-[#10110F] min-w-[38px] min-h-[38px] flex items-center justify-center font-bold"
                  >
                    +
                  </button>
                </div>
                <span className="text-xs text-[#66704B]">
                  Total: <strong className="text-[#10110F]">₹{displayPrice * quantity}</strong>
                </span>
              </div>
            </div>

            {/* CTAs */}
            <div className="flex flex-col gap-3">
              {isOutOfStock ? (
                <div className="p-4 rounded-xs bg-stone-200 text-stone-700 text-center font-bold text-xs uppercase tracking-widest border border-stone-300">
                  ⚠️ THIS PRODUCT IS CURRENTLY OUT OF STOCK
                </div>
              ) : (
                /* Big Primary Buy Now Button Redirecting to Billing */
                <button
                  id="product-detail-buy-now-btn"
                  onClick={handleBuyNow}
                  className="w-full py-4 rounded-xs bg-[#183D27] hover:bg-[#10110F] text-[#F7F3E8] font-bold text-xs uppercase tracking-[0.2em] flex items-center justify-center gap-2.5 shadow-md hover:shadow-lg transition-all min-h-[48px] cursor-pointer"
                >
                  <Lock className="w-4 h-4 text-[#D4B66A]" />
                  <span>BUY NOW — PROCEED TO BILLING (₹{displayPrice * quantity})</span>
                  <ArrowRight className="w-4 h-4 text-[#D4B66A]" />
                </button>
              )}

              <div className="grid grid-cols-2 gap-3">
                {isOutOfStock ? (
                  <button
                    disabled
                    className="py-3.5 rounded-xs bg-stone-300 text-stone-500 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-not-allowed min-h-[44px]"
                  >
                    <span>OUT OF STOCK</span>
                  </button>
                ) : (
                  <button
                    onClick={handleAddToCart}
                    className="py-3.5 rounded-xs bg-[#10110F] hover:bg-[#183D27] text-[#F7F3E8] font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors min-h-[44px] cursor-pointer"
                  >
                    {isAddedToast ? (
                      <>
                        <Check className="w-4 h-4 text-[#D4B66A]" />
                        <span className="text-[#D4B66A]">
                          {cartQty > 0 ? 'UPDATED!' : 'ADDED!'}
                        </span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="w-4 h-4 text-[#D4B66A]" />
                        <span>{cartQty > 0 ? `UPDATE CART (${quantity})` : 'ADD TO CART'}</span>
                      </>
                    )}
                  </button>
                )}

                <Link
                  to="/wellness-assessment"
                  className="py-3.5 rounded-xs border border-[#183D27] text-[#183D27] hover:bg-[#183D27] hover:text-[#F7F3E8] font-semibold text-xs uppercase tracking-wider text-center flex items-center justify-center transition-colors min-h-[44px]"
                >
                  WELLNESS QUIZ
                </Link>
              </div>

              {/* Payment Methods & Delhivery Dispatch Trust Row */}
              <div className="flex items-center justify-center gap-2 text-[10.5px] font-bold uppercase tracking-wider text-[#66704B] pt-1">
                <span>Cash on Delivery</span>
                <span>•</span>
                <span>(upi/card/netbankin)</span>
                <span>•</span>
                <span>Delhivery Express</span>
              </div>

              {/* Help & Support Link */}
              <div className="mt-0.5 text-center text-[11px] text-[#66704B]">
                Need custom advice?{' '}
                <Link
                  to="/faq"
                  className="text-[#183D27] font-bold hover:underline inline-flex items-center gap-1"
                >
                  <span>Visit Help & FAQ Desk</span>
                </Link>
              </div>

              {/* Authorized Pan-India Platforms (Amazon & Flipkart) */}
              <AmazonFlipkartBadge variant="full" className="mt-2" />

              {/* Return & Cancellation Policy Guarantee Box */}
              <div className="mt-3 p-3.5 sm:p-4 rounded-xs bg-white border border-[#183D27]/25 shadow-xs space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-[#183D27] text-[#D4B66A] flex items-center justify-center shrink-0">
                      <RotateCcw className="w-3.5 h-3.5" />
                    </div>
                    <span className="font-serif font-bold text-xs uppercase tracking-wider text-[#10110F]">
                      Return & Cancellation Policy
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-[#183D27]/10 text-[#183D27] text-[9.5px] font-bold uppercase tracking-wider">
                    Buyer Protection
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-[#10110F]">
                  <div className="p-2 rounded-xs bg-[#F7F3E8] border border-[#10110F]/10 space-y-0.5">
                    <div className="flex items-center gap-1.5 font-bold text-[#183D27]">
                      <Clock className="w-3.5 h-3.5" />
                      <span>6-Hour Cancellation</span>
                    </div>
                    <p className="text-[10.5px] text-[#66704B]">
                      Cancel anytime within 6 hours of placement directly on your order slip or online form.
                    </p>
                  </div>

                  <div className="p-2 rounded-xs bg-[#F7F3E8] border border-[#10110F]/10 space-y-0.5">
                    <div className="flex items-center gap-1.5 font-bold text-[#183D27]">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>24-Hour Return Window</span>
                    </div>
                    <p className="text-[10.5px] text-[#66704B]">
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
                    className="text-[#183D27] font-bold hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Read Policy Terms</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsReturnModalOpen(true)}
                    className="px-2.5 py-1 rounded-xs bg-[#183D27]/10 hover:bg-[#183D27]/20 text-[#183D27] font-bold text-[10px] uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    Open Return Form
                  </button>
                </div>
              </div>

              {/* Daily Ritual & How to Use Snapshot */}
              <div className="mt-3 p-3.5 sm:p-4 rounded-xs bg-[#F7F3E8] border border-[#B88A32]/40 shadow-xs space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-[#183D27] text-[#D4B66A] flex items-center justify-center shrink-0">
                      <Droplet className="w-3.5 h-3.5 text-[#D4B66A]" />
                    </div>
                    <span className="font-serif font-bold text-xs uppercase tracking-wider text-[#10110F]">
                      {product.category === 'resin' ? 'Daily Resin Ritual (3 Steps)' : 'How to Use (On-The-Go)'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('how-to-use');
                      const tabElement = document.getElementById('product-in-depth-tabs');
                      if (tabElement) tabElement.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="text-[10px] font-bold text-[#183D27] hover:underline uppercase flex items-center gap-1 cursor-pointer"
                  >
                    <span>Full Guide</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-[10px]">
                  {product.category === 'resin' ? (
                    <>
                      <div className="p-2 rounded-xs bg-white border border-[#10110F]/10 space-y-0.5">
                        <span className="font-bold text-[#183D27] block">1. 200–250mg</span>
                        <span className="text-[#66704B] block leading-tight">Pea-sized portion</span>
                      </div>
                      <div className="p-2 rounded-xs bg-white border border-[#10110F]/10 space-y-0.5">
                        <span className="font-bold text-[#183D27] block">2. 200ml Warm</span>
                        <span className="text-[#66704B] block leading-tight">Water/Milk/Tea</span>
                      </div>
                      <div className="p-2 rounded-xs bg-white border border-[#10110F]/10 space-y-0.5">
                        <span className="font-bold text-[#183D27] block">3. Morning</span>
                        <span className="text-[#66704B] block leading-tight">Empty stomach</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="p-2 rounded-xs bg-white border border-[#10110F]/10 space-y-0.5">
                        <span className="font-bold text-[#183D27] block">1. Direct</span>
                        <span className="text-[#66704B] block leading-tight">Tear & squeeze</span>
                      </div>
                      <div className="p-2 rounded-xs bg-white border border-[#10110F]/10 space-y-0.5">
                        <span className="font-bold text-[#183D27] block">2. Pre-Workout</span>
                        <span className="text-[#66704B] block leading-tight">30 mins prior</span>
                      </div>
                      <div className="p-2 rounded-xs bg-white border border-[#10110F]/10 space-y-0.5">
                        <span className="font-bold text-[#183D27] block">3. Sweetener</span>
                        <span className="text-[#66704B] block leading-tight">Tea, oats, bowls</span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tabbed In-Depth Information */}
        <div id="product-in-depth-tabs" className="bg-white rounded-sm border border-[#10110F]/10 p-5 sm:p-8 lg:p-10 mb-16 shadow-xs">
          {/* Tabs */}
          <div className="flex overflow-x-auto no-scrollbar border-b border-[#10110F]/10 gap-4 sm:gap-8 mb-6 sm:mb-8 whitespace-nowrap">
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
                className={`pb-3 font-serif text-sm sm:text-base lg:text-lg font-bold transition-all relative shrink-0 ${
                  activeTab === tab.id
                    ? 'text-[#183D27] border-b-2 border-[#183D27]'
                    : 'text-[#66704B] hover:text-[#10110F]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Content: Overview */}
          {activeTab === 'overview' && (
            <div className="space-y-6 text-sm text-[#10110F]/85 font-sans leading-relaxed">
              <p>{product.description}</p>

              <div>
                <h4 className="font-serif text-lg font-bold text-[#10110F] mb-3">Key Bioactive Benefits</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {product.benefits.map((b, i) => (
                    <div key={i} className="flex items-start gap-2.5 p-3 rounded-xs bg-[#F7F3E8] border border-[#10110F]/10">
                      <Check className="w-4 h-4 text-[#183D27] shrink-0 mt-0.5" />
                      <span className="text-xs text-[#10110F]">
                        {typeof b === 'string' ? b : `${(b as any).title}: ${(b as any).description}`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-xs bg-[#EEE8D7]/60 border border-[#10110F]/10 text-xs text-[#66704B] italic">
                * Note: Titan Shilajit is a dietary botanical formulation. Statements are based on traditional Ayurvedic texts and client-approved documentation. Individual results may vary.
              </div>
            </div>
          )}

          {/* Tab Content: How to Use */}
          {activeTab === 'how-to-use' && (
            <ProductHowToUseSection product={product} variant="full" />
          )}

          {/* Tab Content: Lab Testing */}
          {activeTab === 'lab-testing' && (
            <div className="space-y-6 text-sm text-[#10110F]/85 font-sans leading-relaxed">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 rounded-xs bg-[#F7F3E8] border border-[#10110F]/10">
                  <span className="text-[10px] text-[#66704B] uppercase font-bold tracking-wider">Fulvic Acid</span>
                  <div className="font-serif text-2xl font-bold text-[#183D27] mt-1">70%+ Purity</div>
                  <p className="text-[11px] text-[#66704B] mt-1">High bioactive transport capacity</p>
                </div>

                <div className="p-4 rounded-xs bg-[#F7F3E8] border border-[#10110F]/10">
                  <span className="text-[10px] text-[#66704B] uppercase font-bold tracking-wider">Heavy Metals</span>
                  <div className="font-serif text-2xl font-bold text-[#183D27] mt-1">Pass (ND)</div>
                  <p className="text-[11px] text-[#66704B] mt-1">Lead, Cadmium, Arsenic, Mercury tested</p>
                </div>

                <div className="p-4 rounded-xs bg-[#F7F3E8] border border-[#10110F]/10">
                  <span className="text-[10px] text-[#66704B] uppercase font-bold tracking-wider">Microbial Purity</span>
                  <div className="font-serif text-2xl font-bold text-[#183D27] mt-1">Zero Pathogens</div>
                  <p className="text-[11px] text-[#66704B] mt-1">Purified with traditional Triphala & mountain sunlight</p>
                </div>

                <div className="p-4 rounded-xs bg-[#F7F3E8] border border-[#10110F]/10">
                  <span className="text-[10px] text-[#66704B] uppercase font-bold tracking-wider">Trace Minerals</span>
                  <div className="font-serif text-2xl font-bold text-[#183D27] mt-1">84+ Ionic</div>
                  <p className="text-[11px] text-[#66704B] mt-1">Naturally occurring electrolyte complex</p>
                </div>
              </div>

              <p className="text-xs text-[#66704B]">
                Batch test certificates (COA) are verified through independent NABL-accredited testing laboratories in India. Digital test certificates for your batch can also be viewed on our Help & FAQ desk.
              </p>
            </div>
          )}

          {/* Tab Content: Return & Cancellation Policy */}
          {activeTab === 'return-policy' && (

            <div className="space-y-6 text-sm text-[#10110F]/85 font-sans leading-relaxed">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* 6-Hour Cancellation */}
                <div className="p-5 rounded-xs bg-[#F7F3E8] border border-[#10110F]/10 space-y-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-[#183D27] text-[#D4B66A] flex items-center justify-center text-xs font-bold shrink-0">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-[10px] text-[#D4B66A] bg-[#183D27] px-2 py-0.5 rounded-xs font-bold uppercase tracking-wider">
                        PRE-DISPATCH WINDOW
                      </span>
                      <h4 className="font-serif text-lg font-bold text-[#10110F] leading-tight mt-0.5">
                        6-Hour Instant Order Cancellation
                      </h4>
                    </div>
                  </div>

                  <p className="text-xs text-[#66704B] leading-relaxed">
                    We understand that you may change your mind or need to adjust your order. You can cancel your order within <strong>6 hours of placing the order</strong>.
                  </p>

                  <ul className="text-xs space-y-2 text-[#10110F]/90">
                    <li className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#183D27] shrink-0 mt-0.5" />
                      <span><strong>Order Slip Timestamp:</strong> The exact order placement time is clearly printed on your official order slip and tax invoice.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#183D27] shrink-0 mt-0.5" />
                      <span><strong>1-Click Online Form:</strong> Use the Return & Cancellation form directly with your Order ID.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#183D27] shrink-0 mt-0.5" />
                      <span><strong>100% Refund:</strong> Full refund is immediately initiated to your original payment mode or UPI.</span>
                    </li>
                  </ul>
                </div>

                {/* 24-Hour Return */}
                <div className="p-5 rounded-xs bg-[#F7F3E8] border border-[#10110F]/10 space-y-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-[#183D27] text-[#D4B66A] flex items-center justify-center text-xs font-bold shrink-0">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-[10px] text-emerald-900 bg-emerald-100 px-2 py-0.5 rounded-xs font-bold uppercase tracking-wider">
                        POST-DELIVERY WINDOW
                      </span>
                      <h4 className="font-serif text-lg font-bold text-[#10110F] leading-tight mt-0.5">
                        24-Hour Post-Delivery Return Policy
                      </h4>
                    </div>
                  </div>

                  <p className="text-xs text-[#66704B] leading-relaxed">
                    Once your order is delivered by Delhivery Express, a strict <strong>24-hour return window</strong> is provided to inspect your sealed package.
                  </p>

                  <ul className="text-xs space-y-2 text-[#10110F]/90">
                    <li className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#183D27] shrink-0 mt-0.5" />
                      <span><strong>Transit Damage & Leaks:</strong> Broken jars, unsealed packaging, or damaged boxes are covered for free replacement.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#183D27] shrink-0 mt-0.5" />
                      <span><strong>Doorstep Pickup:</strong> Delhivery reverse-pickup is dispatched to your doorstep within 24 to 48 hours.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#183D27] shrink-0 mt-0.5" />
                      <span><strong>Hygiene Standard:</strong> Due to ingestible Ayurvedic safety regulations, opened or consumed jars past 24 hours cannot be returned.</span>
                    </li>
                  </ul>
                </div>
              </div>

              {/* Action Banner */}
              <div className="p-4 rounded-xs bg-[#183D27]/10 border border-[#183D27]/20 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <span className="font-serif font-bold text-sm text-[#183D27]">
                    Need to cancel an order or report an issue?
                  </span>
                  <p className="text-xs text-[#66704B]">
                    Submit our instant online form or chat directly with our Delhi dispatch desk on WhatsApp.
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsReturnModalOpen(true)}
                    className="px-4 py-2 rounded-xs bg-[#183D27] text-[#D4B66A] text-xs font-bold uppercase tracking-wider hover:bg-[#10110F] transition-colors cursor-pointer"
                  >
                    Open Return Form
                  </button>

                  <a
                    href="https://wa.me/919958474229"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 rounded-xs bg-[#25D366] hover:bg-[#20bd5a] text-[#10110F] text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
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
                    <div key={rev.id} className="p-4 rounded-xs bg-[#F7F3E8] border border-[#10110F]/10">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex text-[#B88A32]">
                          {[...Array(Math.max(1, Math.min(5, Math.round(Number(rev.rating) || 5))))].map((_, i) => (
                            <Star key={i} className="w-3.5 h-3.5 fill-[#B88A32]" />
                          ))}
                        </div>
                        <span className="text-[10px] text-[#183D27] font-bold uppercase">
                          Verified Order
                        </span>
                      </div>
                      <p className="font-serif text-sm italic text-[#10110F] mb-3">
                        "{rev.review}"
                      </p>
                      <div className="text-xs font-semibold text-[#10110F]">{rev.name} • <span className="text-[#66704B] font-normal">{rev.location}</span></div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-6 text-center text-sm text-[#66704B]">
                  Be among the first to review this Titan formulation. Share your experience with us.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Related Products */}
        <div>
          <div className="flex items-center justify-between mb-8">
            <h3 className="font-serif text-2xl font-bold text-[#10110F]">
              COMPLEMENT YOUR TITAN RITUAL
            </h3>
            <Link to="/shop" className="text-xs font-bold uppercase tracking-widest text-[#183D27] hover:underline">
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

