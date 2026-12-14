import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  X,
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
  const product = products.find((p) => p.id === initialProduct.id) || initialProduct;
  const { addToCart, getItemQuantity } = useCart();
  const packs = getProductPacks(product);
  const [selectedPackIndex, setSelectedPackIndex] = useState(1);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [isUserSelectedThumbnail, setIsUserSelectedThumbnail] = useState(false);
  const [hasExplicitVariantClick, setHasExplicitVariantClick] = useState(false);

  const currentPack: ProductPack = packs[selectedPackIndex] || packs[0];
  const isOutOfStock = !product.inStock || (product.stockQty !== undefined && product.stockQty <= 0);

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

  const getPackVariantImage = (idx: number): string => {
    if (idx === 0) return trialImg || (packs[0]?.image ? normalizeImageUrl(packs[0].image) : '') || coverImg;
    if (idx === 1) return popularImg || (packs[1]?.image ? normalizeImageUrl(packs[1].image) : '') || coverImg;
    if (idx === 2) return valueImg || (packs[2]?.image ? normalizeImageUrl(packs[2].image) : '') || coverImg;
    const pk = packs[idx];
    return (pk?.image ? normalizeImageUrl(pk.image) : '') || cleanProductImages[idx] || coverImg;
  };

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
      className="fixed inset-0 z-50 bg-[#292D29]/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        id="quick-view-modal-card"
        className="w-full max-w-4xl bg-[#FFFFFF] rounded-xl shadow-2xl overflow-hidden border border-[#E8E6DE] relative my-6 max-h-[92vh] flex flex-col md:flex-row"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-3.5 right-3.5 z-30 p-2 rounded-full bg-[#F7F5EF] hover:bg-[#254735] text-[#292D29] hover:text-[#FFFFFF] border border-[#E8E6DE] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Left Side: Bright Warm Ivory Gallery */}
        <div className="w-full md:w-1/2 bg-[#F7F5EF] p-4 sm:p-6 flex flex-col justify-between shrink-0 border-b md:border-b-0 md:border-r border-[#E8E6DE]">
          <div>
            <div className="relative aspect-square w-full rounded-lg overflow-hidden bg-[#FFFFFF] border border-[#E8E6DE] mb-3 sm:mb-4 flex items-center justify-center p-4">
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
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#F7F5EF] text-[#254735]">
                  <span className="text-[10px] uppercase tracking-[0.22em] text-[#B89A63] font-bold mb-1">Titan Shilajit</span>
                  <span className="font-serif text-base text-[#292D29]">{product.name}</span>
                </div>
              )}

              {isOutOfStock ? (
                <div className="absolute top-3 left-3 bg-[#292D29] text-[#FFFFFF] text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded">
                  Out of Stock
                </div>
              ) : currentPack.savings ? (
                <div className="absolute top-3 left-3 bg-[#254735] text-[#FFFFFF] text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded">
                  {currentPack.savings}
                </div>
              ) : null}
            </div>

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
                      className={`w-14 h-14 rounded-lg overflow-hidden border-2 bg-[#FFFFFF] p-1 transition-all shrink-0 cursor-pointer ${
                        isThumbActive
                          ? 'border-[#254735] ring-2 ring-[#254735]/20'
                          : 'border-[#E8E6DE] opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img
                        key={img}
                        src={img}
                        alt="Thumbnail"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain"
                        onError={(e) => handleImageError(e, getProductFallbackImage(product.slug))}
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-[#E8E6DE] hidden sm:flex flex-col gap-1.5 text-xs text-[#292D29]">
            <div className="flex items-center gap-2">
              <Mountain className="w-3.5 h-3.5 text-[#B89A63]" />
              <span>Harvested above 16,000 ft</span>
            </div>
            <div className="flex items-center gap-2">
              <FlaskConical className="w-3.5 h-3.5 text-[#254735]" />
              <span>{product.fulvicAcidContent}</span>
            </div>
            <div className="flex items-center gap-2">
              <Droplet className="w-3.5 h-3.5 text-[#254735]" />
              <span>Triphala Purification</span>
            </div>
          </div>
        </div>

        {/* Right Side: Product Details & Buying Options */}
        <div className="w-full md:w-1/2 p-5 sm:p-7 flex flex-col justify-between overflow-y-auto">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] uppercase font-bold tracking-[0.14em] text-[#254735] bg-[#A8B59A]/20 px-2.5 py-1 rounded">
                {product.category.toUpperCase()} • {currentPack.quantityText}
              </span>
              <div className="flex items-center gap-1 text-xs">
                <Star className="w-3.5 h-3.5 fill-[#B89A63] text-[#B89A63]" />
                <span className="font-bold text-[#292D29] tabular-nums">{product.rating}</span>
                <span className="text-[#747970] tabular-nums">({product.reviewCount})</span>
              </div>
            </div>

            <h3 className="font-serif text-2xl sm:text-3xl text-[#292D29] leading-tight mb-2">
              {product.name}
            </h3>

            <p className="text-xs sm:text-sm text-[#747970] font-sans leading-relaxed mb-4">
              {product.shortDescription || product.description}
            </p>

            {/* Pack Buttons */}
            <div className="mb-4 p-3.5 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE]">
              <div className="flex items-center justify-between text-[11px] mb-2">
                <span className="font-bold text-[#747970] uppercase tracking-wider text-[10px]">
                  Select Pack Size
                </span>
                <span className="text-[#254735] font-bold text-[11px]">
                  {currentPack.name}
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
                      className={`p-2 rounded-lg border text-center transition-all cursor-pointer flex flex-col items-center justify-between min-h-[78px] ${
                        isSelected
                          ? 'bg-[#254735] text-[#FFFFFF] border-[#254735]'
                          : 'bg-[#FFFFFF] hover:bg-[#A8B59A]/15 text-[#292D29] border-[#E8E6DE]'
                      }`}
                    >
                      <div
                        className={`w-full text-[8px] font-bold uppercase tracking-wider px-1 py-0.5 rounded text-center truncate mb-1 ${
                          isSelected
                            ? 'bg-[#B89A63] text-[#FFFFFF]'
                            : 'bg-[#F7F5EF] text-[#747970]'
                        }`}
                      >
                        {shortBadge}
                      </div>
                      <span className={`text-[10.5px] font-bold uppercase tracking-tight truncate w-full ${isSelected ? 'text-[#FFFFFF]' : 'text-[#292D29]'}`}>
                        {shortName}
                      </span>
                      <span className={`text-[9.5px] truncate w-full my-0.5 ${isSelected ? 'text-[#F7F5EF]/80' : 'text-[#747970]'}`}>
                        {shortQuantity}
                      </span>
                      <span className={`text-xs font-bold tabular-nums mt-0.5 ${isSelected ? 'text-[#FFFFFF]' : 'text-[#254735]'}`}>
                        ₹{pack.price}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Price block */}
            <div className="flex items-baseline justify-between p-3.5 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE] mb-4">
              <div className="flex items-baseline gap-2.5 tabular-nums">
                <span className="font-serif text-3xl text-[#292D29]">
                  ₹{displayPrice * quantity}
                </span>
                {displayMrp && (
                  <span className="text-sm text-[#747970] line-through">
                    MRP ₹{displayMrp * quantity}
                  </span>
                )}
                {currentPack.savings && (
                  <span className="text-[11px] font-bold text-[#254735] bg-[#A8B59A]/25 px-2 py-0.5 rounded">
                    {currentPack.savings}
                  </span>
                )}
              </div>
              <span className="text-[10px] uppercase font-bold text-[#747970]">
                Taxes Included
              </span>
            </div>

            {/* How to Use Quick Ritual Guide */}
            <div className="mb-4 rounded-lg bg-[#FFFFFF] border border-[#E8E6DE] p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-[#254735] text-xs font-bold uppercase tracking-wider">
                  <Droplet className="w-3.5 h-3.5 text-[#B89A63]" />
                  <span>{product.category === 'resin' ? 'How to Use: Pure Resin Ritual' : 'How to Use: On-The-Go'}</span>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#747970]">
                  3 Steps
                </span>
              </div>

              {product.category === 'resin' ? (
                <div className="space-y-1.5 text-xs text-[#292D29]">
                  <div className="flex items-start gap-2">
                    <span className="w-4 h-4 rounded-full bg-[#254735] text-[#FFFFFF] flex items-center justify-center text-[9px] font-bold shrink-0 mt-0.5">1</span>
                    <p><strong className="text-[#254735]">Measure Dosage:</strong> Pea-sized amount (200mg to 250mg) with measuring spoon.</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="w-4 h-4 rounded-full bg-[#254735] text-[#FFFFFF] flex items-center justify-center text-[9px] font-bold shrink-0 mt-0.5">2</span>
                    <p><strong className="text-[#254735]">Mix in Warm Liquid:</strong> Stir into 200ml lukewarm water, tea, or milk for ~60s.</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="w-4 h-4 rounded-full bg-[#254735] text-[#FFFFFF] flex items-center justify-center text-[9px] font-bold shrink-0 mt-0.5">3</span>
                    <p><strong className="text-[#254735]">Morning Timing:</strong> Consume on empty stomach 20-30 min before breakfast.</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5 text-xs text-[#292D29]">
                  <div className="flex items-start gap-2">
                    <span className="w-4 h-4 rounded-full bg-[#254735] text-[#FFFFFF] flex items-center justify-center text-[9px] font-bold shrink-0 mt-0.5">1</span>
                    <p><strong className="text-[#254735]">Direct Consumption:</strong> Tear open stick &amp; consume directly from pouch on-the-go.</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="w-4 h-4 rounded-full bg-[#254735] text-[#FFFFFF] flex items-center justify-center text-[9px] font-bold shrink-0 mt-0.5">2</span>
                    <p><strong className="text-[#254735]">Pre-Workout Booster:</strong> Take 30 mins before gym sessions or endurance runs.</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="w-4 h-4 rounded-full bg-[#254735] text-[#FFFFFF] flex items-center justify-center text-[9px] font-bold shrink-0 mt-0.5">3</span>
                    <p><strong className="text-[#254735]">Beverage Sweetener:</strong> Squeeze into herbal tea, lemon water, or morning oatmeal.</p>
                  </div>
                </div>
              )}
            </div>

            {/* Quantity Stepper */}
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-[#292D29]">
                Order Quantity:
              </span>
              <div className="flex items-center border border-[#E8E6DE] rounded-md bg-[#F7F5EF]">
                <button
                  disabled={isOutOfStock}
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="px-3 py-1.5 text-sm hover:bg-[#FFFFFF] text-[#292D29] font-bold disabled:opacity-30 cursor-pointer"
                >
                  -
                </button>
                <span className="px-3 text-xs font-bold text-[#292D29] tabular-nums">{quantity}</span>
                <button
                  disabled={isOutOfStock}
                  onClick={() => setQuantity(quantity + 1)}
                  className="px-3 py-1.5 text-sm hover:bg-[#FFFFFF] text-[#292D29] font-bold disabled:opacity-30 cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* Action CTAs */}
          <div className="flex flex-col gap-2.5 pt-3 border-t border-[#E8E6DE]">
            {isOutOfStock ? (
              <div className="p-3 rounded-md bg-[#F7F5EF] text-[#747970] text-xs font-bold uppercase tracking-widest text-center border border-[#E8E6DE] flex items-center justify-center gap-2">
                <Ban className="w-4 h-4" />
                <span>Currently Out of Stock</span>
              </div>
            ) : (
              <>
                <button
                  id="modal-buy-now-btn"
                  onClick={handleBuyNow}
                  className="w-full py-3.5 rounded-md bg-[#254735] hover:bg-[#292D29] text-[#FFFFFF] text-xs font-bold tracking-[0.14em] uppercase flex items-center justify-center gap-2 transition-colors cursor-pointer min-h-[46px]"
                >
                  <Lock className="w-4 h-4 text-[#B89A63]" />
                  <span>Buy Now — Proceed to Billing (₹{displayPrice * quantity})</span>
                  <ArrowRight className="w-4 h-4 text-[#B89A63]" />
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={handleAddToCart}
                    className="py-3 rounded-md bg-[#FFFFFF] border border-[#254735] text-[#254735] hover:bg-[#254735] hover:text-[#FFFFFF] text-xs font-bold tracking-wider uppercase flex items-center justify-center gap-1.5 transition-colors cursor-pointer min-h-[42px]"
                  >
                    {isAddedToast ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>{cartQty > 0 ? 'Updated!' : 'Added!'}</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="w-4 h-4" />
                        <span>{cartQty > 0 ? `Update (${quantity})` : 'Add to Cart'}</span>
                      </>
                    )}
                  </button>

                  <Link
                    to={`/product/${product.slug}`}
                    onClick={onClose}
                    className="py-3 rounded-md border border-[#E8E6DE] bg-[#F7F5EF] text-[#292D29] text-xs font-bold tracking-wider uppercase flex items-center justify-center gap-1.5 hover:bg-[#A8B59A]/20 transition-colors text-center min-h-[42px]"
                  >
                    <span>Full Page</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-md bg-[#F7F5EF] border border-[#E8E6DE] text-[11px] text-[#254735] font-medium">
                  <div className="flex items-center gap-1.5">
                    <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                    <span>6h Cancellation • 24h Return upon Delivery</span>
                  </div>
                  <Link
                    to={`/product/${product.slug}`}
                    onClick={onClose}
                    className="font-bold underline text-[11px]"
                  >
                    Details
                  </Link>
                </div>

                <div className="pt-0.5">
                  <AmazonFlipkartBadge variant="compact" className="w-full justify-center bg-[#FFFFFF]" />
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
