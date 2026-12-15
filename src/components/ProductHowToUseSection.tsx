import React from 'react';
import {
  CheckCircle2,
  Droplet,
  Info,
  ShieldCheck,
} from 'lucide-react';
import { Product } from '../types';

interface ProductHowToUseSectionProps {
  product: Product;
  variant?: 'full' | 'compact';
}

export const ProductHowToUseSection: React.FC<ProductHowToUseSectionProps> = ({
  product,
}) => {
  const usageSteps = Array.isArray(product.usage)
    ? product.usage.filter((u) => u && (u.step?.trim() || u.instruction?.trim()))
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E8E6DE] pb-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.2em] uppercase text-[#254735] mb-1">
            <Droplet className="w-3.5 h-3.5 text-[#B89A63]" />
            <span>USAGE &amp; DOSAGE GUIDE</span>
          </div>
          <h3 className="font-serif text-xl sm:text-2xl font-normal text-[#292D29]">
            How to Use {product.name}
          </h3>
        </div>
        {product.servings && (
          <span className="px-3 py-1 rounded-md bg-[#F7F5EF] text-[#254735] text-xs font-bold uppercase tracking-wider self-start sm:self-auto border border-[#E8E6DE]">
            {product.servings}
          </span>
        )}
      </div>

      {usageSteps.length === 0 ? (
        <div className="p-6 rounded-xl bg-[#F7F5EF] border border-[#E8E6DE] text-xs sm:text-sm text-[#747970]">
          No dosage or usage steps have been configured for this product yet.
        </div>
      ) : (
        <div
          className={`grid grid-cols-1 ${
            usageSteps.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'
          } gap-4 sm:gap-6`}
        >
          {usageSteps.map((stepItem, idx) => {
            const stepLabel = String(idx + 1).padStart(2, '0');
            return (
              <div
                key={`${idx}-${stepItem.step}`}
                className="relative p-5 sm:p-6 rounded-xl bg-[#F7F5EF] border border-[#E8E6DE] shadow-2xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-10 h-10 rounded-lg bg-[#254735] text-[#F7F5EF] flex items-center justify-center font-serif text-base shadow-xs">
                      {stepLabel}
                    </div>
                  </div>

                  {stepItem.step && (
                    <h4 className="font-serif font-normal text-lg text-[#292D29] mb-2 leading-tight">
                      {stepItem.step}
                    </h4>
                  )}

                  {stepItem.instruction && (
                    <p className="text-xs sm:text-sm text-[#747970] font-sans leading-relaxed whitespace-pre-line">
                      {stepItem.instruction}
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-[#E8E6DE] flex items-center gap-2 text-[11px] font-semibold text-[#254735]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#254735] shrink-0" />
                  <span>{product.size || 'Recommended Daily Use'}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {product.safetyNotes && (
        <div className="p-4 sm:p-5 rounded-xl bg-[#254735] text-[#F7F5EF] border border-[#254735] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center shrink-0 mt-0.5">
              <Info className="w-4 h-4 text-[#B89A63]" />
            </div>
            <div className="text-xs space-y-0.5">
              <strong className="text-[#B89A63] block uppercase tracking-wider font-sans">
                Storage &amp; Safety Guidance:
              </strong>
              <p className="text-[#F7F5EF]/90 font-sans leading-relaxed whitespace-pre-line">
                {product.safetyNotes}
              </p>
            </div>
          </div>
          {product.fulvicAcidContent && (
            <span className="px-3 py-1.5 rounded-md bg-white/10 text-[#F7F5EF] text-[10px] font-bold uppercase tracking-widest shrink-0 border border-white/15 whitespace-nowrap flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#B89A63]" />
              <span>{product.fulvicAcidContent}</span>
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default ProductHowToUseSection;
