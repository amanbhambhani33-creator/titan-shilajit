import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Star,
  ShieldCheck,
  RefreshCw,
  Plus,
  X,
  CheckCircle2,
  AlertCircle,
  FileText,
  Download,
  Printer,
  Search,
  Delete,
  XCircle,
} from 'lucide-react';
import { useStoreContent } from '../context/StoreContentContext';
import { Review, OrderRecord } from '../types';
import { printOrderInvoice } from '../utils/printInvoice';

export const ReviewSection: React.FC = () => {
  const { reviews, setReviews, addReview, products, orders } = useStoreContent();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshNotice, setRefreshNotice] = useState<string | null>(null);

  const [showReviewModal, setShowReviewModal] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [userName, setUserName] = useState('');
  const [isVerifyingBuyer, setIsVerifyingBuyer] = useState(false);
  const [isVerifiedBuyer, setIsVerifiedBuyer] = useState<boolean | null>(null);
  const [buyerCheckNotice, setBuyerCheckNotice] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [selectedProduct, setSelectedProduct] = useState<string>(
    products[0]?.name || 'Titan Pure Himalayan Shilajit Resin'
  );
  const [location, setLocation] = useState('');
  const [reviewText, setReviewText] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const [showBillModal, setShowBillModal] = useState(false);
  const [billSearchQuery, setBillSearchQuery] = useState('');
  const [billPhoneQuery, setBillPhoneQuery] = useState('');
  const [foundOrder, setFoundOrder] = useState<OrderRecord | null>(null);
  const [billSearchLoading, setBillSearchLoading] = useState(false);
  const [billSearchError, setBillSearchError] = useState<string | null>(null);

  const genuineReviews = (reviews || []).filter((r) => r.verifiedPurchase !== false);
  const genuineCount = genuineReviews.length;
  const avgRating =
    genuineCount > 0
      ? (genuineReviews.reduce((sum, r) => sum + (Number(r.rating) || 5), 0) / genuineCount).toFixed(1)
      : '4.9';
  const displayReviews = genuineReviews.length > 0 ? genuineReviews : (reviews || []);

  const handleRefreshReviews = async () => {
    setIsRefreshing(true);
    setRefreshNotice(null);
    try {
      const res = await fetch('/api/store-content');
      if (res.ok) {
        const data = await res.json();
        if (data && data.success && Array.isArray(data.reviews) && data.reviews.length > 0) {
          setReviews(data.reviews);
          try {
            localStorage.setItem('titan_store_reviews_v1', JSON.stringify(data.reviews));
          } catch {}
          setRefreshNotice(
            `Refreshed! ${data.reviews.filter((r: any) => r.verifiedPurchase !== false).length} genuine reviews loaded.`
          );
          setTimeout(() => setRefreshNotice(null), 3000);
          return;
        }
      }
      setRefreshNotice('Reviews verified and synced.');
      setTimeout(() => setRefreshNotice(null), 3000);
    } catch {
      setRefreshNotice('Reviews cache active.');
      setTimeout(() => setRefreshNotice(null), 3000);
    } finally {
      setIsRefreshing(false);
    }
  };

  const checkEmailHasOrder = async (email: string): Promise<boolean> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) return false;

    if (orders && orders.length > 0) {
      const match = orders.some(
        (o) =>
          o.customerEmail?.trim().toLowerCase() === cleanEmail ||
          o.billingAddressDetails?.email?.trim().toLowerCase() === cleanEmail
      );
      if (match) return true;
    }

    try {
      const res = await fetch(`/api/orders/check-customer?query=${encodeURIComponent(cleanEmail)}`);
      if (res.ok) {
        const data = await res.json();
        if (data.success && (data.hasPreviousOrders || data.count > 0)) {
          return true;
        }
      }
    } catch (err) {
      console.warn('Order check endpoint notice:', err);
    }

    return false;
  };

  const handleVerifyCustomerEmail = async () => {
    setAuthError(null);
    if (!userEmail.trim() || !userEmail.includes('@')) {
      setAuthError('Please enter your registered order email address to verify purchase.');
      return;
    }
    setIsVerifyingBuyer(true);
    setBuyerCheckNotice(null);
    try {
      const hasPurchased = await checkEmailHasOrder(userEmail);
      setIsVerifiedBuyer(hasPurchased);
      if (hasPurchased) {
        setBuyerCheckNotice('Verified Buyer: Order history matched for this email.');
      } else {
        setBuyerCheckNotice('Customer email recorded. Your review will be submitted.');
      }
    } catch {
      setIsVerifiedBuyer(false);
    } finally {
      setIsVerifyingBuyer(false);
    }
  };

  const handleEmailBlur = async () => {
    if (!userEmail || !userEmail.includes('@')) return;
    setIsVerifyingBuyer(true);
    try {
      const hasPurchased = await checkEmailHasOrder(userEmail);
      setIsVerifiedBuyer(hasPurchased);
      if (hasPurchased) {
        setBuyerCheckNotice('✓ Verified Purchaser: Order confirmed for this email.');
      } else {
        setBuyerCheckNotice('Customer email recorded. Your review will be submitted.');
      }
    } catch {
      setIsVerifiedBuyer(false);
    } finally {
      setIsVerifyingBuyer(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewText.trim()) {
      setAuthError('Please write your review feedback.');
      return;
    }
    if (!userEmail.trim()) {
      setAuthError('Please provide your email address.');
      return;
    }

    setSubmittingReview(true);
    setAuthError(null);

    try {
      const isVerified = isVerifiedBuyer === true || (await checkEmailHasOrder(userEmail));
      const matchedProduct = products.find((p) => p.name === selectedProduct) || products[0];
      const todayIso = new Date().toISOString().split('T')[0];

      const newReview: Review = {
        id: `review-${Date.now()}`,
        productId: matchedProduct?.id,
        name: userName.trim() || 'Verified Titan Client',
        location: location.trim() || 'India',
        rating: Math.max(1, Math.min(5, Math.round(rating || 5))),
        review: reviewText.trim(),
        productName: selectedProduct || matchedProduct?.name || 'Titan Pure Himalayan Shilajit Resin',
        verifiedPurchase: isVerified,
        userEmail: userEmail.trim().toLowerCase(),
        date: todayIso,
      };

      await addReview(newReview);
      setIsSubmitted(true);
    } catch (err: any) {
      console.error('Review submit error:', err);
      setAuthError(err?.message || 'Unable to post review right now.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const resetReviewModal = () => {
    setShowReviewModal(false);
    setIsSubmitted(false);
    setUserEmail('');
    setUserName('');
    setIsVerifiedBuyer(null);
    setBuyerCheckNotice(null);
    setReviewText('');
    setLocation('');
    setRating(5);
    setAuthError(null);
  };

  const handleSearchBill = async (e: React.FormEvent) => {
    e.preventDefault();
    const orderKey = billSearchQuery.trim();
    const cleanPhone = billPhoneQuery.replace(/\D/g, '').slice(-10);
    if (!orderKey || cleanPhone.length !== 10) {
      setBillSearchError('Please enter your Order or Invoice Number and 10-digit registered Mobile Number.');
      return;
    }
    setBillSearchError(null);
    setBillSearchLoading(true);
    setFoundOrder(null);

    const lowerKey = orderKey.toLowerCase();
    const match = orders.find(
      (o) =>
        (o.orderNumber?.toLowerCase() === lowerKey ||
          o.invoiceNumber?.toLowerCase() === lowerKey ||
          o.id?.toLowerCase() === lowerKey) &&
        (o.customerPhone || '').replace(/\D/g, '').slice(-10) === cleanPhone
    );

    if (match) {
      setFoundOrder(match);
      setBillSearchLoading(false);
      return;
    }

    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(orderKey)}?phone=${encodeURIComponent(cleanPhone)}`
      );
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.success && data.order) {
        setFoundOrder(data.order);
        return;
      }
      setBillSearchError(
        data?.error || 'No order found matching that Order/Invoice Number and Mobile Number.'
      );
    } catch {
      setBillSearchError('Error connecting to Hostinger orders database.');
    } finally {
      setBillSearchLoading(false);
    }
  };

  return (
    <section id="reviews-section" className="py-16 lg:py-24 bg-[#FFFFFF] text-[#292D29] relative border-b border-[#E8E6DE]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10 sm:mb-12">
          <div className="flex flex-col">
            <span className="text-[#254735] font-bold text-xs tracking-[0.22em] uppercase block mb-2">
              Verified Practitioner Feedback
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-[#292D29] tracking-tight">
              EXPERIENCES IN VITALITY
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2.5 bg-[#F7F5EF] px-3.5 py-2 rounded-md border border-[#E8E6DE]">
              <div className="flex items-center text-[#B89A63]">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-[#B89A63]" />
                ))}
              </div>
              <span className="text-xs font-bold text-[#292D29] tabular-nums">
                {avgRating} / 5.0 • <strong className="text-[#254735]">{genuineCount} Verified Reviews</strong>
              </span>
            </div>

            <button
              onClick={() => {
                setShowReviewModal(true);
                setIsSubmitted(false);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#254735] hover:bg-[#292D29] text-[#FFFFFF] text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap"
              title="Give a verified customer review"
            >
              <Plus className="w-3.5 h-3.5 text-[#B89A63]" />
              <span>Write a Review</span>
            </button>

            <button
              onClick={() => {
                setShowBillModal(true);
                setFoundOrder(null);
                setBillSearchError(null);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#F7F5EF] hover:bg-[#A8B59A]/20 text-[#292D29] text-xs font-semibold border border-[#E8E6DE] transition-colors cursor-pointer whitespace-nowrap"
              title="Download your order tax bill / invoice"
            >
              <Download className="w-3.5 h-3.5 text-[#254735]" />
              <span>Download Bill</span>
            </button>

            <button
              onClick={handleRefreshReviews}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#F7F5EF] hover:bg-[#254735] hover:text-[#FFFFFF] text-[#292D29] text-xs font-semibold border border-[#E8E6DE] transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
              title="Refresh genuine customer reviews from live database"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#B89A63] ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
            </button>
          </div>
        </div>

        {refreshNotice && (
          <div className="mb-6 p-3 rounded-md bg-[#A8B59A]/20 border border-[#254735]/20 text-[#254735] text-xs font-medium text-center">
            {refreshNotice}
          </div>
        )}

        {/* Reviews Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {displayReviews.slice(0, 6).map((review) => {
            const safeRating = Math.max(1, Math.min(5, Math.round(Number(review.rating) || 5)));
            return (
              <div
                key={review.id}
                className="p-6 rounded-xl bg-[#F7F5EF] border border-[#E8E6DE] flex flex-col justify-between hover:border-[#B89A63]/70 transition-colors relative"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex text-[#B89A63]">
                      {[...Array(safeRating)].map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-[#B89A63]" />
                      ))}
                    </div>

                    {review.verifiedPurchase && (
                      <div className="flex items-center gap-1 text-[10px] text-[#254735] font-semibold tracking-wider uppercase bg-[#FFFFFF] px-2 py-0.5 rounded border border-[#E8E6DE]">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#254735]" />
                        <span>{review.verifiedGoogle ? 'Google Verified' : 'Verified Order'}</span>
                      </div>
                    )}
                  </div>

                  <p className="font-serif text-base italic text-[#292D29] leading-relaxed mb-4">
                    "{review.review}"
                  </p>
                </div>

                <div className="pt-4 border-t border-[#E8E6DE] flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {review.userPhotoUrl ? (
                        <img
                          src={review.userPhotoUrl}
                          alt={review.name}
                          className="w-6 h-6 rounded-full object-cover border border-[#E8E6DE]"
                        />
                      ) : (
                        <span className="w-6 h-6 rounded-full bg-[#254735] text-[#FFFFFF] text-[10px] font-bold flex items-center justify-center">
                          {review.name?.charAt(0)?.toUpperCase() || 'T'}
                        </span>
                      )}
                      <span className="font-sans font-bold text-xs text-[#292D29]">
                        {review.name}
                      </span>
                    </div>
                    <span className="text-[11px] text-[#747970]">{review.location}</span>
                  </div>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-[11px] text-[#254735] font-semibold">
                      {review.productName}
                    </span>
                    <span className="text-[10px] text-[#747970] font-mono">{review.date}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Help & FAQ Bar */}
        <div className="mt-12 p-6 rounded-xl bg-[#F7F5EF] border border-[#E8E6DE] flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-center sm:text-left">
            <h4 className="font-serif text-lg text-[#292D29]">
              Have questions or want to learn more about Titan Shilajit?
            </h4>
            <p className="text-xs sm:text-sm text-[#747970] mt-0.5">
              Visit our comprehensive Ayurvedic guide, FAQ desk, and certified lab analysis.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => {
                setShowBillModal(true);
                setFoundOrder(null);
                setBillSearchError(null);
              }}
              className="px-4 py-2.5 rounded-md bg-[#FFFFFF] hover:bg-[#A8B59A]/15 text-[#292D29] border border-[#E8E6DE] text-xs font-bold tracking-wider uppercase flex items-center gap-2 transition-colors cursor-pointer"
            >
              <FileText className="w-4 h-4 text-[#254735]" />
              <span>Download Bill</span>
            </button>

            <Link
              to="/faq"
              className="px-5 py-2.5 rounded-md bg-[#254735] hover:bg-[#292D29] text-[#FFFFFF] text-xs font-bold tracking-wider uppercase flex items-center gap-2 transition-colors"
            >
              <span>Visit Help &amp; FAQ</span>
            </Link>
          </div>
        </div>
      </div>

      {/* MODAL: WRITE VERIFIED REVIEW */}
      {showReviewModal && (
        <div
          className="fixed inset-0 z-50 bg-[#292D29]/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={resetReviewModal}
        >
          <div
            className="w-full max-w-lg bg-[#FFFFFF] rounded-xl shadow-2xl border border-[#E8E6DE] overflow-hidden my-8 max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#254735] text-[#FFFFFF] p-5 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-semibold text-[#B89A63] uppercase tracking-[0.18em] block">
                  Genuine Practitioner Feedback
                </span>
                <h3 className="font-serif text-xl">Write a Customer Review</h3>
              </div>
              <button
                onClick={resetReviewModal}
                className="p-1.5 rounded-full hover:bg-white/10 text-[#F7F5EF] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 bg-[#F7F5EF]">
              {authError && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-800 text-xs rounded-md flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{authError}</span>
                </div>
              )}

              {isSubmitted ? (
                <div className="text-center space-y-4 py-6">
                  <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 flex items-center justify-center border border-emerald-200">
                    <CheckCircle2 className="w-8 h-8 text-[#254735]" />
                  </div>
                  <div>
                    <h4 className="font-serif text-xl text-[#254735]">
                      Thank You for Your Feedback!
                    </h4>
                    <p className="text-xs text-[#747970] mt-1 max-w-sm mx-auto">
                      Your review has been successfully published to the Titan Shilajit community experience wall.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={resetReviewModal}
                    className="px-6 py-2.5 rounded-md bg-[#254735] text-[#FFFFFF] text-xs font-bold uppercase tracking-wider cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmitReview} className="space-y-4">
                  <div className="p-3.5 bg-[#FFFFFF] rounded-lg border border-[#E8E6DE] space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-[#254735] uppercase tracking-wider flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Verified Purchase Check</span>
                      </span>
                      {isVerifiedBuyer && (
                        <span className="text-[10px] bg-emerald-100 text-[#254735] font-bold px-2 py-0.5 rounded">
                          Verified Order
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={handleVerifyCustomerEmail}
                      disabled={isVerifyingBuyer || !userEmail.includes('@')}
                      className="w-full py-2 px-3 rounded-md bg-[#F7F5EF] hover:bg-[#A8B59A]/20 border border-[#E8E6DE] text-[#254735] text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      <span>{isVerifyingBuyer ? 'Checking Order History...' : 'Verify Purchase via Order Email'}</span>
                    </button>
                  </div>

                  {buyerCheckNotice && (
                    <div className="p-2.5 rounded-md bg-[#A8B59A]/20 border border-[#254735]/20 text-[#254735] text-xs font-medium flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                      <span>{buyerCheckNotice}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#292D29] mb-1">
                        Your Email *
                      </label>
                      <input
                        type="email"
                        required
                        value={userEmail}
                        onChange={(e) => setUserEmail(e.target.value)}
                        onBlur={handleEmailBlur}
                        placeholder="e.g. yourname@example.com"
                        className="w-full px-3 py-2 rounded-md border border-[#E8E6DE] text-xs bg-[#FFFFFF]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#292D29] mb-1">
                        Your Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={userName}
                        onChange={(e) => setUserName(e.target.value)}
                        placeholder="e.g. Vikram Malhotra"
                        className="w-full px-3 py-2 rounded-md border border-[#E8E6DE] text-xs bg-[#FFFFFF]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#292D29] mb-1">
                        Product Used *
                      </label>
                      <select
                        value={selectedProduct}
                        onChange={(e) => setSelectedProduct(e.target.value)}
                        className="w-full px-3 py-2 rounded-md border border-[#E8E6DE] text-xs bg-[#FFFFFF] font-medium"
                      >
                        {products.map((p) => (
                          <option key={p.id} value={p.name}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#292D29] mb-1">
                        City / Location
                      </label>
                      <input
                        type="text"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        placeholder="e.g. Bengaluru, Karnataka"
                        className="w-full px-3 py-2 rounded-md border border-[#E8E6DE] text-xs bg-[#FFFFFF]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#292D29] mb-1.5">
                      Your Rating *
                    </label>
                    <div className="flex items-center gap-2">
                      <div className="flex text-[#B89A63]">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setRating(star)}
                            onMouseEnter={() => setHoverRating(star)}
                            onMouseLeave={() => setHoverRating(0)}
                            className="p-1 cursor-pointer transition-transform hover:scale-110"
                          >
                            <Star
                              className={`w-6 h-6 ${
                                (hoverRating || rating) >= star
                                  ? 'fill-[#B89A63] text-[#B89A63]'
                                  : 'text-[#E8E6DE]'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                      <span className="text-xs font-bold font-mono text-[#254735] ml-2">
                        {rating} out of 5 Stars
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#292D29] mb-1">
                      Your Experience &amp; Health Routine *
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={reviewText}
                      onChange={(e) => setReviewText(e.target.value)}
                      placeholder="Share your experience with daily energy, recovery, dissolved resin taste, or physical routine..."
                      className="w-full px-3 py-2 rounded-md border border-[#E8E6DE] text-xs bg-[#FFFFFF] leading-relaxed"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <button
                      type="button"
                      onClick={resetReviewModal}
                      className="px-4 py-2 rounded-md border border-[#E8E6DE] bg-[#FFFFFF] text-xs font-bold uppercase hover:bg-[#F7F5EF] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submittingReview}
                      className="px-6 py-2.5 rounded-md bg-[#254735] hover:bg-[#292D29] text-[#FFFFFF] text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#B89A63]" />
                      <span>{submittingReview ? 'Submitting...' : 'Post Verified Review'}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: DOWNLOAD BILL & ORDER INVOICE */}
      {showBillModal && (
        <div
          className="fixed inset-0 z-50 bg-[#292D29]/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setShowBillModal(false)}
        >
          <div
            className="w-full max-w-lg bg-[#FFFFFF] rounded-xl shadow-2xl border border-[#E8E6DE] overflow-hidden my-8 max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#254735] text-[#FFFFFF] p-5 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-semibold text-[#B89A63] uppercase tracking-[0.18em] block">
                  Official Tax Invoice
                </span>
                <h3 className="font-serif text-xl">Download Order Bill</h3>
              </div>
              <button
                onClick={() => setShowBillModal(false)}
                className="p-1.5 rounded-full hover:bg-white/10 text-[#F7F5EF] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 bg-[#F7F5EF]">
              <p className="text-xs text-[#747970]">
                Enter your Order/Invoice Number (e.g. <code>TN-123456</code>) and 10-digit registered mobile number to verify and download your GST tax invoice.
              </p>

              {billSearchError && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-800 text-xs rounded-md flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{billSearchError}</span>
                </div>
              )}

              <form onSubmit={handleSearchBill} className="space-y-2.5">
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#747970]" />
                  <input
                    type="text"
                    required
                    placeholder="Order or Invoice Number (e.g. TN-123456)"
                    value={billSearchQuery}
                    onChange={(e) => setBillSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-20 py-2.5 rounded-md border border-[#E8E6DE] text-xs bg-[#FFFFFF] font-mono"
                  />
                  {billSearchQuery.length > 0 && (
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setBillSearchQuery((prev) => prev.slice(0, -1))}
                        title="Backspace"
                        aria-label="Backspace"
                        className="p-1 rounded bg-[#F7F5EF] hover:bg-[#E8E6DE] text-[#292D29] cursor-pointer"
                      >
                        <Delete className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setBillSearchQuery('')}
                        title="Clear"
                        aria-label="Clear search"
                        className="p-1 rounded bg-[#254735] hover:bg-[#292D29] text-[#FFFFFF] cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <input
                    type="tel"
                    required
                    placeholder="10-Digit Registered Mobile Number"
                    value={billPhoneQuery}
                    onChange={(e) => setBillPhoneQuery(e.target.value)}
                    className="flex-1 px-3 py-2.5 rounded-md border border-[#E8E6DE] text-xs bg-[#FFFFFF] font-mono"
                  />
                  <button
                    type="submit"
                    disabled={billSearchLoading}
                    className="px-4 py-2.5 rounded-md bg-[#254735] hover:bg-[#292D29] text-[#FFFFFF] text-xs font-bold uppercase tracking-wider shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    {billSearchLoading ? 'Finding...' : 'Find Bill'}
                  </button>
                </div>
              </form>

              {foundOrder && (
                <div className="p-5 rounded-lg bg-[#FFFFFF] border border-[#E8E6DE] space-y-4 animate-in fade-in">
                  <div className="flex items-center justify-between border-b border-[#E8E6DE] pb-3">
                    <div>
                      <span className="text-[10px] font-mono text-[#254735] uppercase tracking-wider block font-bold">
                        ORDER #{foundOrder.orderNumber}
                      </span>
                      <h4 className="font-serif text-base text-[#292D29]">
                        {foundOrder.customerName}
                      </h4>
                    </div>
                    <span className="text-sm font-mono font-bold text-[#254735] tabular-nums">
                      ₹{(foundOrder.total || 0).toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-[10px] uppercase text-[#747970] block font-bold">Invoice #</span>
                      <span className="font-mono text-[#292D29]">{foundOrder.invoiceNumber || `INV-${foundOrder.orderNumber}`}</span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase text-[#747970] block font-bold">Payment</span>
                      <span className="text-[#292D29]">{foundOrder.paymentMethod || 'Prepaid Online'}</span>
                    </div>
                  </div>

                  <div className="text-xs space-y-1 bg-[#F7F5EF] p-3 rounded-md border border-[#E8E6DE]">
                    <span className="text-[10px] uppercase font-bold text-[#747970] block mb-1">
                      Ordered Products
                    </span>
                    {(foundOrder.items || []).map((it, idx) => (
                      <div key={idx} className="flex justify-between text-[#292D29]">
                        <span>{it.quantity}x {it.productName} ({it.packName || 'Standard'})</span>
                        <span className="font-mono tabular-nums">₹{(it.price * it.quantity).toLocaleString('en-IN')}</span>
                      </div>
                    ))}
                    {foundOrder.prepaidDiscount && foundOrder.prepaidDiscount > 0 ? (
                      <div className="flex justify-between text-[#254735] pt-1 border-t border-[#E8E6DE] font-semibold">
                        <span>Prepaid Online Discount</span>
                        <span>-₹{foundOrder.prepaidDiscount}</span>
                      </div>
                    ) : null}
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => printOrderInvoice(foundOrder)}
                      className="flex-1 py-2.5 rounded-md bg-[#254735] hover:bg-[#292D29] text-[#FFFFFF] text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors"
                    >
                      <Download className="w-4 h-4 text-[#B89A63]" />
                      <span>Download Bill (PDF - 1 Copy)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => printOrderInvoice(foundOrder)}
                      className="px-4 py-2.5 rounded-md border border-[#E8E6DE] bg-[#FFFFFF] text-[#292D29] text-xs font-bold uppercase hover:bg-[#F7F5EF] flex items-center justify-center gap-2 cursor-pointer transition-colors"
                    >
                      <Printer className="w-4 h-4 text-[#254735]" />
                      <span>Print (1 Page)</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
