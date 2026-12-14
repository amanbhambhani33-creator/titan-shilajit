import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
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
    return <Navigate to="/new-year-sale" replace />;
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
    </div>
  );
};
