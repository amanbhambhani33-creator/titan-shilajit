import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, Star, ShoppingBag, Check, Plus, Minus, Ban, Zap } from 'lucide-react';

import { Product, ProductPack } from '../types';
import { useCart } from '../context/CartContext';
import { getProductPacks, getPackShortBadge, getPackShortName, getPackShortQuantity } from '../utils/productPacks';
import { normalizeImageUrl, handleImageError, getProductFallbackImage } from '../utils/imageUrl';

interface ProductCardProps {
  product: Product;
  onQuickView: (product: Product) => void;
  isHomeScreen?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onQuickView,
  isHomeScreen = false,
}) => {
  const navigate = useNavigate();
  const { addToCart, getItemQuantity } = useCart();
  const packs = getProductPacks(product);

  const isOutOfStock = !product.inStock || (product.stockQty !== undefined && product.stockQty <= 0);

  const popularPackIdx = packs.findIndex((p) => p.isPopular);
  const initialPackIdx = popularPackIdx !== -1 ? popularPackIdx : 0;
  const [selectedPackIndex, setSelectedPackIndex] = useState(initialPackIdx);
  const currentPack: ProductPack = packs[selectedPackIndex] || packs[0];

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
  const packImg = currentPack.image ? normalizeImageUrl(currentPack.image) : '';
  const hpConfig = product.homepageImages;

  const activeCoverPicture =
    (hpConfig?.coverImage && normalizeImageUrl(hpConfig.coverImage)) ||
    (product.image && normalizeImageUrl(product.image)) ||
    cleanProductImages[0] ||
    '';

  const [hasExplicitPackSelection, setHasExplicitPackSelection] = useState(false);

  let displayImage = '';
  if (isHomeScreen) {
    displayImage = activeCoverPicture || packImg || '';
  } else if (hasExplicitPackSelection) {
    displayImage = packImg || activeCoverPicture || '';
  } else {
    displayImage = activeCoverPicture || packImg || '';
  }

  const secondaryHoverImage =
    isHomeScreen && hpConfig?.trialImage && normalizeImageUrl(hpConfig.trialImage) !== displayImage
      ? normalizeImageUrl(hpConfig.trialImage)
      : '';

  const displayPrice = currentPack?.price ?? product.price;
  const displayMrp = currentPack?.mrp ?? product.mrp;
  const displayQuantityText = currentPack.quantityText;

  const handleSelectPack = (idx: number) => {
    setSelectedPackIndex(idx);
    setHasExplicitPackSelection(true);
  };

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    addToCart(product, quantity, currentPack, 'set');
    setIsAddedToast(true);
    setTimeout(() => setIsAddedToast(false), 2000);
  };

  const activeBadgeTag = (isHomeScreen && hpConfig?.customBadge) || product.badgeTag;
  const formattedBadgeLabel =
    activeBadgeTag === 'hot_sell' || activeBadgeTag === 'hot_selling'
      ? 'Bestseller Pick'
      : activeBadgeTag === 'new_arrival' || activeBadgeTag === 'new_launch'
      ? 'New Arrival'
      : activeBadgeTag === 'bestseller'
      ? 'Bestseller'
      : activeBadgeTag === 'trending'
      ? 'Trending'
      : activeBadgeTag && activeBadgeTag !== 'none'
      ? activeBadgeTag.replace(/_/g, ' ')
      : '';

  return (
    <div
      id={`product-card-${product.slug}`}
      className={`group flex flex-col justify-between bg-[#FFFFFF] rounded-xl border p-4 sm:p-5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md relative ${
        isOutOfStock
          ? 'border-[#E8E6DE] opacity-85'
          : 'border-[#E8E6DE] hover:border-[#B89A63]/70'
      }`}
    >
      {/* Upper Section: High-Clarity Studio Container */}
      <div>
        <div className="relative aspect-square overflow-hidden bg-[#F7F5EF] border border-[#E8E6DE] rounded-lg mb-4 flex items-center justify-center p-3 sm:p-4">
          {displayImage ? (
            <Link to={`/product/${product.slug}`} className="block w-full h-full cursor-pointer relative">
              <img
                key={displayImage}
                src={displayImage}
                alt={`${product.name} - ${currentPack.name}`}
                referrerPolicy="no-referrer"
                className={`w-full h-full object-contain object-center transition-all duration-500 ${
                  secondaryHoverImage ? 'group-hover:opacity-0' : 'group-hover:scale-[1.03]'
                } ${isOutOfStock ? 'opacity-50 grayscale' : 'opacity-100'}`}
                loading="lazy"
                decoding="async"
                onError={(e) => handleImageError(e, getProductFallbackImage(product.slug))}
              />
              {secondaryHoverImage && (
                <img
                  key={secondaryHoverImage}
                  src={secondaryHoverImage}
                  alt={`${product.name} alternate view`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain object-center absolute inset-0 opacity-0 group-hover:opacity-100 group-hover:scale-[1.03] transition-all duration-500 pointer-events-none"
                  loading="lazy"
                  onError={(e) => handleImageError(e, getProductFallbackImage(product.slug))}
                />
              )}
            </Link>
          ) : (
            <Link to={`/product/${product.slug}`} className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#F7F5EF] text-[#254735] cursor-pointer">
              <span className="text-[10px] uppercase tracking-[0.2em] text-[#B89A63] font-bold mb-1">Titan Shilajit</span>
              <span className="font-serif text-base text-[#292D29] line-clamp-2">{product.name}</span>
            </Link>
          )}

          {/* Single Clean Corner Tag */}
          <div className="absolute top-3 left-3 z-10 pointer-events-none">
            {isOutOfStock ? (
              <span className="px-2.5 py-1 rounded bg-[#292D29] text-[#FFFFFF] text-[10px] font-bold tracking-wider uppercase">
                Out of Stock
              </span>
            ) : formattedBadgeLabel ? (
              <span className="px-2.5 py-1 rounded bg-[#254735] text-[#F7F5EF] text-[10px] font-bold tracking-wider uppercase border border-[#B89A63]/40">
                {formattedBadgeLabel}
              </span>
            ) : !isHomeScreen && currentPack.savings ? (
              <span className="px-2.5 py-1 rounded bg-[#FFFFFF]/95 text-[#254735] text-[10px] font-bold tracking-wider uppercase border border-[#E8E6DE]">
                {currentPack.savings}
              </span>
            ) : null}
          </div>

          {/* Subtle Desktop Quick View Trigger */}
          <div className="absolute inset-0 bg-[#292D29]/15 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-2 p-4 pointer-events-none group-hover:pointer-events-auto">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onQuickView(product);
              }}
              aria-label="Quick View product details"
              className="px-3.5 py-2 rounded-md bg-[#FFFFFF] hover:bg-[#254735] text-[#292D29] hover:text-[#FFFFFF] text-[11px] font-bold tracking-wider uppercase flex items-center gap-1.5 shadow-sm border border-[#E8E6DE] transition-colors cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Quick View</span>
            </button>
            {!isOutOfStock && !isHomeScreen && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleAddToCart();
                }}
                aria-label="Add selected pack to cart"
                className="px-3.5 py-2 rounded-md bg-[#254735] hover:bg-[#292D29] text-[#FFFFFF] text-[11px] font-bold tracking-wider uppercase flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                title="Add Pack to Cart"
              >
                <ShoppingBag className="w-3.5 h-3.5 text-[#B89A63]" />
                <span>Add Pack</span>
              </button>
            )}
          </div>
        </div>

        {/* Product Editorial Info */}
        <div className="flex flex-col gap-1.5 mb-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-[#254735] font-bold uppercase tracking-[0.14em]">
              {product.category === 'resin'
                ? 'Pure Resin'
                : product.category === 'honey-sticks'
                ? 'Honey Sticks'
                : 'Ritual Bundle'}
            </span>
            <div className="flex items-center gap-1 text-xs">
              <Star className="w-3.5 h-3.5 fill-[#B89A63] text-[#B89A63]" />
              <span className="text-xs text-[#292D29] font-bold tabular-nums">
                {product.rating}
              </span>
              <span className="text-[11px] text-[#747970] font-normal tabular-nums">
                ({product.reviewCount})
              </span>
            </div>
          </div>

          <Link
            to={`/product/${product.slug}`}
            className="font-serif text-lg sm:text-xl text-[#292D29] hover:text-[#254735] transition-colors leading-snug line-clamp-2 cursor-pointer"
          >
            {product.name}
          </Link>

          <p className="text-xs sm:text-[13px] text-[#747970] font-sans line-clamp-2 leading-relaxed">
            {product.shortDescription}
          </p>

          <p className="text-[11px] font-medium text-[#254735] pt-0.5">
            6h Cancellation • 24h Return upon Delivery
          </p>
        </div>
      </div>

      {/* HOME SCREEN VIEW: Single Action Button Opening Quick View */}
      {isHomeScreen ? (
        <div className="mt-2 pt-3 border-t border-[#E8E6DE]">
          {isOutOfStock ? (
            <button
              disabled
              className="w-full py-3 px-4 rounded-md bg-[#F7F5EF] text-[#747970] font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-not-allowed border border-[#E8E6DE]"
            >
              <Ban className="w-3.5 h-3.5" />
              <span>Out of Stock</span>
            </button>
          ) : (
            <button
              type="button"
              id={`home-product-details-btn-${product.slug}`}
              onClick={() => onQuickView(product)}
              className="w-full py-3 px-4 rounded-md bg-[#254735] hover:bg-[#292D29] text-[#FFFFFF] text-xs font-bold uppercase tracking-[0.12em] flex items-center justify-center gap-2 transition-colors cursor-pointer min-h-[44px]"
            >
              <Eye className="w-3.5 h-3.5 text-[#B89A63]" />
              <span>VIEW DETAILS & BUY OPTIONS</span>
            </button>
          )}
        </div>
      ) : (
        /* SHOP PAGE VIEW: Pack selection, pricing & quantity */
        <div className="mt-2 pt-3 border-t border-[#E8E6DE] flex flex-col gap-2.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold text-[#747970] uppercase tracking-wider text-[10px]">
              Select Pack Size
            </span>
            <span className="text-[#254735] font-semibold text-[11px]">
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
                  className={`flex flex-col items-center justify-between p-2 rounded-lg border text-center transition-all cursor-pointer min-h-[78px] ${
                    isSelected
                      ? 'bg-[#254735] text-[#FFFFFF] border-[#254735] shadow-xs'
                      : 'bg-[#F7F5EF] hover:bg-[#A8B59A]/15 text-[#292D29] border-[#E8E6DE]'
                  }`}
                >
                  <div
                    className={`w-full py-0.5 px-1 text-[8px] font-bold uppercase tracking-wider text-center truncate rounded mb-1 ${
                      isSelected
                        ? 'bg-[#B89A63] text-[#FFFFFF]'
                        : 'bg-[#FFFFFF] text-[#747970] border border-[#E8E6DE]'
                    }`}
                  >
                    {shortBadge}
                  </div>

                  <span
                    className={`text-[10.5px] font-bold tracking-tight uppercase leading-tight truncate w-full ${
                      isSelected ? 'text-[#FFFFFF]' : 'text-[#292D29]'
                    }`}
                  >
                    {shortName}
                  </span>

                  <span
                    className={`text-[9.5px] font-medium leading-none truncate w-full my-0.5 ${
                      isSelected ? 'text-[#F7F5EF]/80' : 'text-[#747970]'
                    }`}
                  >
                    {shortQuantity}
                  </span>

                  <span
                    className={`text-xs font-bold tabular-nums leading-none mt-0.5 ${
                      isSelected ? 'text-[#FFFFFF]' : 'text-[#254735]'
                    }`}
                  >
                    ₹{pack.price}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="py-1.5 px-2.5 rounded-md bg-[#F7F5EF] border border-[#E8E6DE] flex items-center justify-between text-[11px]">
            <span className="text-[#747970] font-medium truncate">
              {displayQuantityText}
            </span>
            {currentPack.savings && (
              <span className="text-[#254735] font-bold shrink-0 ml-1.5 whitespace-nowrap">
                {currentPack.savings}
              </span>
            )}
          </div>

          <div className="pt-1 flex items-center justify-between">
            <div className="flex flex-col">
              <div className="flex items-baseline gap-2 tabular-nums">
                <span className="font-serif text-xl text-[#292D29]">
                  ₹{displayPrice * quantity}
                </span>
                {displayMrp && (
                  <span className="text-xs text-[#747970] line-through">
                    ₹{displayMrp * quantity}
                  </span>
                )}
              </div>
              {currentPack.savings && (
                <span className="text-[10.5px] text-[#254735] font-semibold">
                  {currentPack.savings}
                </span>
              )}
            </div>

            <div className="flex items-center border border-[#E8E6DE] rounded-md bg-[#F7F5EF]">
              <button
                disabled={isOutOfStock}
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                aria-label="Decrease pack quantity"
                className="p-2 text-[#292D29] hover:bg-[#FFFFFF] transition-colors disabled:opacity-30 cursor-pointer"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="px-2.5 text-xs font-bold text-[#292D29] tabular-nums">{quantity}</span>
              <button
                disabled={isOutOfStock}
                onClick={() => setQuantity(quantity + 1)}
                aria-label="Increase pack quantity"
                className="p-2 text-[#292D29] hover:bg-[#FFFFFF] transition-colors disabled:opacity-30 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-1">
            {isOutOfStock ? (
              <div className="col-span-2 py-2.5 px-3 rounded-md bg-[#F7F5EF] text-[#747970] text-[11px] font-bold tracking-wider uppercase text-center border border-[#E8E6DE] flex items-center justify-center gap-1.5">
                <Ban className="w-3.5 h-3.5" />
                <span>Currently Out of Stock</span>
              </div>
            ) : (
              <>
                <button
                  onClick={handleAddToCart}
                  aria-label={`Add ${product.name} ${currentPack.name} to Cart`}
                  className="py-2.5 px-2 rounded-md bg-[#FFFFFF] border border-[#254735] text-[#254735] hover:bg-[#254735] hover:text-[#FFFFFF] text-[11px] font-bold tracking-wider uppercase text-center transition-colors flex items-center justify-center gap-1.5 min-h-[42px] cursor-pointer whitespace-nowrap"
                >
                  {isAddedToast ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>{cartQty > 0 ? 'Updated!' : 'Added!'}</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>{cartQty > 0 ? `Update (${quantity})` : 'Add to Cart'}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    addToCart(product, quantity, currentPack, 'set');
                    navigate('/checkout');
                  }}
                  aria-label={`Buy ${product.name} ${currentPack.name} now`}
                  className="py-2.5 px-2 rounded-md bg-[#254735] hover:bg-[#292D29] text-[#FFFFFF] text-[11px] font-bold tracking-wider uppercase flex items-center justify-center gap-1.5 transition-colors min-h-[42px] cursor-pointer whitespace-nowrap"
                >
                  <Zap className="w-3.5 h-3.5 text-[#B89A63]" />
                  <span>Buy Now</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
