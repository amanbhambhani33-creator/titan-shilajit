import React, { useState } from 'react';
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
import { useCart } from '../context/CartContext';
import { useStoreContent } from '../context/StoreContentContext';
import { BRAND_CONTACT } from '../data/content';
import { AnnouncementBar } from './AnnouncementBar';
import { normalizeImageUrl, handleImageError, getProductFallbackImage } from '../utils/imageUrl';

export const CartDrawer: React.FC = () => {
  const navigate = useNavigate();
  const { items, isOpen, closeCart, updateQuantity, removeFromCart, totalItems, totalPrice } = useCart();
  const { checkCustomerFirstOrder, storeOffers } = useStoreContent();

  // Customer Contact Fields
  const [customerName, setCustomerName] = useState(() => {
    try { return localStorage.getItem('titan_cart_name') || ''; } catch { return ''; }
  });
  const [customerPhone, setCustomerPhone] = useState(() => {
    try { return localStorage.getItem('titan_cart_phone') || ''; } catch { return ''; }
  });
  const [customerEmail, setCustomerEmail] = useState(() => {
    try { return localStorage.getItem('titan_cart_email') || ''; } catch { return ''; }
  });

  // Coupon Code State
  const [couponCode, setCouponCode] = useState(() => {
    try { return localStorage.getItem('titan_applied_coupon_code') || ''; } catch { return ''; }
  });
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [couponMessage, setCouponMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isVerifyingCoupon, setIsVerifyingCoupon] = useState(false);

  if (!isOpen) return null;

  // Coupon Application & Server/First-Order Verification
  const handleApplyCoupon = async (codeToApply?: string) => {
    const rawCode = (codeToApply || couponCode).trim().toUpperCase();
    if (!rawCode) return;

    setCouponMessage(null);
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
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.valid) {
        setAppliedCoupon(data.code);
        setDiscountAmount(Number(data.discountAmount || 0));
        try { localStorage.setItem('titan_applied_coupon_code', data.code); } catch {}
        setCouponMessage({
          type: 'success',
          text: `Coupon "${data.code}" applied! Extra ₹${data.discountAmount} discount deducted.`,
        });
        setIsVerifyingCoupon(false);
        return;
      }
      if (res.status !== 503 && data?.error) {
        setAppliedCoupon(null);
        setDiscountAmount(0);
        try { localStorage.removeItem('titan_applied_coupon_code'); } catch {}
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
          text: 'Please enter your Mobile Number or Email below first to verify first-order eligibility.',
        });
        setIsVerifyingCoupon(false);
        return;
      }

      if (cleanPhone) {
        const phoneCheck = await checkCustomerFirstOrder(cleanPhone);
        if (!phoneCheck.isFirstOrder) {
          setAppliedCoupon(null);
          setDiscountAmount(0);
          try { localStorage.removeItem('titan_applied_coupon_code'); } catch {}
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
          setAppliedCoupon(null);
          setDiscountAmount(0);
          try { localStorage.removeItem('titan_applied_coupon_code'); } catch {}
          setCouponMessage({
            type: 'error',
            text: `Coupon rejected: This coupon (${rawCode}) is only valid for your first order.`,
          });
          setIsVerifyingCoupon(false);
          return;
        }
      }

      setAppliedCoupon(rawCode);
      setDiscountAmount(firstAmt);
      try { localStorage.setItem('titan_applied_coupon_code', rawCode); } catch {}
      setCouponMessage({
        type: 'success',
        text: `First order coupon ${rawCode} applied! Extra ₹${firstAmt} discount deducted from your total.`,
      });
    } else {
      setAppliedCoupon(null);
      setDiscountAmount(0);
      try { localStorage.removeItem('titan_applied_coupon_code'); } catch {}
      setCouponMessage({
        type: 'error',
        text: `Coupon "${rawCode}" is invalid or requires an active store database connection.`,
      });
    }

    setIsVerifyingCoupon(false);
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setDiscountAmount(0);
    setCouponMessage(null);
    setCouponCode('');
    try { localStorage.removeItem('titan_applied_coupon_code'); } catch {}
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
                        <h4 className="font-serif text-base font-normal text-[#292D29] truncate">
                          {item.product.name}
                        </h4>
                        {item.selectedPack && (
                          <span className="text-[10px] font-semibold uppercase tracking-wider bg-[#254735]/10 text-[#254735] px-1.5 py-0.5 rounded-md">
                            {item.selectedPack.name}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#747970] font-sans mt-0.5">{displaySize}</p>
                      <div className="flex items-center gap-2 mt-1 tabular-nums">
                        <span className="font-semibold text-sm text-[#292D29]">
                          ₹{unitPrice}
                        </span>
                        {unitMrp && (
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
            {/* Prepaid & First Order Discount Banner */}
            <AnnouncementBar variant="checkout" />

            {/* Customer Details Form (Required for First Order Coupon Validation) */}
            <div className="bg-white p-3.5 rounded-xl border border-[#E8E6DE] space-y-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#254735] block">
                Customer Details (For First Order Verification &amp; Dispatch)
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="tel"
                  placeholder="Mobile No. (e.g. 9876543210)"
                  value={customerPhone}
                  onChange={(e) => {
                    setCustomerPhone(e.target.value);
                    if (couponMessage?.type === 'error') setCouponMessage(null);
                  }}
                  className="px-2.5 py-2 rounded-lg border border-[#E8E6DE] text-xs text-[#292D29] w-full focus:border-[#254735] focus:outline-none"
                />
                <input
                  type="email"
                  placeholder="Email ID (e.g. name@gmail.com)"
                  value={customerEmail}
                  onChange={(e) => {
                    setCustomerEmail(e.target.value);
                    if (couponMessage?.type === 'error') setCouponMessage(null);
                  }}
                  className="px-2.5 py-2 rounded-lg border border-[#E8E6DE] text-xs text-[#292D29] w-full focus:border-[#254735] focus:outline-none"
                />
              </div>
              <input
                type="text"
                placeholder="Full Name (Optional)"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="px-2.5 py-2 rounded-lg border border-[#E8E6DE] text-xs text-[#292D29] w-full focus:border-[#254735] focus:outline-none"
              />
            </div>

            {/* Coupon Code Input & Status */}
            <div className="bg-white p-3.5 rounded-xl border border-[#E8E6DE] space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#292D29]">
                  <Tag className="w-3.5 h-3.5 text-[#B89A63]" />
                  <span>First Order Coupon Code</span>
                </div>
                {!appliedCoupon && (
                  <button
                    type="button"
                    onClick={() => {
                      setCouponCode('FIRST50');
                      handleApplyCoupon('FIRST50');
                    }}
                    className="text-[11px] text-[#254735] underline font-semibold hover:text-[#B89A63] cursor-pointer"
                  >
                    Use "FIRST50"
                  </button>
                )}
              </div>

              {appliedCoupon ? (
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

              {/* Coupon Response Message (e.g. rejection if repeat customer) */}
              {couponMessage && (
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
              onClick={() => {
                try {
                  if (customerName) localStorage.setItem('titan_checkout_name', customerName);
                  if (customerPhone) localStorage.setItem('titan_checkout_phone', customerPhone);
                  if (customerEmail) localStorage.setItem('titan_checkout_email', customerEmail);
                  if (appliedCoupon) localStorage.setItem('titan_applied_coupon_code', appliedCoupon);
                  sessionStorage.removeItem('titan_last_confirmed_order');
                } catch {}
                closeCart();
                navigate('/checkout');
              }}
              className="w-full py-4 rounded-xl bg-[#254735] hover:bg-[#1d392a] text-[#F7F5EF] font-semibold text-xs uppercase tracking-widest flex items-center justify-center gap-2.5 shadow-sm transition-all cursor-pointer min-h-[48px] tabular-nums"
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
