import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Droplet, Award } from 'lucide-react';
import { useStoreContent } from '../context/StoreContentContext';
import { normalizeImageUrl, handleImageError } from '../utils/imageUrl';

export const BrandStorySection: React.FC = () => {
  const { content } = useStoreContent();
  const story = content.brandStory;

  return (
    <section id="brand-story-section" className="py-16 lg:py-28 bg-[#FFFFFF] text-[#292D29] relative overflow-hidden border-b border-[#E8E6DE]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          {/* Left Split: Himalayan imagery & Quote */}
          <div className="lg:col-span-6 relative flex flex-col">
            <div className="relative rounded-xl overflow-hidden bg-[#F7F5EF] border border-[#E8E6DE] aspect-[16/10] sm:aspect-4/5 w-full shadow-sm">
              <img
                key={normalizeImageUrl(story.imageUrl) || 'story-default'}
                src={normalizeImageUrl(story.imageUrl) || 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=1200&q=85'}
                alt="Pristine Himalayan Altitude & Shilajit Cliffs"
                referrerPolicy="no-referrer"
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover object-center"
                onError={(e) => handleImageError(e, '/uploads/products/titan-shilajit-resin/banner.jpg')}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#292D29]/65 via-transparent to-transparent pointer-events-none" />

              {/* Desktop editorial quote card */}
              <div className="hidden sm:block absolute bottom-5 left-5 right-5 p-5 rounded-lg bg-[#FFFFFF]/95 backdrop-blur-md border border-[#E8E6DE] text-[#292D29] shadow-sm">
                <span className="text-[10px] tracking-[0.22em] text-[#254735] uppercase font-bold block mb-1">
                  {story.badgeTitle || '16,000+ FT HIGH HARVEST'}
                </span>
                <p className="font-serif text-sm sm:text-base italic text-[#292D29] leading-relaxed">
                  {story.quote || '"Shilajit is neither herb nor stone; it is the compressed life-memory of ancient primeval forests, distilled through millennia under extreme Himalayan tectonic pressure."'}
                </p>
              </div>
            </div>

            {/* Mobile docked quote below image */}
            <div className="block sm:hidden mt-3 p-4 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE] text-[#292D29]">
              <span className="text-[10px] tracking-[0.2em] text-[#254735] uppercase font-bold block mb-1">
                {story.badgeTitle || '16,000+ FT HIGH HARVEST'}
              </span>
              <p className="font-serif text-sm italic text-[#292D29] leading-relaxed">
                {story.quote || '"Shilajit is neither herb nor stone; it is the compressed life-memory of ancient primeval forests, distilled through millennia under extreme Himalayan tectonic pressure."'}
              </p>
            </div>

            {/* Floating heritage highlight (tablet & desktop) */}
            <div className="hidden sm:flex absolute -bottom-5 -right-5 bg-[#254735] text-[#FFFFFF] p-4 lg:p-5 rounded-lg border border-[#B89A63]/40 shadow-md max-w-xs flex-col gap-1 z-10">
              <div className="flex items-center gap-2 text-[#B89A63]">
                <Award className="w-4 h-4" />
                <span className="text-[10px] font-bold uppercase tracking-[0.16em]">Traditional Shodhana</span>
              </div>
              <p className="text-xs text-[#F7F5EF]/90">
                Slow sun-cured purification retaining all 84+ ionic trace minerals and 70%+ fulvic acid.
              </p>
            </div>
          </div>

          {/* Right Split: Editorial copy */}
          <div className="lg:col-span-6 flex flex-col items-start">
            <span className="text-[#254735] font-bold text-xs tracking-[0.22em] uppercase block mb-2">
              {story.kicker || 'The Titan Heritage'}
            </span>

            <h2 className="font-serif text-3xl sm:text-5xl text-[#292D29] leading-[1.08] tracking-tight mb-5">
              {story.title || 'POWER, PRESERVED BY NATURE.'}
            </h2>

            <div className="space-y-4 text-sm sm:text-[15px] text-[#747970] font-sans leading-relaxed mb-7">
              <p className="text-[#292D29] font-medium">
                {story.paragraph1}
              </p>
              <p>
                {story.paragraph2}
              </p>
              {story.paragraph3 && (
                <p>
                  {story.paragraph3}
                </p>
              )}
            </div>

            {/* Two clean purity pillars */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full mb-8">
              <div className="flex items-start gap-3 p-4 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE]">
                <ShieldCheck className="w-5 h-5 text-[#254735] shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-serif text-base text-[#292D29]">Verified Purity</h4>
                  <p className="text-xs text-[#747970] mt-0.5">Heavy-metal tested &amp; fulvic acid standardized.</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-4 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE]">
                <Droplet className="w-5 h-5 text-[#254735] shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-serif text-base text-[#292D29]">Zero Additives</h4>
                  <p className="text-xs text-[#747970] mt-0.5">No artificial sugars, maltodextrin, or binders.</p>
                </div>
              </div>
            </div>

            <Link
              id="brand-story-explore-cta"
              to="/about"
              className="px-7 py-3.5 rounded-md bg-[#254735] hover:bg-[#292D29] text-[#FFFFFF] text-xs font-bold tracking-[0.15em] uppercase inline-flex items-center gap-2.5 transition-colors"
            >
              <span>Explore Our Story</span>
              <ArrowRight className="w-4 h-4 text-[#B89A63]" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};
