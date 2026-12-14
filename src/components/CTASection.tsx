import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export const CTASection: React.FC = () => {
  return (
    <section id="final-cta-section" className="py-16 sm:py-24 bg-[#F7F5EF] text-[#292D29] relative overflow-hidden">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10">
        <div className="rounded-2xl bg-[#254735] text-[#F7F5EF] p-8 sm:p-14 text-center border border-[#B89A63]/35 shadow-sm flex flex-col items-center">
          <span className="text-[#B89A63] font-bold text-xs tracking-[0.22em] uppercase block mb-3">
            Himalayan Power in Modern Life
          </span>

          <h2 className="font-serif text-3xl sm:text-5xl lg:text-6xl tracking-tight text-[#FFFFFF] leading-tight mb-5">
            YOUR DAILY POWER{' '}
            <span className="text-[#B89A63]">STARTS HERE.</span>
          </h2>

          <p className="font-sans text-sm sm:text-base text-[#F7F5EF]/85 max-w-xl leading-relaxed mb-8">
            Explore the Titan collection and discover a simpler way to make natural wellness part of your everyday routine.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 w-full sm:w-auto">
            <Link
              id="final-cta-shop-btn"
              to="/shop"
              className="px-8 py-3.5 rounded-md bg-[#B89A63] hover:bg-[#FFFFFF] text-[#292D29] font-sans font-bold text-xs uppercase tracking-[0.16em] flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <span>Shop Now</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              to="/wellness-assessment"
              className="px-7 py-3.5 rounded-md bg-transparent hover:bg-[#FFFFFF]/10 text-[#F7F5EF] font-sans font-bold text-xs uppercase tracking-[0.16em] flex items-center justify-center gap-2 border border-[#F7F5EF]/35 transition-colors whitespace-nowrap"
            >
              <span>Wellness Assessment</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};
