import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import confetti from 'canvas-confetti';
import {
  ShieldCheck,
  Lock,
  Truck,
  CreditCard,
  Banknote,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Printer,
  Download,
  ExternalLink,
  ChevronLeft,
  Package,
  Sparkles,
  ShoppingBag,
  FileText,
  Clock,
  Phone,
  Mail,
  MapPin,
  RefreshCw,
  Tag,
  RotateCcw,
  AlertTriangle,
  HelpCircle,
} from 'lucide-react';
import { useCart, sanitizeIndianMobile } from '../context/CartContext';
import { useStoreContent } from '../context/StoreContentContext';
import { BRAND_CONTACT, getStoredBrandContact } from '../data/content';
import { OrderRecord, ShippingAddressData, BillingAddressData } from '../types';
import { trackInitiateCheckout, trackAddPaymentInfo, trackPurchase } from '../utils/metaPixel';
import { ReturnProductModal } from '../components/ReturnProductModal';
import { getOrderTimeInfo, formatDateTime, ORDER_POLICY_CONFIG } from '../utils/orderPolicy';
import { printOrderInvoice } from '../utils/printInvoice';
import { normalizeImageUrl, handleImageError, getProductFallbackImage } from '../utils/imageUrl';

interface OrderConfirmationData {
  orderNumber: string;
  invoiceNumber: string;
  invoiceDate: string;
  createdAt?: string;
  orderPlacedTime?: string;
  cancellationDeadline?: string;
  isCancelled?: boolean;
  cancellationReason?: string;
  cancelledAt?: string;
  paymentMethod: string;
  paymentStatus: string;

  razorpayPaymentId?: string;
  razorpayOrderId?: string;
  delivery: {
    courier: string;
    trackingNumber: string;
    trackingUrl: string;
    status: string;
    pickupLocation?: string;
    expectedDelivery?: string;
    delhiverySynced?: boolean;
    delhiveryError?: string;
  };
  summary: {
    subtotal: number;
    discount: number;
    prepaidDiscount?: number;
    couponCode?: string;
    shipping: number;
    total: number;
  };
  customer: {
    name: string;
    phone: string;
    email: string;
    shippingAddress: ShippingAddressData;
    billingAddress?: BillingAddressData;
    billingSameAsShipping?: boolean;
    billingName?: string;
    billingPhone?: string;
    billingEmail?: string;
    billingGstin?: string;
  };
  items: {
    productId: string;
    productName: string;
    packName?: string;
    quantity: number;
    price: number;
    image?: string;
  }[];
}

export const CheckoutPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {
    items,
    totalPrice,
    clearCart,
    addToCart,
    totalItems,
    hasNewYearSaleItems,
    customerDraft,
    updateCustomerDraft,
    couponDraft,
    updateCouponDraft,
  } = useCart();
  const { checkCustomerFirstOrder, recordOrder, storeOffers, products, content } = useStoreContent();
  const contact = content?.contact || getStoredBrandContact();
  const activeWhatsAppRaw = storeOffers?.supportPhone?.replace(/\D/g, '') || contact.whatsappNumber || contact.phoneRaw || BRAND_CONTACT.phoneRaw;
  const activePhoneDisplay = storeOffers?.supportPhone || contact.phoneDisplay || contact.phone || BRAND_CONTACT.phoneDisplay;

  // Address and Contact Information State (initialized & synced from CartContext draft)
  const [customerName, setCustomerName] = useState(() => {
    try { return customerDraft.name || localStorage.getItem('titan_checkout_name') || localStorage.getItem('titan_cart_name') || ''; } catch { return ''; }
  });
  const [customerPhone, setCustomerPhone] = useState(() => {
    try { return sanitizeIndianMobile(customerDraft.phone || localStorage.getItem('titan_checkout_phone') || localStorage.getItem('titan_cart_phone') || ''); } catch { return ''; }
  });
  const [customerEmail, setCustomerEmail] = useState(() => {
    try { return customerDraft.email || localStorage.getItem('titan_checkout_email') || localStorage.getItem('titan_cart_email') || ''; } catch { return ''; }
  });
  const [streetAddress, setStreetAddress] = useState(() => {
    try { return localStorage.getItem('titan_checkout_address') || ''; } catch { return ''; }
  });
  const [landmark, setLandmark] = useState(() => {
    try { return localStorage.getItem('titan_checkout_landmark') || ''; } catch { return ''; }
  });
  const [city, setCity] = useState(() => {
    try {
      const saved = localStorage.getItem('titan_checkout_city');
      return saved && saved !== 'New Delhi' ? saved : '';
    } catch { return ''; }
  });
  const [state, setState] = useState(() => {
    try {
      const saved = localStorage.getItem('titan_checkout_state');
      return saved && saved !== 'Delhi' ? saved : '';
    } catch { return ''; }
  });
  const [pincode, setPincode] = useState(() => {
    try {
      const saved = localStorage.getItem('titan_checkout_pincode');
      return saved && saved !== '110001' ? saved : '';
    } catch { return ''; }
  });

  // Billing Address State (defaults to same as shipping address)
  const [billingSameAsShipping, setBillingSameAsShipping] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('titan_billing_same_as_shipping');
      return saved !== null ? saved === 'true' : true;
    } catch {
      return true;
    }
  });
  const [billingName, setBillingName] = useState(() => {
    try { return localStorage.getItem('titan_billing_name') || ''; } catch { return ''; }
  });
  const [billingPhone, setBillingPhone] = useState(() => {
    try { return sanitizeIndianMobile(localStorage.getItem('titan_billing_phone') || ''); } catch { return ''; }
  });
  const [billingEmail, setBillingEmail] = useState(() => {
    try { return localStorage.getItem('titan_billing_email') || ''; } catch { return ''; }
  });
  const [billingStreetAddress, setBillingStreetAddress] = useState(() => {
    try { return localStorage.getItem('titan_billing_address') || ''; } catch { return ''; }
  });
  const [billingLandmark, setBillingLandmark] = useState(() => {
    try { return localStorage.getItem('titan_billing_landmark') || ''; } catch { return ''; }
  });
  const [billingCity, setBillingCity] = useState(() => {
    try { return localStorage.getItem('titan_billing_city') || ''; } catch { return ''; }
  });
  const [billingState, setBillingState] = useState(() => {
    try { return localStorage.getItem('titan_billing_state') || ''; } catch { return ''; }
  });
  const [billingPincode, setBillingPincode] = useState(() => {
    try { return localStorage.getItem('titan_billing_pincode') || ''; } catch { return ''; }
  });
  const [billingGstin, setBillingGstin] = useState(() => {
    try { return localStorage.getItem('titan_billing_gstin') || ''; } catch { return ''; }
  });

  // Delhivery Real-Time Pincode Serviceability State
  const [pincodeServiceability, setPincodeServiceability] = useState<{
    loading: boolean;
    serviceable?: boolean;
    city?: string;
    state?: string;
    codAvailable?: boolean;
    prepaidAvailable?: boolean;
    estimatedDeliveryDays?: string;
    provider?: string;
    hubName?: string;
  } | null>(null);

  // Payment Method: 'online' (Razorpay Standard) or 'cod' (Cash on Delivery)
  const [paymentMethod, setPaymentMethod] = useState<'online' | 'cod'>('online');

  // Coupon State (immediately reflects verified coupon carried over from CartDrawer)
  const [couponCode, setCouponCode] = useState(() => {
    try { return couponDraft?.code || localStorage.getItem('titan_applied_coupon_code') || ''; } catch { return ''; }
  });
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(() => {
    try { return couponDraft?.code || localStorage.getItem('titan_applied_coupon_code') || null; } catch { return null; }
  });
  const [discountAmount, setDiscountAmount] = useState<number>(() => {
    try {
      if (couponDraft?.discountAmount) return couponDraft.discountAmount;
      const savedAmt = Number(localStorage.getItem('titan_applied_coupon_amount') || '0');
      return Number.isFinite(savedAmt) && savedAmt > 0 ? savedAmt : 0;
    } catch { return 0; }
  });
  const [couponMessage, setCouponMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isVerifyingCoupon, setIsVerifyingCoupon] = useState(false);

  // Checkout Processing States
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Confirmed Order Result
  const [confirmedOrder, setConfirmedOrder] = useState<OrderConfirmationData | null>(() => {
    try {
      // If user has active items in cart, do NOT show past confirmed order
      const rawCart = localStorage.getItem('titan_cart');
      if (rawCart) {
        const parsed = JSON.parse(rawCart);
        if (Array.isArray(parsed) && parsed.length > 0) return null;
      }
      const saved = sessionStorage.getItem('titan_last_confirmed_order');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Return & Cancellation Modal State
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
  const [returnModalRequestType, setReturnModalRequestType] = useState<'cancellation_6h' | 'return_24h_delivery'>('cancellation_6h');


  const [activeRazorpayKeyId, setActiveRazorpayKeyId] = useState<string>(
    (import.meta as any).env?.VITE_RAZORPAY_KEY_ID || ''
  );

  // Load verified Razorpay Gateway credentials dynamically from Hostinger MariaDB backend
  useEffect(() => {
    fetch('/api/razorpay/config')
      .then((r) => r.json())
      .then((data) => {
        if (data && data.keyId) {
          setActiveRazorpayKeyId(data.keyId.trim());
        }
      })
      .catch(() => {});
  }, []);

  // CRITICAL FIX: If user has items in cart, they are placing a new order.
  // Never trap them on a past billed/invoice screen!
  useEffect(() => {
    if (items.length > 0 && confirmedOrder) {
      setConfirmedOrder(null);
      try {
        sessionStorage.removeItem('titan_last_confirmed_order');
      } catch {}
    }
  }, [items.length]);

  // Keep Checkout fields synchronized when CartDrawer updates customerDraft or couponDraft
  useEffect(() => {
    if (customerDraft.name && customerDraft.name !== customerName) {
      setCustomerName(customerDraft.name);
    }
    if (customerDraft.phone && customerDraft.phone !== customerPhone) {
      setCustomerPhone(sanitizeIndianMobile(customerDraft.phone));
    }
    if (customerDraft.email && customerDraft.email !== customerEmail) {
      setCustomerEmail(customerDraft.email);
    }
  }, [customerDraft.name, customerDraft.phone, customerDraft.email]);

  useEffect(() => {
    if (hasNewYearSaleItems) {
      setAppliedCoupon(null);
      setDiscountAmount(0);
      setCouponCode('');
      setCouponMessage(null);
      return;
    }
    if (couponDraft?.code) {
      setCouponCode(couponDraft.code);
      setAppliedCoupon(couponDraft.code);
      if (couponDraft.discountAmount > 0) {
        setDiscountAmount(couponDraft.discountAmount);
      }
    }
  }, [hasNewYearSaleItems, couponDraft?.code, couponDraft?.discountAmount]);

  // Persist form fields to localStorage
  useEffect(() => {
    try {
      if (customerName) localStorage.setItem('titan_checkout_name', customerName);
      if (customerPhone) localStorage.setItem('titan_checkout_phone', customerPhone);
      if (customerEmail) localStorage.setItem('titan_checkout_email', customerEmail);
      if (streetAddress) localStorage.setItem('titan_checkout_address', streetAddress);
      if (landmark) localStorage.setItem('titan_checkout_landmark', landmark);
      if (city) localStorage.setItem('titan_checkout_city', city);
      if (state) localStorage.setItem('titan_checkout_state', state);
      if (pincode) localStorage.setItem('titan_checkout_pincode', pincode);
      localStorage.setItem('titan_billing_same_as_shipping', String(billingSameAsShipping));
      if (billingName) localStorage.setItem('titan_billing_name', billingName);
      if (billingPhone) localStorage.setItem('titan_billing_phone', billingPhone);
      if (billingEmail) localStorage.setItem('titan_billing_email', billingEmail);
      if (billingStreetAddress) localStorage.setItem('titan_billing_address', billingStreetAddress);
      if (billingLandmark) localStorage.setItem('titan_billing_landmark', billingLandmark);
      if (billingCity) localStorage.setItem('titan_billing_city', billingCity);
      if (billingState) localStorage.setItem('titan_billing_state', billingState);
      if (billingPincode) localStorage.setItem('titan_billing_pincode', billingPincode);
      if (billingGstin) localStorage.setItem('titan_billing_gstin', billingGstin);
    } catch {}
  }, [
    customerName,
    customerPhone,
    customerEmail,
    streetAddress,
    landmark,
    city,
    state,
    pincode,
    billingSameAsShipping,
    billingName,
    billingPhone,
    billingEmail,
    billingStreetAddress,
    billingLandmark,
    billingCity,
    billingState,
    billingPincode,
    billingGstin,
  ]);

  // Real-Time Delhivery B2C Pincode Serviceability Check
  useEffect(() => {
    const cleanPin = pincode.replace(/\D/g, '').trim();
    if (cleanPin.length === 6) {
      setPincodeServiceability({ loading: true });
      const controller = new AbortController();

      fetch(`/api/delhivery/serviceability?pincode=${cleanPin}`, { signal: controller.signal })
        .then((res) => res.json())
        .then((data) => {
          if (data && data.success) {
            setPincodeServiceability({
              loading: false,
              serviceable: data.serviceable,
              city: data.city,
              state: data.state,
              codAvailable: data.codAvailable,
              prepaidAvailable: data.prepaidAvailable,
              estimatedDeliveryDays: data.estimatedDeliveryDays,
              provider: data.provider || 'Delhivery B2C Express',
              hubName: data.hubName,
            });
            // Fill city & state ONLY if user hasn't already typed them (never overwrite client's exact typed city)
            if (data.city) {
              setCity((prev) => (prev && prev.trim().length > 0 ? prev : data.city));
            }
            if (data.state) {
              setState((prev) => (prev && prev.trim().length > 0 ? prev : data.state));
            }
          } else {
            setPincodeServiceability({
              loading: false,
              serviceable: false,
              estimatedDeliveryDays: 'Serviceability check unverified',
            });
          }
        })
        .catch((err) => {
          if (err.name !== 'AbortError') {
            setPincodeServiceability(null);
          }
        });

      return () => controller.abort();
    } else {
      setPincodeServiceability(null);
    }
  }, [pincode]);

  // Real-Time Auto-Population for Billing Address when separate billing PIN is entered
  useEffect(() => {
    if (billingSameAsShipping) return;
    const cleanBillPin = billingPincode.replace(/\D/g, '').trim();
    if (cleanBillPin.length === 6) {
      const controller = new AbortController();
      fetch(`/api/delhivery/serviceability?pincode=${cleanBillPin}`, { signal: controller.signal })
        .then((res) => res.json())
        .then((data) => {
          if (data && data.success) {
            if (data.city) setBillingCity((prev) => (prev && prev.trim().length > 0 ? prev : data.city));
            if (data.state) setBillingState((prev) => (prev && prev.trim().length > 0 ? prev : data.state));
          }
        })
        .catch(() => {});
      return () => controller.abort();
    }
  }, [billingPincode, billingSameAsShipping]);

  // Section 7: Extra ₹50 OFF automatically applied on Prepaid standard-catalog orders (disabled on New Year Sale items)
  const prepaidDiscount =
    !hasNewYearSaleItems &&
    paymentMethod === 'online' &&
    storeOffers?.prepaidDiscountEnabled !== false
      ? Math.min(totalPrice, Number(storeOffers?.prepaidDiscountAmount ?? 50))
      : 0;
  const shippingFee = storeOffers?.freeShippingEnabled !== false ? 0 : Number(storeOffers?.shippingFee || 0);
  const effectiveCouponDiscount = hasNewYearSaleItems ? 0 : discountAmount;
  const effectiveAppliedCoupon = hasNewYearSaleItems ? null : appliedCoupon;
  const finalTotal = Math.max(0, totalPrice - effectiveCouponDiscount - prepaidDiscount + shippingFee);

  const analyticsItems = items.map((it) => ({
    productId: it.product.id,
    name: it.selectedPack ? `${it.product.name} (${it.selectedPack.name})` : it.product.name,
    price: it.selectedPack ? it.selectedPack.price : it.product.price,
    quantity: it.quantity,
  }));

  // Track Meta Pixel InitiateCheckout & GA4 begin_checkout once finalTotal is initialized
  useEffect(() => {
    if (items.length > 0 && !confirmedOrder) {
      trackInitiateCheckout(finalTotal, totalItems, analyticsItems);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Carry over & re-validate any coupon applied inside CartDrawer on mount
  useEffect(() => {
    if (hasNewYearSaleItems) {
      setAppliedCoupon(null);
      setDiscountAmount(0);
      updateCouponDraft(null);
      return;
    }
    let savedCode = '';
    try {
      savedCode = (couponDraft?.code || localStorage.getItem('titan_applied_coupon_code') || '').trim().toUpperCase();
    } catch {}
    if (savedCode && items.length > 0) {
      setCouponCode(savedCode);
      handleApplyCoupon(savedCode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Apply Coupon Handler with Dynamic Admin Coupons & First-Order verification
  const handleApplyCoupon = async (codeToApply?: string) => {
    if (hasNewYearSaleItems) {
      setAppliedCoupon(null);
      setDiscountAmount(0);
      updateCouponDraft(null);
      setCouponMessage({
        type: 'error',
        text: 'No coupon codes are applicable on New Year & Christmas Sale items.',
      });
      return;
    }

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
          hasNewYearSaleItem: hasNewYearSaleItems,
          phone: customerPhone.trim(),
          email: customerEmail.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.valid) {
        const amt = Number(data.discountAmount || 0);
        setAppliedCoupon(data.code);
        setDiscountAmount(amt);
        updateCouponDraft({ code: data.code, discountAmount: amt });
        setCouponMessage({
          type: 'success',
          text: `Coupon "${data.code}" applied! Extra ₹${amt} discount deducted.`,
        });
        setIsVerifyingCoupon(false);
        return;
      } else if (res.status !== 503 && data?.error) {
        setAppliedCoupon(null);
        setDiscountAmount(0);
        updateCouponDraft(null);
        setCouponMessage({
          type: 'error',
          text: data.error,
        });
        setIsVerifyingCoupon(false);
        return;
      }
    } catch {}

    const configuredFirstCode = (storeOffers?.firstOrderCouponCode || 'FIRST50').toUpperCase();
    const configuredFirstAmount = Number(storeOffers?.firstOrderDiscountAmount ?? 50);
    const isFirstOrderCoupon = [configuredFirstCode, 'FIRST50', 'FIRSTORDER', 'WELCOME50', 'NEW50'].includes(rawCode);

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
            text: `Coupon rejected: ${rawCode} is valid only for your first order. A prior order was found with mobile number ${cleanPhone}.`,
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
            text: `Coupon rejected: ${rawCode} is valid only for your first order. A prior order was found with email ${cleanEmail}.`,
          });
          setIsVerifyingCoupon(false);
          return;
        }
      }

      setAppliedCoupon(rawCode);
      setDiscountAmount(configuredFirstAmount);
      updateCouponDraft({ code: rawCode, discountAmount: configuredFirstAmount });
      setCouponMessage({
        type: 'success',
        text: `First order privilege ${rawCode} applied! Extra ₹${configuredFirstAmount} discount deducted.`,
      });
    } else {
      setAppliedCoupon(null);
      setDiscountAmount(0);
      updateCouponDraft(null);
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
    updateCouponDraft(null);
  };

  // Validate Address Form
  const validateForm = (): boolean => {
    setErrorMessage(null);
    if (!customerName.trim()) {
      setErrorMessage('Please enter your Full Name.');
      return false;
    }
    const cleanPhone = customerPhone.replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
      setErrorMessage('Please enter a valid 10-digit Indian Mobile Number.');
      return false;
    }
    if (!customerEmail.trim() || !customerEmail.includes('@')) {
      setErrorMessage('Please enter a valid Email Address for bill delivery and tracking notices.');
      return false;
    }
    if (!streetAddress.trim() || streetAddress.trim().length < 5) {
      setErrorMessage('Please enter your complete Street Address, House/Flat number.');
      return false;
    }
    const cleanPin = pincode.replace(/\D/g, '');
    if (cleanPin.length !== 6) {
      setErrorMessage('Please enter a valid 6-digit postal PIN code.');
      return false;
    }
    if (!city.trim()) {
      setErrorMessage('Please enter your City.');
      return false;
    }
    if (!state.trim()) {
      setErrorMessage('Please enter your State.');
      return false;
    }

    if (!billingSameAsShipping) {
      if (!billingName.trim()) {
        setErrorMessage('Please enter the Billing Name.');
        return false;
      }
      if (billingPhone.trim() && billingPhone.replace(/\D/g, '').length !== 10) {
        setErrorMessage('Please enter a valid 10-digit Billing Mobile Number.');
        return false;
      }
      if (!billingStreetAddress.trim() || billingStreetAddress.trim().length < 5) {
        setErrorMessage('Please enter the complete Street Address for your Billing Address.');
        return false;
      }
      const cleanBillPin = billingPincode.replace(/\D/g, '');
      if (cleanBillPin.length !== 6) {
        setErrorMessage('Please enter a valid 6-digit PIN code for your Billing Address.');
        return false;
      }
      if (!billingCity.trim()) {
        setErrorMessage('Please enter the Billing City.');
        return false;
      }
      if (!billingState.trim()) {
        setErrorMessage('Please enter the Billing State.');
        return false;
      }
    }

    return true;
  };

  // Finalize and display Order Confirmation using server-authoritative order object
  const handleOrderCompletion = async (
    serverOrder: any,
    methodLabel: string,
    razorpayInfo?: { orderId?: string; paymentId?: string; signature?: string }
  ) => {
    const effectiveBilling = billingSameAsShipping
      ? {
          name: customerName,
          phone: customerPhone,
          email: customerEmail,
          address: streetAddress,
          city,
          state,
          pincode,
          landmark,
          gstin: '',
        }
      : {
          name: billingName || customerName,
          phone: billingPhone || customerPhone,
          email: billingEmail || customerEmail,
          address: billingStreetAddress,
          city: billingCity || city,
          state: billingState || state,
          pincode: billingPincode || pincode,
          landmark: billingLandmark,
          gstin: billingGstin,
        };

    const now = serverOrder?.createdAt ? new Date(serverOrder.createdAt) : new Date();
    const orderCreatedAt = now.toISOString();
    const placedTimeStr = formatDateTime(now);
    const cancellationCutoffStr = formatDateTime(
      new Date(now.getTime() + ORDER_POLICY_CONFIG.cancellationHours * 60 * 60 * 1000)
    );
    const shipment = serverOrder?.deliveryDetails || {};
    const waybill = shipment.trackingNumber || shipment.waybill || `TN-AWB-${Date.now().toString().slice(-6)}`;
    const srvSubtotal = Number(serverOrder?.subtotal ?? totalPrice);
    const srvTotalDiscount = Number(serverOrder?.discount ?? discountAmount + prepaidDiscount);
    const srvPrepaidDiscount = Number(serverOrder?.prepaidDiscount ?? prepaidDiscount);
    const srvCouponDiscount = Math.max(0, srvTotalDiscount - srvPrepaidDiscount);
    const srvTotal = Number(serverOrder?.total ?? finalTotal);

    const confirmationData: OrderConfirmationData = {
      orderNumber: serverOrder.orderNumber,
      invoiceNumber: serverOrder.invoiceNumber,
      invoiceDate: serverOrder.invoiceDate || now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      createdAt: orderCreatedAt,
      orderPlacedTime: placedTimeStr,
      cancellationDeadline: cancellationCutoffStr,
      isCancelled: false,
      paymentMethod: methodLabel,
      paymentStatus: serverOrder.paymentStatus || (paymentMethod === 'online' ? 'PAID' : 'COD_PENDING_DELIVERY'),
      razorpayPaymentId: razorpayInfo?.paymentId || serverOrder?.razorpayDetails?.paymentId,
      razorpayOrderId: razorpayInfo?.orderId || serverOrder?.razorpayDetails?.orderId,
      delivery: {
        courier: shipment.courier || 'Delhivery One Express',
        trackingNumber: waybill,
        trackingUrl: shipment.trackingUrl || `https://www.delhivery.com/track/package/${waybill}`,
        status: shipment.status || 'Confirmed & Scheduled for Delhivery Dispatch',
        pickupLocation: shipment.pickupLocation || 'Delhi Titan Fulfillment Center',
        expectedDelivery: shipment.expectedDelivery || pincodeServiceability?.estimatedDeliveryDays || '2–4 Business Days',
        delhiverySynced: Boolean(shipment.delhiverySynced),
        delhiveryError: shipment.delhiveryError,
      },
      summary: {
        subtotal: srvSubtotal,
        discount: srvCouponDiscount,
        prepaidDiscount: srvPrepaidDiscount,
        couponCode: serverOrder.couponCode || appliedCoupon || undefined,
        shipping: shippingFee,
        total: srvTotal,
      },
      customer: {
        name: serverOrder.customerName || customerName,
        phone: serverOrder.customerPhone || customerPhone,
        email: serverOrder.customerEmail || customerEmail,
        shippingAddress: {
          address: streetAddress,
          city,
          state,
          pincode,
          landmark,
        },
        billingAddress: effectiveBilling,
        billingSameAsShipping,
        billingName: effectiveBilling.name,
        billingPhone: effectiveBilling.phone,
        billingEmail: effectiveBilling.email,
        billingGstin: effectiveBilling.gstin,
      },
      items: Array.isArray(serverOrder?.items) && serverOrder.items.length > 0
        ? serverOrder.items
        : items.map((i) => ({
            productId: i.product.id,
            productName: i.product.name,
            packName: i.selectedPack?.name || i.product.size,
            quantity: i.quantity,
            price: i.selectedPack ? i.selectedPack.price : i.product.price,
            image: i.selectedPack?.image || i.product.images[0],
          })),
    };

    await recordOrder(serverOrder);

    setConfirmedOrder(confirmationData);
    try {
      sessionStorage.setItem('titan_last_confirmed_order', JSON.stringify(confirmationData));
    } catch {}

    try {
      trackPurchase({
        orderNumber: confirmationData.orderNumber,
        total: srvTotal,
        items: confirmationData.items.map((it) => ({
          id: it.productId,
          name: it.productName,
          quantity: it.quantity,
          price: it.price,
        })),
      });
    } catch {}

    clearCart();
    updateCouponDraft(null);

    try {
      confetti({
        particleCount: 120,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#B89A63', '#254735', '#A8B59A', '#F7F5EF'],
      });
    } catch {}

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // STEP 2 & 3: Handle Online Razorpay Standard Web Checkout
  const handleRazorpayPayment = async () => {
    if (!validateForm()) return;
    setIsProcessing(true);
    setErrorMessage(null);

    const idempotencyKey = `rzp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const orderItemsPayload = items.map((i) => ({
      productId: i.product.id,
      packId: i.selectedPack?.id,
      packName: i.selectedPack?.name || i.product.size,
      quantity: i.quantity,
      isNewYearSale: Boolean(i.isNewYearSale || i.selectedPack?.isNewYearSale),
    }));

    try {
      let razorpayKeyId = activeRazorpayKeyId || (import.meta as any).env?.VITE_RAZORPAY_KEY_ID || '';

      // Pass amount in Rupees + items so server computes authoritative price in MariaDB
      const createRes = await fetch('/api/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: finalTotal,
          currency: 'INR',
          receipt: `rcpt_${Date.now().toString().slice(-8)}`,
          items: orderItemsPayload,
          couponCode: effectiveAppliedCoupon || undefined,
          customerPhone: customerPhone.trim(),
          customerEmail: customerEmail.trim(),
          notes: {
            customerName: customerName.trim(),
            customerPhone: customerPhone.trim(),
            customerEmail: customerEmail.trim(),
          },
        }),
      });

      const orderData = await createRes.json().catch(() => ({}));

      if (!createRes.ok || !orderData?.order_id) {
        const errMsg =
          orderData?.error || 'Unable to create payment order. Please verify your connection or select Cash on Delivery.';
        if (/coupon|first orders only|minimum order|expired|usage limit|inactive/i.test(errMsg)) {
          setAppliedCoupon(null);
          setDiscountAmount(0);
          updateCouponDraft(null);
          setCouponMessage({ type: 'error', text: errMsg });
        }
        setIsProcessing(false);
        setErrorMessage(errMsg);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const razorpayOrderId = orderData.order_id;
      const authoritativePaise = orderData.order?.amount || Math.max(100, Math.round((orderData.computedTotal || finalTotal) * 100));
      if (orderData?.key_id) {
        razorpayKeyId = orderData.key_id.trim();
      }

      if (typeof (window as any).Razorpay === 'undefined') {
        try {
          await new Promise<void>((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://checkout.razorpay.com/v1/checkout.js';
            script.async = true;
            script.onload = () => resolve();
            script.onerror = () =>
              reject(new Error('Payment gateway script could not be loaded. Please disable ad-blockers or choose Cash on Delivery (COD).'));
            document.body.appendChild(script);

            setTimeout(() => {
              if (typeof (window as any).Razorpay !== 'undefined') resolve();
              else reject(new Error('Payment script load timed out. Please choose Cash on Delivery (COD) or try again.'));
            }, 5000);
          });
        } catch (scriptErr: any) {
          setIsProcessing(false);
          setErrorMessage(scriptErr?.message || 'Unable to load payment gateway script.');
          return;
        }
      }

      const cleanPhoneDigits = customerPhone.replace(/\D/g, '').slice(-10);

      const options: any = {
        key: razorpayKeyId,
        amount: authoritativePaise,
        currency: 'INR',
        name: 'Titan Shilajit',
        description: 'Pure Himalayan Shilajit Order',
        order_id: razorpayOrderId,
        handler: async (response: {
          razorpay_payment_id: string;
          razorpay_order_id: string;
          razorpay_signature: string;
        }) => {
          setIsProcessing(true);
          try {
            const verifyRes = await fetch('/api/verify-payment', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });

            const verifyJson = await verifyRes.json().catch(() => ({}));
            if (!verifyRes.ok || !verifyJson?.success) {
              throw new Error(
                verifyJson?.error || 'Payment signature verification failed. The transaction could not be verified.'
              );
            }

            const effectiveBilling = billingSameAsShipping
              ? {
                  name: customerName.trim(),
                  phone: customerPhone.trim(),
                  email: customerEmail.trim(),
                  address: streetAddress.trim(),
                  landmark: landmark.trim(),
                  city: city.trim(),
                  state: state.trim(),
                  pincode: pincode.trim(),
                  gstin: '',
                }
              : {
                  name: (billingName || customerName).trim(),
                  phone: (billingPhone || customerPhone).trim(),
                  email: (billingEmail || customerEmail).trim(),
                  address: billingStreetAddress.trim(),
                  landmark: billingLandmark.trim(),
                  city: (billingCity || city).trim(),
                  state: (billingState || state).trim(),
                  pincode: (billingPincode || pincode).trim(),
                  gstin: billingGstin.trim(),
                };

            const confirmRes = await fetch('/api/orders/confirm', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                idempotencyKey,
                customerName: customerName.trim(),
                customerPhone: customerPhone.trim(),
                customerEmail: customerEmail.trim(),
                shippingAddressDetails: {
                  address: streetAddress.trim(),
                  landmark: landmark.trim(),
                  city: city.trim(),
                  state: state.trim(),
                  pincode: pincode.trim(),
                },
                billingAddressDetails: effectiveBilling,
                billingSameAsShipping,
                billingName: effectiveBilling.name,
                billingPhone: effectiveBilling.phone,
                billingEmail: effectiveBilling.email,
                billingGstin: effectiveBilling.gstin,
                items: orderItemsPayload,
                couponCode: effectiveAppliedCoupon || undefined,
                paymentMethod: 'online',
                razorpayDetails: {
                  orderId: response.razorpay_order_id,
                  paymentId: response.razorpay_payment_id,
                  signature: response.razorpay_signature,
                },
              }),
            });

            const confirmJson = await confirmRes.json().catch(() => ({}));
            if (!confirmRes.ok || !confirmJson?.success || !confirmJson?.order) {
              throw new Error(confirmJson?.error || 'Payment captured, but server order creation failed. Contact support.');
            }

            await handleOrderCompletion(
              confirmJson.order,
              'Prepaid Online (UPI / Card / Netbanking)',
              {
                orderId: response.razorpay_order_id,
                paymentId: response.razorpay_payment_id,
                signature: response.razorpay_signature,
              }
            );
          } catch (verifyErr: any) {
            console.error('Payment verification notice:', verifyErr);
            setErrorMessage(verifyErr?.message || 'Payment verification failed.');
          } finally {
            setIsProcessing(false);
          }
        },
        prefill: {
          name: customerName.trim(),
          email: customerEmail.trim(),
          contact: cleanPhoneDigits.length === 10 ? cleanPhoneDigits : customerPhone.trim(),
        },
        notes: {
          shippingPincode: pincode,
        },
        theme: {
          color: '#254735',
        },
        modal: {
          ondismiss: () => {
            setIsProcessing(false);
          },
        },
      };

      const rzpInstance = new (window as any).Razorpay(options);

      rzpInstance.on('payment.failed', (failResponse: any) => {
        setIsProcessing(false);
        const reason = failResponse?.error?.description || 'Payment was declined or cancelled.';
        setErrorMessage(`Payment Error: ${reason}. You can choose Cash on Delivery (COD) below.`);
      });

      rzpInstance.open();
    } catch (err: any) {
      console.error('Online payment initialization error:', err);
      setErrorMessage(err?.message || 'Unable to open online payment gateway. Please try again or choose Cash on Delivery.');
      setIsProcessing(false);
    }
  };

  // Handle Cash on Delivery (COD) Checkout
  const handleCodOrder = async () => {
    if (!validateForm()) return;
    setIsProcessing(true);
    setErrorMessage(null);

    const idempotencyKey = `cod-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const effectiveBilling = billingSameAsShipping
      ? {
          name: customerName.trim(),
          phone: customerPhone.trim(),
          email: customerEmail.trim(),
          address: streetAddress.trim(),
          landmark: landmark.trim(),
          city: city.trim(),
          state: state.trim(),
          pincode: pincode.trim(),
          gstin: '',
        }
      : {
          name: (billingName || customerName).trim(),
          phone: (billingPhone || customerPhone).trim(),
          email: (billingEmail || customerEmail).trim(),
          address: billingStreetAddress.trim(),
          landmark: billingLandmark.trim(),
          city: (billingCity || city).trim(),
          state: (billingState || state).trim(),
          pincode: (billingPincode || pincode).trim(),
          gstin: billingGstin.trim(),
        };

    try {
      const confirmRes = await fetch('/api/orders/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idempotencyKey,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerEmail: customerEmail.trim(),
          shippingAddressDetails: {
            address: streetAddress.trim(),
            landmark: landmark.trim(),
            city: city.trim(),
            state: state.trim(),
            pincode: pincode.trim(),
          },
          billingAddressDetails: effectiveBilling,
          billingSameAsShipping,
          billingName: effectiveBilling.name,
          billingPhone: effectiveBilling.phone,
          billingEmail: effectiveBilling.email,
          billingGstin: effectiveBilling.gstin,
          items: items.map((i) => ({
            productId: i.product.id,
            packId: i.selectedPack?.id,
            packName: i.selectedPack?.name || i.product.size,
            quantity: i.quantity,
            isNewYearSale: Boolean(i.isNewYearSale || i.selectedPack?.isNewYearSale),
          })),
          couponCode: effectiveAppliedCoupon || undefined,
          paymentMethod: 'cash_on_delivery',
        }),
      });

      const confirmData = await confirmRes.json().catch(() => ({}));
      if (!confirmRes.ok || !confirmData?.success || !confirmData?.order) {
        const errMsg =
          confirmData?.error || 'Unable to confirm Cash on Delivery order on the store database. Please try again.';
        if (/coupon|first orders only|minimum order|expired|usage limit|inactive/i.test(errMsg)) {
          setAppliedCoupon(null);
          setDiscountAmount(0);
          updateCouponDraft(null);
          setCouponMessage({ type: 'error', text: errMsg });
        }
        setErrorMessage(errMsg);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      await handleOrderCompletion(confirmData.order, 'Cash on Delivery (COD)');
    } catch (err: any) {
      console.error('COD placement error:', err);
      setErrorMessage(err?.message || 'Unable to connect to store server to place your order.');
    } finally {
      setIsProcessing(false);
    }
  };

  // Submit Handler routing between Razorpay and COD
  const handleSubmitCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (paymentMethod === 'online') {
      handleRazorpayPayment();
    } else {
      handleCodOrder();
    }
  };

  const renderReturnModal = () =>
    confirmedOrder ? (
      <ReturnProductModal
        isOpen={isReturnModalOpen}
        onClose={() => setIsReturnModalOpen(false)}
        initialOrderNumber={confirmedOrder.orderNumber}
        initialInvoiceNumber={confirmedOrder.invoiceNumber}
        initialCustomerName={confirmedOrder.customer.name}
        initialCustomerPhone={confirmedOrder.customer.phone}
        initialCustomerEmail={confirmedOrder.customer.email}
        initialProductName={confirmedOrder.items[0]?.productName || 'Titan Pure Himalayan Shilajit Resin'}
        initialRequestType={returnModalRequestType}
        orderCreatedAt={confirmedOrder.createdAt}
        onSuccess={(updatedOrder, completedType) => {
          if (completedType === 'cancellation_6h') {
            const updated: OrderConfirmationData = {
              ...confirmedOrder,
              isCancelled: true,
              cancellationReason:
                typeof updatedOrder?.cancellationReason === 'string'
                  ? updatedOrder.cancellationReason
                  : confirmedOrder.cancellationReason,
              cancelledAt:
                typeof updatedOrder?.cancelledAt === 'string'
                  ? updatedOrder.cancelledAt
                  : new Date().toISOString(),
            };
            setConfirmedOrder(updated);
            try {
              sessionStorage.setItem('titan_last_confirmed_order', JSON.stringify(updated));
            } catch {}
          }
        }}
      />
    ) : null;

  // =========================================================================
  // VIEW: CONFIRMED ORDER & BILL / TAX INVOICE SCREEN
  // =========================================================================
  if (confirmedOrder && items.length === 0) {
    const isCod = confirmedOrder.paymentMethod.includes('Cash on Delivery') || confirmedOrder.paymentStatus === 'COD_PENDING_DELIVERY';

    return (
      <div className="min-h-screen bg-[#F7F5EF] py-8 sm:py-12 px-4 sm:px-6 max-w-5xl mx-auto animate-in fade-in duration-300">
        {/* Printable Invoice & Order Confirmation Container */}
        <div className="space-y-6">
          {/* Top Status Header */}
          <div className="bg-white rounded-2xl border border-[#E8E6DE] p-6 sm:p-8 shadow-sm">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-[#E8E6DE] pb-6">
              <div className="flex items-center gap-3.5">
                <div
                  className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${
                    confirmedOrder.isCancelled
                      ? 'bg-red-100 text-red-700'
                      : 'bg-[#254735] text-[#B89A63]'
                  }`}
                >
                  {confirmedOrder.isCancelled ? (
                    <AlertCircle className="w-6 h-6" />
                  ) : (
                    <CheckCircle2 className="w-6 h-6" />
                  )}
                </div>
                <div>
                  <span
                    className={`text-[10px] font-semibold uppercase tracking-widest px-2.5 py-0.5 rounded-md ${
                      confirmedOrder.isCancelled
                        ? 'text-red-800 bg-red-100'
                        : 'text-[#254735] bg-[#254735]/10'
                    }`}
                  >
                    {confirmedOrder.isCancelled
                      ? isCod
                        ? 'Order Cancelled • No Payment Due'
                        : 'Order Cancelled • Refund Initiated'
                      : isCod
                      ? 'Order Placed • Cash on Delivery'
                      : 'Order Confirmed • Payment Verified'}
                  </span>
                  <h1 className="font-serif text-2xl sm:text-3xl font-normal text-[#292D29] mt-1">
                    {confirmedOrder.isCancelled
                      ? `Order #${confirmedOrder.orderNumber} Cancelled`
                      : `Thank You, ${confirmedOrder.customer.name}!`}
                  </h1>
                  <p className="text-xs text-[#747970]">
                    {confirmedOrder.isCancelled ? (
                      <>
                        Order <strong className="text-[#292D29]">#{confirmedOrder.orderNumber}</strong> has been cancelled and will not be dispatched.
                        {!isCod && ' Your refund reversal will be processed to your original payment method.'}
                      </>
                    ) : (
                      <>
                        Order <strong className="text-[#292D29]">#{confirmedOrder.orderNumber}</strong> has been registered and dispatched with our delivery partner Delhivery.
                      </>
                    )}
                  </p>
                </div>
              </div>

              {/* Action Buttons: Print Invoice & Place Another Order */}
              <div className="flex items-center gap-2.5 w-full sm:w-auto print:hidden">
                <button
                  onClick={() => printOrderInvoice(confirmedOrder)}
                  className="flex-1 sm:flex-initial px-4 py-2.5 rounded-lg bg-[#292D29] hover:bg-[#254735] text-[#F7F5EF] text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  title="Print Single-Page Official Tax Invoice (1 Copy)"
                >
                  <Printer className="w-4 h-4 text-[#B89A63]" />
                  <span>Print Tax Invoice (1 Page)</span>
                </button>
                <button
                  onClick={() => {
                    sessionStorage.removeItem('titan_last_confirmed_order');
                    setConfirmedOrder(null);
                    navigate('/shop');
                  }}
                  className="flex-1 sm:flex-initial px-4 py-2.5 rounded-lg bg-[#254735] hover:bg-[#1d392a] text-[#F7F5EF] text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4 text-[#B89A63]" />
                  <span>Place Another Order</span>
                </button>
              </div>
            </div>

            {/* Delhivery Express Shipment Card */}
            <div className="mt-6 p-4 sm:p-5 rounded-xl bg-[#F7F5EF] border border-[#E8E6DE] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <Truck className="w-5 h-5 text-[#254735]" />
                  <span className="font-serif font-normal text-lg text-[#292D29]">
                    Delivery Partner: Delhivery One Express
                  </span>
                  {confirmedOrder.delivery.delhiverySynced ? (
                    <span className="px-2.5 py-0.5 rounded-md bg-[#254735] text-[#F7F5EF] text-[10px] font-semibold uppercase tracking-wider flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-[#B89A63]" />
                      Synced to Delhivery Dashboard
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-semibold uppercase tracking-wider">
                      Shipment Queued for Delhivery Dispatch
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#292D29]">
                  <span>
                    Waybill / AWB: <strong className="font-mono text-sm text-[#254735]">{confirmedOrder.delivery.trackingNumber}</strong>
                  </span>
                  <span>•</span>
                  <span>Estimated Delivery: <strong>{confirmedOrder.delivery.expectedDelivery || '2–4 Business Days'}</strong></span>
                  <span>•</span>
                  <span>Origin: <strong>{confirmedOrder.delivery.pickupLocation || 'Delhi Hub'}</strong></span>
                </div>
                <p className="text-[11px] text-[#747970]">
                  Status: <strong className={confirmedOrder.delivery.delhiverySynced ? "text-[#254735]" : "text-amber-800"}>{confirmedOrder.delivery.status}</strong>
                </p>
              </div>

              <div className="w-full md:w-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <a
                  href={confirmedOrder.delivery.trackingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-2.5 rounded-lg bg-[#254735] hover:bg-[#1d392a] text-[#F7F5EF] text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 shadow-xs transition-all"
                >
                  <span>Track on Delhivery</span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#B89A63]" />
                </a>
              </div>
            </div>

            {/* 6-Hour Cancellation & 24-Hour Return Policy Action Slip Card */}
            {(() => {
              const orderTimeInfo = getOrderTimeInfo(
                confirmedOrder.createdAt,
                undefined,
                confirmedOrder.isCancelled ? 'cancelled' : undefined
              );

              return (
                <div className="mt-4 p-4 sm:p-5 rounded-xl bg-white border border-[#E8E6DE] shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-[#254735] text-[#B89A63] flex items-center justify-center shrink-0">
                        <Clock className="w-4 h-4" />
                      </div>
                      <span className="font-serif font-normal text-lg text-[#292D29]">
                        Order Slip Timestamps &amp; Return Protection
                      </span>
                      {confirmedOrder.isCancelled ? (
                        <span className="px-2.5 py-0.5 rounded-md bg-red-100 text-red-900 border border-red-300 text-[10px] font-semibold uppercase tracking-wider flex items-center gap-1">
                          <AlertCircle className="w-3 h-3 text-red-700" />
                          Order Cancelled
                        </span>
                      ) : orderTimeInfo.isWithin6HourCancellation ? (
                        <span className="px-2.5 py-0.5 rounded-md bg-[#254735]/10 text-[#254735] border border-[#254735]/20 text-[10px] font-semibold uppercase tracking-wider flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-[#254735]" />
                          6-Hour Instant Cancellation Window Active
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-semibold uppercase tracking-wider">
                          6h Window Closed • 24h Return on Delivery
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 pt-1.5 text-xs text-[#292D29]">
                      <div className="p-2.5 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE]">
                        <span className="text-[10px] uppercase font-semibold text-[#747970] block">Order Placed Time</span>
                        <strong className="text-[#292D29] text-xs">
                          {confirmedOrder.orderPlacedTime || orderTimeInfo.orderPlacedFormatted}
                        </strong>
                      </div>

                      <div className="p-2.5 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE]">
                        <span className="text-[10px] uppercase font-semibold text-[#747970] block">6-Hour Cancellation Cutoff</span>
                        <strong className="text-[#254735] text-xs">
                          {confirmedOrder.cancellationDeadline || orderTimeInfo.cancellationDeadlineFormatted}
                        </strong>
                      </div>

                      <div className="p-2.5 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE]">
                        <span className="text-[10px] uppercase font-semibold text-[#747970] block">Cancellation Status</span>
                        {confirmedOrder.isCancelled ? (
                          <strong className="text-red-700 text-xs">
                            {isCod ? 'Cancelled (No Payment Due)' : 'Cancelled (Refund Initiated)'}
                          </strong>
                        ) : orderTimeInfo.isWithin6HourCancellation ? (
                          <strong className="text-[#254735] text-xs">
                            {orderTimeInfo.formattedTimeRemaining} remaining to cancel
                          </strong>
                        ) : (
                          <strong className="text-[#747970] text-xs">In Dispatch / Transit (Delhivery)</strong>
                        )}
                      </div>
                    </div>

                    <p className="text-[11px] text-[#747970] leading-relaxed pt-1">
                      <strong>Policy:</strong> Orders can be cancelled within <strong>6 hours of placement</strong>. After delivery, a <strong>24-hour return policy</strong> applies for any transit damage or seal issues.
                    </p>
                  </div>

                  <div className="w-full md:w-auto shrink-0 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 print:hidden">
                    <button
                      type="button"
                      onClick={() => printOrderInvoice(confirmedOrder)}
                      className="px-4 py-2.5 rounded-lg bg-[#292D29] hover:bg-[#254735] text-[#F7F5EF] text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer"
                      title="Download or Print Single-Page Official GST Tax Invoice Bill (1 Copy PDF)"
                    >
                      <Download className="w-3.5 h-3.5 text-[#B89A63]" />
                      <span>Download Bill (PDF - 1 Copy)</span>
                    </button>
                    {!confirmedOrder.isCancelled && (
                      <button
                        type="button"
                        onClick={() => {
                          setReturnModalRequestType(orderTimeInfo.isWithin6HourCancellation ? 'cancellation_6h' : 'return_24h_delivery');
                          setIsReturnModalOpen(true);
                        }}
                        className={`px-4 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer ${
                          orderTimeInfo.isWithin6HourCancellation
                            ? 'bg-red-700 hover:bg-red-800 text-white'
                            : 'bg-[#254735] hover:bg-[#1d392a] text-[#F7F5EF]'
                        }`}
                      >
                        <RotateCcw className="w-3.5 h-3.5 text-[#B89A63]" />
                        <span>
                          {orderTimeInfo.isWithin6HourCancellation
                            ? 'Cancel Order (Within 6h)'
                            : 'Fill Return / Cancellation Form'}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* ========================================================================= */}
          {/* OFFICIAL TAX INVOICE & BILL (Clean, Printable A4 Document) */}
          {/* ========================================================================= */}
          <div
            id="titan-tax-invoice"
            className="bg-white rounded-2xl border border-[#E8E6DE] p-6 sm:p-10 shadow-sm text-[#292D29] space-y-6"
          >
            {/* Friendly Greeting Card on Bill */}
            <div className="bg-[#F7F5EF] border border-[#E8E6DE] rounded-xl p-4 sm:p-5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="text-3xl sm:text-4xl select-none" role="img" aria-label="smiling face">😊</span>
                <div>
                  <h3 className="font-serif font-normal text-lg sm:text-xl text-[#254735]">
                    Thank you for shopping with us! 😊
                  </h3>
                  <p className="text-xs text-[#747970]">
                    We truly appreciate your trust in pure Himalayan wellness. Your parcel is being packed and handed over to Delhivery Express.
                  </p>
                </div>
              </div>
              <div className="hidden sm:block text-right shrink-0">
                <span className="text-[10px] uppercase font-semibold tracking-wider text-[#747970] block">Official Invoice</span>
                <span className="font-mono text-sm font-bold text-[#254735]">{confirmedOrder.invoiceNumber}</span>
              </div>
            </div>

            {/* Invoice Top Header */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-6 border-b-2 border-[#292D29] gap-4">
              <div>
                <span className="font-serif font-normal text-2xl sm:text-3xl tracking-widest text-[#292D29] uppercase">
                  TITAN SHILAJIT
                </span>
                <p className="text-[10px] tracking-widest text-[#747970] uppercase mt-0.5">
                  Pure Power of the Himalayas • Official Tax Invoice
                </p>
                <p className="text-[10px] text-[#747970] mt-1 max-w-sm">
                  Shri Ram Traders, Delhi, India - 110006 • GSTIN: 07AFQFS1878F1ZG
                  <br />
                  Titan Shilajit (SRT Wellbeing) • Batch COA Verified (Herbified Healthcare)
                </p>
              </div>

              <div className="text-left sm:text-right space-y-1">
                <span className="px-2.5 py-1 rounded-md bg-[#254735] text-[#F7F5EF] text-xs font-semibold uppercase tracking-wider inline-block">
                  TAX INVOICE
                </span>
                <div className="text-xs space-y-0.5 pt-1">
                  <div>
                    Invoice No: <strong className="font-mono text-sm text-[#254735]">{confirmedOrder.invoiceNumber}</strong>
                  </div>
                  <div>
                    Invoice Date: <strong className="text-[#292D29]">{confirmedOrder.invoiceDate}</strong>
                  </div>
                  <div>
                    Order ID: <strong className="text-[#292D29]">#{confirmedOrder.orderNumber}</strong>
                  </div>
                  <div>
                    Placed Time: <strong className="text-[#254735]">{confirmedOrder.orderPlacedTime || formatDateTime(confirmedOrder.createdAt)}</strong>
                  </div>
                  <div>
                    6h Cancellation Cutoff: <strong className="text-[#B89A63]">{confirmedOrder.cancellationDeadline || 'Within 6 Hours of Placement'}</strong>
                  </div>
                </div>
              </div>
            </div>


            {/* Billed To & Shipping Details Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-6 border-b border-[#E8E6DE] text-xs">
              {/* Column 1: Billed To */}
              <div className="space-y-1.5 p-4 rounded-xl bg-[#F7F5EF]/60 border border-[#E8E6DE]">
                <div className="flex items-center justify-between border-b border-[#E8E6DE] pb-1.5 mb-1.5">
                  <span className="text-[10px] font-semibold text-[#254735] uppercase tracking-wider block">
                    Billed To (Tax Invoice):
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-[#254735]/10 text-[#254735] text-[9.5px] font-semibold uppercase tracking-wider">
                    {confirmedOrder.customer.billingSameAsShipping !== false ? 'Same as Shipping' : 'Custom Billing'}
                  </span>
                </div>
                <p className="font-semibold text-sm text-[#292D29]">
                  {confirmedOrder.customer.billingName || confirmedOrder.customer.name}
                </p>
                <p className="text-[#747970]">
                  {confirmedOrder.customer.billingAddress?.address || confirmedOrder.customer.shippingAddress.address}
                </p>
                {(confirmedOrder.customer.billingAddress?.landmark || confirmedOrder.customer.shippingAddress.landmark) && (
                  <p className="text-[#747970]">
                    Landmark: {confirmedOrder.customer.billingAddress?.landmark || confirmedOrder.customer.shippingAddress.landmark}
                  </p>
                )}
                <p className="text-[#747970]">
                  {(confirmedOrder.customer.billingAddress?.city || confirmedOrder.customer.shippingAddress.city)}, {(confirmedOrder.customer.billingAddress?.state || confirmedOrder.customer.shippingAddress.state)} — {(confirmedOrder.customer.billingAddress?.pincode || confirmedOrder.customer.shippingAddress.pincode)}
                </p>
                <p className="text-[#292D29] pt-1">
                  Mobile: <strong>{confirmedOrder.customer.billingPhone || confirmedOrder.customer.phone}</strong> | Email: <strong>{confirmedOrder.customer.billingEmail || confirmedOrder.customer.email}</strong>
                </p>
                {confirmedOrder.customer.billingGstin && (
                  <p className="text-[11px] font-mono text-[#254735] pt-0.5">
                    GSTIN: <strong>{confirmedOrder.customer.billingGstin}</strong>
                  </p>
                )}
              </div>

              {/* Column 2: Shipped To */}
              <div className="space-y-1.5 p-4 rounded-xl bg-white border border-[#E8E6DE]">
                <div className="flex items-center justify-between border-b border-[#E8E6DE] pb-1.5 mb-1.5">
                  <span className="text-[10px] font-semibold text-[#747970] uppercase tracking-wider block">
                    Shipped To (Delhivery Dispatch):
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-[#254735]/10 text-[#254735] text-[9.5px] font-semibold uppercase tracking-wider flex items-center gap-1">
                    <Truck className="w-3 h-3 text-[#254735]" />
                    <span>Delhivery Express</span>
                  </span>
                </div>
                <p className="font-semibold text-sm text-[#292D29]">{confirmedOrder.customer.name}</p>
                <p className="text-[#747970]">{confirmedOrder.customer.shippingAddress.address}</p>
                {confirmedOrder.customer.shippingAddress.landmark && (
                  <p className="text-[#747970]">Landmark: {confirmedOrder.customer.shippingAddress.landmark}</p>
                )}
                <p className="text-[#747970]">
                  {confirmedOrder.customer.shippingAddress.city}, {confirmedOrder.customer.shippingAddress.state} — {confirmedOrder.customer.shippingAddress.pincode}
                </p>
                <p className="text-[#292D29] pt-1">
                  Delivery Mobile (SMS/OTP): <strong>{confirmedOrder.customer.phone}</strong>
                </p>
                <p className="text-[11px] text-[#747970] pt-0.5">
                  Assigned Waybill: <strong className="font-mono text-[#254735]">{confirmedOrder.delivery.trackingNumber}</strong>
                </p>
              </div>
            </div>

            {/* Payment & Logistics Summary Bar */}
            <div className="bg-[#F7F5EF] p-4 rounded-xl border border-[#E8E6DE] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="space-y-0.5">
                <span className="text-[10px] font-semibold text-[#747970] uppercase tracking-wider block">Payment Method</span>
                <strong className="text-[#292D29] text-xs sm:text-sm block">{confirmedOrder.paymentMethod}</strong>
                <span className={`inline-block font-semibold px-2 py-0.5 rounded-md text-[9.5px] ${
                  isCod ? 'bg-amber-100 text-amber-900 border border-amber-300' : 'bg-[#254735]/10 text-[#254735] border border-[#254735]/20'
                }`}>
                  {isCod ? 'COD (PAY UPON DELIVERY)' : 'PAID IN FULL (UPI / Card / NetBanking)'}
                </span>
                {confirmedOrder.razorpayPaymentId && (
                  <div className="text-[10px] text-[#747970] pt-1">
                    Payment ID: <strong className="font-mono text-[#254735]">{confirmedOrder.razorpayPaymentId}</strong>
                  </div>
                )}
              </div>
              <div className="space-y-0.5">
                <span className="text-[10px] font-semibold text-[#747970] uppercase tracking-wider block">Logistics Partner</span>
                <strong className="text-[#254735] text-xs sm:text-sm block">{confirmedOrder.delivery.courier}</strong>
                <span className="text-[11px] text-[#747970]">
                  AWB: <strong className="font-mono text-[#292D29]">{confirmedOrder.delivery.trackingNumber}</strong>
                </span>
              </div>
              <div className="space-y-0.5">
                <span className="text-[10px] font-semibold text-[#747970] uppercase tracking-wider block">Fulfillment Hub</span>
                <strong className="text-[#292D29] text-xs sm:text-sm block">{confirmedOrder.delivery.pickupLocation || 'Delhi Central Fulfillment Hub'}</strong>
                <span className="text-[11px] text-[#747970]">
                  ETA: <strong>{confirmedOrder.delivery.expectedDelivery || '2–4 Business Days'}</strong>
                </span>
              </div>
            </div>

            {/* Itemized Table */}
            <div>
              <table className="w-full text-left text-xs border-collapse tabular-nums">
                <thead>
                  <tr className="border-b-2 border-[#292D29] text-[10px] font-semibold uppercase tracking-wider text-[#292D29]">
                    <th className="py-2.5">Item Description</th>
                    <th className="py-2.5 text-center">HSN/SAC</th>
                    <th className="py-2.5 text-center">Qty</th>
                    <th className="py-2.5 text-right">Rate</th>
                    <th className="py-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E6DE]">
                  {confirmedOrder.items.map((it, idx) => (
                    <tr key={idx}>
                      <td className="py-3">
                        <span className="font-semibold text-[#292D29] block">{it.productName}</span>
                        <span className="text-[11px] text-[#747970]">Pack: {it.packName}</span>
                      </td>
                      <td className="py-3 text-center text-[#747970] font-mono text-[11px]">21069099</td>
                      <td className="py-3 text-center font-semibold text-[#292D29]">{it.quantity}</td>
                      <td className="py-3 text-right text-[#747970]">₹{it.price}</td>
                      <td className="py-3 text-right font-semibold text-[#292D29]">₹{it.price * it.quantity}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Invoice Totals & GST Calculations */}
            <div className="border-t-2 border-[#292D29] pt-4 flex flex-col sm:flex-row justify-between gap-6">
              <div className="text-[11px] text-[#747970] space-y-1.5 max-w-sm">
                <p>
                  <strong>Tax Note:</strong> Prices are inclusive of Goods and Services Tax (GST 12% on Ayurvedic Health Supplements, HSN 21069099).
                </p>
                <p>
                  <strong>Cancellation &amp; Return Policy:</strong> Orders can be cancelled within <strong>6 hours of placement</strong> directly from this order slip or through our Return Form. If product is delivered, a strict <strong>24-hour return policy</strong> applies for any transit damage, broken seals, or discrepancy.
                </p>
                <p>
                  <strong>Authenticity Guarantee:</strong> Packed in tamper-proof pharmaceutical glass jars with sealed high-altitude Himalayan origin certificate.
                </p>
              </div>

              <div className="w-full sm:w-64 space-y-1.5 text-xs tabular-nums">
                <div className="flex justify-between text-[#747970]">
                  <span>Subtotal:</span>
                  <span>₹{confirmedOrder.summary.subtotal}</span>
                </div>
                {confirmedOrder.summary.discount > 0 && (
                  <div className="flex justify-between text-[#254735] font-semibold">
                    <span>Coupon Discount ({confirmedOrder.summary.couponCode}):</span>
                    <span>-₹{confirmedOrder.summary.discount}</span>
                  </div>
                )}
                {confirmedOrder.summary.prepaidDiscount && confirmedOrder.summary.prepaidDiscount > 0 ? (
                  <div className="flex justify-between text-[#254735] font-semibold">
                    <span>Prepaid Instant Discount (UPI/Card):</span>
                    <span>-₹{confirmedOrder.summary.prepaidDiscount}</span>
                  </div>
                ) : null}
                <div className="flex justify-between text-[#747970]">
                  <span>Pan-India Delivery (Delhivery One):</span>
                  <span className="text-[#254735] font-semibold uppercase">COMPLIMENTARY</span>
                </div>
                <div className="flex justify-between py-2 border-t-2 border-[#292D29] text-sm font-semibold text-[#292D29]">
                  <span>Grand Total:</span>
                  <span className="font-serif text-xl font-normal text-[#254735]">₹{confirmedOrder.summary.total}</span>
                </div>
              </div>
            </div>

            {/* Invoice Footer Seal */}
            <div className="pt-6 border-t border-[#E8E6DE] flex flex-col sm:flex-row items-center justify-between text-[10px] text-[#747970] gap-4">
              <div>
                <span>Official Computer Generated Tax Invoice • No Physical Signature Required</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#254735]" />
                <span className="font-semibold text-[#254735] uppercase tracking-wider">
                  Titan Shilajit Certified Authentic
                </span>
              </div>
            </div>
          </div>

          {/* Place Another Order Action Card */}
          <div className="bg-white rounded-2xl border border-[#E8E6DE] p-6 sm:p-8 shadow-sm print:hidden">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="space-y-1 text-center md:text-left">
                <span className="text-[10px] font-semibold tracking-widest text-[#254735] uppercase">
                  Ready for your next order?
                </span>
                <h3 className="font-serif text-xl sm:text-2xl font-normal text-[#292D29]">
                  Order Again or Choose Additional Pure Shilajit
                </h3>
                <p className="text-xs text-[#747970] max-w-lg">
                  Need another authentic high-altitude resin jar or artisanal honey sticks? You can immediately start a fresh checkout with complimentary express shipping.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    sessionStorage.removeItem('titan_last_confirmed_order');
                    setConfirmedOrder(null);
                    navigate('/shop');
                  }}
                  className="w-full sm:w-auto px-6 py-3 rounded-lg bg-[#254735] hover:bg-[#1d392a] text-[#F7F5EF] text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4 text-[#B89A63]" />
                  <span>Place Another Order</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    confirmedOrder.items.forEach((it) => {
                      const matchedProd = products.find((p) => p.id === it.productId);
                      if (matchedProd) {
                        const matchedPack = matchedProd.packs?.find((pk) => pk.name === it.packName);
                        addToCart(matchedProd, it.quantity || 1, matchedPack);
                      }
                    });
                    sessionStorage.removeItem('titan_last_confirmed_order');
                    setConfirmedOrder(null);
                  }}
                  className="w-full sm:w-auto px-5 py-3 rounded-lg border border-[#254735] hover:bg-[#254735]/8 text-[#254735] text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4 text-[#254735]" />
                  <span>Order Same Items Again</span>
                </button>
              </div>
            </div>
          </div>
        </div>
        {renderReturnModal()}
      </div>
    );
  }

  // =========================================================================
  // VIEW: EMPTY CART GUARD
  // =========================================================================
  if (items.length === 0) {
    return (
      <div className="min-h-[70vh] bg-[#F7F5EF] flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-md mx-auto">
          <div className="w-16 h-16 rounded-full bg-white border border-[#E8E6DE] flex items-center justify-center text-[#B89A63] mb-4 mx-auto">
            <ShoppingBag className="w-7 h-7" />
          </div>
          <h2 className="font-serif text-3xl font-normal text-[#292D29] mb-2">Your Cart is Empty</h2>
          <p className="text-xs text-[#747970] mb-6 leading-relaxed">
            Please add Titan Pure Himalayan Shilajit resin or artisanal honey sticks to your cart to proceed with billing and checkout.
          </p>
          <Link
            to="/shop"
            className="inline-block px-6 py-3 rounded-lg bg-[#254735] hover:bg-[#1d392a] text-[#F7F5EF] text-xs font-semibold uppercase tracking-widest transition-colors shadow-xs"
          >
            Explore Collection
          </Link>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW: BILLING & CHECKOUT FORM
  // =========================================================================
  return (
    <div className="min-h-screen bg-[#F7F5EF] py-8 sm:py-12 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto">
        {/* Navigation Breadcrumb */}
        <div className="mb-6 flex items-center justify-between flex-wrap gap-3">
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#747970] hover:text-[#254735] transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Back to Collection</span>
          </Link>
          <div className="flex items-center gap-2 text-[11px] text-[#254735] bg-[#254735]/10 px-3 py-1 rounded-md font-semibold">
            <Lock className="w-3.5 h-3.5 text-[#254735]" />
            <span>256-Bit Encrypted Secure Checkout</span>
          </div>
        </div>

        {/* Heading */}
        <div className="mb-8 border-b border-[#E8E6DE] pb-5">
          <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#254735]">
            Billing &amp; Shipping Portal
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[#292D29] mt-1">
            Complete Your Vitality Order
          </h1>
          <p className="text-xs sm:text-sm text-[#747970] mt-1">
            Choose your preferred payment method (UPI, Credit/Debit Cards, Net Banking, or Cash on Delivery) with complimentary Delhivery Express dispatch.
          </p>
        </div>

        {/* Error Notification Banner */}
        {errorMessage && (
          <div className="mb-6 p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs flex items-start gap-3 animate-in fade-in shadow-xs">
            <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="flex-1">
              <strong className="block font-semibold text-amber-900 mb-0.5">Notice:</strong>
              <p className="leading-relaxed">{errorMessage}</p>
              {paymentMethod !== 'cod' && (
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMethod('cod');
                    trackAddPaymentInfo('cod', finalTotal, analyticsItems);
                    setErrorMessage(null);
                  }}
                  className="mt-3 px-3.5 py-2 rounded-lg bg-[#254735] hover:bg-[#1d392a] text-[#F7F5EF] font-semibold text-[11px] uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer transition-colors shadow-xs"
                >
                  <Banknote className="w-3.5 h-3.5 text-[#B89A63]" />
                  <span>Switch to Cash on Delivery (Complimentary Shipping)</span>
                </button>
              )}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmitCheckout} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* ========================================================================= */}
          {/* LEFT COLUMN: CONTACT, SHIPPING ADDRESS & PAYMENT OPTIONS */}
          {/* ========================================================================= */}
          <div className="lg:col-span-7 space-y-6">
            {/* Step 1: Customer Contact & Shipping Address */}
            <div className="bg-white p-6 sm:p-7 rounded-2xl border border-[#E8E6DE] shadow-xs space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2 border-b border-[#E8E6DE] pb-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-full bg-[#254735] text-[#F7F5EF] font-semibold text-xs flex items-center justify-center shrink-0">
                    1
                  </span>
                  <div>
                    <h2 className="font-serif font-normal text-xl text-[#292D29]">
                      Billing &amp; Delivery Information
                    </h2>
                    <p className="text-[11px] text-[#747970]">
                      Enter your exact details. What you fill is sent directly to Delhivery Express as-is for dispatch and continuous GST Tax Invoice.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 text-[11px] text-[#254735] font-semibold">
                  <Truck className="w-3.5 h-3.5" />
                  <span>Delhivery Pan-India Express</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#292D29] mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Vikramaditya Sharma"
                    value={customerName}
                    onChange={(e) => {
                      setCustomerName(e.target.value);
                      updateCustomerDraft({ name: e.target.value });
                    }}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E8E6DE] bg-white text-xs sm:text-sm text-[#292D29] focus:border-[#254735] focus:ring-1 focus:ring-[#254735] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#292D29] mb-1">
                    Mobile Phone (10 digits) *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-xs text-[#747970] font-semibold">
                      +91
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      required
                      maxLength={10}
                      pattern="[0-9]{10}"
                      placeholder="9876543210"
                      value={customerPhone}
                      onChange={(e) => {
                        const sanitized = sanitizeIndianMobile(e.target.value);
                        setCustomerPhone(sanitized);
                        updateCustomerDraft({ phone: sanitized });
                      }}
                      className="w-full pl-11 pr-3.5 py-2.5 rounded-lg border border-[#E8E6DE] bg-white text-xs sm:text-sm text-[#292D29] focus:border-[#254735] focus:ring-1 focus:ring-[#254735] outline-none font-medium tabular-nums"
                    />
                  </div>
                  <span className="text-[10px] text-[#747970] mt-0.5 block">
                    Used for Delhivery delivery SMS &amp; OTP updates ({customerPhone.length}/10 digits)
                  </span>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#292D29] mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="vikram@example.com"
                    value={customerEmail}
                    onChange={(e) => {
                      setCustomerEmail(e.target.value);
                      updateCustomerDraft({ email: e.target.value });
                    }}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E8E6DE] bg-white text-xs sm:text-sm text-[#292D29] focus:border-[#254735] focus:ring-1 focus:ring-[#254735] outline-none"
                  />
                  <span className="text-[10px] text-[#747970] mt-0.5 block">
                    Tax invoice and tracking receipt are emailed here
                  </span>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#292D29] mb-1">
                    Complete Street Address (Flat / House No / Building) *
                  </label>
                  <textarea
                    rows={2}
                    required
                    placeholder="e.g. Flat 402, Himalayan Heights, Sector 14"
                    value={streetAddress}
                    onChange={(e) => setStreetAddress(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E8E6DE] bg-white text-xs sm:text-sm text-[#292D29] focus:border-[#254735] focus:ring-1 focus:ring-[#254735] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#292D29] mb-1">
                    Landmark (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Near City Center Metro"
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E8E6DE] bg-white text-xs sm:text-sm text-[#292D29] focus:border-[#254735] focus:ring-1 focus:ring-[#254735] outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#292D29]">
                      PIN Code (6 Digits) *
                    </label>
                    <span className="text-[10px] font-mono text-[#254735] font-semibold flex items-center gap-1">
                      <Truck className="w-3 h-3 text-[#254735]" />
                      Delhivery Express
                    </span>
                  </div>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    placeholder="6-digit PIN code (e.g. 400001, 560001, 110001)"
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E8E6DE] bg-white text-xs sm:text-sm text-[#292D29] focus:border-[#254735] focus:ring-1 focus:ring-[#254735] outline-none font-semibold tabular-nums"
                  />
                  {pincodeServiceability && (
                    <div className="mt-1.5 text-[11px] leading-tight">
                      {pincodeServiceability.loading ? (
                        <span className="text-[#747970] flex items-center gap-1.5">
                          <RefreshCw className="w-3 h-3 text-[#254735] animate-spin" />
                          Checking Delhivery B2C serviceability...
                        </span>
                      ) : pincodeServiceability.serviceable ? (
                        <div className="p-2.5 rounded-lg bg-[#254735]/8 border border-[#254735]/20 text-[#254735] space-y-0.5 animate-in fade-in">
                          <div className="font-semibold flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#254735] shrink-0" />
                            <span>
                              Delhivery Serviceable: {pincodeServiceability.city}, {pincodeServiceability.state}
                            </span>
                          </div>
                          <div className="text-[10px] text-[#747970] flex items-center gap-2 flex-wrap">
                            <span>ETA: {pincodeServiceability.estimatedDeliveryDays}</span>
                            <span>•</span>
                            <span className={pincodeServiceability.codAvailable ? 'text-[#254735] font-semibold' : 'text-amber-700 font-semibold'}>
                              {pincodeServiceability.codAvailable ? 'COD & Prepaid Available' : 'Prepaid Only'}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[10px]">
                          Connecting with regional delivery partner for this postal code.
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#292D29] mb-1">
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Mumbai, Bengaluru, Jaipur, Lucknow"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E8E6DE] bg-white text-xs sm:text-sm text-[#292D29] focus:border-[#254735] focus:ring-1 focus:ring-[#254735] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#292D29] mb-1">
                    State *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Maharashtra, Karnataka, Rajasthan, Uttar Pradesh"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E8E6DE] bg-white text-xs sm:text-sm text-[#292D29] focus:border-[#254735] focus:ring-1 focus:ring-[#254735] outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Step 1.2: Billing Address & Tax Invoice Details */}
            <div className="bg-white p-6 sm:p-7 rounded-2xl border border-[#E8E6DE] shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-[#E8E6DE] pb-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-full bg-[#254735] text-[#B89A63] font-semibold text-xs flex items-center justify-center shrink-0">
                    <FileText className="w-3.5 h-3.5" />
                  </span>
                  <div>
                    <h2 className="font-serif font-normal text-xl text-[#292D29]">
                      Billing Address &amp; Tax Invoice Particulars
                    </h2>
                    <p className="text-[11px] text-[#747970]">
                      Official GST tax invoice will be generated and emailed with these details.
                    </p>
                  </div>
                </div>
              </div>

              {/* Checkbox: Same as shipping address */}
              <label className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F7F5EF] border border-[#E8E6DE] cursor-pointer hover:border-[#254735] transition-all">
                <input
                  type="checkbox"
                  checked={billingSameAsShipping}
                  onChange={(e) => setBillingSameAsShipping(e.target.checked)}
                  className="mt-0.5 rounded text-[#254735] focus:ring-[#254735] w-4 h-4 accent-[#254735]"
                />
                <div className="flex-1">
                  <span className="font-semibold text-xs text-[#292D29] block">
                    Billing address is the same as shipping &amp; delivery address
                  </span>
                  <span className="text-[11px] text-[#747970] block mt-0.5">
                    Your Tax Invoice and Delhivery shipping consignment will use identical customer and address details.
                  </span>
                </div>
              </label>

              {/* Live Preview when Same as Shipping */}
              {billingSameAsShipping ? (
                <div className="p-3.5 rounded-xl bg-[#254735]/5 border border-[#254735]/15 text-xs space-y-1">
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#254735]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#254735]" />
                    <span>Active Billing &amp; Invoice Profile (Mirrored from Delivery Address)</span>
                  </div>
                  <p className="font-semibold text-[#292D29]">
                    {customerName || 'Customer Name'} • +91 {customerPhone || 'Phone'}
                  </p>
                  <p className="text-[#747970]">
                    {streetAddress ? `${streetAddress}${landmark ? `, Near ${landmark}` : ''}, ${city}, ${state} - ${pincode}` : 'Complete your shipping address above to preview your tax invoice address.'}
                  </p>
                  {customerEmail && (
                    <p className="text-[11px] text-[#747970]">
                      Invoice Dispatch Email: <strong className="text-[#292D29]">{customerEmail}</strong>
                    </p>
                  )}
                </div>
              ) : (
                /* Distinct Billing Address Form */
                <div className="space-y-4 pt-2 border-t border-[#E8E6DE] animate-in fade-in duration-200">
                  <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                    <strong>Custom Billing Enabled:</strong> Your physical parcel will be dispatched to the delivery address via Delhivery One, while your official Tax Invoice will be issued to this billing profile.
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#292D29] mb-1">
                        Billing Name / Company Name *
                      </label>
                      <input
                        type="text"
                        required={!billingSameAsShipping}
                        placeholder="e.g. Vikramaditya Sharma or Titan Enterprises Ltd."
                        value={billingName}
                        onChange={(e) => setBillingName(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#E8E6DE] bg-white text-xs sm:text-sm text-[#292D29] focus:border-[#254735] focus:ring-1 focus:ring-[#254735] outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#292D29] mb-1">
                        Billing Mobile Number
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-2.5 text-xs text-[#747970] font-semibold">
                          +91
                        </span>
                        <input
                          type="tel"
                          inputMode="numeric"
                          maxLength={10}
                          pattern="[0-9]{10}"
                          placeholder={customerPhone || '9876543210'}
                          value={billingPhone}
                          onChange={(e) => setBillingPhone(sanitizeIndianMobile(e.target.value))}
                          className="w-full pl-11 pr-3.5 py-2.5 rounded-lg border border-[#E8E6DE] bg-white text-xs sm:text-sm text-[#292D29] focus:border-[#254735] focus:ring-1 focus:ring-[#254735] outline-none font-medium tabular-nums"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#292D29] mb-1">
                        Billing Email
                      </label>
                      <input
                        type="email"
                        placeholder={customerEmail || 'billing@example.com'}
                        value={billingEmail}
                        onChange={(e) => setBillingEmail(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#E8E6DE] bg-white text-xs sm:text-sm text-[#292D29] focus:border-[#254735] focus:ring-1 focus:ring-[#254735] outline-none"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#292D29] mb-1">
                        Complete Billing Address (Street / Office / Building) *
                      </label>
                      <textarea
                        rows={2}
                        required={!billingSameAsShipping}
                        placeholder="e.g. Office 501, Corporate Tower, MG Road"
                        value={billingStreetAddress}
                        onChange={(e) => setBillingStreetAddress(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#E8E6DE] bg-white text-xs sm:text-sm text-[#292D29] focus:border-[#254735] focus:ring-1 focus:ring-[#254735] outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#292D29] mb-1">
                        Landmark (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Near Metro Gate 2"
                        value={billingLandmark}
                        onChange={(e) => setBillingLandmark(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#E8E6DE] bg-white text-xs sm:text-sm text-[#292D29] focus:border-[#254735] focus:ring-1 focus:ring-[#254735] outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#292D29] mb-1">
                        PIN Code (6 digits) *
                      </label>
                      <input
                        type="text"
                        required={!billingSameAsShipping}
                        maxLength={6}
                        placeholder="110001"
                        value={billingPincode}
                        onChange={(e) => setBillingPincode(e.target.value.replace(/\D/g, ''))}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#E8E6DE] bg-white text-xs sm:text-sm text-[#292D29] focus:border-[#254735] focus:ring-1 focus:ring-[#254735] outline-none font-semibold tabular-nums"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#292D29] mb-1">
                        City *
                      </label>
                      <input
                        type="text"
                        required={!billingSameAsShipping}
                        placeholder="City"
                        value={billingCity}
                        onChange={(e) => setBillingCity(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#E8E6DE] bg-white text-xs sm:text-sm text-[#292D29] focus:border-[#254735] focus:ring-1 focus:ring-[#254735] outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#292D29] mb-1">
                        State *
                      </label>
                      <input
                        type="text"
                        required={!billingSameAsShipping}
                        placeholder="State"
                        value={billingState}
                        onChange={(e) => setBillingState(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#E8E6DE] bg-white text-xs sm:text-sm text-[#292D29] focus:border-[#254735] focus:ring-1 focus:ring-[#254735] outline-none"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#292D29] mb-1">
                        GSTIN Number (Optional - for Business Tax Input Credit)
                      </label>
                      <input
                        type="text"
                        maxLength={15}
                        placeholder="e.g. 07AAAAA0000A1Z5"
                        value={billingGstin}
                        onChange={(e) => setBillingGstin(e.target.value.toUpperCase().trim())}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#E8E6DE] bg-white text-xs sm:text-sm text-[#292D29] focus:border-[#254735] focus:ring-1 focus:ring-[#254735] outline-none font-mono uppercase"
                      />
                      <span className="text-[10px] text-[#747970] mt-0.5 block">
                        If you have a GST registration number, enter it here to claim B2B input tax credit.
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Step 2: Payment Gateway Selection */}
            <div className="bg-white p-6 sm:p-7 rounded-2xl border border-[#E8E6DE] shadow-xs space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2 border-b border-[#E8E6DE] pb-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-full bg-[#254735] text-[#F7F5EF] font-semibold text-xs flex items-center justify-center shrink-0">
                    2
                  </span>
                  <h2 className="font-serif font-normal text-xl text-[#292D29]">
                    Payment Gateway &amp; Mode
                  </h2>
                </div>
                <div className="flex items-center gap-1 text-[11px] text-[#B89A63] font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#B89A63]" />
                  <span>(UPI / Card / NetBanking) Secured Gateway</span>
                </div>
              </div>

              <div className="space-y-3">
                {/* Option 1: (UPI / Card / NetBanking) Online Payment */}
                <label
                  className={`block p-4 sm:p-5 rounded-xl border-2 transition-all cursor-pointer ${
                    paymentMethod === 'online'
                      ? 'border-[#254735] bg-[#254735]/4'
                      : 'border-[#E8E6DE] hover:border-[#A8B59A] bg-white'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="payment_option"
                      checked={paymentMethod === 'online'}
                      onChange={() => {
                        setPaymentMethod('online');
                        trackAddPaymentInfo('online_razorpay', finalTotal, analyticsItems);
                      }}
                      className="mt-1 text-[#254735] focus:ring-[#254735] accent-[#254735]"
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <span className="font-serif font-normal text-lg text-[#292D29]">
                          (UPI / Card / NetBanking) — Instant Online Payment
                        </span>
                        <span className="px-2.5 py-0.5 rounded-md bg-[#254735] text-[#B89A63] text-[10px] font-semibold uppercase tracking-wider">
                          Most Popular • Secure
                        </span>
                      </div>
                      <p className="text-xs text-[#747970] mt-1 leading-relaxed">
                        Pay securely with UPI (Google Pay, PhonePe, Paytm, CRED), Credit/Debit Cards (Visa, Mastercard, RuPay, Amex), or Net Banking across 50+ banks.
                      </p>

                      {storeOffers?.prepaidDiscountEnabled !== false &&
                        Number(storeOffers?.prepaidDiscountAmount ?? 50) > 0 &&
                        (!hasNewYearSaleItems ? (
                          <div className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#254735]/10 text-[#254735] border border-[#254735]/20 text-[10.5px] font-semibold uppercase tracking-wide">
                            <span>⚡</span>
                            <span>Extra ₹{Number(storeOffers?.prepaidDiscountAmount ?? 50)} OFF Automatically Deducted on Prepaid!</span>
                          </div>
                        ) : (
                          <div className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#9B1C2E]/8 text-[#9B1C2E] border border-[#9B1C2E]/25 text-[10.5px] font-semibold leading-snug">
                            <span>Prepaid ₹{Number(storeOffers?.prepaidDiscountAmount ?? 50)} OFF &amp; coupon discounts do not apply on New Year &amp; Christmas Sale items.</span>
                          </div>
                        ))}

                      {/* Payment Badges Strip */}
                      <div className="flex flex-wrap items-center gap-2 mt-3 pt-2.5 border-t border-[#E8E6DE] text-[10px] font-semibold text-[#292D29]">
                        <span className="px-2.5 py-1 rounded-md bg-[#F7F5EF] border border-[#E8E6DE] flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-[#B89A63]" />
                          UPI / QR
                        </span>
                        <span className="px-2.5 py-1 rounded-md bg-[#F7F5EF] border border-[#E8E6DE] flex items-center gap-1">
                          <CreditCard className="w-3 h-3 text-[#254735]" />
                          Credit &amp; Debit Cards
                        </span>
                        <span className="px-2.5 py-1 rounded-md bg-[#F7F5EF] border border-[#E8E6DE]">
                          Net Banking
                        </span>
                        <span className="px-2.5 py-1 rounded-md bg-[#F7F5EF] border border-[#E8E6DE]">
                          Wallets
                        </span>
                      </div>
                    </div>
                  </div>
                </label>

                {/* Option 2: Cash on Delivery */}
                <label
                  className={`block p-4 sm:p-5 rounded-xl border-2 transition-all cursor-pointer ${
                    paymentMethod === 'cod'
                      ? 'border-[#254735] bg-[#254735]/4'
                      : 'border-[#E8E6DE] hover:border-[#A8B59A] bg-white'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="payment_option"
                      checked={paymentMethod === 'cod'}
                      onChange={() => {
                        setPaymentMethod('cod');
                        trackAddPaymentInfo('cod', finalTotal, analyticsItems);
                      }}
                      className="mt-1 text-[#254735] focus:ring-[#254735] accent-[#254735]"
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <span className="font-serif font-normal text-lg text-[#292D29]">
                          Cash on Delivery (COD)
                        </span>
                        <span className="px-2.5 py-0.5 rounded-md bg-[#F7F5EF] border border-[#E8E6DE] text-[#292D29] text-[10px] font-semibold uppercase tracking-wider">
                          Pay at Doorstep
                        </span>
                      </div>
                      <p className="text-xs text-[#747970] mt-1 leading-relaxed">
                        Pay in cash or scan the delivery executive's UPI QR code when your package arrives at your doorstep via Delhivery One.
                      </p>
                      <div className="flex items-center gap-1.5 mt-2.5 text-[11px] text-[#254735] font-semibold">
                        <Banknote className="w-4 h-4" />
                        <span>Zero upfront charge • Automatic Delhivery tracking code generation</span>
                      </div>
                    </div>
                  </div>
                </label>
              </div>

              {/* Security Banner */}
              <div className="p-3 rounded-xl bg-[#F7F5EF] border border-[#E8E6DE] flex items-center gap-2.5 text-xs text-[#747970]">
                <ShieldCheck className="w-4 h-4 text-[#254735] shrink-0" />
                <span>
                  All transactions are encrypted with 256-bit SSL. Titan Shilajit never stores payment card numbers.
                </span>
              </div>
            </div>

            {/* Mobile / Direct Submit Button */}
            <div className="pt-2 space-y-2.5">
              {errorMessage && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}
              <button
                type="submit"
                disabled={isProcessing}
                className="w-full py-4 rounded-xl bg-[#254735] hover:bg-[#1d392a] text-[#F7F5EF] text-sm font-semibold uppercase tracking-widest flex items-center justify-center gap-3 shadow-sm transition-all cursor-pointer disabled:opacity-50 min-h-[54px] tabular-nums"
              >
                {isProcessing ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-[#B89A63]" />
                    <span>Processing Secure Order...</span>
                  </>
                ) : paymentMethod === 'online' ? (
                  <>
                    <Lock className="w-4 h-4 text-[#B89A63]" />
                    <span>PAY ₹{finalTotal} VIA (UPI/CARD/NETBANKIN)</span>
                    <ArrowRight className="w-4 h-4 text-[#B89A63]" />
                  </>
                ) : (
                  <>
                    <Package className="w-4 h-4 text-[#B89A63]" />
                    <span>PLACE CASH ON DELIVERY ORDER (₹{finalTotal})</span>
                    <ArrowRight className="w-4 h-4 text-[#B89A63]" />
                  </>
                )}
              </button>
              <p className="text-[11px] text-center text-[#747970] mt-2">
                By completing order, your shipment will be automatically manifested with Delhivery One Logistics.
              </p>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* RIGHT COLUMN: ORDER SUMMARY & COUPONS */}
          {/* ========================================================================= */}
          <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
            <div className="bg-white p-6 rounded-2xl border border-[#E8E6DE] shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-[#E8E6DE] pb-3.5">
                <h3 className="font-serif font-normal text-xl text-[#292D29]">
                  Order Items ({items.length})
                </h3>
                <Link
                  to="/shop"
                  className="text-[11px] font-semibold text-[#254735] hover:underline uppercase"
                >
                  Edit Cart
                </Link>
              </div>

              {/* Items List */}
              <div className="divide-y divide-[#E8E6DE] max-h-72 overflow-y-auto pr-1">
                {items.map((item) => {
                  const displayImage = normalizeImageUrl(
                    item.selectedPack?.image ||
                    item.product.homepageImages?.coverImage ||
                    item.product.image ||
                    item.product.images[0] ||
                    ''
                  );
                  const unitPrice = item.selectedPack ? item.selectedPack.price : item.product.price;
                  const packName = item.selectedPack ? item.selectedPack.name : item.product.size;

                  return (
                    <div key={item.id} className="py-3 flex items-center gap-3">
                      <div className="w-15 h-15 rounded-xl overflow-hidden bg-[#F7F5EF] p-1 shrink-0 border border-[#E8E6DE]">
                        <img
                          src={displayImage}
                          alt={item.product.name}
                          referrerPolicy="no-referrer"
                          onError={(e) => handleImageError(e, getProductFallbackImage(item.product.slug))}
                          className="w-full h-full object-contain rounded-lg"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-serif font-normal text-sm sm:text-base text-[#292D29] truncate">
                          {item.product.name}
                        </h4>
                        <div className="flex items-center gap-2 text-[11px] text-[#747970]">
                          <span>{packName}</span>
                          <span>•</span>
                          <span>Qty: <strong className="text-[#292D29]">{item.quantity}</strong></span>
                        </div>
                        <span className="text-xs font-semibold text-[#292D29] tabular-nums">
                          ₹{unitPrice * item.quantity}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Coupon Code Section */}
              <div className="pt-3.5 border-t border-[#E8E6DE] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#292D29] flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-[#B89A63]" />
                    <span>Have a Coupon?</span>
                  </span>
                  {!effectiveAppliedCoupon && !hasNewYearSaleItems && (
                    <button
                      type="button"
                      onClick={() => {
                        const code = (storeOffers?.firstOrderCouponCode || 'FIRST50').toUpperCase();
                        setCouponCode(code);
                        handleApplyCoupon(code);
                      }}
                      className="text-[11px] text-[#254735] underline font-semibold hover:text-[#B89A63] cursor-pointer"
                    >
                      Use "{(storeOffers?.firstOrderCouponCode || 'FIRST50').toUpperCase()}"
                    </button>
                  )}
                </div>

                {hasNewYearSaleItems ? (
                  <div className="p-2.5 rounded-lg bg-[#9B1C2E]/8 border border-[#9B1C2E]/25 text-[11px] text-[#9B1C2E] leading-snug">
                    <strong>No Coupon or Prepaid Discount Applicable:</strong> New Year &amp; Christmas Sale items are already at special festive pricing. Promotional coupons (including FIRST50) and extra prepaid discounts do not apply.
                  </div>
                ) : effectiveAppliedCoupon ? (
                  <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#254735]/8 border border-[#254735]/20 text-xs text-[#254735]">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#254735]" />
                      <span>
                        Coupon <strong>{effectiveAppliedCoupon}</strong> Applied (-₹{effectiveCouponDiscount})
                      </span>
                    </div>
                    <button
                      type="button"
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
                      placeholder="Enter Coupon (e.g. FIRST50)"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          if (couponCode.trim() && !isVerifyingCoupon) {
                            handleApplyCoupon();
                          }
                        }
                      }}
                      className="flex-1 px-3 py-2 rounded-lg border border-[#E8E6DE] bg-white text-xs text-[#292D29] uppercase font-semibold focus:border-[#254735] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={isVerifyingCoupon || !couponCode.trim()}
                      onClick={() => handleApplyCoupon()}
                      className="px-4 py-2 bg-[#254735] hover:bg-[#1d392a] text-[#F7F5EF] rounded-lg text-xs font-semibold uppercase tracking-wider disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      {isVerifyingCoupon ? 'Checking...' : 'Apply'}
                    </button>
                  </div>
                )}

                {!hasNewYearSaleItems && couponMessage && (
                  <div
                    className={`p-2.5 rounded-lg text-[11px] flex items-start gap-1.5 leading-snug ${
                      couponMessage.type === 'error'
                        ? 'bg-red-50 border border-red-200 text-red-800'
                        : 'bg-[#254735]/8 border border-[#254735]/20 text-[#254735]'
                    }`}
                  >
                    {couponMessage.type === 'error' ? (
                      <AlertCircle className="w-3.5 h-3.5 text-red-600 shrink-0 mt-0.5" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#254735] shrink-0 mt-0.5" />
                    )}
                    <span>{couponMessage.text}</span>
                  </div>
                )}
              </div>

              {/* Price Calculations */}
              <div className="pt-3.5 border-t border-[#E8E6DE] space-y-2 text-xs tabular-nums">
                <div className="flex items-center justify-between text-[#747970]">
                  <span>Items Subtotal</span>
                  <span className="font-medium text-[#292D29]">₹{totalPrice}</span>
                </div>
                {effectiveCouponDiscount > 0 && (
                  <div className="flex items-center justify-between text-[#254735] font-semibold">
                    <span>Coupon Savings ({effectiveAppliedCoupon})</span>
                    <span>-₹{effectiveCouponDiscount}</span>
                  </div>
                )}
                {prepaidDiscount > 0 && (
                  <div className="flex items-center justify-between text-[#254735] font-semibold bg-[#254735]/8 px-2.5 py-2 rounded-lg border border-[#254735]/20">
                    <span className="flex items-center gap-1.5">
                      <span className="text-sm">⚡</span>
                      <span>Extra ₹{prepaidDiscount} OFF (Prepaid Discount)</span>
                    </span>
                    <span>-₹{prepaidDiscount}</span>
                  </div>
                )}
                <div className="flex items-center justify-between text-[#747970]">
                  <span>Delhivery Express Shipping</span>
                  {shippingFee === 0 ? (
                    <span className="text-[#254735] font-semibold uppercase">COMPLIMENTARY</span>
                  ) : (
                    <span className="font-semibold text-[#292D29]">₹{shippingFee}</span>
                  )}
                </div>
                <div className="flex items-center justify-between text-[#747970]">
                  <span>Taxes (GST 12%)</span>
                  <span className="text-xs">Included</span>
                </div>
                <div className="flex items-center justify-between text-base font-semibold text-[#292D29] pt-3 border-t border-[#E8E6DE]">
                  <span>Total Amount Payable</span>
                  <span className="font-serif text-3xl font-normal text-[#254735]">₹{finalTotal}</span>
                </div>
              </div>

              {/* Trust Badges */}
              <div className="pt-4 border-t border-[#E8E6DE] space-y-2 text-[11px] text-[#747970]">
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-[#254735] shrink-0" />
                  <span>Complimentary Pan-India Express Delivery via Delhivery One</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#B89A63] shrink-0" />
                  <span>NABL Lab Batch Certificate &amp; Sealed Box Included</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#254735] shrink-0" />
                  <span>Estimated Dispatch: Within 24 Hours from Delhi Hub</span>
                </div>
              </div>
            </div>

            {/* Concierge Assistance Card */}
            <div className="p-4 rounded-2xl bg-white border border-[#E8E6DE] text-xs space-y-2">
              <span className="font-semibold text-[#292D29] uppercase tracking-wider text-[10px] block">
                Need Help with your Order?
              </span>
              <p className="text-[#747970] text-[11px] leading-relaxed">
                Our Delhi concierge team is available to assist with custom pack selections, corporate orders, and wellness guidance.
              </p>
              <a
                href={contact.ctaWhatsappLink || `https://wa.me/${activeWhatsAppRaw}?text=${encodeURIComponent(
                  `Hello Titan Shilajit Concierge, I have a question regarding my checkout order of ₹${finalTotal}.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] font-semibold text-[#254735] hover:underline inline-flex items-center gap-1.5"
              >
                <span>Chat with Titan Concierge ({activePhoneDisplay})</span>
                <ArrowRight className="w-3 h-3" />
              </a>
            </div>
          </div>
        </form>
      </div>

      {/* Return & Cancellation Modal */}
      {renderReturnModal()}
    </div>
  );
};

