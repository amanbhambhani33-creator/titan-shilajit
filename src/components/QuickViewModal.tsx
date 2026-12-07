import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  X,
  MessageCircle,
  ShoppingBag,
  ShieldCheck,
  Check,
  Star,
  ArrowRight,
  Mountain,
  FlaskConical,
  Droplet,
  Ban,
  Lock,
  RotateCcw,
} from 'lucide-react';

import { Product, ProductPack } from '../types';
import { useCart } from '../context/CartContext';
import { useStoreContent } from '../context/StoreContentContext';
import { getProductPacks, getPackShortBadge, getPackShortName, getPackShortQuantity } from '../utils/productPacks';
import { AmazonFlipkartBadge } from './AmazonFlipkartBadge';
import { normalizeImageUrl, handleImageError, getProductFallbackImage } from '../utils/imageUrl';

interface QuickViewModalProps {
  product: Product | null;
  onClose: () => void;
}

interface QuickViewModalContentProps {
  product: Product;
  onClose: () => void;
}

const QuickViewModalContent: React.FC<QuickViewModalContentProps> = ({ product: initialProduct, onClose }) => {
  const navigate = useNavigate();
  const { products } = useStoreContent();
  // Find fresh live product from context so newly updated admin images immediately reflect
  const product = products.find((p) => p.id === initialProduct.id) || initialProduct;
  const { addToCart, getItemQuantity } = useCart();
  const packs = getProductPacks(product);
  const [selectedPackIndex, setSelectedPackIndex] = useState(1);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [isUserSelectedThumbnail, setIsUserSelectedThumbnail] = useState(false);
  const [hasExplicitVariantClick, setHasExplicitVariantClick] = useState(false);

  const currentPack: ProductPack = packs[selectedPackIndex] || packs[0];

  // Stock check
  const isOutOfStock = !product.inStock || (product.stockQty !== undefined && product.stockQty <= 0);

  // Sync quantity with cart (prevents summing up issue)
  const cartQty = getItemQuantity(product.id, currentPack.id);
  const [quantity, setQuantity] = useState(cartQty > 0 ? cartQty : 1);
  const [isAddedToast, setIsAddedToast] = useState(false);

  useEffect(() => {
    const existing = getItemQuantity(product.id, currentPack.id);
    if (existing > 0) {
      setQuantity(existing);
    }
  }, [product.id, currentPack.id, getItemQuantity]);

  const cleanProductImages = (product.images || []).map((img) => normalizeImageUrl(img)).filter(Boolean);
  const hp = product.homepageImages;
  const coverImg = hp?.coverImage ? normalizeImageUrl(hp.coverImage) : (product.image ? normalizeImageUrl(product.image) : (cleanProductImages[0] || ''));
  const trialImg = hp?.trialImage ? normalizeImageUrl(hp.trialImage) : (packs[0]?.image ? normalizeImageUrl(packs[0].image) : (cleanProductImages[0] || ''));
  const popularImg = hp?.popularImage ? normalizeImageUrl(hp.popularImage) : (packs[1]?.image ? normalizeImageUrl(packs[1].image) : (cleanProductImages[1] || ''));
  const valueImg = packs[2]?.image ? normalizeImageUrl(packs[2].image) : (cleanProductImages[2] || '');

  // Helper to get image corresponding to a pack index
  const getPackVariantImage = (idx: number): string => {
    if (idx === 0) return trialImg || (packs[0]?.image ? normalizeImageUrl(packs[0].image) : '') || coverImg;
    if (idx === 1) return popularImg || (packs[1]?.image ? normalizeImageUrl(packs[1].image) : '') || coverImg;
    if (idx === 2) return valueImg || (packs[2]?.image ? normalizeImageUrl(packs[2].image) : '') || coverImg;
    const pk = packs[idx];
    return (pk?.image ? normalizeImageUrl(pk.image) : '') || cleanProductImages[idx] || coverImg;
  };

  // Full deduplicated list of available gallery images with cover image first, then variants and gallery
  const availableImages = Array.from(new Set([
    coverImg,
    trialImg,
    popularImg,
    valueImg,
    ...(hp?.galleryImages || []).map((img) => normalizeImageUrl(img)),
    ...cleanProductImages,
    ...packs.map((p) => (p.image ? normalizeImageUrl(p.image) : '')),
  ])).filter(Boolean);

  const activeVariantImg = getPackVariantImage(selectedPackIndex);

  // Compute active display image:
  // 1. If user clicked a thumbnail, show that thumbnail.
  // 2. If user clicked a pack variant, show that variant's picture.
  // 3. Otherwise on initial open, show cover image (or active variant image if cover is absent).
  let displayImage = '';
  if (isUserSelectedThumbnail && availableImages[selectedImageIndex]) {
    displayImage = availableImages[selectedImageIndex];
  } else if (hasExplicitVariantClick) {
    displayImage = activeVariantImg || availableImages[selectedImageIndex] || '';
  } else {
    displayImage = coverImg || activeVariantImg || availableImages[0] || '';
  }

  const displayPrice = currentPack ? currentPack.price : product.price;
  const displayMrp = currentPack ? currentPack.mrp : product.mrp;

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    addToCart(product, quantity, currentPack, 'set');
    setIsAddedToast(true);
    setTimeout(() => {
      setIsAddedToast(false);
      onClose();
    }, 900);
  };

  const handleBuyNow = () => {
    if (isOutOfStock) return;
    try {
      sessionStorage.removeItem('titan_last_confirmed_order');
    } catch {}
    addToCart(product, quantity, currentPack, 'set');
    onClose();
    navigate('/checkout');
  };

  const handleSelectPack = (idx: number) => {
    setSelectedPackIndex(idx);
    setHasExplicitVariantClick(true);
    setIsUserSelectedThumbnail(false);
    const targetVariantImg = getPackVariantImage(idx);
    if (targetVariantImg) {
      const matchedIdx = availableImages.findIndex((img) => img === targetVariantImg);
      if (matchedIdx !== -1) {
        setSelectedImageIndex(matchedIdx);
      }
    }
  };

  return (
    <div
      id="quick-view-modal-backdrop"
      className="fixed inset-0 z-50 bg-[#10110F]/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        id="quick-view-modal-card"
        className="w-full max-w-4xl bg-[#F7F3E8] rounded-sm shadow-2xl overflow-hidden border border-[#B88A32]/40 relative my-6 max-h-[92vh] flex flex-col md:flex-row"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-3.5 right-3.5 z-30 p-2 rounded-full bg-[#10110F]/80 hover:bg-[#10110F] text-[#F7F3E8] transition-colors shadow-md cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Left Side: Product Gallery (Amazon-style large prominent product view) */}
        <div className="w-full md:w-1/2 bg-[#10110F] p-4 sm:p-6 flex flex-col justify-between shrink-0">
          <div>
            <div className="relative aspect-square w-full rounded-xs overflow-hidden bg-[#F7F3E8] border border-[#B88A32]/30 mb-3 sm:mb-4 flex items-center justify-center p-3">
              {displayImage ? (
                <img
                  key={displayImage}
                  src={displayImage}
                  alt={`${product.name} - ${currentPack.name}`}
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-contain animate-in fade-in duration-300 ${
                    isOutOfStock ? 'opacity-55 grayscale' : ''
                  }`}
                  onError={(e) => handleImageError(e, getProductFallbackImage(product.slug))}
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#183D27] via-[#10110F] to-[#183D27]/80 text-[#D4B66A]">
                  <span className="text-[10px] uppercase tracking-[0.25em] text-[#D4B66A]/80 font-bold mb-1">TITAN SHILAJIT</span>
                  <span className="font-serif text-sm font-bold text-[#F7F3E8]">{product.name}</span>
                  <span className="text-[10px] text-[#EEE8D7]/60 mt-2 font-mono">{currentPack.name}</span>
                </div>
              )}
              {isOutOfStock ? (
                <div className="absolute top-3 left-3 bg-red-800 text-white text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-xs border border-red-500 shadow-md">
                  OUT OF STOCK
                </div>
              ) : currentPack.savings ? (
                <div className="absolute top-3 left-3 bg-[#183D27] text-[#D4B66A] text-[9.5px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-xs border border-[#B88A32]/40 shadow-xs">
                  {currentPack.savings}
                </div>
              ) : null}

              {/* Tag / Star Badge */}
              {product.badgeTag && product.badgeTag !== 'none' && (
                <div
                  className={`absolute top-3 right-3 text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-xs shadow-md border flex items-center gap-1 ${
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
                </div>
              )}
            </div>

            {/* Thumbnail selector */}
            {availableImages.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                {availableImages.map((img, idx) => {
                  const isThumbActive = isUserSelectedThumbnail
                    ? selectedImageIndex === idx
                    : displayImage === img;
                  return (
                    <button
                      key={idx}
                      onClick={() => {
                        setSelectedImageIndex(idx);
                        setIsUserSelectedThumbnail(true);
                      }}
                      className={`w-12 h-12 sm:w-14 sm:h-14 rounded-xs overflow-hidden border transition-all shrink-0 cursor-pointer ${
                        isThumbActive
                          ? 'border-[#D4B66A] opacity-100 scale-105 ring-2 ring-[#D4B66A]/50'
                          : 'border-white/20 opacity-60 hover:opacity-100'
                      }`}
                    >
                      <img
                        key={img}
                        src={img}
                        alt="Thumbnail"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                        onError={(e) => handleImageError(e, getProductFallbackImage(product.slug))}
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Quick purity proof badges */}
          <div className="mt-4 pt-3 border-t border-white/10 hidden sm:flex flex-col gap-1.5 text-[11px] text-[#EEE8D7]/80">
            <div className="flex items-center gap-2">
              <Mountain className="w-3.5 h-3.5 text-[#D4B66A]" />
              <span>Harvested above 16,000 ft</span>
            </div>
            <div className="flex items-center gap-2">
              <FlaskConical className="w-3.5 h-3.5 text-[#25D366]" />
              <span>{product.fulvicAcidContent}</span>
            </div>
            <div className="flex items-center gap-2">
              <Droplet className="w-3.5 h-3.5 text-[#D4B66A]" />
              <span>Triphala Purification</span>
            </div>
          </div>
        </div>

        {/* Right Side: Product Details & Buying Options */}
        <div className="w-full md:w-7/12 p-5 sm:p-7 flex flex-col justify-between overflow-y-auto">
          <div>
            {/* Badge & Rating */}
            <div className="flex items-center justify-between mb-2">
              <span className="text-[9.5px] sm:text-[10px] uppercase font-bold tracking-widest text-[#183D27] bg-[#183D27]/10 px-2.5 py-1 rounded-xs">
                {product.category.toUpperCase()} • {currentPack.quantityText}
              </span>
              <div className="flex items-center gap-1 text-[#B88A32] text-xs">
                <Star className="w-3.5 h-3.5 fill-[#B88A32]" />
                <span className="font-bold">{product.rating}</span>
                <span className="text-[#66704B]">({product.reviewCount} reviews)</span>
              </div>
            </div>

            <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#10110F] leading-tight mb-2">
              {product.name}
            </h3>

            <p className="text-xs text-[#66704B] font-sans leading-relaxed mb-4">
              {product.shortDescription || product.description}
            </p>

            {/* THREE PACK BUTTONS */}
            <div className="mb-4 p-3 rounded-xs bg-white border border-[#10110F]/10 shadow-xs">
              <div className="flex items-center justify-between text-[11px] mb-2">
                <span className="font-bold text-[#10110F] uppercase tracking-wider text-[10px]">
                  AVAILABLE PACK SIZES:
                </span>
                <span className="text-[#183D27] font-semibold text-[10px] bg-[#183D27]/10 px-2 py-0.5 rounded-xs border border-[#183D27]/15">
                  {currentPack.name}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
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
                      className={`p-1.5 sm:p-2 rounded-xs border text-center transition-all cursor-pointer flex flex-col items-center justify-between min-h-[76px] ${
                        isSelected
                          ? 'bg-[#183D27] text-[#F7F3E8] border-[#B88A32] ring-1 ring-[#B88A32]'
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
                      <span className={`text-[10px] sm:text-[11px] font-bold uppercase tracking-tight truncate w-full ${isSelected ? 'text-[#D4B66A]' : 'text-[#10110F]'}`}>
                        {shortName}
                      </span>
                      <span className={`text-[9px] truncate w-full my-0.5 ${isSelected ? 'text-[#EEE8D7]/85' : 'text-[#66704B]'}`}>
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
              <div className="mt-2 py-1 px-2 rounded-xs bg-[#F7F3E8] border border-[#10110F]/10 flex items-center justify-between text-[10px]">
                <span className="text-[#66704B] font-medium truncate">
                  {currentPack.quantityText}
                </span>
                {currentPack.savings && (
                  <span className="text-[#183D27] font-bold shrink-0 ml-1.5 whitespace-nowrap">
                    {currentPack.savings}
                  </span>
                )}
              </div>
            </div>

            {/* Price block */}
            <div className="flex items-baseline justify-between p-3 rounded-xs bg-[#EEE8D7]/70 border border-[#10110F]/10 mb-4">
              <div className="flex items-baseline gap-2 sm:gap-3">
                <span className="font-display text-2xl sm:text-3xl font-bold text-[#10110F]">
                  ₹{displayPrice * quantity}
                </span>
                {displayMrp && (
                  <span className="text-xs sm:text-sm text-gray-400 line-through">
                    MRP ₹{displayMrp * quantity}
                  </span>
                )}
                {currentPack.savings && (
                  <span className="text-[10px] sm:text-xs font-bold text-[#183D27] bg-[#183D27]/15 px-2 py-0.5 rounded-xs">
                    {currentPack.savings}
                  </span>
                )}
              </div>
              <span className="text-[10px] uppercase font-bold text-[#66704B]">
                Taxes Included
              </span>
            </div>

            {/* How to Use Quick Ritual Guide */}
            <div className="mb-4 rounded-xs bg-[#F7F3E8] border border-[#B88A32]/35 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-[#183D27] text-xs font-bold font-serif uppercase tracking-wider">
                  <Droplet className="w-3.5 h-3.5 text-[#B88A32]" />
                  <span>{product.category === 'resin' ? 'How to Use: Pure Resin Ritual' : 'How to Use: On-The-Go'}</span>
                </div>
                <span className="text-[9.5px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#183D27]/10 text-[#183D27]">
                  3 Steps
                </span>
              </div>

              {product.category === 'resin' ? (
                <div className="space-y-1.5 text-[11px] text-[#10110F]/85 font-sans">
                  <div className="flex items-start gap-2">
                    <span className="w-4 h-4 rounded-full bg-[#183D27] text-[#D4B66A] flex items-center justify-center text-[9px] font-bold shrink-0 mt-0.5">1</span>
                    <p><strong className="text-[#183D27]">Measure Dosage:</strong> Pea-sized amount (200mg to 250mg) with measuring spoon.</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="w-4 h-4 rounded-full bg-[#183D27] text-[#D4B66A] flex items-center justify-center text-[9px] font-bold shrink-0 mt-0.5">2</span>
                    <p><strong className="text-[#183D27]">Mix in Warm Liquid:</strong> Stir into 200ml lukewarm water, tea, or milk for ~60s.</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="w-4 h-4 rounded-full bg-[#183D27] text-[#D4B66A] flex items-center justify-center text-[9px] font-bold shrink-0 mt-0.5">3</span>
                    <p><strong className="text-[#183D27]">Morning Timing:</strong> Consume on empty stomach 20-30 min before breakfast.</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5 text-[11px] text-[#10110F]/85 font-sans">
                  <div className="flex items-start gap-2">
                    <span className="w-4 h-4 rounded-full bg-[#183D27] text-[#D4B66A] flex items-center justify-center text-[9px] font-bold shrink-0 mt-0.5">1</span>
                    <p><strong className="text-[#183D27]">Direct Consumption:</strong> Tear open stick &amp; consume directly from pouch on-the-go.</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="w-4 h-4 rounded-full bg-[#183D27] text-[#D4B66A] flex items-center justify-center text-[9px] font-bold shrink-0 mt-0.5">2</span>
                    <p><strong className="text-[#183D27]">Pre-Workout Booster:</strong> Take 30 mins before gym sessions or endurance runs.</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="w-4 h-4 rounded-full bg-[#183D27] text-[#D4B66A] flex items-center justify-center text-[9px] font-bold shrink-0 mt-0.5">3</span>
                    <p><strong className="text-[#183D27]">Beverage Sweetener:</strong> Squeeze into herbal tea, lemon water, or morning oatmeal.</p>
                  </div>
                </div>
              )}
            </div>

            {/* Quantity Stepper */}
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-[#10110F]">
                Order Quantity:
              </span>
              <div className="flex items-center border border-[#10110F]/20 rounded-xs bg-white">
                <button
                  disabled={isOutOfStock}
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="px-3 py-1.5 text-sm hover:bg-[#EEE8D7] text-[#10110F] font-bold disabled:opacity-30 cursor-pointer"
                >
                  -
                </button>
                <span className="px-3 text-xs font-bold text-[#10110F]">{quantity}</span>
                <button
                  disabled={isOutOfStock}
                  onClick={() => setQuantity(quantity + 1)}
                  className="px-3 py-1.5 text-sm hover:bg-[#EEE8D7] text-[#10110F] font-bold disabled:opacity-30 cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* Action CTAs */}
          <div className="flex flex-col gap-2.5 pt-3 border-t border-[#10110F]/10">
            {isOutOfStock ? (
              <div className="p-3 rounded-xs bg-stone-200 text-stone-600 text-xs font-bold uppercase tracking-widest text-center border border-stone-300 flex items-center justify-center gap-2">
                <Ban className="w-4 h-4 text-stone-500" />
                <span>CURRENTLY OUT OF STOCK</span>
              </div>
            ) : (
              <>
                <button
                  id="modal-buy-now-btn"
                  onClick={handleBuyNow}
                  className="w-full py-3.5 rounded-xs bg-[#183D27] hover:bg-[#10110F] text-[#F7F3E8] text-xs font-bold tracking-widest uppercase flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer min-h-[44px]"
                >
                  <Lock className="w-4 h-4 text-[#D4B66A]" />
                  <span>BUY NOW — PROCEED TO BILLING (₹{displayPrice * quantity})</span>
                  <ArrowRight className="w-4 h-4 text-[#D4B66A]" />
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={handleAddToCart}
                    className="py-3 rounded-xs bg-[#10110F] hover:bg-[#183D27] text-[#F7F3E8] text-xs font-bold tracking-wider uppercase flex items-center justify-center gap-1.5 transition-colors cursor-pointer min-h-[42px]"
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
                        <span>{cartQty > 0 ? `UPDATE (${quantity})` : 'ADD TO CART'}</span>
                      </>
                    )}
                  </button>

                  <Link
                    to={`/product/${product.slug}`}
                    onClick={onClose}
                    className="py-3 rounded-xs border border-[#10110F]/30 text-[#10110F] text-xs font-bold tracking-wider uppercase flex items-center justify-center gap-1.5 hover:bg-[#EEE8D7] transition-colors text-center min-h-[42px]"
                  >
                    <span>FULL PAGE</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {/* Return & Cancellation Policy Micro-Badge */}
                <div className="flex items-center justify-between p-2 rounded-xs bg-[#183D27]/5 border border-[#183D27]/15 text-[10.5px] text-[#183D27] font-semibold">
                  <div className="flex items-center gap-1.5">
                    <RotateCcw className="w-3.5 h-3.5 text-[#183D27] shrink-0" />
                    <span>6h Cancellation • 24h Return upon Delivery</span>
                  </div>
                  <Link
                    to={`/product/${product.slug}`}
                    onClick={onClose}
                    className="font-bold underline text-[10px]"
                  >
                    Details
                  </Link>
                </div>

                <div className="pt-0.5">
                  <AmazonFlipkartBadge variant="compact" className="w-full justify-center bg-white/80" />
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export const QuickViewModal: React.FC<QuickViewModalProps> = ({ product, onClose }) => {
  if (!product) return null;
  return <QuickViewModalContent product={product} onClose={onClose} />;
};
