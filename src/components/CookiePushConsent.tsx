import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Cookie, ArrowRight, X } from 'lucide-react';
import { PushCampaign } from '../types';
import { useStoreContent } from '../context/StoreContentContext';
import { normalizeImageUrl, handleImageError } from '../utils/imageUrl';

const CONSENT_STORAGE_KEY = 'titan_cookie_consent_status';
const VISITOR_ID_STORAGE_KEY = 'titan_visitor_cookie_id';
const SEEN_CAMPAIGN_STORAGE_KEY = 'titan_last_seen_push_campaign';

function getOrCreateVisitorId(): string {
  try {
    const existing = localStorage.getItem(VISITOR_ID_STORAGE_KEY);
    if (existing) return existing;
    const generated =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? `tv_${crypto.randomUUID()}`
        : `tv_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    localStorage.setItem(VISITOR_ID_STORAGE_KEY, generated);
    return generated;
  } catch {
    return `tv_${Date.now()}`;
  }
}

function setBrowserConsentCookies(visitorId: string, accepted: boolean) {
  try {
    const maxAge = 365 * 24 * 60 * 60;
    const secureFlag = window.location.protocol === 'https:' ? '; SameSite=None; Secure' : '; SameSite=Lax';
    document.cookie = `titan_visitor_id=${encodeURIComponent(visitorId)}; Max-Age=${maxAge}; Path=/${secureFlag}`;
    document.cookie = `titan_cookie_consent=${accepted ? 'accepted' : 'declined'}; Max-Age=${maxAge}; Path=/${secureFlag}`;
  } catch {
    // ignore cookie errors in restricted sandboxes
  }
}

export const CookiePushConsent: React.FC = () => {
  const { content } = useStoreContent();
  const saleHidden = content.newYearSale?.isHidden || !content.newYearSale?.enabled;

  const [consentStatus, setConsentStatus] = useState<'pending' | 'accepted' | 'declined'>(() => {
    try {
      const saved = localStorage.getItem(CONSENT_STORAGE_KEY);
      if (saved === 'accepted' || saved === 'declined') return saved;
    } catch {}
    return 'pending';
  });

  const [bannerVisible, setBannerVisible] = useState(false);
  const [activeCampaign, setActiveCampaign] = useState<PushCampaign | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Subtle delay before showing cookie & alert opt-in so landing content settles first
  useEffect(() => {
    if (consentStatus !== 'pending') return;
    const timer = setTimeout(() => setBannerVisible(true), 2200);
    return () => clearTimeout(timer);
  }, [consentStatus]);

  const registerSubscriptionWithServer = useCallback(
    async (accepted: boolean, permission: NotificationPermission | 'default') => {
      const visitorId = getOrCreateVisitorId();
      setBrowserConsentCookies(visitorId, accepted);

      let swReg: ServiceWorkerRegistration | null = null;
      if (accepted && typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        try {
          swReg = await navigator.serviceWorker.register('/sw.js');
        } catch {
          // ignore if blocked in nested sandbox
        }
      }

      try {
        await fetch('/api/push/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            visitorId,
            cookieConsent: accepted,
            notificationPermission: permission,
            landingPath: window.location.pathname || '/',
            subscription: swReg ? { scope: swReg.scope, type: 'sw-notification' } : null,
          }),
        });
      } catch {
        // non-blocking
      }
    },
    []
  );

  // If visitor already consented in an earlier session, refresh cookie heartbeat once
  useEffect(() => {
    if (consentStatus === 'accepted') {
      const perm =
        typeof Notification !== 'undefined' ? Notification.permission : 'default';
      registerSubscriptionWithServer(true, perm);
    }
  }, [consentStatus, registerSubscriptionWithServer]);

  const deliverPushCampaign = useCallback(
    async (campaign: PushCampaign) => {
      if (!campaign || !campaign.id) return;
      try {
        const lastSeen = localStorage.getItem(SEEN_CAMPAIGN_STORAGE_KEY);
        if (lastSeen === campaign.id) return;
        localStorage.setItem(SEEN_CAMPAIGN_STORAGE_KEY, campaign.id);
      } catch {}

      // Show crisp in-page festive offer alert
      setActiveCampaign(campaign);

      // Fire native browser / Service Worker push notification when permitted
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
            navigator.serviceWorker.controller.postMessage({
              type: 'SHOW_SALE_NOTIFICATION',
              payload: campaign,
            });
          } else {
            const notif = new Notification(campaign.title, {
              body: campaign.message,
              icon: campaign.imageUrl || '/assets/titan_official_logo.jpg',
            });
            notif.onclick = () => {
              window.focus();
            };
          }
        } catch {
          // fallback toast is already rendered
        }
      }
    },
    []
  );

  // Poll latest admin push broadcast for consented visitors (and listen for live same-tab broadcast events)
  useEffect(() => {
    if (consentStatus !== 'accepted') return;

    const checkLatestCampaign = async () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      try {
        const res = await fetch('/api/push/latest');
        if (!res.ok) return;
        const data = await res.json();
        if (data?.success && data?.campaign) {
          deliverPushCampaign(data.campaign);
        }
      } catch {
        // ignore network hiccup
      }
    };

    const initialTimer = setTimeout(checkLatestCampaign, 3000);
    const poll = setInterval(checkLatestCampaign, 120000);

    const handleLocalBroadcast = (e: Event) => {
      const custom = e as CustomEvent<PushCampaign>;
      if (custom?.detail) {
        deliverPushCampaign(custom.detail);
      }
    };
    window.addEventListener('titan-push-broadcast', handleLocalBroadcast);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(poll);
      window.removeEventListener('titan-push-broadcast', handleLocalBroadcast);
    };
  }, [consentStatus, deliverPushCampaign]);

  const handleAccept = async () => {
    setSubmitting(true);
    let perm: NotificationPermission | 'default' = 'default';
    if (typeof Notification !== 'undefined') {
      try {
        perm = await Notification.requestPermission();
      } catch {
        perm = Notification.permission || 'default';
      }
    }
    try {
      localStorage.setItem(CONSENT_STORAGE_KEY, 'accepted');
    } catch {}
    setConsentStatus('accepted');
    setBannerVisible(false);
    await registerSubscriptionWithServer(true, perm);
    setSubmitting(false);
  };

  const handleDecline = async () => {
    try {
      localStorage.setItem(CONSENT_STORAGE_KEY, 'declined');
    } catch {}
    setConsentStatus('declined');
    setBannerVisible(false);
    await registerSubscriptionWithServer(false, 'denied');
  };

  return (
    <>
      {/* Cookie & Festive Sale Push Notification Consent Bar */}
      {bannerVisible && consentStatus === 'pending' && (
        <aside
          aria-label="Cookie and offer alert preferences"
          className="fixed bottom-4 left-4 z-40 w-[calc(100vw-2rem)] max-w-sm bg-white border border-[#E8E6DE] rounded-xl shadow-lg p-4 text-[#292D29] animate-in fade-in slide-in-from-bottom-3 duration-200"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#183D27] text-[#D4B66A] flex items-center justify-center shrink-0 mt-0.5">
                <Cookie className="w-4 h-4" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#292D29]">
                  Cookies &amp; New Year Sale Alerts
                </p>
                <p className="text-[11px] text-[#747970] leading-relaxed">
                  Allow cookies to remember your cart details and receive instant price-drop notifications when our festive deals go live.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDecline}
              aria-label="Close cookie preferences"
              className="p-1 text-[#747970] hover:text-[#292D29] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex items-center gap-2 mt-3 pt-2.5 border-t border-[#E8E6DE]">
            <button
              type="button"
              disabled={submitting}
              onClick={handleAccept}
              className="flex-1 px-3 py-2 rounded-lg bg-[#183D27] hover:bg-[#112c1c] text-white text-[11px] font-semibold tracking-wide transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5 text-[#D4B66A]" />
              <span>{submitting ? 'Saving...' : 'Accept Cookies & Alerts'}</span>
            </button>
            <button
              type="button"
              onClick={handleDecline}
              className="px-3 py-2 rounded-lg border border-[#E8E6DE] bg-[#F7F5EF] hover:bg-[#E8E6DE]/60 text-[11px] font-medium text-[#292D29] transition-colors cursor-pointer"
            >
              Decline
            </button>
          </div>
        </aside>
      )}

      {/* Live Push Notification Deal Toast */}
      {activeCampaign && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-24 right-4 z-50 w-[calc(100vw-2rem)] max-w-sm bg-white border border-[#9B1C2E]/30 rounded-xl shadow-xl overflow-hidden animate-in fade-in slide-in-from-right-4 duration-200"
        >
          <div className="bg-[#183D27] text-[#F7F5EF] px-4 py-2 flex items-center justify-between text-[11px] font-semibold">
            <span className="flex items-center gap-1.5">
              <Bell className="w-3.5 h-3.5 text-[#D4B66A]" />
              <span>Titan Shilajit Offer Alert</span>
            </span>
            <button
              type="button"
              onClick={() => setActiveCampaign(null)}
              aria-label="Dismiss notification"
              className="p-0.5 text-[#F7F5EF]/80 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="p-3.5 flex gap-3 items-start">
            {activeCampaign.imageUrl && (
              <div className="w-14 h-14 rounded-lg border border-[#E8E6DE] bg-[#F7F5EF] p-1 shrink-0 overflow-hidden">
                <img
                  src={normalizeImageUrl(activeCampaign.imageUrl)}
                  alt={activeCampaign.title}
                  referrerPolicy="no-referrer"
                  onError={(e) => handleImageError(e, '/uploads/products/titan-shilajit-resin/popular.jpg')}
                  className="w-full h-full object-contain rounded"
                />
              </div>
            )}
            <div className="flex-1 min-w-0 space-y-1">
              <h4 className="font-serif text-sm font-semibold text-[#292D29] leading-snug">
                {activeCampaign.title}
              </h4>
              <p className="text-xs text-[#747970] leading-relaxed">
                {activeCampaign.message}
              </p>
              <div className="pt-1.5 flex items-center gap-2">
                <Link
                  to={saleHidden && activeCampaign.targetUrl === '/new-year-sale' ? '/shop' : activeCampaign.targetUrl || '/new-year-sale'}
                  onClick={() => setActiveCampaign(null)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#9B1C2E] hover:bg-[#7d1524] text-white text-[11px] font-semibold transition-colors"
                >
                  <span>{activeCampaign.ctaLabel || 'Shop Sale Offer'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
