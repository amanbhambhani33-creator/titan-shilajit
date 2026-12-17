export type PackType = 'trial' | 'popular' | 'supersaver';

export interface ProductPack {
  id: PackType;
  name: string;
  label?: string;
  quantityText: string;
  price: number;
  mrp: number;
  discount?: string;
  image: string;
  badge?: string;
  savings?: string;
  isPopular?: boolean;
  isNewYearSale?: boolean;
}

export interface ProductSizeVariant {
  id: string;
  name: string;
  size: string;
  price: number;
  mrp?: number;
  discount?: string;
  image: string; // Distinct picture for this specific size
  inStock?: boolean;
  stockQty?: number;
}

export interface ReturnRequest {
  id: string;
  orderNumber?: string;
  invoiceNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  productName: string;
  requestType: 'cancellation_6h' | 'return_24h_delivery';
  reason: string;
  details?: string;
  orderPlacedAt?: string;
  deliveredAt?: string;
  refundUpiOrAccount?: string;
  createdAt: string;
  status: 'PENDING_REVIEW' | 'CANCELLED_APPROVED' | 'RETURN_PICKUP_SCHEDULED' | 'REFUND_COMPLETED' | 'REJECTED';
}


export interface Product {
  id: string;
  name: string;
  slug: string;
  category: 'resin' | 'honey-sticks' | 'bundles';
  tagline: string;
  price: number;
  mrp?: number;
  discount?: string;
  size: string;
  servings: string;
  rating: number;
  reviewCount: number;
  inStock: boolean;
  stockQty?: number;
  images: string[];
  image?: string; // Cover image (first image/storefront primary image)
  badgeTag?: 'hot_selling' | 'new_launch' | 'new_arrival' | 'hot_sell' | 'bestseller' | 'trending' | 'none' | string;
  packs?: ProductPack[];
  sizeVariants?: ProductSizeVariant[];
  shortDescription: string;
  description: string;
  origin: string;
  elevation: string;
  fulvicAcidContent: string;
  ingredients: string[];
  benefits: {
    title: string;
    description: string;
  }[];
  usage: {
    step: string;
    instruction: string;
  }[];
  qualityNotes: string[];
  safetyNotes: string;
  returnPolicy?: string;
  homepageImages?: HomepageProductImageConfig;
}

export interface HomepageProductImageConfig {
  coverImage?: string;       // Primary cover pic on homepage
  trialImage?: string;       // Trial / hover / secondary pic
  popularImage?: string;     // Popular picture value / most popular showcase photo
  galleryImages?: string[];  // Additional homepage image URLs
  customBadge?: string;      // Custom homepage badge tag
}

export interface ProductGuidance {
  productName: string;
  recommendedServing: string;
  maximumDailyServing: string;
  recommendedTiming: string;
  minimumSuggestedRoutine: string;
  safetyNotes: string;
}

export interface Review {
  id: string;
  productId?: string;
  name: string;
  location: string;
  rating: number;
  review: string;
  productName: string;
  verifiedPurchase: boolean;
  date: string;
  userEmail?: string;
  userId?: string;
  userPhotoUrl?: string;
  verifiedGoogle?: boolean;
}

export interface BenefitCard {
  id: string;
  title: string;
  subtitle?: string;
  description: string;
  imageUrl: string;
  tag?: string;
}

export interface QualityTrustCard {
  id: string;
  title: string;
  subtitle?: string;
  description: string;
  imageUrl: string;
  tag?: string;
  badge?: string;
}

export interface QualityTrustConfig {
  kicker: string;
  title: string;
  description: string;
  cards: QualityTrustCard[];
}

export interface BrandLogoConfig {
  imageUrl?: string;
  useCustomImage: boolean;
  symbolText?: string;
  titlePrefix?: string;
  titleSuffix?: string;
  tagline?: string;
  heightPx?: number;
  showSymbol?: boolean;
}

export interface ContactConfig {
  phone: string;
  phoneDisplay: string;
  phoneRaw: string;
  whatsappNumber: string;
  whatsappDisplay?: string;
  whatsappDefaultMessage?: string;
  email: string;
  address: string;
  location: string;
  instagram: string;
  instagramUrl: string;
  facebookUrl: string;
  hours?: string;
  ctaWhatsappLink?: string;
}

export interface HeroSlideImage {
  id: string;
  imageUrl: string;
  mobileImageUrl?: string;
  title?: string;
  linkUrl?: string;
  altText?: string;
}

export interface CartItem {
  id?: string;
  product: Product;
  quantity: number;
  selectedSize?: string;
  selectedPack?: ProductPack;
  isNewYearSale?: boolean;
}

export interface AssessmentFormData {
  name: string;
  age: string;
  gender: string;
  height: string;
  weight: string;
  lifestyle: 'Sedentary' | 'Moderately Active' | 'Very Active' | 'Athlete / Gym';
  wellnessGoals: string[];
  sleepDuration: string;
  exerciseFrequency: string;
  workType: string;
  caffeineConsumption: string;
  waterIntake: string;
  // Safety screening questions
  isPregnantOrBreastfeeding: boolean;
  isUnderMedicalTreatment: boolean;
  takesPrescriptionMedication: boolean;
  hasDiagnosedMedicalCondition: boolean;
  hasIngredientAllergies: boolean;
  consentAgreed: boolean;
}

export interface AssessmentResultData {
  primaryGoal: string;
  lifestyleSummary: string;
  suggestedProduct: string;
  productSlug: string;
  whyThisFits: string;
  suggestedRoutine: {
    time: string;
    action: string;
    details: string;
  }[];
  approvedServing: string;
  approvedTiming: string;
  consistencyDuration: string;
  whatYouMayNotice: string;
  safetyAdvisory: string;
  isSafetyRestricted: boolean;
}

export type AdminRole = 'super_admin' | 'store_manager' | 'content_editor' | 'inventory_associate' | 'viewer';

export interface AdminPermissions {
  canEditProducts: boolean;
  canEditBanners: boolean;
  canEditContent: boolean;
  canManageUsers: boolean;
  canSyncCloud: boolean;
  canExportData: boolean;
}

export interface AdminUserRecord {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  isPermanent: boolean;
  status: 'active' | 'pending' | 'revoked';
  assignedPassword?: string;
  permissions: AdminPermissions;
  createdAt: string;
  approvedBy?: string;
  approvedAt?: string;
  lastLogin?: string;
}

export interface AccessRequestRecord {
  id: string;
  email: string;
  name: string;
  requestedRole: AdminRole;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  assignedPassword?: string;
  assignedRole?: AdminRole;
  permissions?: AdminPermissions;
  requestedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  reviewNotes?: string;
}

export interface ShippingAddressData {
  address: string;
  city: string;
  state: string;
  pincode: string;
  landmark?: string;
}

export interface BillingAddressData {
  name?: string;
  phone?: string;
  email?: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  landmark?: string;
  gstin?: string;
}

export interface DeliveryDetails {
  courier: string;
  trackingNumber: string;
  trackingUrl: string;
  status: string;
  pickupLocation?: string;
  expectedDelivery?: string;
  delhiverySynced?: boolean;
  delhiveryError?: string;
  manifestId?: string;
  rawResponse?: any;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  shippingAddress?: string;
  shippingAddressDetails?: ShippingAddressData;
  billingAddress?: string;
  billingAddressDetails?: BillingAddressData;
  billingSameAsShipping?: boolean;
  billingName?: string;
  billingPhone?: string;
  billingEmail?: string;
  billingGstin?: string;
  deliveryDetails?: DeliveryDetails;
  invoiceNumber?: string;
  invoiceDate?: string;
  paymentStatus?: 'PAID' | 'COD_PENDING_DELIVERY' | 'PENDING' | 'FAILED';
  razorpayDetails?: {
    orderId?: string;
    paymentId?: string;
    signature?: string;
  };
  items: {
    productId: string;
    productName: string;
    packName?: string;
    quantity: number;
    price: number;
    image?: string;
  }[];
  subtotal: number;
  discount: number;
  prepaidDiscount?: number;
  couponCode?: string;
  total: number;
  status: 'pending' | 'confirmed' | 'dispatched' | 'delivered' | 'cancelled';
  paymentMethod: 'whatsapp_prepaid' | 'cash_on_delivery' | 'online';
  createdAt: string;
  updatedAt?: string;
  cancelledAt?: string;
  cancellationReason?: string;
  deliveredAt?: string;
  returnRequestedAt?: string;
  returnReason?: string;
  returnStatus?: 'none' | 'cancellation_pending' | 'cancelled' | 'return_pending' | 'return_approved' | 'return_rejected' | 'refunded';
}

export interface CouponRecord {
  id: string;
  code: string;
  discountType: 'flat' | 'percentage';
  discountValue: number;
  minOrderAmount?: number;
  maxDiscountAmount?: number;
  usageLimit?: number;
  usedCount: number;
  isActive: boolean;
  createdAt: string;
  description?: string;
  expiresAt?: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: 'all' | 'purity' | 'dosage' | 'shipping' | 'safety' | 'general' | 'aeo';
  isAeoPriority?: boolean;
}

export interface ThemeFontConfig {
  serifFont: string;
  sansFont: string;
  displayFont: string;
}

export interface StoreOffersConfig {
  freeShippingEnabled: boolean;
  shippingFee: number;
  shippingCarrier?: string;
  prepaidDiscountEnabled: boolean;
  prepaidDiscountAmount: number;
  firstOrderCouponCode: string;
  firstOrderDiscountAmount: number;
  supportPhone: string;
  supportEmail: string;
  announcementText?: string;
}

export interface NewYearSaleProductItem {
  id: string;
  productId: string;
  packId?: PackType;
  name: string;
  subtitle?: string;
  packLabel?: string;
  qty?: string;
  servings?: string;
  dosage?: string;
  details?: string;
  origin?: string;
  fulvicContent?: string;
  ingredients?: string;
  safetyNote?: string;
  image: string;
  customImage?: boolean;
  salePrice: number;
  mrp: number;
  badge?: string;
  stockLimit?: number;
  claimedCount?: number;
}

export interface NewYearSaleConfig {
  enabled: boolean;
  isHidden: boolean;
  autoOpenOnVisit: boolean;
  navLabel: string;
  badgeText: string;
  headline: string;
  subheadline: string;
  curiosityTeaser: string;
  promoCodeNote?: string;
  startTime: string;
  endTime: string;
  products: NewYearSaleProductItem[];
}

export interface PushCampaign {
  id: string;
  title: string;
  message: string;
  targetUrl: string;
  productId?: string;
  imageUrl?: string;
  ctaLabel?: string;
  recipientCount: number;
  createdAt: string;
}

export interface PushStats {
  totalCookieVisitors: number;
  browserPushEnabled: number;
  totalCampaigns: number;
}

declare global {
  interface Window {
    Razorpay?: any;
  }
}


