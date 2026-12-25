import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  X,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  ShieldCheck,
  Tag,
  AlertCircle,
  CheckCircle2,
  Lock,
  CreditCard,
  ShoppingBag,
} from 'lucide-react';
import { useCart, sanitizeIndianMobile } from '../context/CartContext';
import { useStoreContent } from '../context/StoreContentContext';
import { AnnouncementBar } from './AnnouncementBar';
import { normalizeImageUrl, handleImageError, getProductFallbackImage } from '../utils/imageUrl';
import { trackViewCart } from '../utils/metaPixel';

export const CartDrawer: React.FC = () => {
  const navigate = useNavigate();
  const {
    items,
    isOpen,
    closeCart,
    updateQuantity,
    removeFromCart,
    totalItems,
    totalPrice,
    hasNewYearSaleItems,
    customerDraft,
    updateCustomerDraft,
    couponDraft,
    updateCouponDraft,
  } = useCart();
  const { checkCustomerFirstOrder, storeOffers } = useStoreContent();

  const customerName = customerDraft.name;
  const customerPhone = customerDraft.phone;
  const customerEmail = customerDraft.email;

  const [couponCode, setCouponCode] = useState(() => couponDraft?.code || '');
  const appliedCoupon = hasNewYearSaleItems ? null : couponDraft?.code || null;
  const discountAmount = hasNewYearSaleItems ? 0 : couponDraft?.discountAmount || 0;
  const [couponMessage, setCouponMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [isVerifyingCoupon, setIsVerifyingCoupon] = useState(false);

  useEffect(() => {
    if (couponDraft?.code && !couponCode) {
      setCouponCode(couponDraft.code);
    }
  }, [couponDraft?.code]);

  const wasOpenRef = useRef(false);
  useEffect(() => {
    if (isOpen && !wasOpenRef.current && items.length > 0) {
      trackViewCart(
        items.map((it) => ({
          productId: it.product.id,
          name: it.selectedPack ? `${it.product.name} (${it.selectedPack.name})` : it.product.name,
          price: it.selectedPack ? it.selectedPack.price : it.product.price,
          quantity: it.quantity,
        })),
        totalPrice
      );
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, items, totalPrice]);

  if (!isOpen) return null;

  // Coupon Application & Server/First-Order Verification
  const handleApplyCoupon = async (codeToApply?: string) => {
    if (hasNewYearSaleItems) {
      updateCouponDraft(null);
      setCouponMessage({
        type: 'error',
        text: 'No coupon codes are applicable on New Year & Christmas Sale items.',
      });
      return;
    }

    const rawCode = (codeToApply || couponCode).trim().toUpperCase();
    if (!rawCode) return;

    if (hasNewYearSaleItems) {
      updateCouponDraft(null);
      setCouponMessage({
        type: 'error',
        text: 'Coupon codes and extra prepaid discounts do not apply on New Year & Christmas Sale items.',
      });
      return;
    }

    setCouponMessage(null);

    if (customerPhone && customerPhone.length !== 10) {
      setCouponMessage({
        type: 'error',
        text: 'Please enter a valid 10-digit Mobile Number before applying a coupon.',
      });
      return;
    }

    setIsVerifyingCoupon(true);

    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: rawCode,
          cartTotal: totalPrice,
          phone: customerPhone.trim(),
          email: customerEmail.trim(),
          hasNewYearSaleItem: hasNewYearSaleItems,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.valid) {
        const amt = Number(data.discountAmount || 0);
        updateCouponDraft({ code: data.code, discountAmount: amt });
        setCouponMessage({
          type: 'success',
          text: `Coupon "${data.code}" applied! Extra ₹${amt} discount deducted.`,
        });
        setIsVerifyingCoupon(false);
        return;
      }
      if (res.status !== 503 && data?.error) {
        updateCouponDraft(null);
        setCouponMessage({ type: 'error', text: data.error });
        setIsVerifyingCoupon(false);
        return;
      }
    } catch {}

    const firstCode = (storeOffers?.firstOrderCouponCode || 'FIRST50').toUpperCase();
    const firstAmt = Number(storeOffers?.firstOrderDiscountAmount ?? 50);
    const isFirstOrderCoupon = [firstCode, 'FIRST50', 'FIRSTORDER', 'WELCOME50', 'NEW50'].includes(rawCode);

    if (isFirstOrderCoupon) {
      const cleanPhone = customerPhone.trim();
      const cleanEmail = customerEmail.trim();

      if (!cleanPhone && !cleanEmail) {
        setCouponMessage({
          type: 'error',
          text: 'Please enter your 10-digit Mobile Number or Email below first to verify first-order eligibility.',
        });
        setIsVerifyingCoupon(false);
        return;
      }

      if (cleanPhone) {
        if (cleanPhone.length !== 10) {
          setCouponMessage({
            type: 'error',
            text: 'Mobile number must be exactly 10 digits.',
          });
          setIsVerifyingCoupon(false);
          return;
        }
        const phoneCheck = await checkCustomerFirstOrder(cleanPhone);
        if (!phoneCheck.isFirstOrder) {
          updateCouponDraft(null);
          setCouponMessage({
            type: 'error',
            text: `Coupon rejected: This coupon (${rawCode}) is only valid for your first order.`,
          });
          setIsVerifyingCoupon(false);
          return;
        }
      }

      if (cleanEmail) {
        const emailCheck = await checkCustomerFirstOrder(cleanEmail);
        if (!emailCheck.isFirstOrder) {
          updateCouponDraft(null);
          setCouponMessage({
            type: 'error',
            text: `Coupon rejected: This coupon (${rawCode}) is only valid for your first order.`,
          });
          setIsVerifyingCoupon(false);
          return;
        }
      }

      updateCouponDraft({ code: rawCode, discountAmount: firstAmt });
      setCouponMessage({
        type: 'success',
        text: `First order coupon ${rawCode} applied! Extra ₹${firstAmt} discount deducted from your total.`,
      });
    } else {
      updateCouponDraft(null);
      setCouponMessage({
        type: 'error',
        text: `Coupon "${rawCode}" is invalid or requires an active store database connection.`,
      });
    }

    setIsVerifyingCoupon(false);
  };

  const handleRemoveCoupon = () => {
    updateCouponDraft(null);
    setCouponMessage(null);
    setCouponCode('');
  };

  const handleProceedToCheckout = () => {
    if (customerPhone.length > 0 && customerPhone.length !== 10) {
      setPhoneError('Please enter an exact 10-digit Indian mobile number.');
      return;
    }
    setPhoneError(null);
    updateCustomerDraft({
      name: customerName.trim(),
      phone: customerPhone,
      email: customerEmail.trim(),
    });
    if (appliedCoupon) {
      updateCouponDraft({ code: appliedCoupon, discountAmount });
    }
    try {
      sessionStorage.removeItem('titan_last_confirmed_order');
    } catch {}
    closeCart();
    navigate('/checkout');
  };

  const finalTotal = Math.max(0, totalPrice - discountAmount);

  return (
    <div
      id="cart-drawer-backdrop"
      className="fixed inset-0 z-50 bg-[#292D29]/60 backdrop-blur-xs flex justify-end animate-in fade-in duration-200"
      onClick={closeCart}
    >
      <div
        id="cart-drawer-panel"
        className="w-full max-w-md bg-[#F7F5EF] h-full shadow-2xl border-l border-[#E8E6DE] flex flex-col justify-between p-5 sm:p-6 overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div>
          <div className="flex items-center justify-between pb-4 border-b border-[#E8E6DE]">
            <div className="flex items-center gap-2.5">
              <span className="font-serif font-normal text-2xl text-[#292D29] tracking-tight">
                Your Titan Cart
              </span>
              <span className="text-[11px] bg-[#254735] text-[#F7F5EF] px-2.5 py-0.5 rounded-md font-semibold tabular-nums">
                {totalItems} {totalItems === 1 ? 'item' : 'items'}
              </span>
            </div>
            <button
              onClick={closeCart}
              aria-label="Close cart"
              className="p-2 text-[#747970] hover:text-[#292D29] hover:bg-white rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Cart Items */}
          {items.length === 0 ? (
            <div className="py-16 text-center flex flex-col items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-white border border-[#E8E6DE] flex items-center justify-center text-[#B89A63]">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <h3 className="font-serif text-2xl font-normal text-[#292D29]">Your cart is empty</h3>
              <p className="text-sm text-[#747970] max-w-xs leading-relaxed">
                Explore our pure Himalayan Shilajit resin and natural honey sticks to build your daily vitality ritual.
              </p>
              <Link
                to="/shop"
                onClick={closeCart}
                className="mt-2 px-6 py-3 rounded-lg bg-[#254735] text-[#F7F5EF] text-xs font-semibold tracking-widest uppercase hover:bg-[#1d392a] transition-colors"
              >
                Explore Collection
              </Link>
            </div>
          ) : (
            <div className="py-4 divide-y divide-[#E8E6DE] flex flex-col gap-4">
              {items.map((item) => {
                const itemKey = item.id || (item.selectedPack ? `${item.product.id}-${item.selectedPack.id}` : item.product.id);
                const displayImage = normalizeImageUrl(
                  (item.selectedPack ? item.selectedPack.image : '') ||
                  item.product.homepageImages?.coverImage ||
                  item.product.image ||
                  item.product.images[0] ||
                  ''
                );
                const unitPrice = item.selectedPack ? item.selectedPack.price : item.product.price;
                const unitMrp = item.selectedPack ? item.selectedPack.mrp : item.product.mrp;
                const displaySize = item.selectedPack ? item.selectedPack.quantityText : item.product.size;

                return (
                  <div key={itemKey} className="pt-4 first:pt-0 flex gap-3.5 items-center">
                    <div className="w-18 h-18 rounded-xl border border-[#E8E6DE] bg-white p-1 shrink-0 overflow-hidden">
                      <img
                        key={displayImage}
                        src={displayImage}
                        alt={item.product.name}
                        referrerPolicy="no-referrer"
                        onError={(e) => handleImageError(e, getProductFallbackImage(item.product.slug))}
                        className="w-full h-full object-contain rounded-lg"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h4 className="type-product-name text-[#292D29] truncate">
                          {item.product.name}
                        </h4>
                        {item.selectedPack && (
                          <span className="type-badge bg-[#254735]/10 text-[#254735] px-1.5 py-0.5 rounded-md">
                            {item.selectedPack.name}
                          </span>
                        )}
                      </div>
                      <p className="type-small text-[#747970] mt-0.5">{displaySize}</p>
                      <div className="flex items-center gap-2 mt-1 tabular-nums">
                        <span className="type-product-price text-[#292D29]">
                          ₹{unitPrice}
                        </span>
                        {unitMrp && unitMrp > unitPrice && (
                          <span className="text-xs text-[#747970] line-through">
                            ₹{unitMrp}
                          </span>
                        )}
                      </div>

                      {/* Quantity Stepper */}
                      <div className="flex items-center gap-3 mt-2">
                        <div className="flex items-center border border-[#E8E6DE] rounded-lg bg-white overflow-hidden">
                          <button
                            onClick={() => updateQuantity(itemKey, item.quantity - 1)}
                            aria-label="Decrease quantity"
                            className="px-2.5 py-1.5 text-xs hover:bg-[#F7F5EF] text-[#292D29] cursor-pointer transition-colors"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2.5 text-xs font-semibold tabular-nums text-[#292D29]">{item.quantity}</span>
                          <button
                            onClick={() => updateQuantity(itemKey, item.quantity + 1)}
                            aria-label="Increase quantity"
                            className="px-2.5 py-1.5 text-xs hover:bg-[#F7F5EF] text-[#292D29] cursor-pointer transition-colors"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <button
                          onClick={() => removeFromCart(itemKey)}
                          aria-label="Remove item"
                          className="text-red-600/70 hover:text-red-700 p-1.5 rounded-md hover:bg-red-50 cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Customer Information & Coupon & Checkout Section */}
        {items.length > 0 && (
          <div className="pt-4 border-t border-[#E8E6DE] flex flex-col gap-3">
            {/* Prepaid & First Order Discount Banner (hidden on New Year Sale carts) */}
            {!hasNewYearSaleItems && <AnnouncementBar variant="checkout" />}

            {/* Customer Details Form (Synced Live to Final Billing & Invoice) */}
            <div className="bg-white p-3.5 rounded-xl border border-[#E8E6DE] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#254735] block">
                  Customer Details (Carried to Billing)
                </span>
                <span className="text-[10px] font-medium tabular-nums text-[#747970]">
                  {customerPhone.length}/10 digits
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  pattern="[0-9]{10}"
                  placeholder="10-Digit Mobile No."
                  value={customerPhone}
                  onChange={(e) => {
                    const sanitized = sanitizeIndianMobile(e.target.value);
                    updateCustomerDraft({ phone: sanitized });
                    if (phoneError) setPhoneError(null);
                    if (couponMessage?.type === 'error') setCouponMessage(null);
                  }}
                  className="px-2.5 py-2 rounded-lg border border-[#E8E6DE] text-xs text-[#292D29] w-full focus:border-[#254735] focus:outline-none tabular-nums"
                />
                <input
                  type="email"
                  placeholder="Email ID (e.g. name@gmail.com)"
                  value={customerEmail}
                  onChange={(e) => {
                    updateCustomerDraft({ email: e.target.value });
                    if (couponMessage?.type === 'error') setCouponMessage(null);
                  }}
                  className="px-2.5 py-2 rounded-lg border border-[#E8E6DE] text-xs text-[#292D29] w-full focus:border-[#254735] focus:outline-none"
                />
              </div>
              <input
                type="text"
                placeholder="Full Name"
                value={customerName}
                onChange={(e) => updateCustomerDraft({ name: e.target.value })}
                className="px-2.5 py-2 rounded-lg border border-[#E8E6DE] text-xs text-[#292D29] w-full focus:border-[#254735] focus:outline-none"
              />
              {phoneError && (
                <p className="text-[11px] text-red-700 font-medium flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{phoneError}</span>
                </p>
              )}
            </div>

            {/* Coupon Code Input & Status */}
            <div className="bg-white p-3.5 rounded-xl border border-[#E8E6DE] space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#292D29]">
                  <Tag className="w-3.5 h-3.5 text-[#B89A63]" />
                  <span>First Order Coupon Code</span>
                </div>
                {!appliedCoupon && !hasNewYearSaleItems && (
                  <button
                    type="button"
                    onClick={() => {
                      const code = (storeOffers?.firstOrderCouponCode || 'FIRST50').toUpperCase();
                      setCouponCode(code);
                      handleApplyCoupon(code);
                    }}
                    className="text-[11px] text-[#254735] underline font-semibold hover:text-[#B89A63] cursor-pointer"
                  >
                    Use &quot;{(storeOffers?.firstOrderCouponCode || 'FIRST50').toUpperCase()}&quot;
                  </button>
                )}
              </div>

              {hasNewYearSaleItems ? (
                <div className="p-2.5 rounded-lg bg-[#9B1C2E]/8 border border-[#9B1C2E]/25 text-[11px] text-[#9B1C2E] leading-snug">
                  <strong>No Coupon or Prepaid Discount Applicable:</strong> New Year &amp; Christmas Sale items already carry exclusive festive pricing. Additional coupon codes (including FIRST50) and extra prepaid discounts do not apply.
                </div>
              ) : appliedCoupon ? (
                <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#254735]/8 border border-[#254735]/20 text-xs text-[#254735]">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#254735]" />
                    <span>
                      Coupon <strong>{appliedCoupon}</strong> Applied (-₹{discountAmount})
                    </span>
                  </div>
                  <button
                    onClick={handleRemoveCoupon}
                    className="text-[10px] uppercase font-semibold text-red-700 hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Enter Coupon (FIRST50)"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    className="flex-1 px-3 py-2 rounded-lg border border-[#E8E6DE] text-xs text-[#292D29] uppercase font-semibold focus:border-[#254735] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={isVerifyingCoupon || !couponCode.trim()}
                    onClick={() => handleApplyCoupon()}
                    className="px-4 py-2 bg-[#254735] hover:bg-[#1d392a] text-[#F7F5EF] rounded-lg text-xs font-semibold uppercase tracking-wider disabled:opacity-50 cursor-pointer transition-colors"
                  >
                    {isVerifyingCoupon ? 'Verifying...' : 'Apply'}
                  </button>
                </div>
              )}

              {/* Coupon Response Message */}
              {!hasNewYearSaleItems && couponMessage && (
                <div
                  className={`p-2.5 rounded-lg text-[11px] flex items-start gap-1.5 leading-snug ${
                    couponMessage.type === 'error'
                      ? 'bg-red-50 border border-red-200 text-red-800'
                      : 'bg-[#254735]/8 border border-[#254735]/20 text-[#254735]'
                  }`}
                >
                  {couponMessage.type === 'error' ? (
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-[#254735] shrink-0 mt-0.5" />
                  )}
                  <span>{couponMessage.text}</span>
                </div>
              )}
            </div>

            {/* Price Calculations */}
            <div className="space-y-1.5 text-xs pt-1 tabular-nums">
              <div className="flex items-center justify-between text-[#747970]">
                <span>Items Subtotal</span>
                <span className="font-medium text-[#292D29]">₹{totalPrice}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex items-center justify-between text-[#254735] font-semibold">
                  <span>First Order Coupon Discount ({appliedCoupon})</span>
                  <span>-₹{discountAmount}</span>
                </div>
              )}
              <div className="flex items-center justify-between text-[#747970]">
                <span>Express Pan-India Shipping</span>
                <span className="text-[#254735] font-semibold uppercase">FREE</span>
              </div>
              <div className="flex items-center justify-between text-base font-semibold text-[#292D29] pt-2.5 border-t border-[#E8E6DE]">
                <span>Final Payable</span>
                <span className="font-serif text-2xl font-normal text-[#254735]">₹{finalTotal}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-[#A8B59A]/15 border border-[#A8B59A]/30 text-[11px] text-[#254735]">
              <ShieldCheck className="w-4 h-4 text-[#254735] shrink-0" />
              <span>Complimentary Delhivery Pan-India Express Shipping included</span>
            </div>

            {/* Primary Action: Proceed to Billing & Checkout */}
            <button
              id="cart-checkout-proceed-btn"
              onClick={handleProceedToCheckout}
              className="type-btn w-full py-4 rounded-xl bg-[#254735] hover:bg-[#1d392a] text-[#F7F5EF] flex items-center justify-center gap-2.5 shadow-sm transition-all cursor-pointer min-h-[48px] tabular-nums"
            >
              <Lock className="w-4 h-4 text-[#B89A63]" />
              <span>Proceed to Billing &amp; Checkout (₹{finalTotal})</span>
              <ArrowRight className="w-4 h-4 text-[#B89A63]" />
            </button>

            {/* Payment & Delivery Badges */}
            <div className="flex items-center justify-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-[#747970]">
              <span className="flex items-center gap-1">
                <CreditCard className="w-3 h-3 text-[#254735]" />
                Cards &amp; UPI
              </span>
              <span>•</span>
              <span>Cash on Delivery</span>
              <span>•</span>
              <span>Delhivery One</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
