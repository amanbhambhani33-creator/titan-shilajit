import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Zap } from 'lucide-react';
import { useStoreContent, DEFAULT_PRODUCT_BENEFITS } from '../context/StoreContentContext';
import { normalizeImageUrl, handleImageError } from '../utils/imageUrl';

export const BenefitsSection: React.FC = () => {
  const { content } = useStoreContent();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeSlide, setActiveSlide] = useState(0);

  const benefits = (content.productBenefits && content.productBenefits.length > 0)
    ? content.productBenefits
    : DEFAULT_PRODUCT_BENEFITS;

  const header = content.benefitsHeader || {
    kicker: 'Natural Power & Vitality',
    title: 'PRODUCT BENEFITS',
    description: 'Each single morning serving of Titan Shilajit delivers concentrated fulvic acid and ionic trace minerals that awaken natural cellular ATP and sustained physical drive.',
  };

  const handleScroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const cardWidth = 320;
      const scrollAmount = direction === 'left' ? -cardWidth : cardWidth;
      scrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  const handleScrollEvent = () => {
    if (scrollRef.current) {
      const scrollLeft = scrollRef.current.scrollLeft;
      const cardWidth = 320;
      const newIndex = Math.round(scrollLeft / cardWidth);
      setActiveSlide(Math.min(newIndex, benefits.length - 1));
    }
  };

  return (
    <section id="benefits-section" className="py-16 sm:py-24 bg-[#F7F5EF] text-[#292D29] relative overflow-hidden border-b border-[#E8E6DE]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 relative z-10">
        {/* Clean Editorial Header */}
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-14">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[#A8B59A]/20 text-[#254735] text-[11px] font-bold tracking-[0.2em] uppercase mb-3">
            <Zap className="w-3.5 h-3.5 text-[#B89A63]" />
            <span>{header.kicker || 'Natural Power & Vitality'}</span>
          </div>

          <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-[#292D29] tracking-tight mb-4">
            {header.title || 'PRODUCT BENEFITS'}
          </h2>

          <p className="text-sm sm:text-base text-[#747970] font-sans leading-relaxed max-w-2xl mx-auto">
            {header.description}
          </p>
        </div>

        {/* Carousel Navigation Controls for Mobile & Tablet */}
        <div className="flex items-center justify-between sm:justify-end gap-3 mb-5">
          <span className="text-xs font-mono text-[#747970] font-semibold sm:hidden tabular-nums">
            0{activeSlide + 1} / 0{benefits.length}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleScroll('left')}
              aria-label="Scroll benefits left"
              className="w-9 h-9 rounded-full bg-[#FFFFFF] border border-[#E8E6DE] hover:border-[#254735] text-[#292D29] hover:text-[#254735] flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={() => handleScroll('right')}
              aria-label="Scroll benefits right"
              className="w-9 h-9 rounded-full bg-[#FFFFFF] border border-[#E8E6DE] hover:border-[#254735] text-[#292D29] hover:text-[#254735] flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 4 Structured Wellness Benefit Cards */}
        <div
          ref={scrollRef}
          onScroll={handleScrollEvent}
          className="flex lg:grid lg:grid-cols-4 gap-5 sm:gap-6 overflow-x-auto pb-4 pt-1 snap-x snap-mandatory no-scrollbar"
        >
          {benefits.map((card, idx) => (
            <div
              key={card.id || idx}
              className="min-w-[280px] sm:min-w-[300px] lg:min-w-0 flex-1 snap-start bg-[#FFFFFF] rounded-xl overflow-hidden border border-[#E8E6DE] hover:border-[#B89A63]/70 transition-all duration-300 flex flex-col group"
            >
              <div className="relative aspect-[4/3.5] w-full overflow-hidden bg-[#F7F5EF]">
                <img
                  key={normalizeImageUrl(card.imageUrl)}
                  src={normalizeImageUrl(card.imageUrl)}
                  alt={card.title}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  decoding="async"
                  onError={(e) => handleImageError(e, '/uploads/products/titan-shilajit-resin/banner.jpg')}
                  className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-500"
                />
                {card.tag && (
                  <div className="absolute top-3 left-3 bg-[#254735] text-[#F7F5EF] text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded">
                    {card.tag}
                  </div>
                )}
              </div>

              <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-serif text-lg sm:text-xl text-[#292D29] tracking-tight mb-1.5 group-hover:text-[#254735] transition-colors">
                    {card.title}
                  </h3>
                  {card.subtitle && (
                    <p className="text-[11px] uppercase tracking-wider font-semibold text-[#B89A63] mb-2">
                      {card.subtitle}
                    </p>
                  )}
                  <p className="text-xs sm:text-sm text-[#747970] font-sans leading-relaxed">
                    {card.description}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-[#E8E6DE] flex items-center justify-between text-[11px] text-[#254735] font-semibold">
                  <span className="flex items-center gap-1">
                    <Zap className="w-3.5 h-3.5 text-[#B89A63]" />
                    <span>Ayurvedic Bio-ATP</span>
                  </span>
                  <span className="text-[11px] font-mono text-[#747970] tabular-nums">0{idx + 1}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex lg:hidden items-center justify-center gap-1.5 mt-4">
          {benefits.map((_, dotIdx) => (
            <div
              key={dotIdx}
              className={`rounded-full transition-all ${
                activeSlide === dotIdx ? 'w-5 h-1.5 bg-[#254735]' : 'w-1.5 h-1.5 bg-[#A8B59A]'
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
};
