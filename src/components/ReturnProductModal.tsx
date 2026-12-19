import React, { useState, useEffect } from 'react';
import {
  X,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  MessageCircle,
  ShieldCheck,
  FileText,
  User,
  Phone,
  Package,
  Clock,
  Check,
  AlertTriangle,
  ArrowRight,
  HelpCircle,
} from 'lucide-react';
import { BRAND_CONTACT } from '../data/content';
import { getOrderTimeInfo, formatDateTime } from '../utils/orderPolicy';

export interface ReturnProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialOrderNumber?: string;
  initialInvoiceNumber?: string;
  initialCustomerName?: string;
  initialCustomerPhone?: string;
  initialCustomerEmail?: string;
  initialProductName?: string;
  initialRequestType?: 'cancellation_6h' | 'return_24h_delivery';
  orderCreatedAt?: string;
  orderDeliveredAt?: string;
  onSuccess?: (
    updatedOrder?: Record<string, unknown>,
    completedType?: 'cancellation_6h' | 'return_24h_delivery'
  ) => void;
}

export const ReturnProductModal: React.FC<ReturnProductModalProps> = ({
  isOpen,
  onClose,
  initialOrderNumber = '',
  initialInvoiceNumber = '',
  initialCustomerName = '',
  initialCustomerPhone = '',
  initialCustomerEmail = '',
  initialProductName = 'Titan Pure Himalayan Shilajit Resin (10g)',
  initialRequestType = 'cancellation_6h',
  orderCreatedAt,
  orderDeliveredAt,
  onSuccess,
}) => {
  const [requestType, setRequestType] = useState<'cancellation_6h' | 'return_24h_delivery'>(initialRequestType);
  const [invoiceNumber, setInvoiceNumber] = useState(initialInvoiceNumber || initialOrderNumber || '');
  const [orderNumber, setOrderNumber] = useState(initialOrderNumber || '');
  const [customerName, setCustomerName] = useState(initialCustomerName || '');
  const [customerPhone, setCustomerPhone] = useState(() =>
    (initialCustomerPhone || '').replace(/\D/g, '').slice(-10)
  );
  const [customerEmail, setCustomerEmail] = useState(initialCustomerEmail || '');
  const [productName, setProductName] = useState(initialProductName);
  const [reason, setReason] = useState('Ordered by mistake / Change of mind');
  const [details, setDetails] = useState('');
  const [refundUpi, setRefundUpi] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [wasAlreadyCancelled, setWasAlreadyCancelled] = useState(false);
  const [whatsappUrl, setWhatsappUrl] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Sync props when modal opens or initial values change
  useEffect(() => {
    if (isOpen) {
      setRequestType(initialRequestType);
      if (initialInvoiceNumber || initialOrderNumber) {
        setInvoiceNumber(initialInvoiceNumber || initialOrderNumber);
      }
      if (initialOrderNumber) setOrderNumber(initialOrderNumber);
      if (initialCustomerName) setCustomerName(initialCustomerName);
      if (initialCustomerPhone) {
        setCustomerPhone(initialCustomerPhone.replace(/\D/g, '').slice(-10));
      }
      if (initialCustomerEmail) setCustomerEmail(initialCustomerEmail);
      if (initialProductName) setProductName(initialProductName);
      
      // Default reason based on request type
      if (initialRequestType === 'cancellation_6h') {
        setReason('Ordered by mistake / Change of mind');
      } else {
        setReason('Damaged / Broken container in transit');
      }
      setSubmitted(false);
      setWasAlreadyCancelled(false);
      setWhatsappUrl('');
      setErrorMessage(null);
    }
  }, [isOpen, initialInvoiceNumber, initialOrderNumber, initialCustomerName, initialCustomerPhone, initialCustomerEmail, initialProductName, initialRequestType]);

  // Adjust default reason when switching tabs
  const handleTypeChange = (type: 'cancellation_6h' | 'return_24h_delivery') => {
    setRequestType(type);
    setErrorMessage(null);
    if (type === 'cancellation_6h') {
      setReason('Ordered by mistake / Change of mind');
    } else {
      setReason('Damaged / Broken container in transit');
    }
  };

  if (!isOpen) return null;

  // Calculate policy status
  const timeInfo = getOrderTimeInfo(orderCreatedAt, orderDeliveredAt);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanInvoice = invoiceNumber.trim();
    const cleanName = customerName.trim();
    const cleanPhone = customerPhone.replace(/\D/g, '').slice(-10);

    if (!cleanInvoice) {
      setErrorMessage('Please provide your Order ID or Invoice Number.');
      return;
    }
    if (!cleanName) {
      setErrorMessage('Please enter your full customer name.');
      return;
    }
    if (cleanPhone.length < 10) {
      setErrorMessage('Please enter a valid 10-digit mobile number.');
      return;
    }

    const isCancellation = requestType === 'cancellation_6h';
    if (isCancellation && orderCreatedAt && !timeInfo.isWithin6HourCancellation) {
      setErrorMessage(
        'The 6-hour cancellation window has expired. Please use the 24-Hour Return tab after delivery or contact WhatsApp support.'
      );
      return;
    }

    setIsSubmitting(true);

    const combinedReason = details.trim() ? `${reason} — ${details.trim()}` : reason;
    let updatedOrder: Record<string, unknown> | undefined;
    let alreadyCancelledFlag = false;

    try {
      if (isCancellation) {
        const res = await fetch('/api/orders/cancel', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderNumber: orderNumber.trim() || cleanInvoice,
            phone: cleanPhone,
            reason: combinedReason,
            refundUpiOrAccount: refundUpi.trim() || undefined,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.success) {
          setErrorMessage(
            data?.error ||
              'Could not cancel this order. Please verify your Order ID and registered mobile number.'
          );
          setIsSubmitting(false);
          return;
        }
        updatedOrder = data.order;
        alreadyCancelledFlag = Boolean(data.alreadyCancelled);
      } else {
        const returnPayload = {
          orderNumber: orderNumber.trim() || cleanInvoice,
          invoiceNumber: cleanInvoice,
          customerName: cleanName,
          customerPhone: cleanPhone,
          customerEmail: customerEmail.trim() || undefined,
          productName: productName.trim(),
          requestType,
          reason,
          details: details.trim(),
          refundUpiOrAccount: refundUpi.trim() || undefined,
          orderPlacedAt: orderCreatedAt || undefined,
          deliveredAt: orderDeliveredAt || undefined,
          createdAt: new Date().toISOString(),
        };

        const res = await fetch('/api/returns/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(returnPayload),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.success) {
          setErrorMessage(
            data?.error ||
              'Could not submit your return request. Please verify your Order ID and registered mobile number.'
          );
          setIsSubmitting(false);
          return;
        }
      }
    } catch {
      setErrorMessage(
        isCancellation
          ? 'Unable to reach the store server to cancel your order. Please check your connection and try again.'
          : 'Unable to reach the store server to submit your return request. Please check your connection and try again.'
      );
      setIsSubmitting(false);
      return;
    }

    // Prepare WhatsApp concierge follow-up link (user-initiated, never auto-redirecting away from the confirmed cancellation view)
    const titleHeader = isCancellation
      ? `*TITAN SHILAJIT - ORDER CANCELLED (WITHIN 6 HOURS)*`
      : `*TITAN SHILAJIT - RETURN REQUEST (WITHIN 24H OF DELIVERY)*`;

    const placedLine = orderCreatedAt
      ? `• *Order Placed Time:* ${formatDateTime(orderCreatedAt)}\n`
      : '';
    const deliveredLine = orderDeliveredAt
      ? `• *Delivery Time:* ${formatDateTime(orderDeliveredAt)}\n`
      : '';
    const refundLine = refundUpi.trim()
      ? `• *UPI / Refund Account:* ${refundUpi.trim()}\n`
      : '';

    const formattedMsg =
      `${titleHeader}\n\n` +
      `Hello Titan Support, I have submitted a ${isCancellation ? 'Cancellation' : 'Return'} request:\n\n` +
      `• *Order / Invoice No:* ${cleanInvoice}\n` +
      placedLine +
      deliveredLine +
      `• *Customer Name:* ${cleanName}\n` +
      `• *Mobile:* +91 ${cleanPhone}\n` +
      (customerEmail.trim() ? `• *Email:* ${customerEmail.trim()}\n` : '') +
      `• *Product:* ${productName}\n` +
      `• *Reason:* ${reason}\n` +
      refundLine +
      (details.trim() ? `• *Notes:* ${details.trim()}\n` : '') +
      `\nPlease assist me with ${isCancellation ? 'refund confirmation' : 'return pickup'}. Thank you!`;

    const waPhone = (BRAND_CONTACT.phoneRaw || '919958474229').replace(/\D/g, '');
    const waUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(formattedMsg)}`;

    setWhatsappUrl(waUrl);
    setWasAlreadyCancelled(alreadyCancelledFlag);
    setIsSubmitting(false);
    setSubmitted(true);

    if (onSuccess) {
      onSuccess(updatedOrder, requestType);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#292D29]/65 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="bg-white text-[#292D29] w-full max-w-lg rounded-xl shadow-2xl border border-[#E8E6DE] overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#254735] text-[#F7F5EF] p-4 sm:p-5 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-white/10 text-[#B89A63] border border-white/15 flex items-center justify-center shrink-0">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold tracking-widest text-[#B89A63] block">
                CUSTOMER PROTECTION DESK
              </span>
              <h3 className="font-serif text-lg sm:text-xl font-normal text-[#F7F5EF] leading-tight">
                Order Cancellation &amp; Return Form
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close Form"
            className="p-2 rounded-lg text-[#F7F5EF]/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Policy Tab Switcher */}
        <div className="grid grid-cols-2 bg-[#F7F5EF] border-b border-[#E8E6DE] p-1.5 gap-1.5 text-xs font-bold">
          <button
            type="button"
            onClick={() => handleTypeChange('cancellation_6h')}
            className={`py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              requestType === 'cancellation_6h'
                ? 'bg-[#254735] text-[#F7F5EF] shadow-2xs'
                : 'text-[#747970] hover:text-[#292D29]'
            }`}
          >
            <Clock className="w-3.5 h-3.5 text-[#B89A63]" />
            <span>6-Hour Cancellation</span>
          </button>

          <button
            type="button"
            onClick={() => handleTypeChange('return_24h_delivery')}
            className={`py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              requestType === 'return_24h_delivery'
                ? 'bg-[#254735] text-[#F7F5EF] shadow-2xs'
                : 'text-[#747970] hover:text-[#292D29]'
            }`}
          >
            <Package className="w-3.5 h-3.5 text-[#B89A63]" />
            <span>24-Hour Return (Delivered)</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
          {submitted ? (
            <div className="text-center py-6 space-y-4">
              <div className="w-16 h-16 rounded-full bg-[#254735]/10 text-[#254735] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <h4 className="font-serif text-2xl font-normal text-[#292D29]">
                {requestType === 'cancellation_6h'
                  ? wasAlreadyCancelled
                    ? 'Order Already Cancelled'
                    : 'Order Cancelled Successfully'
                  : 'Return Request Submitted'}
              </h4>
              <p className="text-xs text-[#747970] max-w-md mx-auto leading-relaxed">
                {requestType === 'cancellation_6h'
                  ? wasAlreadyCancelled
                    ? 'This order was already marked as cancelled in our store database.'
                    : 'Your order has been cancelled immediately in our store database and reserved stock has been released. If you paid online, refund reversal will be initiated to your original payment method.'
                  : 'Your product return request has been recorded in our store database. Our concierge desk will review and coordinate pickup.'}
              </p>
              <div className="pt-3 flex flex-col sm:flex-row items-center justify-center gap-2.5">
                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto px-5 py-2.5 rounded-lg border border-[#254735] text-[#254735] hover:bg-[#254735]/5 text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Message WhatsApp Support</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full sm:w-auto px-6 py-2.5 rounded-lg bg-[#254735] text-[#F7F5EF] text-xs font-semibold uppercase tracking-wider hover:bg-[#1d392a] transition-colors cursor-pointer"
                >
                  Close Window
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Dynamic Policy Notice Box */}
              {requestType === 'cancellation_6h' ? (
                <div className="p-3.5 rounded-xl bg-[#F7F5EF] border border-[#E8E6DE] text-xs text-[#254735] space-y-1">
                  <div className="flex items-center gap-2 font-semibold">
                    <Clock className="w-4 h-4 text-[#254735] shrink-0" />
                    <span>6-Hour Instant Cancellation Policy</span>
                  </div>
                  <p className="text-[11px] text-[#747970] leading-relaxed">
                    You can cancel your order within <strong>6 hours of placement</strong>. The exact placement time is mentioned on your Order Slip. Full refund is initiated immediately to your payment source or UPI.
                  </p>
                  {orderCreatedAt && (
                    <div className="pt-1.5 mt-1.5 border-t border-[#E8E6DE] flex items-center justify-between text-[11px]">
                      <span>Placed: <strong>{timeInfo.orderPlacedFormatted}</strong></span>
                      {timeInfo.isWithin6HourCancellation ? (
                        <span className="font-semibold text-[#254735] bg-[#254735]/10 px-2 py-0.5 rounded-md">
                          {timeInfo.formattedTimeRemaining} remaining to cancel
                        </span>
                      ) : (
                        <span className="font-semibold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-md">
                          6h window elapsed (in dispatch)
                        </span>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-950 space-y-1">
                  <div className="flex items-center gap-2 font-semibold text-amber-900">
                    <ShieldCheck className="w-4 h-4 text-amber-800 shrink-0" />
                    <span>24-Hour Post-Delivery Return Policy</span>
                  </div>
                  <p className="text-[11px] text-amber-900 leading-relaxed">
                    Once delivered by Delhivery, you have <strong>24 hours</strong> to inspect your package and report transit damage, broken seals, or discrepancy. Complimentary doorstep reverse-pickup will be scheduled.
                  </p>
                  {orderDeliveredAt && (
                    <div className="pt-1.5 mt-1.5 border-t border-amber-200/60 flex items-center justify-between text-[11px]">
                      <span>Delivered: <strong>{timeInfo.deliveredFormatted}</strong></span>
                      {timeInfo.isWithin24HourReturn ? (
                        <span className="font-semibold text-[#254735] bg-[#254735]/10 px-2 py-0.5 rounded-md">
                          {timeInfo.formattedReturnTimeRemaining} left in 24h window
                        </span>
                      ) : (
                        <span className="font-semibold text-red-800 bg-red-100 px-2 py-0.5 rounded-md">
                          24h return window expired
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}

              {errorMessage && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Order ID / Invoice Number */}
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#292D29] mb-1">
                  Order ID / Invoice Number <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <FileText className="w-4 h-4 absolute left-3 top-2.5 text-[#747970]" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. TITAN-984321 or INV-TITAN-00123"
                    value={invoiceNumber}
                    onChange={(e) => {
                      setInvoiceNumber(e.target.value);
                      setOrderNumber(e.target.value);
                    }}
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#E8E6DE] bg-white text-xs text-[#292D29] focus:ring-1 focus:ring-[#254735] focus:border-[#254735] outline-none"
                  />
                </div>
              </div>

              {/* Name & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#292D29] mb-1">
                    Customer Name <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 absolute left-3 top-2.5 text-[#747970]" />
                    <input
                      type="text"
                      required
                      placeholder="Name on order"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#E8E6DE] bg-white text-xs text-[#292D29] focus:ring-1 focus:ring-[#254735] focus:border-[#254735] outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#292D29] mb-1">
                    Mobile Number <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 absolute left-3 top-2.5 text-[#747970]" />
                    <input
                      type="tel"
                      required
                      maxLength={14}
                      placeholder="10-digit mobile"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#E8E6DE] bg-white text-xs text-[#292D29] focus:ring-1 focus:ring-[#254735] focus:border-[#254735] outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Product Name */}
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#292D29] mb-1">
                  Product Item <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Package className="w-4 h-4 absolute left-3 top-2.5 text-[#747970]" />
                  <input
                    type="text"
                    required
                    placeholder="Product name / pack size"
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#E8E6DE] bg-white text-xs text-[#292D29] focus:ring-1 focus:ring-[#254735] focus:border-[#254735] outline-none"
                  />
                </div>
              </div>

              {/* Reason for Request */}
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#292D29] mb-1">
                  {requestType === 'cancellation_6h' ? 'Reason for Cancellation' : 'Reason for Return'} <span className="text-red-500">*</span>
                </label>
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E8E6DE] text-xs text-[#292D29] bg-white focus:ring-1 focus:ring-[#254735] focus:border-[#254735] outline-none"
                >
                  {requestType === 'cancellation_6h' ? (
                    <>
                      <option value="Ordered by mistake / Change of mind">Ordered by mistake / Change of mind</option>
                      <option value="Selected incorrect pack or variant">Selected incorrect pack or variant</option>
                      <option value="Need to change shipping address or phone">Need to change shipping address or phone</option>
                      <option value="Duplicate order placed accidentally">Duplicate order placed accidentally</option>
                      <option value="Payment or coupon issue">Payment or coupon issue</option>
                      <option value="Other reason">Other reason</option>
                    </>
                  ) : (
                    <>
                      <option value="Damaged / Broken container in transit">Damaged / Broken container in transit</option>
                      <option value="Product jar seal broken or leaked">Product jar seal broken or leaked</option>
                      <option value="Wrong item or variant delivered">Wrong item or variant delivered</option>
                      <option value="Defective or compromised packaging">Defective or compromised packaging</option>
                      <option value="Quality concern upon delivery">Quality concern upon delivery</option>
                      <option value="Other reason">Other reason</option>
                    </>
                  )}
                </select>
              </div>

              {/* UPI ID for Refund (Optional for speedy refunds) */}
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#292D29] mb-1">
                  UPI ID for Refund <span className="text-[#747970] font-normal lowercase">(optional for instant refund)</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. yourname@okhdfcbank or 9999999999@paytm"
                  value={refundUpi}
                  onChange={(e) => setRefundUpi(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E8E6DE] bg-white text-xs text-[#292D29] focus:ring-1 focus:ring-[#254735] focus:border-[#254735] outline-none"
                />
              </div>

              {/* Additional Details */}
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#292D29] mb-1">
                  Additional Notes / Issue Description
                </label>
                <textarea
                  rows={2}
                  placeholder="Provide any additional details for our Delhi fulfillment desk..."
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E8E6DE] bg-white text-xs text-[#292D29] focus:ring-1 focus:ring-[#254735] focus:border-[#254735] outline-none"
                />
              </div>

              {/* Submit CTA */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`w-full py-3 rounded-lg text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                    requestType === 'cancellation_6h'
                      ? 'bg-red-700 hover:bg-red-800 text-white'
                      : 'bg-[#254735] hover:bg-[#1d392a] text-[#F7F5EF]'
                  }`}
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>
                    {isSubmitting
                      ? requestType === 'cancellation_6h'
                        ? 'Cancelling Order...'
                        : 'Submitting Return...'
                      : requestType === 'cancellation_6h'
                      ? 'Confirm Order Cancellation'
                      : 'Submit 24h Return Request'}
                  </span>
                </button>
                <p className="text-[10.5px] text-center text-[#747970] mt-2">
                  Our Delhi dispatch desk verifies time stamps and responds within 10–30 minutes.
                </p>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
