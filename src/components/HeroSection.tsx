import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import { useStoreContent, DEFAULT_HERO_PICTURES } from '../context/StoreContentContext';
import { HeroSlideImage } from '../types';
import { normalizeImageUrl, handleImageError } from '../utils/imageUrl';

export const HeroSection: React.FC = () => {
  const { content } = useStoreContent();
  const hero = content.hero;

  const slides: HeroSlideImage[] =
    Array.isArray(hero.pictures) && hero.pictures.length > 0
      ? hero.pictures
      : DEFAULT_HERO_PICTURES;

  const [currentSlide, setCurrentSlide] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [aspectRatios, setAspectRatios] = useState<Record<string, number>>({});

  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);

  const duration = Math.max(5000, hero.autoplayInterval || 7500);

  const handleImageLoaded = (key: string | number, e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (img.naturalWidth && img.naturalHeight) {
      const ratio = img.naturalWidth / img.naturalHeight;
      setAspectRatios((prev) => ({
        ...prev,
        [String(key)]: ratio,
      }));
    }
  };

  const handleNext = useCallback(() => {
    setCurrentSlide((curr) => (curr + 1) % slides.length);
  }, [slides.length]);

  const handlePrev = useCallback(() => {
    setCurrentSlide((curr) => (curr - 1 + slides.length) % slides.length);
  }, [slides.length]);

  const goToSlide = (idx: number) => {
    setCurrentSlide(idx);
  };

  useEffect(() => {
    if (isHovered || slides.length <= 1) return;

    const timer = setInterval(() => {
      handleNext();
    }, duration);

    return () => clearInterval(timer);
  }, [isHovered, duration, slides.length, handleNext]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.targetTouches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.targetTouches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current) return;
    const distance = touchStartX.current - touchEndX.current;
    if (distance > 45) {
      handleNext();
    } else if (distance < -45) {
      handlePrev();
    }
    touchStartX.current = null;
    touchEndX.current = null;
  };

  const activeSlide = slides[currentSlide] || slides[0];
  const isSlideEffect = hero.transitionEffect === 'slide';
  const showWords = Boolean(hero.showWords);

  const activeKey = activeSlide.id || String(currentSlide);
  const detectedRatio = aspectRatios[activeKey] || aspectRatios[String(currentSlide)] || (16 / 9);

  const mobileRatioSetting = hero.mobileAspectRatio || 'auto';
  let resolvedAspect = detectedRatio;
  if (mobileRatioSetting === '16/9') resolvedAspect = 16 / 9;
  else if (mobileRatioSetting === '4/3') resolvedAspect = 4 / 3;
  else if (mobileRatioSetting === '1/1') resolvedAspect = 1;
  else if (mobileRatioSetting === '4/5') resolvedAspect = 4 / 5;
  resolvedAspect = Math.max(0.65, Math.min(2.6, resolvedAspect));

  const bannerFit = hero.mobileFit || 'auto';
  const isFullBleedCover = bannerFit === 'cover';
  const isContainAura = bannerFit === 'contain';

  const getProductTargetUrl = (slide: HeroSlideImage, index: number): string => {
    if (slide.linkUrl && slide.linkUrl.startsWith('/product/')) {
      return slide.linkUrl;
    }
    const defaultProductLinks = [
      '/product/titan-shilajit-resin',
      '/product/titan-honey-sticks-classic',
      '/product/titan-honey-sticks-dark-chocolate',
      '/product/titan-honey-sticks-strawberry',
      '/product/titan-vitality-ritual-box',
      '/product/titan-honey-sticks-trio',
    ];
    return defaultProductLinks[index % defaultProductLinks.length];
  };

  return (
    <section
      id="hero-picture-transition-section"
      className="relative w-full bg-[#F7F5EF] text-[#292D29] overflow-hidden select-none border-b border-[#E8E6DE]"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Adaptive High-Clarity Picture Transition Stage */}
      <div
        className={`group relative w-full overflow-hidden bg-[#F7F5EF] transition-[aspect-ratio,height] duration-500 ease-out ${
          isFullBleedCover
            ? 'sm:h-[68vh] lg:h-[76vh] min-h-[200px] sm:min-h-[380px] max-h-[820px]'
            : 'min-h-[190px] sm:min-h-[300px] max-h-[80vh]'
        }`}
        style={{
          aspectRatio: String(resolvedAspect),
        }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {slides.map((slide, index) => {
          const isActive = index === currentSlide;
          const isNext = index === (currentSlide + 1) % slides.length;
          const isPrev = index === (currentSlide - 1 + slides.length) % slides.length;
          const targetUrl = getProductTargetUrl(slide, index);
          const shouldLoadEager = index === 0 || isActive || isNext || isPrev;

          return (
            <div
              key={slide.id || index}
              aria-hidden={!isActive}
              className={`absolute inset-0 w-full h-full transition-all ease-in-out duration-700 ${
                isSlideEffect
                  ? isActive
                    ? 'opacity-100 translate-x-0 z-10'
                    : isNext
                    ? 'opacity-0 translate-x-full z-0'
                    : isPrev
                    ? 'opacity-0 -translate-x-full z-0'
                    : 'opacity-0 z-0'
                  : isActive
                  ? 'opacity-100 z-10 scale-100'
                  : 'opacity-0 z-0 pointer-events-none'
              }`}
            >
              {isContainAura && (
                <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-15 z-0">
                  <img
                    key={`bg-${normalizeImageUrl(slide.mobileImageUrl || slide.imageUrl)}`}
                    src={normalizeImageUrl(slide.mobileImageUrl || slide.imageUrl)}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    decoding="async"
                    onError={(e) => handleImageError(e)}
                    className="w-full h-full object-cover blur-2xl scale-110"
                  />
                </div>
              )}

              <Link
                to={targetUrl}
                className="relative z-10 w-full h-full cursor-pointer flex items-center justify-center"
                tabIndex={isActive ? 0 : -1}
                aria-label={slide.title || 'Explore Titan Shilajit Product'}
              >
                <picture className="w-full h-full flex items-center justify-center">
                  {slide.mobileImageUrl && (
                    <source media="(max-width: 639px)" srcSet={normalizeImageUrl(slide.mobileImageUrl)} />
                  )}
                  <img
                    key={normalizeImageUrl(slide.imageUrl)}
                    src={normalizeImageUrl(slide.imageUrl)}
                    alt={slide.altText || slide.title || `Himalayan Pure Shilajit Transition Slide ${index + 1}`}
                    referrerPolicy="no-referrer"
                    onLoad={(e) => handleImageLoaded(slide.id || index, e)}
                    className={`max-w-full max-h-full w-full h-full object-center ${
                      isFullBleedCover ? 'object-cover' : 'object-contain'
                    }`}
                    loading={shouldLoadEager ? 'eager' : 'lazy'}
                    fetchPriority={index === 0 ? 'high' : 'low'}
                    decoding={index === 0 ? 'sync' : 'async'}
                    onError={(e) => handleImageError(e, '/uploads/products/titan-shilajit-resin/banner.jpg')}
                  />
                </picture>
              </Link>
            </div>
          );
        })}

        {/* Optional Words Overlay (Shown ONLY when explicitly toggled on in Admin) */}
        {showWords && (
          <div className="absolute inset-0 z-20 flex flex-col justify-end p-5 sm:p-12 lg:p-16 max-w-4xl mx-auto pointer-events-none bg-gradient-to-t from-[#292D29]/70 via-[#292D29]/15 to-transparent">
            <span className="text-[#F7F5EF] font-semibold text-xs tracking-[0.22em] uppercase mb-1 sm:mb-2">
              {hero.kicker}
            </span>
            <h1 className="font-serif text-2xl sm:text-5xl lg:text-6xl leading-tight text-[#FFFFFF] mb-2 sm:mb-3">
              {hero.headlineLine1} {hero.headlineLine2}
            </h1>
            <p className="text-xs sm:text-base text-[#F7F5EF]/90 max-w-xl mb-4 sm:mb-6 line-clamp-3 sm:line-clamp-none">
              {hero.description}
            </p>
            <div className="pointer-events-auto">
              <Link
                to="/shop"
                className="inline-flex items-center px-5 sm:px-6 py-2.5 sm:py-3 bg-[#254735] text-[#FFFFFF] font-semibold text-xs tracking-[0.14em] uppercase hover:bg-[#292D29] transition-colors rounded-md shadow-sm"
              >
                <span>{hero.shopButtonText || 'Shop Collection'}</span>
              </Link>
            </div>
          </div>
        )}

        {/* Desktop/Tablet Arrow Navigation */}
        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous banner picture"
              className="hidden md:flex absolute left-4 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-[#FFFFFF]/90 hover:bg-[#254735] text-[#254735] hover:text-[#FFFFFF] border border-[#E8E6DE] items-center justify-center opacity-0 group-hover:opacity-100 transition-all backdrop-blur-sm cursor-pointer shadow-sm"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next banner picture"
              className="hidden md:flex absolute right-4 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-[#FFFFFF]/90 hover:bg-[#254735] text-[#254735] hover:text-[#FFFFFF] border border-[#E8E6DE] items-center justify-center opacity-0 group-hover:opacity-100 transition-all backdrop-blur-sm cursor-pointer shadow-sm"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      {/* Bright Docked Featured Product Bar & Primary Semantic H1 */}
      <div className="w-full bg-[#FFFFFF] border-t border-[#E8E6DE] px-3 sm:px-6 lg:px-10 py-3 sm:py-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 sm:gap-4">
          {!showWords && (
            <div className="flex flex-col min-w-0">
              <span className="text-[10px] uppercase tracking-[0.2em] text-[#254735] font-bold">
                16,000+ FT HIMALAYAN • NABL LAB CERTIFIED
              </span>
              <h1 className="font-serif text-lg sm:text-2xl font-medium tracking-tight text-[#292D29] leading-snug">
                Titan Pure Himalayan Shilajit Resin &amp; Honey Sticks
              </h1>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 ml-auto">
            <Link
              to={getProductTargetUrl(activeSlide, currentSlide)}
              className="inline-flex items-center gap-2.5 sm:gap-3 px-3 py-1.5 rounded-md bg-[#F7F5EF] hover:bg-[#A8B59A]/20 text-[#292D29] border border-[#E8E6DE] transition-colors group/badge min-w-0 max-w-full sm:max-w-md"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[9.5px] uppercase tracking-[0.16em] text-[#B89A63] font-bold shrink-0">
                  Featured
                </span>
                <span className="text-xs sm:text-sm font-serif text-[#292D29] group-hover/badge:text-[#254735] transition-colors truncate">
                  {activeSlide.title || 'Titan Pure Himalayan Shilajit'}
                </span>
              </div>
              <span className="px-2.5 py-1 rounded bg-[#254735] text-[#FFFFFF] text-[10px] font-bold uppercase tracking-wider shrink-0 flex items-center gap-1 group-hover/badge:bg-[#292D29] transition-colors whitespace-nowrap">
                <span>Shop</span>
                <ArrowRight className="w-3 h-3 text-[#B89A63]" />
              </span>
            </Link>

          {slides.length > 1 && (
            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous banner picture"
                className="md:hidden w-7 h-7 rounded-full bg-[#F7F5EF] border border-[#E8E6DE] text-[#254735] flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-1.5 sm:gap-2 bg-[#F7F5EF] px-2.5 py-1.5 rounded-full border border-[#E8E6DE]">
                {slides.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => goToSlide(idx)}
                    aria-label={`Go to picture ${idx + 1}`}
                    className={`transition-all rounded-full cursor-pointer ${
                      currentSlide === idx
                        ? 'w-5 sm:w-7 h-1.5 sm:h-2 bg-[#254735]'
                        : 'w-1.5 sm:w-2 h-1.5 sm:h-2 bg-[#A8B59A] hover:bg-[#254735]/60'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next banner picture"
                className="md:hidden w-7 h-7 rounded-full bg-[#F7F5EF] border border-[#E8E6DE] text-[#254735] flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
          </div>
        </div>
      </div>
    </section>
  );
};
export default HeroSection;
