import React from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { HeroSection } from '../components/HeroSection';
import { TrustStrip } from '../components/TrustStrip';
import { BrandStorySection } from '../components/BrandStorySection';
import { ProductShowcaseSection } from '../components/ProductShowcaseSection';
import { BenefitsSection } from '../components/BenefitsSection';
import { ReviewSection } from '../components/ReviewSection';
import { QualityTrustSection } from '../components/QualityTrustSection';
import { CTASection } from '../components/CTASection';
import { useStoreContent } from '../context/StoreContentContext';

export const HomePage: React.FC = () => {
  const { content } = useStoreContent();
  const location = useLocation();
  const saleConfig = content.newYearSale;

  const skippedExplicitly = Boolean((location.state as { skipSaleRedirect?: boolean } | null)?.skipSaleRedirect);
  let browsedHomeInSession = false;
  try {
    browsedHomeInSession = sessionStorage.getItem('titan_browse_home_direct') === '1';
  } catch {}

  if (
    saleConfig &&
    saleConfig.enabled &&
    !saleConfig.isHidden &&
    saleConfig.autoOpenOnVisit &&
    !skippedExplicitly &&
    !browsedHomeInSession
  ) {
    return <Navigate to={`/new-year-sale${location.search || ''}`} replace />;
  }

  return (
    <div id="home-page" className="min-h-screen flex flex-col">
      <HeroSection />
      <ProductShowcaseSection />
      <TrustStrip />
      <BrandStorySection />
      <BenefitsSection />
      <ReviewSection />
      <QualityTrustSection />
      <CTASection />
      {saleConfig && saleConfig.enabled && !saleConfig.isHidden && (
        <section
          aria-label="New Year Sale Terms and Conditions"
          className="bg-[#F7F5EF] border-t border-[#E8E6DE] py-5 px-4 sm:px-6 lg:px-10"
        >
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#747970]">
            <p>
              <strong className="text-[#292D29]">Terms &amp; Conditions (New Year Sale):</strong>{' '}
              Festive sale items are already offered at discounted seasonal pricing; no coupon codes (including FIRST50) or extra prepaid discounts are applicable on New Year Sale orders.
            </p>
            <Link
              to="/terms-and-conditions"
              className="shrink-0 font-semibold text-[#183D27] underline hover:text-[#9B1C2E]"
            >
              View Full T&amp;C
            </Link>
          </div>
        </section>
      )}
    </div>
  );
};
