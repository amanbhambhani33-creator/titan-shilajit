import React from 'react';
import {
  ShieldCheck,
  BadgeCheck,
  Award,
} from 'lucide-react';
import { useStoreContent, DEFAULT_QUALITY_TRUST } from '../context/StoreContentContext';
import { normalizeImageUrl, handleImageError } from '../utils/imageUrl';

export const QualityTrustSection: React.FC = () => {
  const { content } = useStoreContent();
  const qualityTrustData = content.qualityTrust || DEFAULT_QUALITY_TRUST;
  const cards = qualityTrustData.cards && qualityTrustData.cards.length > 0
    ? qualityTrustData.cards
    : DEFAULT_QUALITY_TRUST.cards;

  return (
    <section
      id="quality-trust-section"
      className="py-16 sm:py-24 bg-[#A8B59A]/15 text-[#292D29] relative overflow-hidden border-y border-[#E8E6DE]"
    >
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 sm:mb-12 pb-6 border-b border-[#E8E6DE]">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <ShieldCheck className="w-4 h-4 text-[#254735]" />
              <span className="text-[#254735] font-bold text-xs tracking-[0.22em] uppercase">
                {qualityTrustData.kicker || 'Quality & Trust'}
              </span>
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-[#292D29] tracking-tight">
              {qualityTrustData.title || 'Quality You Can See. Trust You Can Feel.'}
            </h2>
            <p className="text-sm text-[#747970] font-sans leading-relaxed max-w-2xl mt-2">
              {qualityTrustData.description}
            </p>
          </div>

          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-[#FFFFFF] border border-[#E8E6DE] text-[#254735] text-xs font-bold tracking-[0.14em] uppercase shrink-0">
            <span>{cards.length} Purity Pillars</span>
          </div>
        </div>

        {/* 4 Purity & Trust Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {cards.map((card, idx) => (
            <div
              key={card.id || idx}
              className="bg-[#FFFFFF] rounded-xl overflow-hidden border border-[#E8E6DE] hover:border-[#B89A63]/70 transition-all duration-300 flex flex-col group"
            >
              <div className="relative aspect-[4/3.4] w-full overflow-hidden bg-[#F7F5EF]">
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
                {card.badge && (
                  <div className="absolute top-3 right-3 bg-[#FFFFFF]/95 border border-[#E8E6DE] text-[#254735] text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded">
                    {card.badge}
                  </div>
                )}
              </div>

              <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
                <div>
                  {card.tag && (
                    <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#B89A63] block mb-1">
                      {card.tag}
                    </span>
                  )}
                  <h3 className="font-serif text-lg sm:text-xl text-[#292D29] tracking-tight mb-1.5 group-hover:text-[#254735] transition-colors">
                    {card.title}
                  </h3>
                  {card.subtitle && (
                    <p className="text-[11px] uppercase tracking-wider font-semibold text-[#254735] mb-2">
                      {card.subtitle}
                    </p>
                  )}
                  <p className="text-xs sm:text-sm text-[#747970] font-sans leading-relaxed">
                    {card.description}
                  </p>
                </div>

                <div className="mt-5 pt-3.5 border-t border-[#E8E6DE] flex items-center justify-between text-[11px] text-[#254735] font-semibold">
                  <span className="flex items-center gap-1.5">
                    <BadgeCheck className="w-3.5 h-3.5 text-[#254735]" />
                    <span>Verified Standard</span>
                  </span>
                  <span className="text-[11px] font-mono text-[#747970] tabular-nums">0{idx + 1}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Bright Guarantee Banner below cards */}
        <div className="mt-10 p-5 sm:p-6 rounded-xl bg-[#FFFFFF] border border-[#E8E6DE] flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-lg bg-[#254735] text-[#B89A63] flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-serif text-base sm:text-lg text-[#292D29]">
                100% Authentic Triphala Purification Shilajit
              </h4>
              <p className="text-xs sm:text-sm text-[#747970]">
                Zero chemical boiling • Free from maltodextrin &amp; fillers • Full batch traceability
              </p>
            </div>
          </div>
          <div className="px-4 py-2 rounded-md bg-[#254735] text-[#FFFFFF] text-xs font-bold uppercase tracking-wider shrink-0 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#B89A63]" />
            <span>NABL Lab Verified</span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default QualityTrustSection;
