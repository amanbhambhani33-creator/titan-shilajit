import React, { useEffect, useState, useCallback } from 'react';
import {
  Gift,
  Eye,
  EyeOff,
  Clock,
  Plus,
  Trash2,
  Save,
  Bell,
  Cookie,
  Send,
  ExternalLink,
  RefreshCw,
  Sparkles,
  Upload,
  RotateCcw,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  useStoreContent,
  DEFAULT_NEW_YEAR_SALE,
  resolveMainShopTrialImage,
} from '../context/StoreContentContext';
import {
  NewYearSaleConfig,
  NewYearSaleProductItem,
  PackType,
  PushCampaign,
  PushStats,
} from '../types';
import { getProductPacks } from '../utils/productPacks';
import { authFetch } from '../utils/authSession';
import {
  normalizeImageUrl,
  handleImageError,
  prepareCrispImageDataUrl,
  uploadImageDataUrlToHostinger,
} from '../utils/imageUrl';

interface AdminNewYearSaleSectionProps {
  onSuccessToast: (msg: string) => void;
}

function toDatetimeLocalValue(isoOrDate: string | undefined): string {
  if (!isoOrDate) return '';
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromDatetimeLocalValue(localStr: string, fallback: string): string {
  if (!localStr) return fallback;
  const d = new Date(localStr);
  if (Number.isNaN(d.getTime())) return fallback;
  return d.toISOString();
}

export const AdminNewYearSaleSection: React.FC<AdminNewYearSaleSectionProps> = ({
  onSuccessToast,
}) => {
  const { content, products, updateNewYearSale } = useStoreContent();
  const [saleDraft, setSaleDraft] = useState<NewYearSaleConfig>(
    content.newYearSale || DEFAULT_NEW_YEAR_SALE
  );
  const [isSavingSale, setIsSavingSale] = useState(false);

  const [selectedCatalogId, setSelectedCatalogId] = useState<string>(
    products[0]?.id || 'titan-shilajit-resin'
  );
  const [selectedPackId, setSelectedPackId] = useState<PackType>('trial');
  const [uploadingItemId, setUploadingItemId] = useState<string | null>(null);
  const [expandedItemIds, setExpandedItemIds] = useState<Record<string, boolean>>({});

  // Push stats & campaigns
  const [pushStats, setPushStats] = useState<PushStats>({
    totalCookieVisitors: 0,
    browserPushEnabled: 0,
    totalCampaigns: 0,
  });
  const [campaigns, setCampaigns] = useState<PushCampaign[]>([]);
  const [loadingPushStats, setLoadingPushStats] = useState(false);

  // Push composer state
  const [pushTitle, setPushTitle] = useState(
    'New Year & Christmas Flash Deal is Live'
  );
  const [pushMessage, setPushMessage] = useState(
    'Unlock festive savings on Titan Pure Himalayan Shilajit Resin & Honey Sticks before the batch timer ends.'
  );
  const [pushTargetUrl, setPushTargetUrl] = useState('/new-year-sale');
  const [pushCtaLabel, setPushCtaLabel] = useState('Shop New Year Sale');
  const [pushProductId, setPushProductId] = useState('');
  const [pushImageUrl, setPushImageUrl] = useState(
    '/uploads/products/titan-shilajit-resin/trial.jpg?v=20261215'
  );
  const [isSendingPush, setIsSendingPush] = useState(false);

  useEffect(() => {
    if (content.newYearSale) {
      setSaleDraft(content.newYearSale);
    }
  }, [content.newYearSale]);

  const fetchPushStats = useCallback(async () => {
    setLoadingPushStats(true);
    try {
      const res = await authFetch('/api/push/stats');
      if (res.ok) {
        const data = await res.json();
        if (data?.success) {
          setPushStats(
            data.stats || {
              totalCookieVisitors: 0,
              browserPushEnabled: 0,
              totalCampaigns: 0,
            }
          );
          setCampaigns(Array.isArray(data.campaigns) ? data.campaigns : []);
        }
      }
    } catch {
      // ignore fetch error
    } finally {
      setLoadingPushStats(false);
    }
  }, []);

  useEffect(() => {
    fetchPushStats();
  }, [fetchPushStats]);

  const isVisible = Boolean(saleDraft.enabled && !saleDraft.isHidden);

  const handleToggleVisibility = async () => {
    const nextHidden = isVisible;
    const updated: NewYearSaleConfig = {
      ...saleDraft,
      enabled: !nextHidden,
      isHidden: nextHidden,
    };
    setSaleDraft(updated);
    setIsSavingSale(true);
    await updateNewYearSale(updated);
    setIsSavingSale(false);
    onSuccessToast(
      nextHidden
        ? 'New Year Sale page and menu link are now hidden from the website.'
        : 'New Year Sale page and menu link are now live on the website.'
    );
  };

  const handleSaveSaleConfig = async () => {
    setIsSavingSale(true);
    const ok = await updateNewYearSale(saleDraft);
    setIsSavingSale(false);
    if (ok) {
      onSuccessToast('New Year & Christmas Sale schedule and products saved.');
    } else {
      onSuccessToast('Sale settings saved locally. Check MariaDB connection if needed.');
    }
  };

  const handleAddProductToSale = () => {
    const catalogProd = products.find((p) => p.id === selectedCatalogId);
    if (!catalogProd) return;

    const packs = getProductPacks(catalogProd);
    const pack = packs.find((pk) => pk.id === selectedPackId) || packs[0];
    const basePrice = pack?.price || catalogProd.price;
    const baseMrp = pack?.mrp || catalogProd.mrp || Math.round(basePrice * 1.4);
    const suggestedSalePrice = Math.max(199, Math.round(basePrice * 0.85));
    const trialImg =
      resolveMainShopTrialImage(catalogProd.id, products) ||
      pack?.image ||
      catalogProd.image ||
      catalogProd.images?.[0] ||
      '';
    const catalogDosage =
      catalogProd.usage?.map((u) => u.instruction).filter(Boolean).join(' ') || '';

    const newItemId = `nys-${catalogProd.id}-${pack?.id || 'trial'}-${Date.now().toString(36)}`;
    const newItem: NewYearSaleProductItem = {
      id: newItemId,
      productId: catalogProd.id,
      packId: pack?.id || 'trial',
      name: catalogProd.name,
      subtitle: catalogProd.tagline || catalogProd.shortDescription || '',
      packLabel: pack?.label || pack?.name || catalogProd.size,
      qty: pack?.quantityText || catalogProd.size || '',
      servings: catalogProd.servings || '',
      dosage: catalogDosage,
      details: catalogProd.shortDescription || catalogProd.description || '',
      origin: catalogProd.origin || '',
      fulvicContent: catalogProd.fulvicAcidContent || '',
      ingredients: Array.isArray(catalogProd.ingredients)
        ? catalogProd.ingredients.join(', ')
        : '',
      safetyNote: catalogProd.safetyNotes || '',
      image: trialImg,
      customImage: false,
      salePrice: suggestedSalePrice,
      mrp: baseMrp,
      badge: 'New Year Offer',
      stockLimit: 35,
      claimedCount: 12,
    };

    setSaleDraft((prev) => ({
      ...prev,
      products: [...(prev.products || []), newItem],
    }));
    setExpandedItemIds((prev) => ({ ...prev, [newItemId]: true }));
  };

  const handleUpdateSaleItem = (
    itemId: string,
    patch: Partial<NewYearSaleProductItem>
  ) => {
    setSaleDraft((prev) => ({
      ...prev,
      products: (prev.products || []).map((item) =>
        item.id === itemId ? { ...item, ...patch } : item
      ),
    }));
  };

  const handleRemoveSaleItem = (itemId: string) => {
    setSaleDraft((prev) => ({
      ...prev,
      products: (prev.products || []).filter((item) => item.id !== itemId),
    }));
  };

  const handleResetItemToTrialImage = (item: NewYearSaleProductItem) => {
    const trialImg = resolveMainShopTrialImage(item.productId, products);
    if (!trialImg) return;
    handleUpdateSaleItem(item.id, { image: trialImg, customImage: false });
    onSuccessToast('Reset to Main Shop Trial Product image. Click Save to publish.');
  };

  const handleSyncAllImagesToTrial = () => {
    setSaleDraft((prev) => ({
      ...prev,
      products: (prev.products || []).map((item) => {
        const trialImg = resolveMainShopTrialImage(item.productId, products);
        return trialImg
          ? { ...item, image: trialImg, customImage: false }
          : item;
      }),
    }));
    onSuccessToast('All sale items matched to Main Shop Trial Product images. Click Save to publish.');
  };

  const handleUploadItemImage = async (
    item: NewYearSaleProductItem,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingItemId(item.id);
    try {
      const dataUrl = await prepareCrispImageDataUrl(file);
      if (!dataUrl) {
        onSuccessToast('Could not read the selected image file.');
        return;
      }
      const uploadRes = await uploadImageDataUrlToHostinger(dataUrl, file.name, 'products');
      const finalUrl = uploadRes.url || dataUrl;
      handleUpdateSaleItem(item.id, { image: finalUrl, customImage: true });
      onSuccessToast(
        uploadRes.storedOnHostinger
          ? 'Custom image uploaded to Hostinger. Click Save to publish.'
          : 'Custom image prepared. Click Save to publish.'
      );
    } catch {
      onSuccessToast('Image upload failed. Please try another image or paste a URL.');
    } finally {
      setUploadingItemId(null);
      e.target.value = '';
    }
  };

  const toggleItemExpanded = (itemId: string) => {
    setExpandedItemIds((prev) => ({ ...prev, [itemId]: !prev[itemId] }));
  };

  const handlePrefillPushFromProduct = (saleItemId: string) => {
    const item = (saleDraft.products || []).find((p) => p.id === saleItemId);
    if (!item) return;
    setPushProductId(item.productId);
    setPushImageUrl(item.image);
    setPushTargetUrl('/new-year-sale');
    setPushTitle(`New Year Deal: ${item.name} at ₹${item.salePrice}`);
    setPushMessage(
      `Grab ${item.packLabel || 'this festive pack'} for ₹${item.salePrice} (MRP ₹${item.mrp}) before the sale countdown ends!`
    );
    setPushCtaLabel('Claim Sale Price');
  };

  const handleSendPush = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pushTitle.trim() || !pushMessage.trim()) return;
    setIsSendingPush(true);
    try {
      const res = await authFetch('/api/push/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: pushTitle.trim(),
          message: pushMessage.trim(),
          targetUrl: pushTargetUrl.trim() || '/new-year-sale',
          ctaLabel: pushCtaLabel.trim() || 'Shop New Year Sale',
          productId: pushProductId,
          imageUrl: pushImageUrl.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data?.success) {
        if (data.stats) setPushStats(data.stats);
        if (Array.isArray(data.campaigns)) setCampaigns(data.campaigns);
        if (data.campaign) {
          window.dispatchEvent(
            new CustomEvent('titan-push-broadcast', { detail: data.campaign })
          );
        }
        onSuccessToast(
          `Push notification queued for ${data.campaign?.recipientCount || 0} cookie visitors.`
        );
      } else {
        onSuccessToast(data?.error || 'Could not send push notification.');
      }
    } catch {
      onSuccessToast('Network error while broadcasting notification.');
    } finally {
      setIsSendingPush(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner & Quick Hide/Show Control */}
      <div className="bg-[#183D27] text-[#F7F3E8] rounded-sm p-5 sm:p-6 border border-[#B88A32]/40 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-[#D4B66A]">
            <Gift className="w-4 h-4" />
            <span>Festive Campaign &amp; Visitor Push Studio</span>
          </div>
          <h2 className="font-serif text-xl sm:text-2xl font-bold">
            New Year &amp; Christmas Sale Control
          </h2>
          <p className="text-xs sm:text-sm text-[#F7F3E8]/80 max-w-2xl">
            Manage fixed sale countdown timing, add festive discounted products, auto-open the sale on website launch, hide both the page and navigation link anytime, and broadcast push notifications to cookie-consented traffic.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={isSavingSale}
            onClick={handleToggleVisibility}
            className={`px-4 py-2.5 rounded-sm text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-colors cursor-pointer ${
              isVisible
                ? 'bg-[#9B1C2E] hover:bg-[#7d1524] text-white'
                : 'bg-[#B88A32] hover:bg-[#9c7225] text-[#10110F]'
            }`}
          >
            {isVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            <span>{isVisible ? 'Hide Sale Page & Link' : 'Show Sale Page & Link'}</span>
          </button>

          {isVisible && (
            <a
              href="/new-year-sale"
              target="_blank"
              rel="noreferrer"
              className="px-4 py-2.5 rounded-sm bg-white/10 hover:bg-white/20 text-[#F7F3E8] border border-white/20 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors"
            >
              <span>Open Live Sale</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>

      {/* Visibility & Schedule Configuration */}
      <div className="bg-white rounded-sm border border-[#10110F]/10 shadow-sm p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#10110F]/10 pb-4">
          <div className="flex items-center gap-2.5">
            <Clock className="w-5 h-5 text-[#9B1C2E]" />
            <div>
              <h3 className="font-serif text-lg font-bold text-[#10110F]">
                Sale Status, Auto-Launch &amp; Fixed Countdown Timing
              </h3>
              <p className="text-xs text-[#10110F]/60">
                Status:{' '}
                <strong className={isVisible ? 'text-[#183D27]' : 'text-[#9B1C2E]'}>
                  {isVisible
                    ? 'VISIBLE (Page & Navigation Link Active)'
                    : 'HIDDEN (Removed from Website & Navigation)'}
                </strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isSavingSale}
            onClick={handleSaveSaleConfig}
            className="px-5 py-2.5 rounded-sm bg-[#183D27] hover:bg-[#112c1c] text-white text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-colors cursor-pointer shrink-0"
          >
            <Save className="w-4 h-4 text-[#D4B66A]" />
            <span>{isSavingSale ? 'Saving...' : 'Save Sale Page & Products'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <label className="flex items-start gap-3 p-3.5 rounded-sm border border-[#10110F]/10 bg-[#F7F3E8]/40 cursor-pointer">
            <input
              type="checkbox"
              checked={isVisible}
              onChange={(e) =>
                setSaleDraft((prev) => ({
                  ...prev,
                  enabled: e.target.checked,
                  isHidden: !e.target.checked,
                }))
              }
              className="mt-1 accent-[#183D27] w-4 h-4"
            />
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#10110F] block">
                Show Sale Page
              </span>
              <span className="text-[11px] text-[#10110F]/65">
                Uncheck to completely hide /new-year-sale and remove its link from header &amp; footer.
              </span>
            </div>
          </label>

          <label className="flex items-start gap-3 p-3.5 rounded-sm border border-[#10110F]/10 bg-[#F7F3E8]/40 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(saleDraft.autoOpenOnVisit)}
              onChange={(e) =>
                setSaleDraft((prev) => ({
                  ...prev,
                  autoOpenOnVisit: e.target.checked,
                }))
              }
              className="mt-1 accent-[#183D27] w-4 h-4"
            />
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#10110F] block">
                Auto-Open on Website Visit
              </span>
              <span className="text-[11px] text-[#10110F]/65">
                When enabled and visible, visitors landing on / automatically open the New Year Sale first.
              </span>
            </div>
          </label>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#10110F]/70 mb-1.5">
              Sale Start Timing
            </label>
            <input
              type="datetime-local"
              value={toDatetimeLocalValue(saleDraft.startTime)}
              onChange={(e) =>
                setSaleDraft((prev) => ({
                  ...prev,
                  startTime: fromDatetimeLocalValue(e.target.value, prev.startTime),
                }))
              }
              className="w-full px-3 py-2 text-xs border border-[#10110F]/20 rounded-sm bg-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#10110F]/70 mb-1.5">
              Sale End Timing (Countdown Target)
            </label>
            <input
              type="datetime-local"
              value={toDatetimeLocalValue(saleDraft.endTime)}
              onChange={(e) =>
                setSaleDraft((prev) => ({
                  ...prev,
                  endTime: fromDatetimeLocalValue(e.target.value, prev.endTime),
                }))
              }
              className="w-full px-3 py-2 text-xs border border-[#10110F]/20 rounded-sm bg-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#10110F]/70 mb-1">
              Menu / Sale Page Name
            </label>
            <input
              type="text"
              value={saleDraft.navLabel || ''}
              onChange={(e) =>
                setSaleDraft((prev) => ({ ...prev, navLabel: e.target.value }))
              }
              placeholder="New Year Sale"
              className="w-full px-3 py-2 text-sm border border-[#10110F]/20 rounded-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#10110F]/70 mb-1">
              Festive Ribbon Tag
            </label>
            <input
              type="text"
              value={saleDraft.badgeText || ''}
              onChange={(e) =>
                setSaleDraft((prev) => ({ ...prev, badgeText: e.target.value }))
              }
              placeholder="Christmas & New Year Limited Release"
              className="w-full px-3 py-2 text-sm border border-[#10110F]/20 rounded-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#10110F]/70 mb-1">
              Hero Headline
            </label>
            <input
              type="text"
              value={saleDraft.headline || ''}
              onChange={(e) =>
                setSaleDraft((prev) => ({ ...prev, headline: e.target.value }))
              }
              className="w-full px-3 py-2 text-sm border border-[#10110F]/20 rounded-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#10110F]/70 mb-1">
              Promo Code Note (shown above products)
            </label>
            <input
              type="text"
              value={saleDraft.promoCodeNote || ''}
              onChange={(e) =>
                setSaleDraft((prev) => ({ ...prev, promoCodeNote: e.target.value }))
              }
              className="w-full px-3 py-2 text-sm border border-[#10110F]/20 rounded-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#10110F]/70 mb-1">
              Hero Subheadline
            </label>
            <textarea
              rows={2}
              value={saleDraft.subheadline || ''}
              onChange={(e) =>
                setSaleDraft((prev) => ({ ...prev, subheadline: e.target.value }))
              }
              className="w-full px-3 py-2 text-xs border border-[#10110F]/20 rounded-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#10110F]/70 mb-1">
              Curiosity Urgency Teaser
            </label>
            <textarea
              rows={2}
              value={saleDraft.curiosityTeaser || ''}
              onChange={(e) =>
                setSaleDraft((prev) => ({ ...prev, curiosityTeaser: e.target.value }))
              }
              className="w-full px-3 py-2 text-xs border border-[#10110F]/20 rounded-sm"
            />
          </div>
        </div>
      </div>

      {/* Sale Products Manager */}
      <div className="bg-white rounded-sm border border-[#10110F]/10 shadow-sm p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-[#10110F]/10 pb-4">
          <div>
            <h3 className="font-serif text-lg font-bold text-[#10110F] flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#B88A32]" />
              <span>Sale Products &amp; Special Pricing ({(saleDraft.products || []).length})</span>
            </h3>
            <p className="text-xs text-[#10110F]/65">
              Sale prices set here are automatically honored in Cart, Checkout, Razorpay, COD, and Tax Invoice billing during the active sale window.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedCatalogId}
              onChange={(e) => setSelectedCatalogId(e.target.value)}
              className="px-3 py-2 text-xs border border-[#10110F]/20 rounded-sm bg-white max-w-[230px]"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <select
              value={selectedPackId}
              onChange={(e) => setSelectedPackId(e.target.value as PackType)}
              className="px-3 py-2 text-xs border border-[#10110F]/20 rounded-sm bg-white"
            >
              <option value="trial">Trial Pack</option>
              <option value="popular">Popular Pack</option>
              <option value="supersaver">Value / Super Saver Pack</option>
            </select>
            <button
              type="button"
              onClick={handleAddProductToSale}
              className="px-4 py-2 rounded-sm bg-[#9B1C2E] hover:bg-[#7d1524] text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add to Sale</span>
            </button>
            {(saleDraft.products || []).length > 0 && (
              <button
                type="button"
                onClick={handleSyncAllImagesToTrial}
                className="px-3 py-2 rounded-sm border border-[#183D27]/30 bg-[#F7F3E8] hover:bg-[#183D27] hover:text-white text-[#183D27] text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Set every New Year Sale card to use the Main Shop Trial Product photo"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Sync All to Trial Pics</span>
              </button>
            )}
          </div>
        </div>

        {(saleDraft.products || []).length === 0 ? (
          <div className="p-8 text-center border border-dashed border-[#10110F]/20 rounded-sm text-xs text-[#10110F]/60">
            No sale products configured yet. Select a product above and click &ldquo;Add to Sale&rdquo;.
          </div>
        ) : (
          <div className="space-y-4">
            {(saleDraft.products || []).map((item) => {
              const trialPicFallback = resolveMainShopTrialImage(item.productId, products);
              const resolvedThumb = normalizeImageUrl(item.image || trialPicFallback);
              const isExpanded = expandedItemIds[item.id] ?? true;

              return (
                <div
                  key={item.id}
                  className="p-4 sm:p-5 rounded-sm border border-[#10110F]/15 bg-[#F7F3E8]/35 space-y-4"
                >
                  <div className="grid grid-cols-1 lg:grid-cols-[110px_1fr_auto] gap-4 items-start">
                    <div className="space-y-1.5">
                      <div className="w-24 h-24 rounded-sm border border-[#10110F]/15 bg-white p-1 overflow-hidden flex items-center justify-center">
                        {resolvedThumb ? (
                          <img
                            key={resolvedThumb}
                            src={resolvedThumb}
                            alt={item.name}
                            onError={(e) => handleImageError(e, trialPicFallback)}
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <span className="text-[10px] text-[#10110F]/45 text-center px-1">
                            No Image
                          </span>
                        )}
                      </div>
                      <label className="w-24 px-2 py-1 rounded-sm border border-[#10110F]/20 bg-white hover:bg-[#F7F3E8] text-[10px] font-bold uppercase tracking-wider text-[#10110F] flex items-center justify-center gap-1 cursor-pointer">
                        <Upload className="w-3 h-3" />
                        <span>{uploadingItemId === item.id ? 'Wait...' : 'Upload'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleUploadItemImage(item, e)}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => handleResetItemToTrialImage(item)}
                        className="w-24 px-2 py-1 rounded-sm border border-[#183D27]/25 bg-white hover:bg-[#183D27] hover:text-white text-[10px] font-semibold text-[#183D27] transition-colors cursor-pointer"
                        title="Use Trial Product Image from Main Shop"
                      >
                        Trial Pic
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-[#10110F]/60 mb-1">
                          Product Title
                        </label>
                        <input
                          type="text"
                          value={item.name}
                          onChange={(e) =>
                            handleUpdateSaleItem(item.id, { name: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 text-xs border border-[#10110F]/20 rounded-sm bg-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-[#10110F]/60 mb-1">
                          Pack Label (shown on card &amp; cart)
                        </label>
                        <input
                          type="text"
                          value={item.packLabel || ''}
                          onChange={(e) =>
                            handleUpdateSaleItem(item.id, { packLabel: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 text-xs border border-[#10110F]/20 rounded-sm bg-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-[#10110F]/60 mb-1">
                          Linked Catalog Pack
                        </label>
                        <select
                          value={item.packId || 'trial'}
                          onChange={(e) =>
                            handleUpdateSaleItem(item.id, {
                              packId: e.target.value as PackType,
                            })
                          }
                          className="w-full px-2.5 py-1.5 text-xs border border-[#10110F]/20 rounded-sm bg-white"
                        >
                          <option value="trial">Trial Pack</option>
                          <option value="popular">Popular Pack</option>
                          <option value="supersaver">Value Pack</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-[#10110F]/60 mb-1">
                          Quantity (Qty / Weight)
                        </label>
                        <input
                          type="text"
                          value={item.qty || ''}
                          onChange={(e) =>
                            handleUpdateSaleItem(item.id, { qty: e.target.value })
                          }
                          placeholder="e.g. 10g Glass Jar / 30 Sticks Box"
                          className="w-full px-2.5 py-1.5 text-xs border border-[#10110F]/20 rounded-sm bg-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-[#10110F]/60 mb-1">
                          Servings
                        </label>
                        <input
                          type="text"
                          value={item.servings || ''}
                          onChange={(e) =>
                            handleUpdateSaleItem(item.id, { servings: e.target.value })
                          }
                          placeholder="e.g. 20–40 Servings"
                          className="w-full px-2.5 py-1.5 text-xs border border-[#10110F]/20 rounded-sm bg-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-[#10110F]/60 mb-1">
                          Sale Price (₹)
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={item.salePrice}
                          onChange={(e) =>
                            handleUpdateSaleItem(item.id, {
                              salePrice: Math.max(1, Number(e.target.value) || 1),
                            })
                          }
                          className="w-full px-2.5 py-1.5 text-xs font-bold border border-[#10110F]/20 rounded-sm bg-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-[#10110F]/60 mb-1">
                          MRP (₹)
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={item.mrp}
                          onChange={(e) =>
                            handleUpdateSaleItem(item.id, {
                              mrp: Math.max(1, Number(e.target.value) || 1),
                            })
                          }
                          className="w-full px-2.5 py-1.5 text-xs border border-[#10110F]/20 rounded-sm bg-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-[#10110F]/60 mb-1">
                          Festive Tag
                        </label>
                        <input
                          type="text"
                          value={item.badge || ''}
                          onChange={(e) =>
                            handleUpdateSaleItem(item.id, { badge: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 text-xs border border-[#10110F]/20 rounded-sm bg-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-[#10110F]/60 mb-1">
                          Vault Stock / Claimed
                        </label>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min={1}
                            value={item.stockLimit || 30}
                            onChange={(e) =>
                              handleUpdateSaleItem(item.id, {
                                stockLimit: Math.max(1, Number(e.target.value) || 1),
                              })
                            }
                            title="Total Stock Limit"
                            className="w-1/2 px-2 py-1.5 text-xs border border-[#10110F]/20 rounded-sm bg-white"
                          />
                          <input
                            type="number"
                            min={0}
                            value={item.claimedCount || 0}
                            onChange={(e) =>
                              handleUpdateSaleItem(item.id, {
                                claimedCount: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            title="Already Claimed"
                            className="w-1/2 px-2 py-1.5 text-xs border border-[#10110F]/20 rounded-sm bg-white"
                          />
                        </div>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-[#10110F]/60 mb-1">
                          Image Path / URL (defaults to Main Shop Trial Pic)
                        </label>
                        <input
                          type="text"
                          value={item.image}
                          onChange={(e) =>
                            handleUpdateSaleItem(item.id, {
                              image: e.target.value,
                              customImage: true,
                            })
                          }
                          className="w-full px-2.5 py-1.5 text-xs border border-[#10110F]/20 rounded-sm bg-white"
                        />
                      </div>
                    </div>

                    <div className="flex lg:flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => toggleItemExpanded(item.id)}
                        className="px-3 py-1.5 rounded-sm border border-[#10110F]/20 bg-white hover:bg-[#F7F3E8] text-[11px] font-semibold text-[#10110F] transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                        <span>{isExpanded ? 'Hide Details' : 'Edit Details'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePrefillPushFromProduct(item.id)}
                        className="px-3 py-1.5 rounded-sm border border-[#183D27]/30 bg-white hover:bg-[#183D27] hover:text-white text-[11px] font-semibold text-[#183D27] transition-colors flex items-center gap-1 cursor-pointer"
                        title="Promote this item in Push Notification Composer"
                      >
                        <Bell className="w-3.5 h-3.5" />
                        <span>Promote</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveSaleItem(item.id)}
                        className="px-3 py-1.5 rounded-sm border border-red-200 bg-red-50 hover:bg-red-600 hover:text-white text-[11px] font-semibold text-red-700 transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="pt-3 border-t border-[#10110F]/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      <div className="sm:col-span-2 lg:col-span-3">
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-[#10110F]/60 mb-1">
                          Short Subtitle (shown directly below product title)
                        </label>
                        <input
                          type="text"
                          value={item.subtitle || ''}
                          onChange={(e) =>
                            handleUpdateSaleItem(item.id, { subtitle: e.target.value })
                          }
                          placeholder="e.g. 10g Amber Glass Jar + Steel Spoon · 70%+ Fulvic Acid"
                          className="w-full px-2.5 py-1.5 text-xs border border-[#10110F]/20 rounded-sm bg-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-[#10110F]/60 mb-1">
                          Dosage &amp; How to Use
                        </label>
                        <textarea
                          rows={3}
                          value={item.dosage || ''}
                          onChange={(e) =>
                            handleUpdateSaleItem(item.id, { dosage: e.target.value })
                          }
                          placeholder="Recommended daily serving and instructions..."
                          className="w-full px-2.5 py-1.5 text-xs border border-[#10110F]/20 rounded-sm bg-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-[#10110F]/60 mb-1">
                          Full Product Details &amp; Highlights
                        </label>
                        <textarea
                          rows={3}
                          value={item.details || ''}
                          onChange={(e) =>
                            handleUpdateSaleItem(item.id, { details: e.target.value })
                          }
                          placeholder="Purification, potency, and product description..."
                          className="w-full px-2.5 py-1.5 text-xs border border-[#10110F]/20 rounded-sm bg-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-[#10110F]/60 mb-1">
                          Ingredients
                        </label>
                        <textarea
                          rows={3}
                          value={item.ingredients || ''}
                          onChange={(e) =>
                            handleUpdateSaleItem(item.id, { ingredients: e.target.value })
                          }
                          placeholder="Key natural ingredients..."
                          className="w-full px-2.5 py-1.5 text-xs border border-[#10110F]/20 rounded-sm bg-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-[#10110F]/60 mb-1">
                          Fulvic Content / Strength
                        </label>
                        <input
                          type="text"
                          value={item.fulvicContent || ''}
                          onChange={(e) =>
                            handleUpdateSaleItem(item.id, { fulvicContent: e.target.value })
                          }
                          placeholder="e.g. 70%+ Lab Certified Fulvic Acid"
                          className="w-full px-2.5 py-1.5 text-xs border border-[#10110F]/20 rounded-sm bg-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-[#10110F]/60 mb-1">
                          Source Origin
                        </label>
                        <input
                          type="text"
                          value={item.origin || ''}
                          onChange={(e) =>
                            handleUpdateSaleItem(item.id, { origin: e.target.value })
                          }
                          placeholder="e.g. High Himalayas (16,000+ ft)"
                          className="w-full px-2.5 py-1.5 text-xs border border-[#10110F]/20 rounded-sm bg-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-[#10110F]/60 mb-1">
                          Safety &amp; Storage Note
                        </label>
                        <input
                          type="text"
                          value={item.safetyNote || ''}
                          onChange={(e) =>
                            handleUpdateSaleItem(item.id, { safetyNote: e.target.value })
                          }
                          placeholder="e.g. NABL lab verified. Store in a cool dry place."
                          className="w-full px-2.5 py-1.5 text-xs border border-[#10110F]/20 rounded-sm bg-white"
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Visitor Cookie Capture Analytics & Push Notification Broadcast */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-sm border border-[#10110F]/10 shadow-sm p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-[#10110F]/10 pb-4">
            <div className="flex items-center gap-2.5">
              <Bell className="w-5 h-5 text-[#183D27]" />
              <div>
                <h3 className="font-serif text-lg font-bold text-[#10110F]">
                  Visitor Cookie &amp; Push Notification Broadcaster
                </h3>
                <p className="text-xs text-[#10110F]/60">
                  Send instant deal notifications to visitors captured via site cookies and browser alerts.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={fetchPushStats}
              disabled={loadingPushStats}
              className="p-2 rounded-sm border border-[#10110F]/15 hover:bg-[#F7F3E8] text-[#10110F] cursor-pointer"
              title="Refresh visitor counts"
            >
              <RefreshCw
                className={`w-4 h-4 ${loadingPushStats ? 'animate-spin' : ''}`}
              />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="p-3.5 rounded-sm border border-[#10110F]/10 bg-[#F7F3E8]/50">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#10110F]/60">
                <Cookie className="w-3.5 h-3.5 text-[#B88A32]" />
                <span>Cookie Visitors</span>
              </div>
              <p className="mt-1 font-serif text-2xl font-bold tabular-nums text-[#183D27]">
                {pushStats.totalCookieVisitors}
              </p>
            </div>
            <div className="p-3.5 rounded-sm border border-[#10110F]/10 bg-[#F7F3E8]/50">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#10110F]/60">
                <Bell className="w-3.5 h-3.5 text-[#183D27]" />
                <span>Push Granted</span>
              </div>
              <p className="mt-1 font-serif text-2xl font-bold tabular-nums text-[#183D27]">
                {pushStats.browserPushEnabled}
              </p>
            </div>
            <div className="p-3.5 rounded-sm border border-[#10110F]/10 bg-[#F7F3E8]/50">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#10110F]/60">
                <Send className="w-3.5 h-3.5 text-[#9B1C2E]" />
                <span>Alerts Sent</span>
              </div>
              <p className="mt-1 font-serif text-2xl font-bold tabular-nums text-[#10110F]">
                {pushStats.totalCampaigns}
              </p>
            </div>
          </div>

          <form onSubmit={handleSendPush} className="space-y-3.5">
            {(saleDraft.products || []).length > 0 && (
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#10110F]/70 mb-1">
                  Quick-Fill From Sale Product
                </label>
                <select
                  defaultValue=""
                  onChange={(e) => {
                    if (e.target.value) handlePrefillPushFromProduct(e.target.value);
                  }}
                  className="w-full px-3 py-2 text-xs border border-[#10110F]/20 rounded-sm bg-white"
                >
                  <option value="">-- Choose a sale item to auto-fill alert --</option>
                  {(saleDraft.products || []).map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} ({item.packLabel}) — ₹{item.salePrice}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#10110F]/70 mb-1">
                Notification Headline
              </label>
              <input
                type="text"
                required
                value={pushTitle}
                onChange={(e) => setPushTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#10110F]/20 rounded-sm"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#10110F]/70 mb-1">
                Offer Message
              </label>
              <textarea
                rows={3}
                required
                value={pushMessage}
                onChange={(e) => setPushMessage(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#10110F]/20 rounded-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#10110F]/70 mb-1">
                  Landing Link
                </label>
                <input
                  type="text"
                  value={pushTargetUrl}
                  onChange={(e) => setPushTargetUrl(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs border border-[#10110F]/20 rounded-sm"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#10110F]/70 mb-1">
                  Button Label
                </label>
                <input
                  type="text"
                  value={pushCtaLabel}
                  onChange={(e) => setPushCtaLabel(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs border border-[#10110F]/20 rounded-sm"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#10110F]/70 mb-1">
                  Thumbnail Image URL
                </label>
                <input
                  type="text"
                  value={pushImageUrl}
                  onChange={(e) => setPushImageUrl(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs border border-[#10110F]/20 rounded-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSendingPush}
              className="w-full py-3 rounded-sm bg-[#9B1C2E] hover:bg-[#7d1524] text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>
                {isSendingPush
                  ? 'Sending Push Notification...'
                  : 'Send Push Notification to Website Visitors'}
              </span>
            </button>
          </form>
        </div>

        {/* Campaign History */}
        <div className="lg:col-span-5 bg-white rounded-sm border border-[#10110F]/10 shadow-sm p-5 sm:p-6 space-y-4">
          <div className="border-b border-[#10110F]/10 pb-3">
            <h3 className="font-serif text-lg font-bold text-[#10110F]">
              Sent Push Campaigns ({campaigns.length})
            </h3>
            <p className="text-xs text-[#10110F]/60">
              Latest sale alerts delivered to visitors with active site cookies.
            </p>
          </div>

          {campaigns.length === 0 ? (
            <div className="p-6 text-center border border-dashed border-[#10110F]/15 rounded-sm text-xs text-[#10110F]/55">
              No push notifications sent yet. Compose and send your first New Year Sale alert on the left.
            </div>
          ) : (
            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {campaigns.map((camp) => (
                <div
                  key={camp.id}
                  className="p-3.5 rounded-sm border border-[#10110F]/10 bg-[#F7F3E8]/35 space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-serif text-sm font-bold text-[#10110F]">
                      {camp.title}
                    </h4>
                    <span className="text-[10px] font-mono text-[#183D27] shrink-0">
                      {camp.recipientCount} visitors
                    </span>
                  </div>
                  <p className="text-xs text-[#10110F]/70 leading-relaxed">
                    {camp.message}
                  </p>
                  <div className="flex items-center justify-between text-[10px] text-[#10110F]/50 pt-1">
                    <span>Link: {camp.targetUrl}</span>
                    <span>
                      {new Date(camp.createdAt).toLocaleString('en-IN', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
