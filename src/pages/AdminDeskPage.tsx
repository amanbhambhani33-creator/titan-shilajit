import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Package,
  Plus,
  Trash2,
  Edit3,
  Sliders,
  Layers,
  Image as ImageIcon,
  FileText,
  Save,
  RotateCcw,
  CheckCircle2,
  Play,
  ArrowRight,
  ExternalLink,
  ShieldCheck,
  Eye,
  EyeOff,
  AlertCircle,
  HelpCircle,
  Tag,
  DollarSign,
  Lock,
  Mail,
  LogOut,
  CloudCheck,
  Cloud,
  KeyRound,
  UserCheck,
  ShieldAlert,
  Ban,
  Unlock,
  Users,
  Crown,
  Star,
  Upload,
  X,
  Check,
  Server,
  Type,
  Globe,
  Bot,
  PhoneCall,
  LayoutGrid,
  Gift,
} from 'lucide-react';
import { useStoreContent, HeroBannerConfig, LaunchBannerConfig, BrandStoryConfig } from '../context/StoreContentContext';
import { useAuth } from '../context/AuthContext';
import { Product, Review, ProductPack } from '../types';
import { getProductPacks } from '../utils/productPacks';
import { AdminLoginGate } from '../components/AdminLoginGate';
import { AdminRBACSection } from '../components/AdminRBACSection';
import { AdminQualityTrustSection } from '../components/AdminQualityTrustSection';
import { AdminPictureTransitionSection } from '../components/AdminPictureTransitionSection';
import { AdminReviewsSection } from '../components/AdminReviewsSection';
import { AdminProductImageUploader } from '../components/AdminProductImageUploader';
import { AdminOrdersSection } from '../components/AdminOrdersSection';
import { AdminBrandLogoSection } from '../components/AdminBrandLogoSection';
import { AdminHostingerSection } from '../components/AdminHostingerSection';
import { AdminCouponsSection } from '../components/AdminCouponsSection';
import { AdminBannerGuideSection } from '../components/AdminBannerGuideSection';
import { AdminFontSection } from '../components/AdminFontSection';
import { AdminFaqSection } from '../components/AdminFaqSection';
import { AdminSeoMasterSection } from '../components/AdminSeoMasterSection';
import { AdminContactSection } from '../components/AdminContactSection';
import { AdminHomepageProductsSection } from '../components/AdminHomepageProductsSection';
import { AdminNewYearSaleSection } from '../components/AdminNewYearSaleSection';
import { AdminGallerySection } from '../components/AdminGallerySection';
import {
  normalizeImageUrl,
  handleImageError,
  uploadImageDataUrlToHostinger,
  prepareCrispImageDataUrl,
} from '../utils/imageUrl';
import { authFetch } from '../utils/authSession';

export const AdminDeskPage: React.FC = () => {
  const {
    user,
    isAdmin,
    loading: authLoading,
    currentProfile,
    isSuperAdmin,
    hasPermission,
    accessRequests,
    signOut,
  } = useAuth();

  const {
    products,
    content,
    storeOffers,
    updateStoreOffers,
    isFirebaseSynced,
    addProduct,
    updateProduct,
    updateProductStock,
    toggleProductInStock,
    deleteProduct,
    resetProductsToDefault,
    lowStockProducts,
    lowStockCount,
    orders,
    updateHeroBanner,
    updateLaunchBanner,
    updateAnnouncementBar,
    updateBrandStory,
    updateTrustStripItem,
    updatePageContent,
    updateQualityTrust,
    updateQualityTrustCard,
    addQualityTrustCard,
    deleteQualityTrustCard,
    resetQualityTrustToDefault,
    updateProductBenefits,
    updateProductBenefitCard,
    resetProductBenefitsToDefault,
    saveAllToFirebase,
    resetAllContent,
    triggerSplash,
    faqs,
    reviews,
    addReview,
    updateReview,
    deleteReview,
    resetReviewsToDefault,
    refreshReviews,
    refreshStoreData,
    clearStoreCache,
  } = useStoreContent();

  const [activeTab, setActiveTab] = useState<'products' | 'homepage-products' | 'new-year-sale' | 'banners' | 'gallery' | 'contact' | 'quality' | 'developer' | 'rbac' | 'settings' | 'orders' | 'reviews' | 'coupons' | 'hostinger' | 'faq' | 'seo' | 'fonts'>('products');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isCloudSyncing, setIsCloudSyncing] = useState(false);
  const [offersForm, setOffersForm] = useState(storeOffers);
  const [isSavingOffers, setIsSavingOffers] = useState(false);
  const navigate = useNavigate();

  React.useEffect(() => {
    setOffersForm(storeOffers);
  }, [storeOffers]);

  // Edit Product Modal / Drawer State
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [selectedPackPhotoTab, setSelectedPackPhotoTab] = useState<number>(0);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);

  // Raw textarea & numeric string drafts so typing newlines or clearing digits works naturally
  const [editIngredientsText, setEditIngredientsText] = useState('');
  const [editQualityNotesText, setEditQualityNotesText] = useState('');
  const [newIngredientsText, setNewIngredientsText] = useState('');
  const [newQualityNotesText, setNewQualityNotesText] = useState('');
  const [editNumDrafts, setEditNumDrafts] = useState<Record<string, string>>({});
  const [newNumDrafts, setNewNumDrafts] = useState<Record<string, string>>({});

  const [isClearingCache, setIsClearingCache] = useState(false);

  const openEditProductModal = (p: Product) => {
    const currentP: Product = {
      ...p,
      packs: p.packs && p.packs.length > 0 ? p.packs : getProductPacks(p),
    };
    setEditingProduct(currentP);
    setEditIngredientsText((currentP.ingredients || []).join('\n'));
    setEditQualityNotesText((currentP.qualityNotes || []).join('\n'));
    setEditNumDrafts({});
    setSelectedPackPhotoTab(0);
  };

  const openAddProductModal = () => {
    setNewIngredientsText((newProductForm.ingredients || []).join('\n'));
    setNewQualityNotesText((newProductForm.qualityNotes || []).join('\n'));
    setNewNumDrafts({});
    setIsAddingNew(true);
  };

  const handleClearCacheAction = async () => {
    setIsClearingCache(true);
    try {
      await clearStoreCache();
      showToast('Store, image & browser caches cleared cleanly and refreshed from live catalog.');
    } catch {
      showToast('Local cache cleared.');
    } finally {
      setIsClearingCache(false);
    }
  };

  // New Product Template
  const [newProductForm, setNewProductForm] = useState<Partial<Product>>({
    name: '',
    slug: '',
    category: 'resin',
    tagline: '',
    badgeTag: 'none',
    price: 1499,
    mrp: 1999,
    discount: '25% OFF',
    size: '20g Jar',
    servings: '40–50 Servings',
    rating: 5.0,
    reviewCount: 1,
    inStock: true,
    stockQty: 50,
    image: '',
    images: [],
    shortDescription: '',
    description: '',
    origin: '',
    elevation: '',
    fulvicAcidContent: '',
    ingredients: [],
    benefits: [],
    usage: [],
    qualityNotes: [],
    safetyNotes: '',
  });

  const showToast = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => {
      setSuccessMessage(null);
    }, 3500);
  };

  const handleCloudSync = async () => {
    setIsCloudSyncing(true);
    const success = await saveAllToFirebase();
    setIsCloudSyncing(false);
    if (success) {
      showToast('All changes & catalog successfully synced to Hostinger MariaDB!');
    } else {
      showToast('Saved locally. Check Hostinger MariaDB server connection to persist.');
    }
  };

  // Handle saving product edits with automatic Hostinger image persistence & pricing pack synchronization
  const handleSaveProductEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;

    const productFolder = `products/${editingProduct.slug || editingProduct.id || 'product'}`;
    let uploadWarning: string | null = null;

    const persistIfDataUrl = async (rawUrl: string, label: string, subFolder = productFolder) => {
      const normalized = normalizeImageUrl(rawUrl);
      if (!normalized) return '';
      if (!normalized.startsWith('data:image')) return normalized;
      const up = await uploadImageDataUrlToHostinger(normalized, `${label}-${Date.now()}.jpg`, subFolder);
      if (up.success && up.storedOnHostinger && up.url) {
        return up.url;
      }
      uploadWarning = up.error || 'Could not hold uploaded picture on Hostinger /uploads.';
      return '';
    };

    const rawImgs = (editingProduct.images || []).filter(Boolean);
    const resolvedImgs: string[] = [];
    for (let i = 0; i < rawImgs.length; i++) {
      const saved = await persistIfDataUrl(rawImgs[i], `gallery-${i + 1}`);
      if (saved) resolvedImgs.push(saved);
    }

    // If explicit cover image is given, make sure it takes priority and sits at position 0
    const explicitCover = editingProduct.image
      ? await persistIfDataUrl(editingProduct.image, 'cover')
      : '';
    const primaryImg = explicitCover || resolvedImgs[0] || '';
    if (primaryImg && resolvedImgs[0] !== primaryImg) {
      resolvedImgs.unshift(primaryImg);
    }
    const cleanImgs = Array.from(new Set(resolvedImgs));

    // Clean up packs so pricing packs always have the right images and synchronized pricing
    const currentPacks = (editingProduct.packs && editingProduct.packs.length > 0)
      ? editingProduct.packs
      : getProductPacks(editingProduct);

    const cleanPacks: ProductPack[] = [];
    for (let i = 0; i < currentPacks.length; i++) {
      const pack = currentPacks[i];
      const pImg = pack.image
        ? await persistIfDataUrl(pack.image, `pack-${pack.id || i + 1}`, `${productFolder}/packs`)
        : '';
      cleanPacks.push({
        ...pack,
        price: Number(pack.price) || Number(editingProduct.price),
        mrp: Number(pack.mrp) || Number(editingProduct.mrp) || Math.round(Number(pack.price || editingProduct.price) * 1.35),
        image: pImg || primaryImg,
      });
    }

    if (uploadWarning) {
      showToast(uploadWarning);
      return;
    }

    const trialImg = cleanPacks[0]?.image || primaryImg;
    const popularImg = cleanPacks[1]?.image || primaryImg;

    const parsedIngredients = editIngredientsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const parsedQualityNotes = editQualityNotesText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const updatedProduct: Product = {
      ...editingProduct,
      price: Math.max(1, Number(editingProduct.price) || 1),
      mrp: editingProduct.mrp ? Math.max(1, Number(editingProduct.mrp)) : undefined,
      ingredients: parsedIngredients,
      qualityNotes: parsedQualityNotes,
      returnPolicy: editingProduct.safetyNotes ?? '',
      image: primaryImg,
      images: cleanImgs,
      packs: cleanPacks,
      homepageImages: {
        ...(editingProduct.homepageImages || {}),
        coverImage: primaryImg,
        trialImage: trialImg,
        popularImage: popularImg,
        galleryImages: cleanImgs,
      },
    };

    const ok = await updateProduct(updatedProduct.id, updatedProduct);
    if (ok) {
      setEditingProduct(null);
      setEditNumDrafts({});
      showToast('Product, original-quality images & pricing saved to Hostinger!');
    } else {
      showToast('Could not persist to Hostinger server — verify admin session and try again.');
    }
  };

  // Handle adding new product
  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProductForm.name || !newProductForm.price) {
      showToast('Please fill out product name and price.');
      return;
    }

    const generatedSlug = (newProductForm.slug || newProductForm.name || 'product')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const productFolder = `products/${generatedSlug || 'new-product'}`;
    let uploadWarning: string | null = null;
    const persistIfDataUrl = async (rawUrl: string, label: string) => {
      const normalized = normalizeImageUrl(rawUrl);
      if (!normalized) return '';
      if (!normalized.startsWith('data:image')) return normalized;
      const up = await uploadImageDataUrlToHostinger(normalized, `${label}-${Date.now()}.jpg`, productFolder);
      if (up.success && up.storedOnHostinger && up.url) return up.url;
      uploadWarning = up.error || 'Could not hold uploaded picture on Hostinger /uploads.';
      return '';
    };

    const rawImgs = (newProductForm.images || []).filter(Boolean);
    const cleanImages: string[] = [];
    for (let i = 0; i < rawImgs.length; i++) {
      const saved = await persistIfDataUrl(rawImgs[i], `gallery-${i + 1}`);
      if (saved) cleanImages.push(saved);
    }
    const explicitPrimary = newProductForm.image ? await persistIfDataUrl(newProductForm.image, 'cover') : '';
    const primaryImg = cleanImages[0] || explicitPrimary || '';
    if (uploadWarning) {
      showToast(uploadWarning);
      return;
    }

    const basePrice = Number(newProductForm.price) || 1499;
    const baseMrp = Number(newProductForm.mrp) || Math.round(basePrice * 1.35);

    const initialPacks: ProductPack[] = [
      {
        id: 'trial',
        name: 'Trial Pack',
        label: 'Trial Pack',
        quantityText: `${newProductForm.size || 'Standard'} (Trial)`,
        price: Math.round(basePrice * 0.7),
        mrp: Math.round(basePrice * 0.7 * 1.4),
        discount: '30% OFF',
        image: primaryImg,
        badge: 'STARTER TRIAL',
        savings: 'Save ₹300',
      },
      {
        id: 'popular',
        name: 'Most Popular Pack',
        label: 'Most Popular Pack',
        quantityText: `${newProductForm.size || 'Standard'} (Most Popular)`,
        price: basePrice,
        mrp: baseMrp,
        discount: newProductForm.discount || '25% OFF',
        image: primaryImg,
        badge: 'MOST POPULAR',
        savings: 'Save ₹500',
        isPopular: true,
      },
      {
        id: 'supersaver',
        name: 'Supersaver Pack',
        label: 'Supersaver Pack',
        quantityText: `Dual Value Pack (2x ${newProductForm.size || 'Standard'})`,
        price: Math.round(basePrice * 1.75),
        mrp: Math.round(basePrice * 1.75 * 1.45),
        discount: '35% OFF',
        image: primaryImg,
        badge: 'SUPERSAVER',
        savings: 'Save ₹1,000',
      },
    ];

    const productToAdd: Product = {
      id: `titan-custom-${Date.now()}`,
      name: newProductForm.name || 'Titan Shilajit Product',
      slug: generatedSlug,
      category: (newProductForm.category as any) || 'resin',
      tagline: newProductForm.tagline ?? '',
      badgeTag: (newProductForm.badgeTag as any) || 'none',
      price: basePrice,
      mrp: baseMrp,
      discount: newProductForm.discount ?? '',
      size: newProductForm.size ?? '',
      servings: newProductForm.servings ?? '',
      rating: Number(newProductForm.rating) || 5.0,
      reviewCount: Number(newProductForm.reviewCount) || 1,
      inStock: newProductForm.inStock !== false && (Number(newProductForm.stockQty) > 0 || newProductForm.stockQty === undefined),
      stockQty: newProductForm.stockQty !== undefined ? Number(newProductForm.stockQty) : 50,
      image: primaryImg,
      images: cleanImages,
      packs: initialPacks,
      shortDescription: newProductForm.shortDescription ?? '',
      description: newProductForm.description ?? '',
      origin: newProductForm.origin ?? '',
      elevation: newProductForm.elevation ?? '',
      fulvicAcidContent: newProductForm.fulvicAcidContent ?? '',
      ingredients: newIngredientsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      benefits: Array.isArray(newProductForm.benefits) ? newProductForm.benefits : [],
      usage: Array.isArray(newProductForm.usage) ? newProductForm.usage : [],
      qualityNotes: newQualityNotesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      safetyNotes: newProductForm.safetyNotes ?? '',
      returnPolicy: newProductForm.safetyNotes ?? '',
    };

    const ok = await addProduct(productToAdd);
    if (!ok) {
      showToast('Failed to save new product to Hostinger server. Please retry.');
      return;
    }
    setIsAddingNew(false);
    setNewNumDrafts({});
    showToast('New product & images saved to Hostinger catalog!');
  };

  const handleSignOutDesk = () => {
    signOut();
    showToast('Signed out of admin desk.');
    navigate('/');
  };

  // IF NOT AUTHENTICATED: SHOW RBAC LOGIN GATE (Sign in / Request access / Check status)
  if (!isAdmin && !authLoading) {
    return <AdminLoginGate onSuccessToast={showToast} />;
  }

  return (
    <div id="admin-desk-page" className="min-h-screen pt-24 pb-20 bg-[#F7F3E8] text-[#10110F]">
      {/* Toast Notification */}
      {successMessage && (
        <div className="fixed top-24 right-6 z-50 bg-[#183D27] text-[#F7F3E8] px-5 py-3 rounded-sm shadow-2xl border border-[#B88A32] flex items-center gap-3 animate-in fade-in slide-in-from-top duration-200">
          <CheckCircle2 className="w-5 h-5 text-[#D4B66A]" />
          <span className="text-xs font-bold font-sans tracking-wide">{successMessage}</span>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Header with Hostinger MariaDB Auth & Sync status */}
        <div className="bg-[#10110F] text-[#F7F3E8] rounded-sm p-4 sm:p-6 md:p-8 border border-[#B88A32]/30 shadow-xl mb-6 sm:mb-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 sm:gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#183D27] text-[#D4B66A] text-[9px] sm:text-[10px] font-bold tracking-widest uppercase border border-[#B88A32]/40 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#25D366]" />
                <span>HOSTINGER MARIADB DESK</span>
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#B88A32]/20 text-[#D4B66A] text-[9px] sm:text-[10px] font-bold tracking-widest uppercase border border-[#B88A32]/40 flex items-center gap-1.5">
                <KeyRound className="w-3 h-3 text-[#D4B66A]" />
                <span>CLEARANCE VERIFIED</span>
              </span>
              {isFirebaseSynced ? (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-950/80 text-emerald-300 text-[9px] sm:text-[10px] font-bold tracking-wider uppercase border border-emerald-500/30 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>MariaDB Synced</span>
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-950/80 text-amber-300 text-[9px] sm:text-[10px] font-bold tracking-wider uppercase border border-amber-500/30">
                  Local Ready
                </span>
              )}
            </div>
            <div className="flex items-center gap-3.5 mt-1">
              {content.logo?.useCustomImage && content.logo?.imageUrl && (
                <img
                  src={content.logo.imageUrl}
                  alt="Store Logo"
                  style={{ height: '38px' }}
                  className="w-auto object-contain brightness-110 rounded-xs hidden sm:block border border-white/10 p-0.5 bg-black/30"
                />
              )}
              <h1 className="font-serif text-xl sm:text-3xl md:text-4xl font-bold tracking-tight text-[#F7F3E8]">
                TITAN STORE MANAGER
              </h1>
            </div>
            <p className="text-[11px] sm:text-xs text-[#EEE8D7]/75 font-sans mt-1">
              Logged in as <strong className="text-[#D4B66A]">{user?.email || 'concierge@titanshilajit.com'}</strong> • Live catalog, brand logo, launch banners, and Hostinger MariaDB control.
            </p>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 w-full md:w-auto">
            <button
              onClick={handleCloudSync}
              disabled={isCloudSyncing}
              className="px-3.5 sm:px-4 py-2.5 rounded-xs bg-[#B88A32] hover:bg-[#D4B66A] text-[#10110F] text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-md transition-all disabled:opacity-50 min-h-[38px]"
            >
              <Cloud className="w-3.5 h-3.5" />
              <span>{isCloudSyncing ? 'Syncing...' : 'Sync MariaDB'}</span>
            </button>

            <button
              onClick={handleClearCacheAction}
              disabled={isClearingCache}
              className="px-3 sm:px-4 py-2.5 rounded-xs bg-white/10 hover:bg-white/20 text-[#F7F3E8] border border-white/20 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all disabled:opacity-50 min-h-[38px] cursor-pointer"
              title="Purge local product cache, browser asset cache, and reload fresh store data"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#D4B66A]" />
              <span>{isClearingCache ? 'Clearing...' : 'Clear Cache'}</span>
            </button>

            <button
              onClick={() => {
                triggerSplash();
                showToast('Triggered opening green screen bottle drop intro!');
              }}
              className="px-3 sm:px-4 py-2.5 rounded-xs bg-[#183D27] hover:bg-[#1f4e32] text-[#F7F3E8] text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 border border-[#B88A32]/30 transition-all min-h-[38px]"
            >
              <Play className="w-3.5 h-3.5 text-[#D4B66A]" />
              <span>Preview Intro</span>
            </button>

            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 sm:px-4 py-2.5 rounded-xs bg-white/10 hover:bg-white/20 text-[#F7F3E8] text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all min-h-[38px]"
            >
              <span>Live Store</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <button
              onClick={() => navigate('/')}
              className="px-3 sm:px-4 py-2.5 rounded-xs bg-[#B88A32] hover:bg-[#D4B66A] text-[#10110F] text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all min-h-[38px] cursor-pointer shadow-md font-sans"
              title="Close Admin and Redirect to Website"
            >
              <X className="w-3.5 h-3.5" />
              <span>Close Admin</span>
            </button>

            <button
              onClick={handleSignOutDesk}
              className="px-3 py-2.5 rounded-xs bg-red-950/60 hover:bg-red-900/80 text-red-200 border border-red-500/30 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all min-h-[38px]"
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex overflow-x-auto no-scrollbar gap-2 border-b border-[#10110F]/10 pb-4 mb-6 sm:mb-8 whitespace-nowrap">
          {[
            {
              id: 'products',
              label: `Products & Stock (${products.length})`,
              badge: lowStockCount > 0 ? `${lowStockCount} Low Stock` : undefined,
              icon: Package,
            },
            {
              id: 'homepage-products',
              label: 'Homepage Product',
              icon: LayoutGrid,
            },
            {
              id: 'new-year-sale',
              label: 'New Year Sale & Push',
              icon: Gift,
            },
            { id: 'banners', label: 'Brand Logo & Banners', icon: ImageIcon },
            { id: 'gallery', label: 'Gallery (All Images)', icon: Layers },
            {
              id: 'contact',
              label: 'Contact, WhatsApp & Social Links',
              icon: PhoneCall,
            },
            {
              id: 'faq',
              label: `FAQs & AEO Q&A (${faqs?.length || 0})`,
              icon: HelpCircle,
            },
            {
              id: 'fonts',
              label: 'Fonts & Typography',
              icon: Type,
            },
            {
              id: 'seo',
              label: 'SEO & AEO Master Hub',
              icon: Globe,
            },
            {
              id: 'reviews',
              label: `Customer Reviews (${reviews.length})`,
              icon: Star,
            },
            { id: 'quality', label: 'Quality & Trust & Benefits', icon: ShieldCheck },
            { id: 'developer', label: 'Developer Text Editor', icon: FileText },
            {
              id: 'orders',
              label: `Orders & Repeat Check (${orders.length})`,
              icon: Package,
            },
            {
              id: 'coupons',
              label: 'Coupons & Discounts',
              icon: Tag,
            },
            {
              id: 'rbac',
              label: `Staff & Access ${
                accessRequests.filter((r) => r.status === 'pending').length > 0
                  ? `(${accessRequests.filter((r) => r.status === 'pending').length} Pending)`
                  : ''
              }`,
              icon: Crown,
            },
            { id: 'settings', label: 'Store Defaults & Backup', icon: Sliders },
            { id: 'hostinger', label: 'Hostinger Storage & DB', icon: Server },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-4 sm:px-5 py-2.5 sm:py-3 rounded-xs text-xs font-bold tracking-wider uppercase flex items-center gap-2 transition-all shrink-0 min-h-[40px] cursor-pointer ${
                  isActive
                    ? 'bg-[#183D27] text-[#F7F3E8] shadow-md border-b-2 border-[#B88A32]'
                    : 'bg-white/80 text-[#10110F] hover:bg-[#10110F] hover:text-[#F7F3E8] border border-[#10110F]/10'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-[#D4B66A]' : ''}`} />
                <span>{tab.label}</span>
                {tab.badge && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-500 text-black text-[9px] font-black tracking-tight animate-pulse">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* ========================================================================= */}
        {/* TAB 1: PRODUCT INVENTORY & PRICING */}
        {/* ========================================================================= */}
        {activeTab === 'products' && (
          <div className="space-y-6">
            {/* LOW STOCK ALERT NOTIFICATION BANNER (< 20 pcs) */}
            {lowStockCount > 0 ? (
              <div className="p-4 sm:p-5 rounded-xs bg-amber-500/10 border-2 border-amber-500/60 text-amber-950 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-in fade-in shadow-xs">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-bold text-sm text-amber-900 uppercase tracking-wide">
                        ⚠️ INVENTORY ALERT: {lowStockCount} PRODUCT(S) LOW IN STOCK (&lt; 20 PCS)
                      </h4>
                      <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-black tracking-widest uppercase">
                        ACTION REQUIRED
                      </span>
                    </div>
                    <p className="text-xs text-amber-800 mt-0.5">
                      The following items are below the 20 pcs safe threshold. Adjust quantities or replenish inventory to prevent live store stockouts:
                    </p>
                    <div className="flex flex-wrap gap-2 mt-2.5">
                      {lowStockProducts.map((lp) => (
                        <span
                          key={lp.id}
                          className="inline-flex items-center gap-2 px-2.5 py-1 rounded-xs bg-amber-100 text-amber-950 text-xs font-bold border border-amber-300 shadow-2xs"
                        >
                          <span>{lp.name}:</span>
                          <span className={lp.inStock && (lp.stockQty ?? 0) > 0 ? 'text-amber-800 font-black' : 'text-red-700 font-black uppercase'}>
                            {lp.inStock && (lp.stockQty ?? 0) > 0 ? `${lp.stockQty ?? 0} pcs remaining` : 'OUT OF STOCK'}
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => {
                    saveAllToFirebase();
                    showToast('Inventory status synced with Hostinger MariaDB database.');
                  }}
                  className="px-4 py-2 rounded-xs bg-[#183D27] hover:bg-[#10110F] text-[#F7F3E8] text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shrink-0 shadow-sm transition-colors cursor-pointer"
                >
                  <Cloud className="w-3.5 h-3.5 text-[#D4B66A]" />
                  <span>Sync Stock DB</span>
                </button>
              </div>
            ) : (
              <div className="p-3.5 rounded-xs bg-emerald-500/10 border border-emerald-500/40 text-emerald-900 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span className="font-semibold">All inventory levels are healthy (&ge; 20 pcs for all catalog items).</span>
                </div>
                <span className="text-[10px] font-mono text-emerald-700 uppercase tracking-widest">Hostinger MariaDB Live Synced</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-xs border border-[#10110F]/10 shadow-xs">
              <div>
                <h2 className="font-serif text-xl font-bold text-[#10110F]">
                  Product Catalog &amp; Live Stock Management ({products.length} Products)
                </h2>
                <p className="text-xs text-[#66704B]">
                  Manage prices, images, backend quantities, and toggle out-of-stock status with instant Hostinger MariaDB persistence.
                </p>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap">
                <button
                  onClick={() => {
                    saveAllToFirebase();
                    showToast('All product stock and content pushed to Hostinger MariaDB!');
                  }}
                  className="px-4 py-2.5 rounded-xs border border-[#183D27] text-[#183D27] hover:bg-[#183D27] hover:text-[#F7F3E8] text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Cloud className="w-3.5 h-3.5" />
                  <span>Sync to MariaDB</span>
                </button>

                <button
                  onClick={openAddProductModal}
                  className="px-5 py-2.5 rounded-xs bg-[#183D27] hover:bg-[#10110F] text-[#F7F3E8] text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-sm transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-[#D4B66A]" />
                  <span>Add New Product</span>
                </button>
              </div>
            </div>

            {/* Product List Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map((p) => {
                const isItemOutOfStock = !p.inStock || (p.stockQty !== undefined && p.stockQty <= 0);
                const isItemLowStock = p.inStock && (p.stockQty !== undefined && p.stockQty < 20);

                return (
                  <div
                    key={p.id}
                    className={`bg-white rounded-xs border overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between ${
                      isItemOutOfStock
                        ? 'border-red-300 ring-1 ring-red-400/50 bg-red-50/20'
                        : isItemLowStock
                        ? 'border-amber-300 ring-1 ring-amber-400/50'
                        : 'border-[#10110F]/10'
                    }`}
                  >
                    <div>
                      {/* Image Preview */}
                      <div className="relative aspect-video w-full bg-[#10110F] overflow-hidden">
                        {(() => {
                          const cardImg = normalizeImageUrl(
                            p.homepageImages?.coverImage || p.image || p.images[0] || ''
                          );
                          return cardImg ? (
                            <img
                              key={cardImg}
                              src={cardImg}
                              alt={p.name}
                              referrerPolicy="no-referrer"
                              className={`w-full h-full object-cover ${isItemOutOfStock ? 'opacity-50 grayscale' : ''}`}
                              onError={(e) => handleImageError(e)}
                            />
                          ) : null;
                        })()}
                        <div className="absolute top-2 left-2 px-2 py-0.5 rounded-xs bg-[#183D27] text-[#D4B66A] text-[9px] font-bold uppercase tracking-wider border border-[#B88A32]/30">
                          {p.category}
                        </div>
                        <div className="absolute top-2 right-2">
                          {isItemOutOfStock ? (
                            <span className="px-2 py-0.5 rounded-xs bg-red-700 text-white text-[10px] font-black uppercase tracking-wider shadow-sm">
                              OUT OF STOCK
                            </span>
                          ) : isItemLowStock ? (
                            <span className="px-2 py-0.5 rounded-xs bg-amber-500 text-black text-[10px] font-black uppercase tracking-wider shadow-sm">
                              LOW: {p.stockQty} PCS
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-xs bg-emerald-700 text-white text-[10px] font-bold uppercase tracking-wider shadow-sm">
                              {p.stockQty ?? 50} PCS
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Content */}
                      <div className="p-4 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] uppercase tracking-wider text-[#66704B] font-semibold">
                            {p.size} • {p.servings}
                          </span>
                          <span
                            className={`text-xs font-bold ${
                              isItemOutOfStock
                                ? 'text-red-700'
                                : isItemLowStock
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                            }`}
                          >
                            {isItemOutOfStock ? '● Out of Stock' : isItemLowStock ? '● Low Stock' : '● In Stock'}
                          </span>
                        </div>

                        <h3 className="font-serif text-base font-bold text-[#10110F] line-clamp-1">
                          {p.name}
                        </h3>

                        <p className="text-xs text-[#66704B] line-clamp-2">
                          {p.shortDescription || p.tagline}
                        </p>

                        <div className="flex items-baseline gap-2 pt-1 border-t border-[#10110F]/10">
                          <span className="font-serif text-xl font-bold text-[#183D27]">
                            ₹{p.price.toLocaleString('en-IN')}
                          </span>
                          {p.mrp && (
                            <span className="text-xs line-through text-[#10110F]/40 font-sans">
                              ₹{p.mrp.toLocaleString('en-IN')}
                            </span>
                          )}
                        </div>

                        {/* Backend Stock Management Quick Bar */}
                        <div className="pt-2 border-t border-[#10110F]/10 bg-[#F7F3E8]/80 p-2.5 rounded-xs space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-[10px] uppercase font-bold text-[#10110F]">
                              Stock Units (Pcs):
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  const current = p.stockQty ?? 50;
                                  const next = Math.max(0, current - 5);
                                  updateProductStock(p.id, next);
                                  showToast(`Stock updated to ${next} pcs`);
                                }}
                                className="w-6 h-6 rounded-xs bg-white border border-[#10110F]/20 text-xs font-bold hover:bg-[#10110F] hover:text-white flex items-center justify-center cursor-pointer"
                                title="Reduce 5 pcs"
                              >
                                -5
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const current = p.stockQty ?? 50;
                                  const next = Math.max(0, current - 1);
                                  updateProductStock(p.id, next);
                                  showToast(`Stock updated to ${next} pcs`);
                                }}
                                className="w-6 h-6 rounded-xs bg-white border border-[#10110F]/20 text-xs font-bold hover:bg-[#10110F] hover:text-white flex items-center justify-center cursor-pointer"
                                title="Reduce 1 pc"
                              >
                                -1
                              </button>
                              <span className="font-mono font-bold text-xs px-2 min-w-[32px] text-center">
                                {p.stockQty ?? 50}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const current = p.stockQty ?? 50;
                                  const next = current + 5;
                                  updateProductStock(p.id, next);
                                  showToast(`Stock updated to ${next} pcs`);
                                }}
                                className="w-6 h-6 rounded-xs bg-white border border-[#10110F]/20 text-xs font-bold hover:bg-[#10110F] hover:text-white flex items-center justify-center cursor-pointer"
                                title="Add 5 pcs"
                              >
                                +5
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const current = p.stockQty ?? 50;
                                  const next = current + 20;
                                  updateProductStock(p.id, next);
                                  showToast(`Restocked +20 pcs! Total: ${next}`);
                                }}
                                className="px-1.5 h-6 rounded-xs bg-[#183D27] text-[#D4B66A] text-[10px] font-bold hover:bg-[#10110F] flex items-center justify-center cursor-pointer"
                                title="Restock +20 pcs"
                              >
                                +20
                              </button>
                            </div>
                          </div>

                          <div className="flex items-center justify-between pt-1 border-t border-[#10110F]/10">
                            <span className="text-[10px] font-bold uppercase text-[#66704B]">
                              Storefront Availability:
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                toggleProductInStock(p.id);
                                showToast(
                                  p.inStock
                                    ? `Marked "${p.name}" as Out of Stock in live store.`
                                    : `Marked "${p.name}" as In Stock in live store.`
                                );
                              }}
                              className={`px-2.5 py-1 rounded-xs text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                                p.inStock
                                  ? 'bg-red-100 hover:bg-red-200 text-red-800 border border-red-300'
                                  : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800 border border-emerald-300'
                              }`}
                            >
                              {p.inStock ? 'Mark Out of Stock' : 'Mark In Stock'}
                            </button>
                          </div>

                          <div className="flex items-center justify-between pt-1 border-t border-[#10110F]/10">
                            <span className="text-[10px] font-bold uppercase text-[#183D27] flex items-center gap-1">
                              <Star className="w-3 h-3 text-[#B88A32]" />
                              <span>Storefront Tag:</span>
                            </span>
                            <select
                              value={p.badgeTag || 'none'}
                              onChange={(e) => {
                                const nextTag = e.target.value;
                                updateProduct(p.id, { badgeTag: nextTag as any });
                                showToast(`Assigned "${nextTag.replace(/_/g, ' ')}" tag to "${p.name}"`);
                              }}
                              className="px-2 py-1 rounded-xs border border-[#10110F]/20 text-[10px] font-bold bg-white cursor-pointer"
                            >
                              <option value="none">None (Standard)</option>
                              <option value="hot_selling">🔥 Hot Selling</option>
                              <option value="new_launch">✨ New Launch</option>
                              <option value="bestseller">⭐ Bestseller</option>
                              <option value="trending">⚡ Trending</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="p-4 bg-[#F7F3E8]/60 border-t border-[#10110F]/10 flex items-center justify-between gap-2">
                      <button
                        onClick={() => openEditProductModal(p)}
                        className="px-3 py-2 rounded-xs bg-[#183D27] hover:bg-[#10110F] text-[#D4B66A] text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        title="Upload, change, or assign photos for this product and its pack sizes"
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span>Change Photos</span>
                      </button>

                      <button
                        onClick={() => openEditProductModal(p)}
                        className="flex-1 px-3 py-2 rounded-xs bg-[#10110F] hover:bg-[#183D27] text-[#F7F3E8] text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit Product &amp; Pricing</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setProductToDelete(p)}
                        className="p-2 rounded-xs border border-red-200 text-red-600 hover:bg-red-50 hover:border-red-400 transition-colors cursor-pointer"
                        title="Delete Product"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB: HOMEPAGE PRODUCT PICTURES & SHOWCASE CONTROLLER */}
        {/* ========================================================================= */}
        {activeTab === 'homepage-products' && (
          <AdminHomepageProductsSection onSuccessToast={showToast} />
        )}

        {/* ========================================================================= */}
        {/* TAB 2: BANNERS & NEW LAUNCH BANNER */}
        {/* ========================================================================= */}
        {activeTab === 'banners' && (
          <div className="space-y-8">
            {/* Banner & Image Size Reference Descriptions Guide */}
            <AdminBannerGuideSection />

            {/* Storefront Brand Logo & Visual Identity */}
            <AdminBrandLogoSection onToast={showToast} />

            {/* Top Announcement Bar Editor */}
            <div className="bg-white p-6 rounded-xs border border-[#10110F]/10 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-[#10110F]/10 pb-3">
                <div>
                  <h3 className="font-serif text-lg font-bold text-[#10110F]">
                    Top Announcement Strip
                  </h3>
                  <p className="text-xs text-[#66704B]">
                    Top banner appearing across all pages of the website.
                  </p>
                </div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={content.announcement.enabled}
                    onChange={(e) => updateAnnouncementBar({ enabled: e.target.checked })}
                    className="rounded-xs text-[#183D27] focus:ring-[#183D27]"
                  />
                  <span className="text-xs font-bold text-[#10110F]">Enabled</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#10110F] mb-1">
                    Banner Message
                  </label>
                  <input
                    type="text"
                    value={content.announcement.text}
                    onChange={(e) => updateAnnouncementBar({ text: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xs border border-[#10110F]/20 text-xs sm:text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#10110F] mb-1">
                    Button / Link Text
                  </label>
                  <input
                    type="text"
                    value={content.announcement.linkText}
                    onChange={(e) => updateAnnouncementBar({ linkText: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xs border border-[#10110F]/20 text-xs sm:text-sm"
                  />
                </div>
              </div>
            </div>

            {/* NEW LAUNCH PRODUCT BANNER (Requested by User) */}
            <div className="bg-white p-6 sm:p-8 rounded-xs border-2 border-[#B88A32]/40 shadow-md space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#10110F]/10 pb-4">
                <div>
                  <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#B88A32]/20 text-[#B88A32] text-[10px] font-bold uppercase tracking-widest mb-1">
                    FRONT PAGE HIGHLIGHT
                  </div>
                  <h3 className="font-serif text-2xl font-bold text-[#10110F]">
                    New Launch Product Banner
                  </h3>
                  <p className="text-xs text-[#66704B]">
                    Dedicated front-page banner to showcase new product launches, special editions, and limited batches.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 cursor-pointer bg-[#F7F3E8] px-3.5 py-2 rounded-xs border border-[#10110F]/10">
                    <input
                      type="checkbox"
                      checked={content.launchBanner.enabled}
                      onChange={(e) => updateLaunchBanner({ enabled: e.target.checked })}
                      className="rounded-xs text-[#183D27] focus:ring-[#183D27]"
                    />
                    <span className="text-xs font-bold text-[#10110F]">Show on Front Page</span>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#10110F] mb-1">
                      Badge Text
                    </label>
                    <input
                      type="text"
                      value={content.launchBanner.badge}
                      onChange={(e) => updateLaunchBanner({ badge: e.target.value })}
                      placeholder="e.g. NEW LAUNCH 2026"
                      className="w-full px-3.5 py-2.5 rounded-xs border border-[#10110F]/20 text-xs sm:text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#10110F] mb-1">
                      Offer Tag
                    </label>
                    <input
                      type="text"
                      value={content.launchBanner.offerTag}
                      onChange={(e) => updateLaunchBanner({ offerTag: e.target.value })}
                      placeholder="e.g. EXCLUSIVE INTRODUCTORY LAUNCH OFFER • 25% OFF"
                      className="w-full px-3.5 py-2.5 rounded-xs border border-[#10110F]/20 text-xs sm:text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#10110F] mb-1">
                      Launch Product Title
                    </label>
                    <input
                      type="text"
                      value={content.launchBanner.title}
                      onChange={(e) => updateLaunchBanner({ title: e.target.value })}
                      placeholder="e.g. Titan Shilajit Gold Resin Edition"
                      className="w-full px-3.5 py-2.5 rounded-xs border border-[#10110F]/20 text-xs sm:text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#10110F] mb-1">
                      Subtitle / Tagline
                    </label>
                    <input
                      type="text"
                      value={content.launchBanner.subtitle}
                      onChange={(e) => updateLaunchBanner({ subtitle: e.target.value })}
                      placeholder="e.g. Infused with 24K Edible Gold Bhasma"
                      className="w-full px-3.5 py-2.5 rounded-xs border border-[#10110F]/20 text-xs sm:text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#10110F] mb-1">
                      Full Description
                    </label>
                    <textarea
                      rows={3}
                      value={content.launchBanner.description}
                      onChange={(e) => updateLaunchBanner({ description: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xs border border-[#10110F]/20 text-xs sm:text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#10110F]">
                        Launch Banner Image (Upload)
                      </label>
                      <span className="text-[10px] font-mono text-[#66704B]">
                        Recommended: 800 × 1000 px (4:5 Portrait) or 1000 × 1000 px (1:1 Square)
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="px-3.5 py-2 rounded-xs bg-[#183D27] hover:bg-[#10110F] text-[#D4B66A] text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Launch Banner</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            e.target.value = '';
                            if (!file) return;
                            const dataUrl = await prepareCrispImageDataUrl(file);
                            if (!dataUrl) return;
                            const up = await uploadImageDataUrlToHostinger(
                              dataUrl,
                              `launch-banner-${file.name}`,
                              'banners'
                            );
                            if (up.storedOnHostinger && up.url) {
                              const ok = await updateLaunchBanner({ imageUrl: up.url });
                              showToast(
                                ok
                                  ? 'Original-quality Launch Banner uploaded & saved to Hostinger!'
                                  : 'Launch Banner uploaded. Click Save Launch Banner once MariaDB is connected.'
                              );
                            } else {
                              showToast(up.error || 'Could not upload Launch Banner image.');
                            }
                          }}
                        />
                      </label>
                      {content.launchBanner.imageUrl && (
                        <button
                          type="button"
                          onClick={() => updateLaunchBanner({ imageUrl: '' })}
                          className="px-3 py-2 rounded-xs border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold uppercase cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    {content.launchBanner.imageUrl && (
                      <div className="mt-2 aspect-video w-full max-w-[260px] rounded-xs overflow-hidden border border-[#10110F]/15 bg-[#0A0B0A] flex items-center justify-center p-1">
                        <img
                          key={normalizeImageUrl(content.launchBanner.imageUrl)}
                          src={normalizeImageUrl(content.launchBanner.imageUrl)}
                          alt="Banner Preview"
                          referrerPolicy="no-referrer"
                          onError={(e) => handleImageError(e)}
                          className="w-full h-full object-contain"
                        />
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#10110F] mb-1">
                        Launch Price
                      </label>
                      <input
                        type="text"
                        value={content.launchBanner.priceText}
                        onChange={(e) => updateLaunchBanner({ priceText: e.target.value })}
                        placeholder="₹2,499"
                        className="w-full px-3.5 py-2.5 rounded-xs border border-[#10110F]/20 text-xs sm:text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#10110F] mb-1">
                        Original MRP
                      </label>
                      <input
                        type="text"
                        value={content.launchBanner.mrpText}
                        onChange={(e) => updateLaunchBanner({ mrpText: e.target.value })}
                        placeholder="₹3,299"
                        className="w-full px-3.5 py-2.5 rounded-xs border border-[#10110F]/20 text-xs sm:text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#10110F] mb-1">
                      Button Text
                    </label>
                    <input
                      type="text"
                      value={content.launchBanner.buttonText}
                      onChange={(e) => updateLaunchBanner({ buttonText: e.target.value })}
                      placeholder="Acquire Limited Reserve"
                      className="w-full px-3.5 py-2.5 rounded-xs border border-[#10110F]/20 text-xs sm:text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[#10110F]/10 flex justify-end">
                <button
                  onClick={async () => {
                    const ok = await updateLaunchBanner(content.launchBanner);
                    showToast(
                      ok
                        ? 'New Launch Banner saved to Hostinger MariaDB!'
                        : 'Could not persist Launch Banner to Hostinger — verify admin login.'
                    );
                  }}
                  className="px-6 py-2.5 rounded-xs bg-[#183D27] text-[#F7F3E8] text-xs font-bold uppercase tracking-wider flex items-center gap-2 hover:bg-[#10110F] transition-colors"
                >
                  <Save className="w-4 h-4 text-[#D4B66A]" />
                  <span>Save Launch Banner</span>
                </button>
              </div>
            </div>

            {/* HERO PICTURE TRANSITION SLIDER */}
            <AdminPictureTransitionSection
              hero={content.hero}
              updateHeroBanner={updateHeroBanner}
              showToast={showToast}
            />
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB: WEBSITE GALLERY (ALL IMAGES) */}
        {/* ========================================================================= */}
        {activeTab === 'gallery' && (
          <AdminGallerySection
            products={products}
            content={content}
            showToast={showToast}
            onRefreshStore={refreshStoreData}
          />
        )}

        {/* ========================================================================= */}
        {/* TAB: CUSTOMER REVIEWS */}
        {/* ========================================================================= */}
        {activeTab === 'reviews' && (
          <AdminReviewsSection
            reviews={reviews}
            products={products}
            addReview={addReview}
            updateReview={updateReview}
            deleteReview={deleteReview}
            resetReviewsToDefault={resetReviewsToDefault}
            refreshReviews={refreshReviews}
            showToast={showToast}
          />
        )}

        {/* ========================================================================= */}
        {/* TAB: QUALITY & TRUST & PRODUCT BENEFITS */}
        {/* ========================================================================= */}
        {activeTab === 'quality' && (
          <AdminQualityTrustSection
            qualityTrust={content.qualityTrust}
            productBenefits={content.productBenefits}
            updateQualityTrust={updateQualityTrust}
            updateQualityTrustCard={updateQualityTrustCard}
            addQualityTrustCard={addQualityTrustCard}
            deleteQualityTrustCard={deleteQualityTrustCard}
            resetQualityTrustToDefault={resetQualityTrustToDefault}
            updateProductBenefits={updateProductBenefits}
            updateProductBenefitCard={updateProductBenefitCard}
            resetProductBenefitsToDefault={resetProductBenefitsToDefault}
            saveAllToFirebase={saveAllToFirebase}
            showToast={showToast}
          />
        )}

        {/* ========================================================================= */}
        {/* TAB 3: DEVELOPER OPTION - PAGE TEXT EDITOR */}
        {/* ========================================================================= */}
        {activeTab === 'developer' && (
          <div className="space-y-8">
            {/* Brand Story Section Texts */}
            <div className="bg-white p-6 sm:p-8 rounded-xs border border-[#10110F]/10 shadow-xs space-y-6">
              <div className="border-b border-[#10110F]/10 pb-4">
                <span className="text-[10px] font-bold tracking-widest text-[#183D27] uppercase">
                  DEVELOPER OPTION
                </span>
                <h3 className="font-serif text-2xl font-bold text-[#10110F]">
                  Brand Story & Philosophy Text Editor
                </h3>
                <p className="text-xs text-[#66704B]">
                  Modify the story title, quote, paragraphs, and high-altitude sourcing image.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#10110F] mb-1">
                      Kicker
                    </label>
                    <input
                      type="text"
                      value={content.brandStory.kicker}
                      onChange={(e) => updateBrandStory({ kicker: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xs border border-[#10110F]/20 text-xs sm:text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#10110F] mb-1">
                      Main Story Title
                    </label>
                    <input
                      type="text"
                      value={content.brandStory.title}
                      onChange={(e) => updateBrandStory({ title: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xs border border-[#10110F]/20 text-xs sm:text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#10110F] mb-1">
                      Featured Quote
                    </label>
                    <textarea
                      rows={2}
                      value={content.brandStory.quote}
                      onChange={(e) => updateBrandStory({ quote: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xs border border-[#10110F]/20 text-xs sm:text-sm italic"
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#10110F] mb-1">
                      Story Paragraph 1
                    </label>
                    <textarea
                      rows={2}
                      value={content.brandStory.paragraph1}
                      onChange={(e) => updateBrandStory({ paragraph1: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xs border border-[#10110F]/20 text-xs sm:text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#10110F] mb-1">
                      Story Paragraph 2
                    </label>
                    <textarea
                      rows={2}
                      value={content.brandStory.paragraph2}
                      onChange={(e) => updateBrandStory({ paragraph2: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xs border border-[#10110F]/20 text-xs sm:text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#10110F] mb-1">
                      Story Image (Upload)
                    </label>
                    <div className="flex flex-wrap items-center gap-3">
                      {content.brandStory.imageUrl && (
                        <img
                          key={normalizeImageUrl(content.brandStory.imageUrl)}
                          src={normalizeImageUrl(content.brandStory.imageUrl)}
                          alt="Brand Story Preview"
                          referrerPolicy="no-referrer"
                          onError={(e) => handleImageError(e)}
                          className="w-16 h-16 rounded-xs object-cover border border-[#10110F]/20 bg-white shrink-0"
                        />
                      )}
                      <label className="px-3.5 py-2 rounded-xs bg-[#183D27] hover:bg-[#10110F] text-[#D4B66A] text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Story Image</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            e.target.value = '';
                            if (!file) return;
                            const dataUrl = await prepareCrispImageDataUrl(file);
                            if (!dataUrl) return;
                            const up = await uploadImageDataUrlToHostinger(
                              dataUrl,
                              `brand-story-${file.name}`,
                              'banners'
                            );
                            if (up.storedOnHostinger && up.url) {
                              const ok = await updateBrandStory({ imageUrl: up.url });
                              showToast(
                                ok
                                  ? 'Original-quality Brand Story image uploaded & saved to Hostinger!'
                                  : 'Brand Story image uploaded. Click Save Story Texts once MariaDB is connected.'
                              );
                            } else {
                              showToast(up.error || 'Could not upload Brand Story image.');
                            }
                          }}
                        />
                      </label>
                      {content.brandStory.imageUrl && (
                        <button
                          type="button"
                          onClick={() => updateBrandStory({ imageUrl: '' })}
                          className="px-3 py-2 rounded-xs border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold uppercase cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[#10110F]/10 flex justify-end">
                <button
                  onClick={async () => {
                    const ok = await updateBrandStory(content.brandStory);
                    showToast(
                      ok
                        ? 'Brand Story texts & image saved to Hostinger MariaDB!'
                        : 'Could not persist Brand Story to Hostinger — verify admin login.'
                    );
                  }}
                  className="px-6 py-2.5 rounded-xs bg-[#183D27] text-[#F7F3E8] text-xs font-bold uppercase tracking-wider flex items-center gap-2 hover:bg-[#10110F] transition-colors"
                >
                  <Save className="w-4 h-4 text-[#D4B66A]" />
                  <span>Save Story Texts</span>
                </button>
              </div>
            </div>

            {/* Trust Strip Text Customizer */}
            <div className="bg-white p-6 sm:p-8 rounded-xs border border-[#10110F]/10 shadow-xs space-y-6">
              <div className="border-b border-[#10110F]/10 pb-4">
                <span className="text-[10px] font-bold tracking-widest text-[#183D27] uppercase">
                  DEVELOPER OPTION
                </span>
                <h3 className="font-serif text-2xl font-bold text-[#10110F]">
                  Trust Strip 4-Pillars Text Editor
                </h3>
                <p className="text-xs text-[#66704B]">
                  Update the 4 horizontal trust proofs displayed directly beneath the Hero.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {content.trustStrip.map((item, idx) => (
                  <div key={idx} className="p-4 rounded-xs bg-[#F7F3E8]/80 border border-[#10110F]/10 space-y-2">
                    <span className="text-[10px] font-mono text-[#183D27] font-bold">PILLAR 0{idx + 1}</span>
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-[#10110F] mb-1">
                        Title
                      </label>
                      <input
                        type="text"
                        value={item.title}
                        onChange={(e) => updateTrustStripItem(idx, e.target.value, item.subtitle)}
                        className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-[#10110F] mb-1">
                        Subtitle
                      </label>
                      <textarea
                        rows={2}
                        value={item.subtitle}
                        onChange={(e) => updateTrustStripItem(idx, item.title, e.target.value)}
                        className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-[#10110F]/10 flex justify-end">
                <button
                  onClick={async () => {
                    const ok = await saveAllToFirebase();
                    showToast(
                      ok
                        ? 'Trust strip saved to Hostinger MariaDB!'
                        : 'Could not persist Trust strip to Hostinger — verify admin login.'
                    );
                  }}
                  className="px-6 py-2.5 rounded-xs bg-[#183D27] text-[#F7F3E8] text-xs font-bold uppercase tracking-wider flex items-center gap-2 hover:bg-[#10110F] transition-colors"
                >
                  <Save className="w-4 h-4 text-[#D4B66A]" />
                  <span>Save Trust Strip</span>
                </button>
              </div>
            </div>

            {/* Footer Text & Attribution Editor */}
            <div className="bg-white p-6 sm:p-8 rounded-xs border border-[#10110F]/10 shadow-xs space-y-6">
              <div className="border-b border-[#10110F]/10 pb-4">
                <span className="text-[10px] font-bold tracking-widest text-[#183D27] uppercase">
                  DEVELOPER OPTION
                </span>
                <h3 className="font-serif text-2xl font-bold text-[#10110F]">
                  Footer & Attribution Settings
                </h3>
                <p className="text-xs text-[#66704B]">
                  Manage footer description, designer credit, location, and phone.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#10110F] mb-1">
                      Designer Credit Attribution
                    </label>
                    <input
                      type="text"
                      value={content.footer.creditText}
                      onChange={(e) =>
                        updatePageContent('footer', { creditText: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xs border border-[#10110F]/20 text-xs sm:text-sm font-bold text-[#183D27]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#10110F] mb-1">
                      Footer Brand Summary
                    </label>
                    <textarea
                      rows={3}
                      value={content.footer.aboutText}
                      onChange={(e) =>
                        updatePageContent('footer', { aboutText: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xs border border-[#10110F]/20 text-xs sm:text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#10110F] mb-1">
                      Operating Location
                    </label>
                    <input
                      type="text"
                      value={content.footer.location}
                      onChange={(e) =>
                        updatePageContent('footer', { location: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xs border border-[#10110F]/20 text-xs sm:text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#10110F] mb-1">
                      Customer Care Phone Display
                    </label>
                    <input
                      type="text"
                      value={content.footer.phoneDisplay}
                      onChange={(e) =>
                        updatePageContent('footer', { phoneDisplay: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xs border border-[#10110F]/20 text-xs sm:text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[#10110F]/10 flex justify-end">
                <button
                  onClick={async () => {
                    const ok = await updatePageContent('footer', content.footer);
                    showToast(
                      ok
                        ? 'Footer content saved to Hostinger MariaDB!'
                        : 'Could not persist Footer content to Hostinger — verify admin login.'
                    );
                  }}
                  className="px-6 py-2.5 rounded-xs bg-[#183D27] text-[#F7F3E8] text-xs font-bold uppercase tracking-wider flex items-center gap-2 hover:bg-[#10110F] transition-colors"
                >
                  <Save className="w-4 h-4 text-[#D4B66A]" />
                  <span>Save Footer Texts</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB: ORDERS, RAZORPAY & DELHIVERY LOGISTICS */}
        {/* ========================================================================= */}
        {activeTab === 'orders' && (
          <AdminOrdersSection orders={orders} onToast={showToast} />
        )}

        {/* ========================================================================= */}
        {/* TAB 4: STOREWIDE OFFERS, SETTINGS & FACTORY RESTORE */}
        {/* ========================================================================= */}
        {activeTab === 'settings' && (
          <div className="space-y-6">
            {/* Storewide Offers & Shipping Configuration (Section 7) */}
            <div className="bg-white p-6 sm:p-8 rounded-xs border border-[#10110F]/10 shadow-xs space-y-6">
              <div className="border-b border-[#10110F]/10 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-serif text-2xl font-bold text-[#10110F]">
                    Storewide Offers, Shipping &amp; Support Settings
                  </h3>
                  <p className="text-xs text-[#66704B]">
                    Configure free pan-India Delhivery shipping, single-application prepaid discount, first-order coupon, and concierge support contact.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isSavingOffers}
                  onClick={async () => {
                    setIsSavingOffers(true);
                    const ok = await updateStoreOffers(offersForm);
                    setIsSavingOffers(false);
                    if (ok) {
                      showToast('Storewide offers & settings saved to Hostinger MariaDB!');
                    } else {
                      showToast('Offers updated locally; ensure MariaDB is reachable to persist.');
                    }
                  }}
                  className="px-5 py-2.5 rounded-xs bg-[#183D27] hover:bg-[#10110F] text-[#F7F3E8] text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4 text-[#D4B66A]" />
                  <span>{isSavingOffers ? 'Saving...' : 'Save Offers & Settings'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="p-4 rounded-xs bg-[#F7F3E8] border border-[#10110F]/10 space-y-3">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-[#10110F]">
                    <input
                      type="checkbox"
                      checked={offersForm.freeShippingEnabled}
                      onChange={(e) =>
                        setOffersForm({
                          ...offersForm,
                          freeShippingEnabled: e.target.checked,
                          shippingFee: e.target.checked ? 0 : offersForm.shippingFee,
                        })
                      }
                      className="rounded-xs text-[#183D27]"
                    />
                    <span>Free Express Pan-India Shipping (Delhivery)</span>
                  </label>
                  {!offersForm.freeShippingEnabled && (
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-[#66704B] mb-1">
                        Standard Shipping Fee (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={offersForm.shippingFee}
                        onChange={(e) => setOffersForm({ ...offersForm, shippingFee: Number(e.target.value) })}
                        className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs bg-white"
                      />
                    </div>
                  )}
                </div>

                <div className="p-4 rounded-xs bg-[#F7F3E8] border border-[#10110F]/10 space-y-3">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-[#10110F]">
                    <input
                      type="checkbox"
                      checked={offersForm.prepaidDiscountEnabled}
                      onChange={(e) => setOffersForm({ ...offersForm, prepaidDiscountEnabled: e.target.checked })}
                      className="rounded-xs text-[#183D27]"
                    />
                    <span>Enable Prepaid Order Discount (Non-Duplicated)</span>
                  </label>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-[#66704B] mb-1">
                      Prepaid Discount Amount (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={offersForm.prepaidDiscountAmount}
                      onChange={(e) => setOffersForm({ ...offersForm, prepaidDiscountAmount: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-[#10110F] mb-1">
                    First Order Coupon Code
                  </label>
                  <input
                    type="text"
                    value={offersForm.firstOrderCouponCode}
                    onChange={(e) => setOffersForm({ ...offersForm, firstOrderCouponCode: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-[#10110F] mb-1">
                    First Order Coupon Discount (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={offersForm.firstOrderDiscountAmount}
                    onChange={(e) => setOffersForm({ ...offersForm, firstOrderDiscountAmount: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-[#10110F] mb-1">
                    Support Phone
                  </label>
                  <input
                    type="text"
                    value={offersForm.supportPhone}
                    onChange={(e) => setOffersForm({ ...offersForm, supportPhone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-[#10110F] mb-1">
                    Support Email
                  </label>
                  <input
                    type="email"
                    value={offersForm.supportEmail}
                    onChange={(e) => setOffersForm({ ...offersForm, supportEmail: e.target.value })}
                    className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="bg-white p-6 sm:p-8 rounded-xs border border-[#10110F]/10 shadow-xs space-y-6">
              <div className="border-b border-[#10110F]/10 pb-4">
                <h3 className="font-serif text-2xl font-bold text-[#10110F]">
                  Data Backup & Factory Restore
                </h3>
                <p className="text-xs text-[#66704B]">
                  Reset custom products or restore all pages to official brand defaults.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="p-5 rounded-xs bg-[#F7F3E8] border border-[#10110F]/10 space-y-3">
                  <h4 className="font-serif font-bold text-base text-[#10110F]">
                    Reset Products to Original
                  </h4>
                  <p className="text-xs text-[#66704B]">
                    Reverts all prices, images, and items to the standard 4 Titan Himalayan catalog products.
                  </p>
                  <button
                    onClick={() => {
                      if (confirm('Revert all products to default catalog?')) {
                        resetProductsToDefault();
                        showToast('Products reset to defaults.');
                      }
                    }}
                    className="px-4 py-2 rounded-xs border border-amber-800/40 text-amber-900 hover:bg-amber-100 text-xs font-bold uppercase tracking-wider transition-colors"
                  >
                    Reset Products
                  </button>
                </div>

                <div className="p-5 rounded-xs bg-[#F7F3E8] border border-[#10110F]/10 space-y-3">
                  <h4 className="font-serif font-bold text-base text-[#10110F]">
                    Reset All Page Texts &amp; Banners
                  </h4>
                  <p className="text-xs text-[#66704B]">
                    Reverts all banner images, hero texts, brand story, and trust strips to factory defaults.
                  </p>
                  <button
                    onClick={() => {
                      if (confirm('Revert all texts and banners to defaults?')) {
                        resetAllContent();
                        showToast('All page content restored to factory defaults.');
                      }
                    }}
                    className="px-4 py-2 rounded-xs border border-amber-800/40 text-amber-900 hover:bg-amber-100 text-xs font-bold uppercase tracking-wider transition-colors"
                  >
                    Reset All Content
                  </button>
                </div>

                <div className="p-5 rounded-xs bg-[#F7F3E8] border border-[#10110F]/10 space-y-3 sm:col-span-2">
                  <h4 className="font-serif font-bold text-base text-[#10110F]">
                    Clear Browser &amp; Store Cache
                  </h4>
                  <p className="text-xs text-[#66704B]">
                    Wipes cached localStorage catalog snapshots and service worker image caches, then re-fetches live product images and details from the server.
                  </p>
                  <button
                    type="button"
                    onClick={handleClearCacheAction}
                    disabled={isClearingCache}
                    className="px-4 py-2 rounded-xs bg-[#183D27] hover:bg-[#10110F] text-[#F7F3E8] text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {isClearingCache ? 'Clearing Cache...' : 'Clear Store & Image Cache'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 5: RBAC & ADMIN PERMISSIONS MANAGEMENT */}
        {/* ========================================================================= */}
        {activeTab === 'rbac' && (
          <AdminRBACSection onToast={showToast} />
        )}

        {/* ========================================================================= */}
        {/* TAB: COUPONS & DISCOUNT MANAGER */}
        {/* ========================================================================= */}
        {activeTab === 'coupons' && (
          <AdminCouponsSection onToast={showToast} />
        )}

        {/* ========================================================================= */}
        {/* TAB 6: HOSTINGER STORAGE & DATABASE ENGINE */}
        {/* ========================================================================= */}
        {activeTab === 'hostinger' && (
          <AdminHostingerSection onToast={showToast} />
        )}

        {/* ========================================================================= */}
        {/* TAB: FAQs & AEO KNOWLEDGE BASE MANAGER */}
        {/* ========================================================================= */}
        {activeTab === 'faq' && (
          <AdminFaqSection onSuccessToast={showToast} />
        )}

        {/* ========================================================================= */}
        {/* TAB: STORE FONTS & TYPOGRAPHY CONTROLLER */}
        {/* ========================================================================= */}
        {activeTab === 'fonts' && (
          <AdminFontSection onSuccessToast={showToast} />
        )}

        {/* ========================================================================= */}
        {/* TAB: SEO & AEO MASTER KEYWORD HUB */}
        {/* ========================================================================= */}
        {activeTab === 'seo' && (
          <AdminSeoMasterSection onSuccessToast={showToast} />
        )}

        {/* ========================================================================= */}
        {/* TAB: CONTACT, WHATSAPP, INSTAGRAM, FACEBOOK, PHONE & ADDRESS CONTROLLER */}
        {/* ========================================================================= */}
        {activeTab === 'contact' && (
          <AdminContactSection onSuccessToast={showToast} />
        )}

        {/* ========================================================================= */}
        {/* TAB: NEW YEAR & CHRISTMAS SALE + COOKIE PUSH NOTIFICATIONS */}
        {/* ========================================================================= */}
        {activeTab === 'new-year-sale' && (
          <AdminNewYearSaleSection onSuccessToast={showToast} />
        )}
      </div>

      {/* ========================================================================= */}
      {/* MODAL: EDIT PRODUCT */}
      {/* ========================================================================= */}
      {editingProduct && (
        <div
          className="fixed inset-0 z-50 bg-[#10110F]/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setEditingProduct(null)}
        >
          <div
            className="w-full max-w-2xl bg-white rounded-sm shadow-2xl border border-[#B88A32]/40 overflow-hidden my-8 max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-[#10110F] text-[#F7F3E8] p-5 border-b border-[#B88A32]/30 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono text-[#D4B66A] uppercase tracking-widest block">
                  EDIT PRODUCT
                </span>
                <h3 className="font-serif text-lg font-bold">{editingProduct.name}</h3>
              </div>
              <button
                onClick={() => setEditingProduct(null)}
                className="p-1 rounded-full hover:bg-white/10 text-[#EEE8D7]"
              >
                ✕
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveProductEdit} className="p-6 overflow-y-auto space-y-4 flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#10110F] mb-1">
                    Product Title
                  </label>
                  <input
                    type="text"
                    value={editingProduct.name}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, name: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-[#10110F] mb-1">
                    Category
                  </label>
                  <select
                    value={editingProduct.category}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, category: e.target.value as any })
                    }
                    className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs bg-white"
                  >
                    <option value="resin">Pure Resin</option>
                    <option value="honey-sticks">Honey Sticks</option>
                    <option value="bundles">Bundles & Ritual Boxes</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-[#10110F] mb-1 flex items-center justify-between">
                    <span>Badge Tag (Star Ribbon)</span>
                    <span className="text-[10px] text-[#B88A32]">Front-end Tag</span>
                  </label>
                  <select
                    value={editingProduct.badgeTag || 'none'}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, badgeTag: e.target.value as any })
                    }
                    className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs bg-white font-medium"
                  >
                    <option value="none">None (Standard Product)</option>
                    <option value="hot_selling">🔥 HOT SELLING (Star Ribbon)</option>
                    <option value="new_launch">✨ NEW LAUNCH (Star Ribbon)</option>
                    <option value="bestseller">⭐ BESTSELLER (Top Rated)</option>
                    <option value="trending">⚡ TRENDING (High Demand)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#10110F] mb-1">
                    Storefront Price (₹)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={editNumDrafts['price'] ?? String(editingProduct.price)}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setEditNumDrafts((d) => ({ ...d, price: raw }));
                      if (raw.trim() !== '' && Number.isFinite(Number(raw))) {
                        const newPrice = Math.max(1, Math.round(Number(raw)));
                        setEditingProduct((prev) => {
                          if (!prev) return prev;
                          const current =
                            prev.packs && prev.packs.length > 0
                              ? [...prev.packs]
                              : getProductPacks(prev);
                          const popIdx = current.findIndex((p) => p.isPopular);
                          const targetIdx = popIdx !== -1 ? popIdx : 0;
                          if (current[targetIdx]) {
                            current[targetIdx] = { ...current[targetIdx], price: newPrice };
                          }
                          return { ...prev, price: newPrice, packs: current };
                        });
                      }
                    }}
                    onBlur={() =>
                      setEditNumDrafts((d) => {
                        if (!('price' in d)) return d;
                        const next = { ...d };
                        delete next.price;
                        return next;
                      })
                    }
                    className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs font-bold font-mono text-[#183D27] bg-[#F7F3E8]"
                    required
                  />
                  <span className="text-[10px] text-[#66704B] block mt-0.5">
                    Syncs to default pack &amp; storefront
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-[#10110F] mb-1">
                    MRP (₹)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={editNumDrafts['mrp'] ?? String(editingProduct.mrp || '')}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setEditNumDrafts((d) => ({ ...d, mrp: raw }));
                      if (raw.trim() !== '' && Number.isFinite(Number(raw))) {
                        const newMrp = Math.max(1, Math.round(Number(raw)));
                        setEditingProduct((prev) => {
                          if (!prev) return prev;
                          const current =
                            prev.packs && prev.packs.length > 0
                              ? [...prev.packs]
                              : getProductPacks(prev);
                          const popIdx = current.findIndex((p) => p.isPopular);
                          const targetIdx = popIdx !== -1 ? popIdx : 0;
                          if (current[targetIdx]) {
                            current[targetIdx] = { ...current[targetIdx], mrp: newMrp };
                          }
                          return { ...prev, mrp: newMrp, packs: current };
                        });
                      }
                    }}
                    onBlur={() =>
                      setEditNumDrafts((d) => {
                        if (!('mrp' in d)) return d;
                        const next = { ...d };
                        delete next.mrp;
                        return next;
                      })
                    }
                    className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs font-mono"
                    required
                  />
                  <span className="text-[10px] text-[#66704B] block mt-0.5">
                    Strikethrough marked price
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-[#10110F] mb-1">
                    Discount Tag
                  </label>
                  <input
                    type="text"
                    value={editingProduct.discount || ''}
                    onChange={(e) =>
                      setEditingProduct((prev) =>
                        prev ? { ...prev, discount: e.target.value } : prev
                      )
                    }
                    placeholder="e.g. 25% OFF"
                    className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs font-bold"
                  />
                </div>
              </div>

              <div>
                <AdminProductImageUploader
                  images={editingProduct.images || []}
                  coverImage={editingProduct.image || editingProduct.images?.[0] || ''}
                  uploadFolder={`products/${editingProduct.slug || editingProduct.id || 'product'}`}
                  onCoverChange={(coverUrl) => {
                    setEditingProduct((prev) => {
                      if (!prev) return prev;
                      const cleanImgs = [...(prev.images || [])];
                      if (coverUrl) {
                        if (cleanImgs.length > 0) {
                          cleanImgs[0] = coverUrl;
                        } else {
                          cleanImgs.push(coverUrl);
                        }
                      }
                      const oldPrimary = prev.image || prev.images?.[0] || '';
                      const currentPacks =
                        prev.packs && prev.packs.length > 0
                          ? prev.packs
                          : getProductPacks(prev);
                      const updatedPacks = currentPacks.map((pack) => {
                        const wasUsingPrimary = !pack.image || pack.image === oldPrimary;
                        return {
                          ...pack,
                          image: wasUsingPrimary ? coverUrl : pack.image,
                        };
                      });
                      return {
                        ...prev,
                        image: coverUrl,
                        images: cleanImgs,
                        packs: updatedPacks,
                        homepageImages: {
                          ...(prev.homepageImages || {}),
                          coverImage: coverUrl,
                          trialImage: updatedPacks[0]?.image || coverUrl,
                          popularImage: updatedPacks[1]?.image || coverUrl,
                          galleryImages: cleanImgs,
                        },
                      };
                    });
                  }}
                  onChange={(imgs) => {
                    const cleanImgs = (imgs || []).filter(Boolean);
                    const newPrimary = cleanImgs[0] || '';
                    setEditingProduct((prev) => {
                      if (!prev) return prev;
                      const oldPrimary = prev.image || prev.images?.[0] || '';
                      const currentPacks =
                        prev.packs && prev.packs.length > 0
                          ? prev.packs
                          : getProductPacks(prev);
                      const updatedPacks = currentPacks.map((pack) => {
                        const wasUsingPrimary = !pack.image || pack.image === oldPrimary;
                        return {
                          ...pack,
                          image: wasUsingPrimary ? newPrimary : pack.image,
                        };
                      });
                      return {
                        ...prev,
                        image: newPrimary,
                        images: cleanImgs,
                        packs: updatedPacks,
                        homepageImages: {
                          ...(prev.homepageImages || {}),
                          coverImage: newPrimary,
                          trialImage: updatedPacks[0]?.image || newPrimary,
                          popularImage: updatedPacks[1]?.image || newPrimary,
                          galleryImages: cleanImgs,
                        },
                      };
                    });
                  }}
                  maxImages={6}
                />
              </div>

              {/* CHOOSE PICTURE FOR SPECIFIC PACK SIZE */}
              <div className="p-4 rounded-xs bg-[#183D27]/10 border border-[#183D27]/30 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 border-b border-[#183D27]/20 pb-2">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-[#183D27]" />
                    <span className="text-xs font-bold uppercase tracking-wider text-[#10110F]">
                      Choose Picture For Specific Pack Size
                    </span>
                  </div>
                  <span className="text-[10px] font-sans font-medium text-[#66704B]">
                    Assign distinct photos per pack or use main product photo
                  </span>
                </div>

                {/* Pack Size Selector Tabs / Dropdown */}
                {(() => {
                  const currentPacks = (editingProduct.packs && editingProduct.packs.length > 0)
                    ? editingProduct.packs
                    : getProductPacks(editingProduct);
                  const safeActiveIdx = Math.min(selectedPackPhotoTab, Math.max(0, currentPacks.length - 1));
                  const activePack = currentPacks[safeActiveIdx] || currentPacks[0];
                  const packImg = activePack?.image || editingProduct.images[0] || '';
                  const isUsingMainPhoto = !activePack?.image || activePack.image === editingProduct.images[0];

                  return (
                    <div className="space-y-3">
                      {/* Pack selector buttons */}
                      <div className="flex flex-wrap gap-2">
                        {currentPacks.map((pk, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setSelectedPackPhotoTab(idx)}
                            className={`px-3 py-1.5 rounded-xs text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-all ${
                              safeActiveIdx === idx
                                ? 'bg-[#183D27] text-[#D4B66A] shadow-sm'
                                : 'bg-white text-[#10110F] border border-[#10110F]/20 hover:border-[#183D27]'
                            }`}
                          >
                            <span>Pack {idx + 1}: {pk.name || `Variant ${idx + 1}`}</span>
                            {pk.image && pk.image !== editingProduct.images[0] && (
                              <span className="w-2 h-2 rounded-full bg-[#D4B66A]" title="Distinct photo assigned" />
                            )}
                          </button>
                        ))}
                      </div>

                      {/* Active Pack Photo Configuration Card */}
                      <div className="p-3 bg-white rounded-xs border border-[#10110F]/15 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-[#10110F]">
                              Selected: {activePack.name} ({activePack.quantityText})
                            </span>
                            <span className={`text-[10px] px-2 py-0.5 rounded-xs font-bold uppercase ${
                              isUsingMainPhoto
                                ? 'bg-stone-100 text-stone-700'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}>
                              {isUsingMainPhoto ? 'Using Main Photo' : 'Distinct Photo Assigned'}
                            </span>
                          </div>

                          {!isUsingMainPhoto && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProduct((prev) => {
                                  if (!prev) return prev;
                                  const prevPacks =
                                    prev.packs && prev.packs.length > 0 ? [...prev.packs] : getProductPacks(prev);
                                  if (prevPacks[safeActiveIdx]) {
                                    prevPacks[safeActiveIdx] = {
                                      ...prevPacks[safeActiveIdx],
                                      image: prev.images?.[0] || '',
                                    };
                                  }
                                  return { ...prev, packs: prevPacks };
                                });
                              }}
                              className="text-[10px] font-bold text-amber-800 hover:underline uppercase cursor-pointer"
                            >
                              Reset to Main Photo
                            </button>
                          )}
                        </div>

                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                          {/* Active pack photo preview */}
                          <div className="w-16 h-16 rounded-xs border-2 border-[#183D27]/30 overflow-hidden shrink-0 bg-[#F7F3E8] p-1 flex items-center justify-center">
                            {packImg ? (
                              <img
                                key={normalizeImageUrl(packImg)}
                                src={normalizeImageUrl(packImg)}
                                alt={activePack.name}
                                referrerPolicy="no-referrer"
                                onError={(e) => handleImageError(e)}
                                className="w-full h-full object-contain"
                              />
                            ) : (
                              <span className="text-[9px] text-gray-400 font-mono text-center">No Photo</span>
                            )}
                          </div>

                          {/* Quick Select from Uploaded Gallery Photos */}
                          <div className="flex-1 space-y-1.5 w-full">
                            <label className="block text-[10px] font-bold uppercase text-[#66704B]">
                              1-Click Select From Uploaded Gallery Photos:
                            </label>
                            {editingProduct.images.length > 0 ? (
                              <div className="flex flex-wrap items-center gap-2">
                                {editingProduct.images.map((img, iIdx) => {
                                  const cleanImg = normalizeImageUrl(img);
                                  const isSelected = normalizeImageUrl(packImg) === cleanImg;
                                  return (
                                    <button
                                      key={iIdx}
                                      type="button"
                                      onClick={() => {
                                        setEditingProduct((prev) => {
                                          if (!prev) return prev;
                                          const prevPacks =
                                            prev.packs && prev.packs.length > 0 ? [...prev.packs] : getProductPacks(prev);
                                          if (prevPacks[safeActiveIdx]) {
                                            prevPacks[safeActiveIdx] = { ...prevPacks[safeActiveIdx], image: cleanImg };
                                          }
                                          const prevHp = prev.homepageImages || {
                                            coverImage: prev.image || prev.images?.[0] || cleanImg,
                                            trialImage: prevPacks[0]?.image || prev.image || '',
                                            popularImage: prevPacks[1]?.image || prev.image || '',
                                            galleryImages: prev.images || [],
                                          };
                                          return {
                                            ...prev,
                                            packs: prevPacks,
                                            homepageImages: {
                                              ...prevHp,
                                              trialImage: safeActiveIdx === 0 ? cleanImg : (prevPacks[0]?.image || prevHp.trialImage),
                                              popularImage: safeActiveIdx === 1 ? cleanImg : (prevPacks[1]?.image || prevHp.popularImage),
                                            },
                                          };
                                        });
                                      }}
                                      className={`w-11 h-11 rounded-xs border-2 overflow-hidden relative cursor-pointer p-0.5 transition-all ${
                                        isSelected
                                          ? 'border-[#183D27] ring-2 ring-[#D4B66A] shadow-sm'
                                          : 'border-black/20 hover:border-black/50 opacity-75 hover:opacity-100'
                                      }`}
                                      title={`Assign Photo #${iIdx + 1} to ${activePack.name}`}
                                    >
                                      <img
                                        key={cleanImg}
                                        src={cleanImg}
                                        alt=""
                                        referrerPolicy="no-referrer"
                                        onError={(e) => handleImageError(e)}
                                        className="w-full h-full object-contain"
                                      />
                                      {isSelected && (
                                        <div className="absolute top-0 right-0 bg-[#183D27] text-[#D4B66A] p-0.5 rounded-bl-xs">
                                          <Check className="w-2.5 h-2.5" />
                                        </div>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            ) : (
                              <p className="text-[11px] text-stone-500 italic">
                                Upload photos in the gallery above first to select them for this pack size.
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Direct File Upload for this Pack */}
                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-black/10">
                          <label className="px-3 py-1.5 rounded-xs bg-[#183D27] hover:bg-[#10110F] text-[#D4B66A] text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer shrink-0">
                            <Upload className="w-3 h-3" />
                            <span>Upload Dedicated File</span>
                            <input
                              type="file"
                              accept="image/png, image/jpeg, image/webp, image/gif, image/avif"
                              className="hidden"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                e.target.value = '';
                                if (!file) return;
                                const dataUrl = await prepareCrispImageDataUrl(file);
                                if (!dataUrl) {
                                  showToast('Could not read pack image file.');
                                  return;
                                }
                                const packSlug = activePack.id || `pack-${safeActiveIdx + 1}`;
                                const prodFolder = `products/${editingProduct.slug || editingProduct.id || 'product'}/packs`;
                                const res = await uploadImageDataUrlToHostinger(
                                  dataUrl,
                                  `${packSlug}-${file.name}`,
                                  prodFolder
                                );
                                if (res.success && res.storedOnHostinger && res.url) {
                                  setEditingProduct((prev) => {
                                    if (!prev) return prev;
                                    const prevPacks =
                                      prev.packs && prev.packs.length > 0
                                        ? [...prev.packs]
                                        : getProductPacks(prev);
                                    if (prevPacks[safeActiveIdx]) {
                                      prevPacks[safeActiveIdx] = {
                                        ...prevPacks[safeActiveIdx],
                                        image: res.url,
                                      };
                                    }
                                    const prevHp = prev.homepageImages || {
                                      coverImage: prev.image || prev.images?.[0] || res.url,
                                      trialImage: prevPacks[0]?.image || prev.image || '',
                                      popularImage: prevPacks[1]?.image || prev.image || '',
                                      galleryImages: prev.images || [],
                                    };
                                    return {
                                      ...prev,
                                      packs: prevPacks,
                                      homepageImages: {
                                        ...prevHp,
                                        trialImage: safeActiveIdx === 0 ? res.url : (prevPacks[0]?.image || prevHp.trialImage),
                                        popularImage: safeActiveIdx === 1 ? res.url : (prevPacks[1]?.image || prevHp.popularImage),
                                      },
                                    };
                                  });
                                  showToast(`Original-quality pack picture uploaded (${res.url}). Click Save Changes to publish.`);
                                } else {
                                  showToast(res.error || 'Failed to upload pack picture.');
                                }
                              }}
                            />
                          </label>
                          <span className="text-[10px] font-mono text-[#66704B]">
                            Upload a file from your device or select from the product gallery above.
                          </span>
                        </div>

                        {/* Pack Pricing & Variant Details */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-black/10">
                          <div>
                            <label className="block text-[10px] font-bold uppercase text-[#10110F] mb-1">
                              Pack Price (₹) *
                            </label>
                            <input
                              type="number"
                              min={1}
                              value={editNumDrafts[`pack:${safeActiveIdx}:price`] ?? String(activePack.price)}
                              onChange={(e) => {
                                const raw = e.target.value;
                                const key = `pack:${safeActiveIdx}:price`;
                                setEditNumDrafts((d) => ({ ...d, [key]: raw }));
                                if (raw.trim() !== '' && Number.isFinite(Number(raw))) {
                                  const val = Math.max(1, Math.round(Number(raw)));
                                  setEditingProduct((prev) => {
                                    if (!prev) return prev;
                                    const updated =
                                      prev.packs && prev.packs.length > 0
                                        ? [...prev.packs]
                                        : getProductPacks(prev);
                                    if (updated[safeActiveIdx]) {
                                      updated[safeActiveIdx] = { ...updated[safeActiveIdx], price: val };
                                    }
                                    return {
                                      ...prev,
                                      price:
                                        safeActiveIdx === 1 || updated.length === 1
                                          ? val
                                          : prev.price,
                                      packs: updated,
                                    };
                                  });
                                }
                              }}
                              onBlur={() => {
                                const key = `pack:${safeActiveIdx}:price`;
                                setEditNumDrafts((d) => {
                                  if (!(key in d)) return d;
                                  const next = { ...d };
                                  delete next[key];
                                  return next;
                                });
                              }}
                              className="w-full px-2.5 py-1.5 rounded-xs border border-[#10110F]/20 text-xs font-bold font-mono text-[#183D27] bg-[#F7F3E8]"
                              required
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold uppercase text-[#10110F] mb-1">
                              Pack MRP (₹) *
                            </label>
                            <input
                              type="number"
                              min={1}
                              value={editNumDrafts[`pack:${safeActiveIdx}:mrp`] ?? String(activePack.mrp)}
                              onChange={(e) => {
                                const raw = e.target.value;
                                const key = `pack:${safeActiveIdx}:mrp`;
                                setEditNumDrafts((d) => ({ ...d, [key]: raw }));
                                if (raw.trim() !== '' && Number.isFinite(Number(raw))) {
                                  const val = Math.max(1, Math.round(Number(raw)));
                                  setEditingProduct((prev) => {
                                    if (!prev) return prev;
                                    const updated =
                                      prev.packs && prev.packs.length > 0
                                        ? [...prev.packs]
                                        : getProductPacks(prev);
                                    if (updated[safeActiveIdx]) {
                                      updated[safeActiveIdx] = { ...updated[safeActiveIdx], mrp: val };
                                    }
                                    return {
                                      ...prev,
                                      mrp:
                                        safeActiveIdx === 1 || updated.length === 1
                                          ? val
                                          : prev.mrp,
                                      packs: updated,
                                    };
                                  });
                                }
                              }}
                              onBlur={() => {
                                const key = `pack:${safeActiveIdx}:mrp`;
                                setEditNumDrafts((d) => {
                                  if (!(key in d)) return d;
                                  const next = { ...d };
                                  delete next[key];
                                  return next;
                                });
                              }}
                              className="w-full px-2.5 py-1.5 rounded-xs border border-[#10110F]/20 text-xs font-mono bg-[#F7F3E8]"
                              required
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold uppercase text-[#10110F] mb-1">
                              Variant Name
                            </label>
                            <input
                              type="text"
                              value={activePack.name}
                              onChange={(e) => {
                                const updated = [...currentPacks];
                                updated[safeActiveIdx] = { ...updated[safeActiveIdx], name: e.target.value };
                                setEditingProduct({ ...editingProduct, packs: updated });
                              }}
                              className="w-full px-2.5 py-1.5 rounded-xs border border-[#10110F]/20 text-xs bg-[#F7F3E8]"
                              required
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold uppercase text-[#10110F] mb-1">
                              Quantity / Serving
                            </label>
                            <input
                              type="text"
                              value={activePack.quantityText}
                              onChange={(e) => {
                                const updated = [...currentPacks];
                                updated[safeActiveIdx] = { ...updated[safeActiveIdx], quantityText: e.target.value };
                                setEditingProduct({ ...editingProduct, packs: updated });
                              }}
                              placeholder="e.g. 50g Jar"
                              className="w-full px-2.5 py-1.5 rounded-xs border border-[#10110F]/20 text-xs bg-[#F7F3E8]"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#10110F] mb-1">
                    Size / Quantity
                  </label>
                  <input
                    type="text"
                    value={editingProduct.size}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, size: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#10110F] mb-1">
                    Servings
                  </label>
                  <input
                    type="text"
                    value={editingProduct.servings}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, servings: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10110F] mb-1">
                  Short Tagline
                </label>
                <input
                  type="text"
                  value={editingProduct.tagline}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, tagline: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10110F] mb-1">
                  Short Description
                </label>
                <textarea
                  rows={2}
                  value={editingProduct.shortDescription}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, shortDescription: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10110F] mb-1">
                  Full Description
                </label>
                <textarea
                  rows={4}
                  value={editingProduct.description}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, description: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs"
                />
              </div>

              {/* Extended Product Details: Origin, Elevation, Potency, Ingredients, Quality, Benefits, Dosage, Safety */}
              <div className="p-4 rounded-xs bg-[#F7F3E8]/60 border border-[#10110F]/15 space-y-4">
                <div className="border-b border-[#10110F]/10 pb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#183D27] block">
                    Complete Product Specifications, Dosage &amp; Details
                  </span>
                  <span className="text-[10px] text-[#66704B]">
                    All fields below save directly to this product without fallback overrides. Clear any field to leave it blank on the storefront.
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-[#10110F] mb-1">
                      Origin
                    </label>
                    <input
                      type="text"
                      value={editingProduct.origin ?? ''}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, origin: e.target.value })
                      }
                      placeholder="e.g. Kashmir & Ladakh"
                      className="w-full px-2.5 py-2 rounded-xs border border-[#10110F]/20 text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-[#10110F] mb-1">
                      Elevation
                    </label>
                    <input
                      type="text"
                      value={editingProduct.elevation ?? ''}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, elevation: e.target.value })
                      }
                      placeholder="e.g. 16,000 – 18,000 ft"
                      className="w-full px-2.5 py-2 rounded-xs border border-[#10110F]/20 text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-[#10110F] mb-1">
                      Fulvic Acid / Active Potency
                    </label>
                    <input
                      type="text"
                      value={editingProduct.fulvicAcidContent ?? ''}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, fulvicAcidContent: e.target.value })
                      }
                      placeholder="e.g. > 75% Fulvic Acid"
                      className="w-full px-2.5 py-2 rounded-xs border border-[#10110F]/20 text-xs bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-[#10110F] mb-1">
                      Ingredients (One per line)
                    </label>
                    <textarea
                      rows={3}
                      value={editIngredientsText}
                      onChange={(e) => setEditIngredientsText(e.target.value)}
                      placeholder="One ingredient per line..."
                      className="w-full px-2.5 py-2 rounded-xs border border-[#10110F]/20 text-xs bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-[#10110F] mb-1">
                      Quality &amp; Lab Verification Notes (One per line)
                    </label>
                    <textarea
                      rows={3}
                      value={editQualityNotesText}
                      onChange={(e) => setEditQualityNotesText(e.target.value)}
                      placeholder="One quality point per line..."
                      className="w-full px-2.5 py-2 rounded-xs border border-[#10110F]/20 text-xs bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#10110F] mb-1">
                    Storage &amp; Safety Notes
                  </label>
                  <textarea
                    rows={2}
                    value={editingProduct.safetyNotes ?? ''}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, safetyNotes: e.target.value })
                    }
                    placeholder="Storage & safety instructions..."
                    className="w-full px-2.5 py-2 rounded-xs border border-[#10110F]/20 text-xs bg-white"
                  />
                </div>

                {/* Dosage / How to Use Steps */}
                <div className="space-y-2 pt-2 border-t border-[#10110F]/10">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-bold uppercase text-[#10110F]">
                      How to Use / Dosage Steps ({(editingProduct.usage || []).length})
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingProduct({
                          ...editingProduct,
                          usage: [
                            ...(editingProduct.usage || []),
                            { step: `Step ${(editingProduct.usage || []).length + 1}`, instruction: '' },
                          ],
                        })
                      }
                      className="px-2.5 py-1 rounded-xs bg-[#183D27] text-[#D4B66A] text-[10px] font-bold uppercase flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add Dosage Step</span>
                    </button>
                  </div>
                  {(editingProduct.usage || []).map((u, uIdx) => (
                    <div key={uIdx} className="grid grid-cols-1 sm:grid-cols-[180px_1fr_auto] gap-2 items-start bg-white p-2 rounded-xs border border-[#10110F]/10">
                      <input
                        type="text"
                        value={u.step}
                        placeholder="Step Title"
                        onChange={(e) => {
                          const next = [...(editingProduct.usage || [])];
                          next[uIdx] = { ...next[uIdx], step: e.target.value };
                          setEditingProduct({ ...editingProduct, usage: next });
                        }}
                        className="px-2 py-1.5 rounded-xs border border-[#10110F]/20 text-xs"
                      />
                      <input
                        type="text"
                        value={u.instruction}
                        placeholder="Dosage instruction..."
                        onChange={(e) => {
                          const next = [...(editingProduct.usage || [])];
                          next[uIdx] = { ...next[uIdx], instruction: e.target.value };
                          setEditingProduct({ ...editingProduct, usage: next });
                        }}
                        className="px-2 py-1.5 rounded-xs border border-[#10110F]/20 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setEditingProduct({
                            ...editingProduct,
                            usage: (editingProduct.usage || []).filter((_, i) => i !== uIdx),
                          })
                        }
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-xs cursor-pointer"
                        title="Remove step"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Key Bioactive Benefits */}
                <div className="space-y-2 pt-2 border-t border-[#10110F]/10">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-bold uppercase text-[#10110F]">
                      Key Bioactive Benefits ({(editingProduct.benefits || []).length})
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingProduct({
                          ...editingProduct,
                          benefits: [...(editingProduct.benefits || []), { title: '', description: '' }],
                        })
                      }
                      className="px-2.5 py-1 rounded-xs bg-[#183D27] text-[#D4B66A] text-[10px] font-bold uppercase flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add Benefit</span>
                    </button>
                  </div>
                  {(editingProduct.benefits || []).map((b, bIdx) => (
                    <div key={bIdx} className="grid grid-cols-1 sm:grid-cols-[180px_1fr_auto] gap-2 items-start bg-white p-2 rounded-xs border border-[#10110F]/10">
                      <input
                        type="text"
                        value={typeof b === 'string' ? '' : b.title || ''}
                        placeholder="Benefit Title"
                        onChange={(e) => {
                          const next = [...(editingProduct.benefits || [])];
                          const curr = typeof next[bIdx] === 'string' ? { title: '', description: String(next[bIdx]) } : next[bIdx];
                          next[bIdx] = { ...curr, title: e.target.value };
                          setEditingProduct({ ...editingProduct, benefits: next });
                        }}
                        className="px-2 py-1.5 rounded-xs border border-[#10110F]/20 text-xs"
                      />
                      <input
                        type="text"
                        value={typeof b === 'string' ? b : b.description || ''}
                        placeholder="Benefit description..."
                        onChange={(e) => {
                          const next = [...(editingProduct.benefits || [])];
                          const curr = typeof next[bIdx] === 'string' ? { title: '', description: '' } : next[bIdx];
                          next[bIdx] = { ...curr, description: e.target.value };
                          setEditingProduct({ ...editingProduct, benefits: next });
                        }}
                        className="px-2 py-1.5 rounded-xs border border-[#10110F]/20 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setEditingProduct({
                            ...editingProduct,
                            benefits: (editingProduct.benefits || []).filter((_, i) => i !== bIdx),
                          })
                        }
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-xs cursor-pointer"
                        title="Remove benefit"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#10110F]/10">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#10110F] mb-1">
                    Backend Stock Quantity (Units / Pcs)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      value={editNumDrafts['stockQty'] ?? String(editingProduct.stockQty ?? 50)}
                      onChange={(e) => {
                        const raw = e.target.value;
                        setEditNumDrafts((d) => ({ ...d, stockQty: raw }));
                        if (raw.trim() !== '' && Number.isFinite(Number(raw))) {
                          const val = Math.max(0, Math.round(Number(raw)));
                          setEditingProduct((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  stockQty: val,
                                  inStock: val > 0 ? prev.inStock : false,
                                }
                              : prev
                          );
                        }
                      }}
                      onBlur={() =>
                        setEditNumDrafts((d) => {
                          if (!('stockQty' in d)) return d;
                          const next = { ...d };
                          delete next.stockQty;
                          return next;
                        })
                      }
                      className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs font-mono font-bold"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setEditNumDrafts((d) => {
                          const next = { ...d };
                          delete next.stockQty;
                          return next;
                        });
                        setEditingProduct((prev) => {
                          if (!prev) return prev;
                          const current = prev.stockQty ?? 50;
                          return {
                            ...prev,
                            stockQty: current + 20,
                            inStock: true,
                          };
                        });
                      }}
                      className="px-3 py-2 rounded-xs bg-[#183D27] text-[#D4B66A] text-[10px] font-bold uppercase tracking-wider shrink-0"
                    >
                      +20 Pcs
                    </button>
                  </div>
                  <span className="text-[10px] text-[#66704B] block mt-1">
                    Automatic notification triggered when stock is &lt; 20 pcs.
                  </span>
                </div>

                <div className="flex flex-col justify-center">
                  <span className="block text-xs font-bold uppercase text-[#10110F] mb-1">
                    Storefront Live Availability
                  </span>
                  <label className="flex items-center gap-2 cursor-pointer mt-1">
                    <input
                      type="checkbox"
                      checked={editingProduct.inStock && (editingProduct.stockQty === undefined || editingProduct.stockQty > 0)}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          inStock: e.target.checked,
                          stockQty: e.target.checked && (editingProduct.stockQty ?? 0) <= 0 ? 50 : editingProduct.stockQty,
                        })
                      }
                      className="rounded-xs text-[#183D27] focus:ring-[#183D27] w-4 h-4"
                    />
                    <span className="text-xs font-bold text-[#10110F]">
                      In Stock (Visible for sale on storefront)
                    </span>
                  </label>
                </div>
              </div>

              {/* SIZES, PRICES & DISTINCT PICTURE PER SIZE CUSTOMIZER */}
              <div className="pt-4 border-t border-[#10110F]/15 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-[#183D27] bg-[#183D27]/10 px-2 py-0.5 rounded-xs">
                      SIZE &amp; VARIANT CONFIGURATION
                    </span>
                    <h4 className="font-serif text-sm font-bold text-[#10110F] mt-1">
                      Custom Size, Price &amp; Distinct Photo for Each Size
                    </h4>
                    <p className="text-[11px] text-[#66704B]">
                      Every size has its own price and photo. When customers pick a size on the store, the picture and price switch automatically.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const currentPacks = (editingProduct.packs && editingProduct.packs.length > 0)
                        ? [...editingProduct.packs]
                        : getProductPacks(editingProduct);
                      const newPack: ProductPack = {
                        id: `custom-pack-${Date.now()}` as any,
                        name: `Pack (${currentPacks.length + 1})`,
                        label: `Pack ${currentPacks.length + 1}`,
                        quantityText: 'Custom Size',
                        price: editingProduct.price,
                        mrp: editingProduct.mrp || Math.round(editingProduct.price * 1.4),
                        discount: '25% OFF',
                        image: editingProduct.images[0] || '',
                        badge: 'SPECIAL PACK',
                        savings: 'Save ₹500',
                      };
                      setEditingProduct({ ...editingProduct, packs: [...currentPacks, newPack] });
                    }}
                    className="px-3 py-1.5 rounded-xs bg-[#183D27] text-[#D4B66A] text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 self-start sm:self-auto cursor-pointer shadow-xs"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Size Variant</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {((editingProduct.packs && editingProduct.packs.length > 0) ? editingProduct.packs : getProductPacks(editingProduct)).map((pack, pIdx) => (
                    <div key={pIdx} className="p-3.5 rounded-xs bg-[#F7F3E8] border border-[#10110F]/15 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-[#183D27] text-[#D4B66A] text-[10px] font-bold flex items-center justify-center">
                            {pIdx + 1}
                          </span>
                          <span className="text-xs font-bold text-[#10110F] uppercase">
                            {pack.name || `Size Variant ${pIdx + 1}`}
                          </span>
                        </div>
                        {((editingProduct.packs || []).length > 1) && (
                          <button
                            type="button"
                            onClick={() => {
                              const updated = (editingProduct.packs || []).filter((_, i) => i !== pIdx);
                              setEditingProduct({ ...editingProduct, packs: updated });
                            }}
                            className="text-[10px] text-red-600 hover:text-red-800 font-bold uppercase flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-[#66704B] mb-0.5">Size / Pack Name</label>
                          <input
                            type="text"
                            value={pack.name}
                            onChange={(e) => {
                              const current = (editingProduct.packs && editingProduct.packs.length > 0) ? [...editingProduct.packs] : getProductPacks(editingProduct);
                              current[pIdx] = { ...current[pIdx], name: e.target.value };
                              setEditingProduct({ ...editingProduct, packs: current });
                            }}
                            className="w-full px-2 py-1.5 rounded-xs border border-[#10110F]/20 text-xs bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-[#66704B] mb-0.5">Quantity / Size Tag</label>
                          <input
                            type="text"
                            value={pack.quantityText}
                            onChange={(e) => {
                              const current = (editingProduct.packs && editingProduct.packs.length > 0) ? [...editingProduct.packs] : getProductPacks(editingProduct);
                              current[pIdx] = { ...current[pIdx], quantityText: e.target.value };
                              setEditingProduct({ ...editingProduct, packs: current });
                            }}
                            className="w-full px-2 py-1.5 rounded-xs border border-[#10110F]/20 text-xs bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-[#66704B] mb-0.5">Badge Text</label>
                          <input
                            type="text"
                            value={pack.badge || ''}
                            onChange={(e) => {
                              const current = (editingProduct.packs && editingProduct.packs.length > 0) ? [...editingProduct.packs] : getProductPacks(editingProduct);
                              current[pIdx] = { ...current[pIdx], badge: e.target.value };
                              setEditingProduct({ ...editingProduct, packs: current });
                            }}
                            className="w-full px-2 py-1.5 rounded-xs border border-[#10110F]/20 text-xs bg-white"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-[#66704B] mb-0.5">Price (₹)</label>
                          <input
                            type="number"
                            min={1}
                            value={editNumDrafts[`pack:${pIdx}:price`] ?? String(pack.price)}
                            onChange={(e) => {
                              const raw = e.target.value;
                              const key = `pack:${pIdx}:price`;
                              setEditNumDrafts((d) => ({ ...d, [key]: raw }));
                              if (raw.trim() !== '' && Number.isFinite(Number(raw))) {
                                const val = Math.max(1, Math.round(Number(raw)));
                                setEditingProduct((prev) => {
                                  if (!prev) return prev;
                                  const current =
                                    prev.packs && prev.packs.length > 0
                                      ? [...prev.packs]
                                      : getProductPacks(prev);
                                  if (current[pIdx]) {
                                    current[pIdx] = { ...current[pIdx], price: val };
                                  }
                                  const isTargetPopular =
                                    current[pIdx]?.isPopular || pIdx === 0 || current.length === 1;
                                  return {
                                    ...prev,
                                    price: isTargetPopular ? val : prev.price,
                                    packs: current,
                                  };
                                });
                              }
                            }}
                            onBlur={() => {
                              const key = `pack:${pIdx}:price`;
                              setEditNumDrafts((d) => {
                                if (!(key in d)) return d;
                                const next = { ...d };
                                delete next[key];
                                return next;
                              });
                            }}
                            className="w-full px-2 py-1.5 rounded-xs border border-[#10110F]/20 text-xs font-bold bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-[#66704B] mb-0.5">MRP (₹)</label>
                          <input
                            type="number"
                            min={1}
                            value={editNumDrafts[`pack:${pIdx}:mrp`] ?? String(pack.mrp)}
                            onChange={(e) => {
                              const raw = e.target.value;
                              const key = `pack:${pIdx}:mrp`;
                              setEditNumDrafts((d) => ({ ...d, [key]: raw }));
                              if (raw.trim() !== '' && Number.isFinite(Number(raw))) {
                                const val = Math.max(1, Math.round(Number(raw)));
                                setEditingProduct((prev) => {
                                  if (!prev) return prev;
                                  const current =
                                    prev.packs && prev.packs.length > 0
                                      ? [...prev.packs]
                                      : getProductPacks(prev);
                                  if (current[pIdx]) {
                                    current[pIdx] = { ...current[pIdx], mrp: val };
                                  }
                                  const isTargetPopular =
                                    current[pIdx]?.isPopular || pIdx === 0 || current.length === 1;
                                  return {
                                    ...prev,
                                    mrp: isTargetPopular ? val : prev.mrp,
                                    packs: current,
                                  };
                                });
                              }
                            }}
                            onBlur={() => {
                              const key = `pack:${pIdx}:mrp`;
                              setEditNumDrafts((d) => {
                                if (!(key in d)) return d;
                                const next = { ...d };
                                delete next[key];
                                return next;
                              });
                            }}
                            className="w-full px-2 py-1.5 rounded-xs border border-[#10110F]/20 text-xs bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-[#66704B] mb-0.5">Discount Tag</label>
                          <input
                            type="text"
                            value={pack.discount || ''}
                            onChange={(e) => {
                              const current = (editingProduct.packs && editingProduct.packs.length > 0) ? [...editingProduct.packs] : getProductPacks(editingProduct);
                              current[pIdx] = { ...current[pIdx], discount: e.target.value };
                              setEditingProduct({ ...editingProduct, packs: current });
                            }}
                            className="w-full px-2 py-1.5 rounded-xs border border-[#10110F]/20 text-xs bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-[#66704B] mb-0.5">Savings Tag</label>
                          <input
                            type="text"
                            value={pack.savings || ''}
                            onChange={(e) => {
                              const current = (editingProduct.packs && editingProduct.packs.length > 0) ? [...editingProduct.packs] : getProductPacks(editingProduct);
                              current[pIdx] = { ...current[pIdx], savings: e.target.value };
                              setEditingProduct({ ...editingProduct, packs: current });
                            }}
                            className="w-full px-2 py-1.5 rounded-xs border border-[#10110F]/20 text-xs bg-white"
                          />
                        </div>
                      </div>

                      {/* DISTINCT PHOTO FOR THIS SPECIFIC SIZE */}
                      <div className="pt-2 border-t border-black/10">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
                          <label className="block text-[10px] font-bold uppercase text-[#183D27]">
                            Distinct Photo For This Specific Size / Pack
                          </label>
                          <span className="text-[9.5px] font-mono text-[#66704B]">
                            Recommended: 800 × 800 px or 1000 × 1000 px (1:1 Square)
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <div className="w-12 h-12 rounded-xs border border-black/20 overflow-hidden shrink-0 bg-[#F7F3E8] flex items-center justify-center">
                            {(pack.image || editingProduct.images[0]) ? (
                              <img
                                key={normalizeImageUrl(pack.image || editingProduct.images[0])}
                                src={normalizeImageUrl(pack.image || editingProduct.images[0])}
                                alt={pack.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span className="text-[8px] text-gray-400">No Img</span>
                            )}
                          </div>
                          <label className="px-2.5 py-1.5 rounded-xs bg-[#183D27] hover:bg-[#10110F] text-[#D4B66A] text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer shrink-0">
                            <Upload className="w-3 h-3" />
                            <span>Upload File</span>
                            <input
                              type="file"
                              accept="image/png, image/jpeg, image/webp"
                              className="hidden"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                e.target.value = '';
                                if (!file) return;
                                try {
                                  const dataUrl = await prepareCrispImageDataUrl(file);
                                  const prodFolder = `products/${editingProduct.slug || editingProduct.id || 'product'}/packs`;
                                  const res = await uploadImageDataUrlToHostinger(
                                    dataUrl,
                                    `variant-${pIdx + 1}-${file.name}`,
                                    prodFolder
                                  );
                                  if (res.success && res.storedOnHostinger && res.url) {
                                    setEditingProduct((prev) => {
                                      if (!prev) return prev;
                                      const current =
                                        prev.packs && prev.packs.length > 0
                                          ? [...prev.packs]
                                          : getProductPacks(prev);
                                      if (current[pIdx]) {
                                        current[pIdx] = { ...current[pIdx], image: res.url };
                                      }
                                      const prevHp = prev.homepageImages || {
                                        coverImage: prev.image || prev.images?.[0] || res.url,
                                        trialImage: current[0]?.image || prev.image || '',
                                        popularImage: current[1]?.image || prev.image || '',
                                        galleryImages: prev.images || [],
                                      };
                                      return {
                                        ...prev,
                                        packs: current,
                                        homepageImages: {
                                          ...prevHp,
                                          trialImage: pIdx === 0 ? res.url : (current[0]?.image || prevHp.trialImage),
                                          popularImage: pIdx === 1 ? res.url : (current[1]?.image || prevHp.popularImage),
                                        },
                                      };
                                    });
                                    showToast(`Size picture uploaded in original quality (${res.url})`);
                                  } else {
                                    showToast(res.error || 'Failed to upload pack picture.');
                                  }
                                } catch (err: any) {
                                  showToast(err?.message || 'Failed to read pack picture.');
                                }
                              }}
                            />
                          </label>
                          <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                            {editingProduct.images.map((img, iIdx) => {
                              const isSelected = (pack.image || editingProduct.images[0]) === img;
                              return (
                                <button
                                  key={iIdx}
                                  type="button"
                                  title={`Assign gallery photo #${iIdx + 1} to this pack`}
                                  onClick={() => {
                                    setEditingProduct((prev) => {
                                      if (!prev) return prev;
                                      const current =
                                        prev.packs && prev.packs.length > 0
                                          ? [...prev.packs]
                                          : getProductPacks(prev);
                                      if (current[pIdx]) {
                                        current[pIdx] = { ...current[pIdx], image: img };
                                      }
                                      return { ...prev, packs: current };
                                    });
                                  }}
                                  className={`w-8 h-8 rounded-xs border-2 overflow-hidden relative cursor-pointer transition-all ${
                                    isSelected
                                      ? 'border-[#183D27] ring-1 ring-[#D4B66A]'
                                      : 'border-black/20 hover:border-black/50 opacity-70 hover:opacity-100'
                                  }`}
                                >
                                  <img key={normalizeImageUrl(img)} src={normalizeImageUrl(img)} alt="" className="w-full h-full object-contain" />
                                  {isSelected && (
                                    <div className="absolute top-0 right-0 bg-[#183D27] text-[#D4B66A] p-0.5 rounded-bl-xs">
                                      <Check className="w-2 h-2" />
                                    </div>
                                  )}
                                </button>
                              );
                            })}

                            {pack.image && pack.image !== editingProduct.images[0] && (
                              <button
                                type="button"
                                title="Reset to main product photo"
                                onClick={() => {
                                  setEditingProduct((prev) => {
                                    if (!prev) return prev;
                                    const current =
                                      prev.packs && prev.packs.length > 0
                                        ? [...prev.packs]
                                        : getProductPacks(prev);
                                    if (current[pIdx]) {
                                      current[pIdx] = { ...current[pIdx], image: prev.images[0] || '' };
                                    }
                                    return { ...prev, packs: current };
                                  });
                                }}
                                className="px-2 py-1 text-[9px] font-bold text-amber-800 hover:text-black uppercase rounded-xs border border-amber-800/30 bg-amber-50 cursor-pointer"
                              >
                                Reset
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Modal Buttons */}
              <div className="pt-4 border-t border-[#10110F]/10 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const toDel = editingProduct;
                    setEditingProduct(null);
                    setProductToDelete(toDel);
                  }}
                  className="px-4 py-2 rounded-xs border border-red-300 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Permanently remove this product from store"
                >
                  <Trash2 className="w-4 h-4 text-red-600" />
                  <span>Delete Product</span>
                </button>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setEditingProduct(null)}
                    className="px-4 py-2 rounded-xs border border-[#10110F]/20 text-xs font-bold uppercase hover:bg-gray-100 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 rounded-xs bg-[#183D27] hover:bg-[#10110F] text-[#F7F3E8] text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5 text-[#D4B66A]" />
                    <span>Save Changes</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: ADD NEW PRODUCT */}
      {/* ========================================================================= */}
      {isAddingNew && (
        <div
          className="fixed inset-0 z-50 bg-[#10110F]/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setIsAddingNew(false)}
        >
          <div
            className="w-full max-w-2xl bg-white rounded-sm shadow-2xl border border-[#B88A32]/40 overflow-hidden my-8 max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-[#183D27] text-[#F7F3E8] p-5 border-b border-[#B88A32]/30 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono text-[#D4B66A] uppercase tracking-widest block">
                  NEW INVENTORY ITEM
                </span>
                <h3 className="font-serif text-lg font-bold">Add New Titan Product</h3>
              </div>
              <button
                onClick={() => setIsAddingNew(false)}
                className="p-1 rounded-full hover:bg-white/10 text-[#EEE8D7]"
              >
                ✕
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleCreateProduct} className="p-6 overflow-y-auto space-y-4 flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#10110F] mb-1">
                    Product Title *
                  </label>
                  <input
                    type="text"
                    value={newProductForm.name}
                    onChange={(e) =>
                      setNewProductForm({ ...newProductForm, name: e.target.value })
                    }
                    placeholder="e.g. Titan Gold Shilajit Resin (30g)"
                    className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-[#10110F] mb-1">
                    Category
                  </label>
                  <select
                    value={newProductForm.category}
                    onChange={(e) =>
                      setNewProductForm({ ...newProductForm, category: e.target.value as any })
                    }
                    className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs bg-white"
                  >
                    <option value="resin">Pure Resin</option>
                    <option value="honey-sticks">Honey Sticks</option>
                    <option value="bundles">Bundles & Ritual Boxes</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-[#10110F] mb-1 flex items-center justify-between">
                    <span>Badge Tag (Star Ribbon)</span>
                    <span className="text-[10px] text-[#B88A32]">Front-end Tag</span>
                  </label>
                  <select
                    value={newProductForm.badgeTag || 'none'}
                    onChange={(e) =>
                      setNewProductForm({ ...newProductForm, badgeTag: e.target.value as any })
                    }
                    className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs bg-white font-medium"
                  >
                    <option value="none">None (Standard Product)</option>
                    <option value="hot_selling">🔥 HOT SELLING (Star Ribbon)</option>
                    <option value="new_launch">✨ NEW LAUNCH (Star Ribbon)</option>
                    <option value="bestseller">⭐ BESTSELLER (Top Rated)</option>
                    <option value="trending">⚡ TRENDING (High Demand)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#10110F] mb-1">
                    Price (₹) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={newNumDrafts['price'] ?? String(newProductForm.price ?? 1499)}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setNewNumDrafts((d) => ({ ...d, price: raw }));
                      if (raw.trim() !== '' && Number.isFinite(Number(raw))) {
                        setNewProductForm((prev) => ({
                          ...prev,
                          price: Math.max(1, Math.round(Number(raw))),
                        }));
                      }
                    }}
                    onBlur={() =>
                      setNewNumDrafts((d) => {
                        if (!('price' in d)) return d;
                        const next = { ...d };
                        delete next.price;
                        return next;
                      })
                    }
                    className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs font-bold"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-[#10110F] mb-1">
                    MRP (₹)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={newNumDrafts['mrp'] ?? String(newProductForm.mrp ?? '')}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setNewNumDrafts((d) => ({ ...d, mrp: raw }));
                      if (raw.trim() !== '' && Number.isFinite(Number(raw))) {
                        setNewProductForm((prev) => ({
                          ...prev,
                          mrp: Math.max(1, Math.round(Number(raw))),
                        }));
                      }
                    }}
                    onBlur={() =>
                      setNewNumDrafts((d) => {
                        if (!('mrp' in d)) return d;
                        const next = { ...d };
                        delete next.mrp;
                        return next;
                      })
                    }
                    className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-[#10110F] mb-1">
                    Discount
                  </label>
                  <input
                    type="text"
                    value={newProductForm.discount}
                    onChange={(e) =>
                      setNewProductForm((prev) => ({ ...prev, discount: e.target.value }))
                    }
                    placeholder="25% OFF"
                    className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs"
                  />
                </div>
              </div>

              <div>
                <AdminProductImageUploader
                  images={newProductForm.images || []}
                  coverImage={newProductForm.image || newProductForm.images?.[0] || ''}
                  uploadFolder={`products/${(newProductForm.slug || newProductForm.name || 'new-product')
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, '-')
                    .replace(/(^-|-$)/g, '') || 'new-product'}`}
                  onCoverChange={(coverUrl) => {
                    setNewProductForm((prev) => {
                      const currentImgs = [...(prev.images || [])];
                      if (coverUrl) {
                        if (currentImgs.length > 0) {
                          currentImgs[0] = coverUrl;
                        } else {
                          currentImgs.push(coverUrl);
                        }
                      }
                      return {
                        ...prev,
                        image: coverUrl,
                        images: currentImgs,
                      };
                    });
                  }}
                  onChange={(imgs) => {
                    const cleanImgs = (imgs || []).filter(Boolean);
                    setNewProductForm((prev) => ({
                      ...prev,
                      image: cleanImgs[0] || '',
                      images: cleanImgs,
                    }));
                  }}
                  maxImages={6}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#10110F] mb-1">
                    Size / Package
                  </label>
                  <input
                    type="text"
                    value={newProductForm.size}
                    onChange={(e) =>
                      setNewProductForm({ ...newProductForm, size: e.target.value })
                    }
                    placeholder="e.g. 20g Glass Jar"
                    className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-[#10110F] mb-1">
                    Servings Count
                  </label>
                  <input
                    type="text"
                    value={newProductForm.servings}
                    onChange={(e) =>
                      setNewProductForm({ ...newProductForm, servings: e.target.value })
                    }
                    placeholder="e.g. 40–50 Servings"
                    className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10110F] mb-1">
                  Tagline
                </label>
                <input
                  type="text"
                  value={newProductForm.tagline}
                  onChange={(e) =>
                    setNewProductForm({ ...newProductForm, tagline: e.target.value })
                  }
                  placeholder="100% Raw Grade-A Himalayan Shilajit"
                  className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10110F] mb-1">
                  Short Description
                </label>
                <textarea
                  rows={2}
                  value={newProductForm.shortDescription}
                  onChange={(e) =>
                    setNewProductForm({ ...newProductForm, shortDescription: e.target.value })
                  }
                  placeholder="Brief 1-2 sentence overview for catalog cards..."
                  className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10110F] mb-1">
                  Full Editorial Description
                </label>
                <textarea
                  rows={3}
                  value={newProductForm.description}
                  onChange={(e) =>
                    setNewProductForm({ ...newProductForm, description: e.target.value })
                  }
                  placeholder="Detailed description for the product page..."
                  className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs"
                />
              </div>

              {/* Extended Product Details on Creation */}
              <div className="p-4 rounded-xs bg-[#F7F3E8]/60 border border-[#10110F]/15 space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-[#183D27] block">
                  Origin, Potency, Ingredients &amp; Dosage
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    placeholder="Origin"
                    value={newProductForm.origin ?? ''}
                    onChange={(e) => setNewProductForm({ ...newProductForm, origin: e.target.value })}
                    className="px-2.5 py-2 rounded-xs border border-[#10110F]/20 text-xs bg-white"
                  />
                  <input
                    type="text"
                    placeholder="Elevation"
                    value={newProductForm.elevation ?? ''}
                    onChange={(e) => setNewProductForm({ ...newProductForm, elevation: e.target.value })}
                    className="px-2.5 py-2 rounded-xs border border-[#10110F]/20 text-xs bg-white"
                  />
                  <input
                    type="text"
                    placeholder="Fulvic Acid / Active Potency"
                    value={newProductForm.fulvicAcidContent ?? ''}
                    onChange={(e) => setNewProductForm({ ...newProductForm, fulvicAcidContent: e.target.value })}
                    className="px-2.5 py-2 rounded-xs border border-[#10110F]/20 text-xs bg-white"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <textarea
                    rows={2}
                    placeholder="Ingredients (one per line)..."
                    value={newIngredientsText}
                    onChange={(e) => setNewIngredientsText(e.target.value)}
                    className="px-2.5 py-2 rounded-xs border border-[#10110F]/20 text-xs bg-white"
                  />
                  <textarea
                    rows={2}
                    placeholder="Quality notes (one per line)..."
                    value={newQualityNotesText}
                    onChange={(e) => setNewQualityNotesText(e.target.value)}
                    className="px-2.5 py-2 rounded-xs border border-[#10110F]/20 text-xs bg-white"
                  />
                </div>
                <input
                  type="text"
                  placeholder="Safety & Storage Notes"
                  value={newProductForm.safetyNotes ?? ''}
                  onChange={(e) => setNewProductForm({ ...newProductForm, safetyNotes: e.target.value })}
                  className="w-full px-2.5 py-2 rounded-xs border border-[#10110F]/20 text-xs bg-white"
                />
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase text-[#10110F]">Usage / Dosage Steps</span>
                    <button
                      type="button"
                      onClick={() =>
                        setNewProductForm({
                          ...newProductForm,
                          usage: [
                            ...(newProductForm.usage || []),
                            { step: `Step ${(newProductForm.usage || []).length + 1}`, instruction: '' },
                          ],
                        })
                      }
                      className="px-2 py-1 rounded-xs bg-[#183D27] text-[#D4B66A] text-[10px] font-bold uppercase cursor-pointer"
                    >
                      + Add Step
                    </button>
                  </div>
                  {(newProductForm.usage || []).map((u, uIdx) => (
                    <div key={uIdx} className="grid grid-cols-[150px_1fr_auto] gap-2">
                      <input
                        type="text"
                        value={u.step}
                        placeholder="Step"
                        onChange={(e) => {
                          const next = [...(newProductForm.usage || [])];
                          next[uIdx] = { ...next[uIdx], step: e.target.value };
                          setNewProductForm({ ...newProductForm, usage: next });
                        }}
                        className="px-2 py-1 rounded-xs border border-[#10110F]/20 text-xs bg-white"
                      />
                      <input
                        type="text"
                        value={u.instruction}
                        placeholder="Instruction..."
                        onChange={(e) => {
                          const next = [...(newProductForm.usage || [])];
                          next[uIdx] = { ...next[uIdx], instruction: e.target.value };
                          setNewProductForm({ ...newProductForm, usage: next });
                        }}
                        className="px-2 py-1 rounded-xs border border-[#10110F]/20 text-xs bg-white"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setNewProductForm({
                            ...newProductForm,
                            usage: (newProductForm.usage || []).filter((_, i) => i !== uIdx),
                          })
                        }
                        className="px-2 text-red-600 text-xs cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#10110F]/10">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#10110F] mb-1">
                    Initial Stock Quantity (Units / Pcs)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={newNumDrafts['stockQty'] ?? String(newProductForm.stockQty ?? 50)}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setNewNumDrafts((d) => ({ ...d, stockQty: raw }));
                      if (raw.trim() !== '' && Number.isFinite(Number(raw))) {
                        const val = Math.max(0, Math.round(Number(raw)));
                        setNewProductForm((prev) => ({
                          ...prev,
                          stockQty: val,
                          inStock: val > 0,
                        }));
                      }
                    }}
                    onBlur={() =>
                      setNewNumDrafts((d) => {
                        if (!('stockQty' in d)) return d;
                        const next = { ...d };
                        delete next.stockQty;
                        return next;
                      })
                    }
                    className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs font-mono font-bold"
                  />
                  <span className="text-[10px] text-[#66704B] block mt-1">
                    Automatic notification triggered when stock is &lt; 20 pcs.
                  </span>
                </div>

                <div className="flex flex-col justify-center">
                  <span className="block text-xs font-bold uppercase text-[#10110F] mb-1">
                    Storefront Live Availability
                  </span>
                  <label className="flex items-center gap-2 cursor-pointer mt-1">
                    <input
                      type="checkbox"
                      checked={newProductForm.inStock !== false && (newProductForm.stockQty ?? 50) > 0}
                      onChange={(e) =>
                        setNewProductForm({
                          ...newProductForm,
                          inStock: e.target.checked,
                          stockQty: e.target.checked && (newProductForm.stockQty ?? 0) <= 0 ? 50 : newProductForm.stockQty,
                        })
                      }
                      className="rounded-xs text-[#183D27] focus:ring-[#183D27] w-4 h-4"
                    />
                    <span className="text-xs font-bold text-[#10110F]">
                      In Stock (Visible for sale on storefront)
                    </span>
                  </label>
                </div>
              </div>

              {/* Modal Buttons */}
              <div className="pt-4 border-t border-[#10110F]/10 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddingNew(false)}
                  className="px-4 py-2 rounded-xs border border-[#10110F]/20 text-xs font-bold uppercase"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xs bg-[#183D27] hover:bg-[#10110F] text-[#F7F3E8] text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-sm"
                >
                  <Plus className="w-3.5 h-3.5 text-[#D4B66A]" />
                  <span>Publish Product</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: CONFIRM PERMANENT PRODUCT DELETION */}
      {/* ========================================================================= */}
      {productToDelete && (
        <div
          className="fixed inset-0 z-50 bg-[#10110F]/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setProductToDelete(null)}
        >
          <div
            className="w-full max-w-md bg-white rounded-sm shadow-2xl border-2 border-red-500 overflow-hidden p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 text-red-600">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <h3 className="font-serif text-lg font-bold text-[#10110F]">
                  Permanently Delete Product?
                </h3>
                <span className="text-[11px] text-red-600 font-bold uppercase tracking-wider">
                  Cannot be undone
                </span>
              </div>
            </div>

            <p className="text-xs text-[#10110F] leading-relaxed">
              Are you sure you want to permanently delete{' '}
              <strong className="text-red-700 font-bold">"{productToDelete.name}"</strong>?
              This will immediately remove it from your live storefront, search results, and database.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-black/10">
              <button
                type="button"
                onClick={() => setProductToDelete(null)}
                className="px-4 py-2 rounded-xs border border-gray-300 text-xs font-bold uppercase text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const targetId = productToDelete.id;
                  const targetName = productToDelete.name;
                  setProductToDelete(null);
                  if (editingProduct?.id === targetId) {
                    setEditingProduct(null);
                  }
                  const success = await deleteProduct(targetId);
                  if (success) {
                    showToast(`Product "${targetName}" deleted successfully.`);
                  } else {
                    showToast(`Product "${targetName}" removed from store.`);
                  }
                }}
                className="px-5 py-2 rounded-xs bg-red-600 hover:bg-red-700 text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer shadow-sm"
              >
                Yes, Permanently Delete
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
