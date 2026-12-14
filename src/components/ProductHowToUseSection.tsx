import React, { useState } from 'react';
import {
  Clock,
  Scale,
  Droplet,
  Coffee,
  Sunrise,
  Dumbbell,
  Flame,
  CheckCircle2,
  ShieldCheck,
  Zap,
  Info,
  ChevronRight,
  Heart,
  Timer,
} from 'lucide-react';
import { Product } from '../types';

interface ProductHowToUseSectionProps {
  product: Product;
  variant?: 'full' | 'compact';
}

export const ProductHowToUseSection: React.FC<ProductHowToUseSectionProps> = ({
  product,
  variant = 'full',
}) => {
  const isResin = product.category === 'resin' || product.slug.includes('resin');
  const isHoneySticks =
    product.category === 'honey-sticks' ||
    product.slug.includes('honey-stick') ||
    product.slug.includes('trio');
  const isBundleWithBoth =
    product.category === 'bundles' ||
    product.slug.includes('ritual-box') ||
    product.slug.includes('bundle');

  // If bundle has both, allow toggle
  const [activeGuide, setActiveGuide] = useState<'resin' | 'honey'>(
    isHoneySticks ? 'honey' : 'resin'
  );

  const showResinGuide = isBundleWithBoth ? activeGuide === 'resin' : !isHoneySticks;

  return (
    <div className="space-y-6">
      {/* If Bundle: Toggle between Resin and Honey Sticks */}
      {isBundleWithBoth && (
        <div className="flex items-center justify-center p-1.5 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE] max-w-md mx-auto">
          <button
            type="button"
            onClick={() => setActiveGuide('resin')}
            className={`flex-1 py-2 px-3 text-xs font-bold uppercase tracking-wider rounded-md transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              activeGuide === 'resin'
                ? 'bg-[#254735] text-white shadow-xs'
                : 'text-[#747970] hover:text-[#292D29]'
            }`}
          >
            <Droplet className="w-3.5 h-3.5" />
            <span>Pure Resin Ritual</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveGuide('honey')}
            className={`flex-1 py-2 px-3 text-xs font-bold uppercase tracking-wider rounded-md transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              activeGuide === 'honey'
                ? 'bg-[#254735] text-white shadow-xs'
                : 'text-[#747970] hover:text-[#292D29]'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Honey Sticks (On-The-Go)</span>
          </button>
        </div>
      )}

      {/* ---------------- RESIN USAGE PROTOCOL ---------------- */}
      {showResinGuide ? (
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* Header Badge */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E8E6DE] pb-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.2em] uppercase text-[#254735] mb-1">
                <Droplet className="w-3.5 h-3.5 text-[#B89A63]" />
                <span>ANCIENT AYURVEDIC MORNING RITUAL</span>
              </div>
              <h3 className="font-serif text-xl sm:text-2xl font-normal text-[#292D29]">
                How to Use Titan Pure Resin
              </h3>
            </div>
            <span className="px-3 py-1 rounded-md bg-[#F7F5EF] text-[#254735] text-xs font-bold uppercase tracking-wider self-start sm:self-auto border border-[#E8E6DE]">
              Daily Serving: 200mg – 250mg
            </span>
          </div>

          {/* 3 Steps Visual Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            {/* Step 1: Measure Dosage */}
            <div className="relative group p-5 sm:p-6 rounded-xl bg-[#F7F5EF] border border-[#E8E6DE] shadow-2xs hover:border-[#254735]/40 transition-all flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-lg bg-[#254735] text-[#F7F5EF] flex items-center justify-center font-serif text-base shadow-xs">
                    01
                  </div>
                  <span className="px-2.5 py-1 rounded-md bg-white text-[#254735] border border-[#E8E6DE] text-[10px] font-bold uppercase tracking-wider">
                    Pea-Sized Portion
                  </span>
                </div>

                <div className="w-11 h-11 rounded-lg bg-white border border-[#E8E6DE] text-[#B89A63] flex items-center justify-center mb-3">
                  <Scale className="w-5 h-5" />
                </div>

                <h4 className="font-serif font-normal text-lg text-[#292D29] mb-2 leading-tight">
                  Measure Dosage
                </h4>

                <p className="text-xs sm:text-sm text-[#747970] font-sans leading-relaxed">
                  Use the included measuring spoon to take a <strong className="text-[#292D29]">pea-sized amount</strong> (200mg to 250mg).
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-[#E8E6DE] flex items-center gap-2 text-[11px] font-semibold text-[#254735]">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#254735] shrink-0" />
                <span>Stainless wand included in every box</span>
              </div>
            </div>

            {/* Step 2: Mix in Warm Liquid */}
            <div className="relative group p-5 sm:p-6 rounded-xl bg-[#F7F5EF] border border-[#E8E6DE] shadow-2xs hover:border-[#254735]/40 transition-all flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-lg bg-[#254735] text-[#F7F5EF] flex items-center justify-center font-serif text-base shadow-xs">
                    02
                  </div>
                  <span className="px-2.5 py-1 rounded-md bg-white text-[#254735] border border-[#E8E6DE] text-[10px] font-bold uppercase tracking-wider">
                    200ml Warm Liquid
                  </span>
                </div>

                <div className="w-11 h-11 rounded-lg bg-white border border-[#E8E6DE] text-[#B89A63] flex items-center justify-center mb-3">
                  <Coffee className="w-5 h-5" />
                </div>

                <h4 className="font-serif font-normal text-lg text-[#292D29] mb-2 leading-tight">
                  Mix in Warm Liquid
                </h4>

                <p className="text-xs sm:text-sm text-[#747970] font-sans leading-relaxed">
                  Stir into <strong className="text-[#292D29]">200ml of lukewarm water, green tea, or warm milk</strong> until fully dissolved (approx 60 seconds).
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-[#E8E6DE] flex items-center gap-2 text-[11px] font-semibold text-[#254735]">
                <Timer className="w-3.5 h-3.5 text-[#B89A63] shrink-0" />
                <span>Dissolves completely into golden-amber</span>
              </div>
            </div>

            {/* Step 3: Morning Timing */}
            <div className="relative group p-5 sm:p-6 rounded-xl bg-[#F7F5EF] border border-[#E8E6DE] shadow-2xs hover:border-[#254735]/40 transition-all flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-lg bg-[#254735] text-[#F7F5EF] flex items-center justify-center font-serif text-base shadow-xs">
                    03
                  </div>
                  <span className="px-2.5 py-1 rounded-md bg-white text-[#B89A63] border border-[#E8E6DE] text-[10px] font-bold uppercase tracking-wider">
                    20-30 Min Prior
                  </span>
                </div>

                <div className="w-11 h-11 rounded-lg bg-white border border-[#E8E6DE] text-[#B89A63] flex items-center justify-center mb-3">
                  <Sunrise className="w-5 h-5" />
                </div>

                <h4 className="font-serif font-normal text-lg text-[#292D29] mb-2 leading-tight">
                  Morning Timing
                </h4>

                <p className="text-xs sm:text-sm text-[#747970] font-sans leading-relaxed">
                  Consume on an <strong className="text-[#292D29]">empty stomach 20-30 minutes before breakfast</strong> for highest cellular absorption.
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-[#E8E6DE] flex items-center gap-2 text-[11px] font-semibold text-[#254735]">
                <Zap className="w-3.5 h-3.5 text-[#B89A63] shrink-0" />
                <span>Maximum mitochondrial ATP uptake</span>
              </div>
            </div>
          </div>

          {/* Forest Green Pro-Tip Strip */}
          <div className="p-4 sm:p-5 rounded-xl bg-[#254735] text-[#F7F5EF] border border-[#254735] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center shrink-0 mt-0.5">
                <Info className="w-4 h-4 text-[#B89A63]" />
              </div>
              <div className="text-xs space-y-0.5">
                <strong className="text-[#B89A63] block uppercase tracking-wider font-sans">
                  Ayurvedic Master Tip:
                </strong>
                <p className="text-[#F7F5EF]/90 font-sans leading-relaxed">
                  Never boil Shilajit resin directly over high flames. Lukewarm water or milk preserves its live botanical enzymes and 70%+ active fulvic acid structure.
                </p>
              </div>
            </div>
            <span className="px-3 py-1.5 rounded-md bg-white/10 text-[#F7F5EF] text-[10px] font-bold uppercase tracking-widest shrink-0 border border-white/15 whitespace-nowrap">
              1 Jar = 40–50 Days
            </span>
          </div>
        </div>
      ) : (
        /* ---------------- HONEY STICKS USAGE PROTOCOL ---------------- */
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* Header Badge */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E8E6DE] pb-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.2em] uppercase text-[#254735] mb-1">
                <Zap className="w-3.5 h-3.5 text-[#B89A63]" />
                <span>ON-THE-GO DAILY VITALITY PROTOCOL</span>
              </div>
              <h3 className="font-serif text-xl sm:text-2xl font-normal text-[#292D29]">
                How to Use Honey Sticks (All Flavors)
              </h3>
            </div>
            <span className="px-3 py-1 rounded-md bg-[#254735] text-white text-xs font-bold uppercase tracking-wider self-start sm:self-auto">
              No Spoon • Zero Mess
            </span>
          </div>

          {/* 3 Steps Visual Cards Grid for Honey Sticks */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            {/* Step 1: Direct Consumption */}
            <div className="relative group p-5 sm:p-6 rounded-xl bg-[#F7F5EF] border border-[#E8E6DE] shadow-2xs hover:border-[#254735]/40 transition-all flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-lg bg-[#254735] text-[#F7F5EF] flex items-center justify-center font-serif text-base shadow-xs">
                    01
                  </div>
                  <span className="px-2.5 py-1 rounded-md bg-white text-[#B89A63] border border-[#E8E6DE] text-[10px] font-bold uppercase tracking-wider">
                    ON-THE-GO
                  </span>
                </div>

                <div className="w-11 h-11 rounded-lg bg-white border border-[#E8E6DE] text-[#B89A63] flex items-center justify-center mb-3">
                  <Zap className="w-5 h-5" />
                </div>

                <h4 className="font-serif font-normal text-lg text-[#292D29] mb-2 leading-tight">
                  Direct Consumption
                </h4>

                <p className="text-xs sm:text-sm text-[#747970] font-sans leading-relaxed">
                  Tear open one stick and <strong className="text-[#292D29]">consume directly from the pouch</strong> for convenient, on-the-go use anytime, anywhere.
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-[#E8E6DE] flex items-center gap-2 text-[11px] font-semibold text-[#254735]">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#254735] shrink-0" />
                <span>Fits in pocket, gym bag, or laptop sleeve</span>
              </div>
            </div>

            {/* Step 2: Pre-Workout Booster */}
            <div className="relative group p-5 sm:p-6 rounded-xl bg-[#F7F5EF] border border-[#E8E6DE] shadow-2xs hover:border-[#254735]/40 transition-all flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-lg bg-[#254735] text-[#F7F5EF] flex items-center justify-center font-serif text-base shadow-xs">
                    02
                  </div>
                  <span className="px-2.5 py-1 rounded-md bg-white text-[#254735] border border-[#E8E6DE] text-[10px] font-bold uppercase tracking-wider">
                    30 Min Prior
                  </span>
                </div>

                <div className="w-11 h-11 rounded-lg bg-white border border-[#E8E6DE] text-[#B89A63] flex items-center justify-center mb-3">
                  <Dumbbell className="w-5 h-5" />
                </div>

                <h4 className="font-serif font-normal text-lg text-[#292D29] mb-2 leading-tight">
                  Pre-Workout Booster
                </h4>

                <p className="text-xs sm:text-sm text-[#747970] font-sans leading-relaxed">
                  Take <strong className="text-[#292D29]">30 minutes before high-intensity gym sessions</strong> or outdoor endurance runs for clean, sustained stamina.
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-[#E8E6DE] flex items-center gap-2 text-[11px] font-semibold text-[#254735]">
                <Flame className="w-3.5 h-3.5 text-[#B89A63] shrink-0" />
                <span>Clean ATP energy without caffeine crashes</span>
              </div>
            </div>

            {/* Step 3: Beverage Sweetener */}
            <div className="relative group p-5 sm:p-6 rounded-xl bg-[#F7F5EF] border border-[#E8E6DE] shadow-2xs hover:border-[#254735]/40 transition-all flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-lg bg-[#254735] text-[#F7F5EF] flex items-center justify-center font-serif text-base shadow-xs">
                    03
                  </div>
                  <span className="px-2.5 py-1 rounded-md bg-white text-[#B89A63] border border-[#E8E6DE] text-[10px] font-bold uppercase tracking-wider">
                    Daily Pairing
                  </span>
                </div>

                <div className="w-11 h-11 rounded-lg bg-white border border-[#E8E6DE] text-[#B89A63] flex items-center justify-center mb-3">
                  <Heart className="w-5 h-5" />
                </div>

                <h4 className="font-serif font-normal text-lg text-[#292D29] mb-2 leading-tight">
                  Beverage Sweetener
                </h4>

                <p className="text-xs sm:text-sm text-[#747970] font-sans leading-relaxed">
                  Squeeze into <strong className="text-[#292D29]">herbal tea, lemon water, or morning oatmeal</strong> for delicious earthy sweetness and vitality.
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-[#E8E6DE] flex items-center gap-2 text-[11px] font-semibold text-[#254735]">
                <Coffee className="w-3.5 h-3.5 text-[#254735] shrink-0" />
                <span>Raw wild forest honey + 350mg Shilajit</span>
              </div>
            </div>
          </div>

          {/* Flavor Guide Note */}
          <div className="p-4 sm:p-5 rounded-xl bg-[#254735] text-[#F7F5EF] border border-[#254735] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center shrink-0 mt-0.5">
                <ShieldCheck className="w-4 h-4 text-[#B89A63]" />
              </div>
              <div className="text-xs space-y-0.5">
                <strong className="text-[#B89A63] block uppercase tracking-wider font-sans">
                  Universal for All Flavors:
                </strong>
                <p className="text-[#F7F5EF]/90 font-sans leading-relaxed">
                  Applies identically to <strong>Classic Wild Honey</strong>, <strong>70% Dark Chocolate</strong>, and <strong>Wild Strawberry</strong> sticks. 100% natural raw honey with standardized 350mg high-altitude Shilajit per stick.
                </p>
              </div>
            </div>
            <span className="px-3 py-1.5 rounded-md bg-white/10 text-[#F7F5EF] text-[10px] font-bold uppercase tracking-widest shrink-0 border border-white/15 whitespace-nowrap">
              100% Raw Forest Honey
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductHowToUseSection;
