import React, { useState, Suspense, lazy } from 'react';
import { Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { StoreContentProvider, useStoreContent } from './context/StoreContentContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { CookiePushConsent } from './components/CookiePushConsent';
import { trackPageView } from './utils/metaPixel';
import { registerWebMcpTools } from './utils/webmcp';
import { RouteSeoManager } from './utils/seo';
import { HomePage } from './pages/HomePage';

// Lazy-loaded pages & overlays (excluded from initial storefront mobile bundle)
const ShopPage = lazy(() => import('./pages/ShopPage').then((m) => ({ default: m.ShopPage })));
const NewYearSalePage = lazy(() =>
  import('./pages/NewYearSalePage').then((m) => ({ default: m.NewYearSalePage }))
);
const ProductDetailPage = lazy(() =>
  import('./pages/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage }))
);
const WhyTitanPage = lazy(() =>
  import('./pages/WhyTitanPage').then((m) => ({ default: m.WhyTitanPage }))
);
const ShilajitGuidePage = lazy(() =>
  import('./pages/ShilajitGuidePage').then((m) => ({ default: m.ShilajitGuidePage }))
);
const WellnessAssessmentPage = lazy(() =>
  import('./pages/WellnessAssessmentPage').then((m) => ({ default: m.WellnessAssessmentPage }))
);
const MensWellnessHubPage = lazy(() =>
  import('./pages/MensWellnessHubPage').then((m) => ({ default: m.MensWellnessHubPage }))
);
const EditorialArticlePage = lazy(() =>
  import('./pages/EditorialArticlePage').then((m) => ({ default: m.EditorialArticlePage }))
);
const AboutPage = lazy(() => import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })));
const ContactPage = lazy(() => import('./pages/ContactPage').then((m) => ({ default: m.ContactPage })));
const FaqPage = lazy(() => import('./pages/FaqPage').then((m) => ({ default: m.FaqPage })));
const PolicyPage = lazy(() => import('./pages/PolicyPage').then((m) => ({ default: m.PolicyPage })));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })));
const CheckoutPage = lazy(() =>
  import('./pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage }))
);
const AdminDeskPage = lazy(() =>
  import('./pages/AdminDeskPage').then((m) => ({ default: m.AdminDeskPage }))
);
const CartDrawer = lazy(() =>
  import('./components/CartDrawer').then((m) => ({ default: m.CartDrawer }))
);
const SearchModal = lazy(() =>
  import('./components/SearchModal').then((m) => ({ default: m.SearchModal }))
);
const SplashIntro = lazy(() =>
  import('./components/SplashIntro').then((m) => ({ default: m.SplashIntro }))
);

const LazySplashWrapper: React.FC = () => {
  const { showSplash } = useStoreContent();
  if (!showSplash) return null;
  return (
    <Suspense fallback={null}>
      <SplashIntro />
    </Suspense>
  );
};

const PageRouteFallback: React.FC = () => (
  <div className="min-h-[60vh] flex items-center justify-center bg-[#F7F5EF] text-[#254735] py-16">
    <div className="w-7 h-7 rounded-full border-2 border-[#B89A63] border-t-transparent animate-spin" />
  </div>
);

const WebMcpBridge: React.FC = () => {
  const { products } = useStoreContent();
  const productsRef = React.useRef(products);
  productsRef.current = products;

  React.useEffect(() => {
    registerWebMcpTools(() => productsRef.current);
  }, []);

  return <RouteSeoManager products={products} />;
};

export const App: React.FC = () => {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const location = useLocation();

  // Scroll to top and track Meta Pixel PageView on route change
  React.useEffect(() => {
    window.scrollTo(0, 0);
    trackPageView();
  }, [location.pathname]);

  const isAdmin = location.pathname.startsWith('/supreme-titanadmin');

  return (
    <AuthProvider>
      <StoreContentProvider>
        <CartProvider>
          {/* Register WebMCP browser tools when supported */}
          <WebMcpBridge />

          {/* On-demand splash intro screen (only mounts motion/react when triggered) */}
          <LazySplashWrapper />

          <div
            className={
              isAdmin
                ? 'min-h-screen bg-[#F7F3E8] text-[#10110F] flex flex-col font-sans selection:bg-[#183D27] selection:text-[#D4B66A]'
                : 'storefront-theme min-h-screen bg-[#F7F5EF] text-[#292D29] flex flex-col font-sans selection:bg-[#254735] selection:text-[#F7F5EF]'
            }
          >
            {/* Sticky Header (Hidden on dedicated admin desk for maximum workspace & visual separation) */}
            {!isAdmin && (
              <Header
                onOpenSearch={() => setIsSearchOpen(true)}
              />
            )}

            {/* Primary Page Content */}
            <main className="flex-grow">
              <Suspense fallback={<PageRouteFallback />}>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/new-year-sale" element={<NewYearSalePage />} />
                  <Route path="/shop" element={<ShopPage />} />
                  <Route path="/product/:slug" element={<ProductDetailPage />} />
                  <Route path="/why-titan" element={<WhyTitanPage />} />
                  <Route path="/shilajit-guide" element={<ShilajitGuidePage />} />
                  <Route path="/wellness-assessment" element={<WellnessAssessmentPage />} />
                  <Route path="/mens-wellness" element={<MensWellnessHubPage />} />
                  <Route path="/testosterone-hormonal-health" element={<EditorialArticlePage />} />
                  <Route path="/shilajit-and-mens-wellness" element={<EditorialArticlePage />} />
                  <Route path="/shilajit-and-testosterone" element={<EditorialArticlePage />} />
                  <Route path="/shilajit-vs-pre-workout" element={<EditorialArticlePage />} />
                  <Route path="/shilajit-vs-coffee" element={<EditorialArticlePage />} />
                  <Route path="/pre-workout-without-caffeine" element={<EditorialArticlePage />} />
                  <Route path="/workout-nutrition-and-recovery" element={<EditorialArticlePage />} />
                  <Route path="/shilajit-scientific-research" element={<EditorialArticlePage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/faq" element={<FaqPage />} />
                  <Route path="/faqs" element={<FaqPage />} />
                  <Route path="/checkout" element={<CheckoutPage />} />
                  <Route path="/billing" element={<CheckoutPage />} />
                  <Route path="/order-confirmation" element={<CheckoutPage />} />
                  <Route path="/shipping-policy" element={<PolicyPage />} />
                  <Route path="/refund-policy" element={<PolicyPage />} />
                  <Route path="/privacy-policy" element={<PolicyPage />} />
                  <Route path="/terms-and-conditions" element={<PolicyPage />} />
                  <Route path="/disclaimer" element={<PolicyPage />} />
                  <Route path="/supreme-titanadmin/*" element={<AdminDeskPage />} />
                  <Route path="/supreme-titanadmin" element={<AdminDeskPage />} />
                  {/* Obscure and protect admin desk: redirect legacy /admin and /admin-desk to storefront */}
                  <Route path="/admin-desk" element={<Navigate to="/" replace />} />
                  <Route path="/admin" element={<Navigate to="/" replace />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Suspense>
            </main>

            {/* Global Footer (Hidden on dedicated admin desk) */}
            {!isAdmin && <Footer />}

            {/* Slide-over Cart Drawer */}
            <Suspense fallback={null}>
              <CartDrawer />
            </Suspense>

            {/* Global Floating WhatsApp Concierge Pill & Back-to-top (Hidden on admin desk) */}
            {!isAdmin && <FloatingWhatsApp />}

            {/* Visitor Cookie Capture & Live Sale Push Notification Engine */}
            {!isAdmin && <CookiePushConsent />}

            {/* Global Search Modal */}
            {isSearchOpen && (
              <Suspense fallback={null}>
                <SearchModal
                  isOpen={isSearchOpen}
                  onClose={() => setIsSearchOpen(false)}
                />
              </Suspense>
            )}
          </div>
        </CartProvider>
      </StoreContentProvider>
    </AuthProvider>
  );
};

export default App;

