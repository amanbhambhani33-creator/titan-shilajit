import React from 'react';
import { Link } from 'react-router-dom';
import {
  Mountain,
  Sun,
  ShieldCheck,
  Award,
  Droplet,
  Check,
  X,
  ArrowRight,
} from 'lucide-react';
import { SOURCING_STEPS } from '../data/content';
import { handleImageError } from '../utils/imageUrl';

export const WhyTitanPage: React.FC = () => {
  return (
    <div id="why-titan-page" className="min-h-screen pb-24 bg-[#F7F5EF] text-[#292D29]">
      {/* Hero Banner */}
      <section className="relative py-16 lg:py-24 bg-[#254735] text-[#F7F5EF] overflow-hidden mb-16">
        <div className="absolute inset-0 z-0">
          <img
            src="https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=1800&q=80"
            alt="Himalayan Mountain Peaks"
            referrerPolicy="no-referrer"
            onError={(e) => handleImageError(e, '/uploads/products/titan-shilajit-resin/banner.jpg')}
            className="w-full h-full object-cover opacity-20"
          />
          <div className="absolute inset-0 bg-[#254735]/70" />
        </div>

        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 flex flex-col items-center gap-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-md bg-white/10 text-[#B89A63] text-xs font-bold tracking-[0.2em] uppercase border border-white/15">
            <Award className="w-3.5 h-3.5" />
            <span>THE GOLD STANDARD OF SHILAJIT</span>
          </div>

          <h1 className="font-serif text-4xl sm:text-6xl font-normal tracking-tight text-[#F7F5EF]">
            WHY TITAN SHILAJIT
          </h1>

          <p className="text-base sm:text-xl text-[#F7F5EF]/85 max-w-2xl font-sans font-light leading-relaxed">
            The difference between ordinary black resin and authentic Himalayan medicine lies in altitude, water purification, and lab-tested fulvic acid density.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* The 4 Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-20">
          <div className="p-6 rounded-xl bg-white border border-[#E8E6DE] flex flex-col justify-between shadow-2xs">
            <div>
              <div className="w-12 h-12 rounded-lg bg-[#254735] text-[#B89A63] flex items-center justify-center mb-4">
                <Mountain className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-xl font-normal text-[#292D29] mb-2">16,000+ FT Altitude</h3>
              <p className="text-xs text-[#747970] leading-relaxed">
                Crude Shilajit harvested at extreme Himalayan elevations avoids lower-valley organic contaminants and agricultural runoff.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-[#E8E6DE] text-[11px] font-bold text-[#254735]">
              Pristine Rock Exudate
            </div>
          </div>

          <div className="p-6 rounded-xl bg-white border border-[#E8E6DE] flex flex-col justify-between shadow-2xs">
            <div>
              <div className="w-12 h-12 rounded-lg bg-[#254735] text-[#B89A63] flex items-center justify-center mb-4">
                <Sun className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-xl font-normal text-[#292D29] mb-2">Triphala Purification</h3>
              <p className="text-xs text-[#747970] leading-relaxed">
                Purified exclusively with natural Triphala decoction and gentle sun-curing, preserving sensitive enzymatic bioactives and minerals.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-[#E8E6DE] text-[11px] font-bold text-[#254735]">
              Zero Chemical Solvents
            </div>
          </div>

          <div className="p-6 rounded-xl bg-white border border-[#E8E6DE] flex flex-col justify-between shadow-2xs">
            <div>
              <div className="w-12 h-12 rounded-lg bg-[#254735] text-[#B89A63] flex items-center justify-center mb-4">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-xl font-normal text-[#292D29] mb-2">Batch COA Published</h3>
              <p className="text-xs text-[#747970] leading-relaxed">
                Every SKU publishes its Herbified Healthcare Certificate of Analysis (COA) covering ICP-MS heavy metal compliance (Arsenic, Lead, Mercury, Cadmium).
              </p>
            </div>
            <Link to="/product/titan-shilajit-resin#quality-lab-verification" className="mt-4 pt-3 border-t border-[#E8E6DE] text-[11px] font-bold text-[#254735] hover:underline">
              Inspect Batch COA →
            </Link>
          </div>

          <div className="p-6 rounded-xl bg-white border border-[#E8E6DE] flex flex-col justify-between shadow-2xs">
            <div>
              <div className="w-12 h-12 rounded-lg bg-[#254735] text-[#B89A63] flex items-center justify-center mb-4">
                <Award className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-xl font-normal text-[#292D29] mb-2">74.4% Fulvic Acid</h3>
              <p className="text-xs text-[#747970] leading-relaxed">
                Titan Pure Resin Batch HHC-SRSR-09/26-01 measured 74.4% w/w Fulvic Acid (Titrimetric method, spec NLT 70.0%) and 99.8% w/w water solubility.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-[#E8E6DE] text-[11px] font-bold text-[#254735]">
              Report HFHC/SRSR/26-27/09-01
            </div>
          </div>
        </div>

        {/* 4-Step Journey */}
        <div className="mb-24">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold tracking-[0.2em] uppercase text-[#254735]">
              FROM CLIFF FACE TO APOTHECARY JAR
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#292D29] mt-1">
              THE PURIFICATION RITUAL
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {SOURCING_STEPS.map((step) => (
              <div
                key={step.step}
                className="p-6 rounded-xl bg-white border border-[#E8E6DE] flex flex-col justify-between shadow-2xs"
              >
                <div>
                  <span className="font-serif text-3xl text-[#B89A63]">{step.step}</span>
                  <h4 className="font-serif font-normal text-lg text-[#292D29] mt-2 mb-2">{step.title}</h4>
                  <p className="text-xs text-[#747970] leading-relaxed">{step.description}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-[#E8E6DE] text-[10px] uppercase font-bold tracking-widest text-[#254735]">
                  {step.tag}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Comparison Table: Titan vs Generic Alternatives */}
        <div className="mb-24">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-bold tracking-[0.2em] uppercase text-[#254735]">
              HONEST EVALUATION
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#292D29] mt-1">
              HOW TITAN COMPARES
            </h2>
            <p className="text-xs text-[#747970] mt-2">
              Compare sourcing transparency, format, and batch-level documentation before choosing any Shilajit product.
            </p>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#E8E6DE] shadow-xs">
            <table className="w-full bg-white text-left border-collapse">
              <thead>
                <tr className="bg-[#254735] text-[#F7F5EF] text-xs uppercase tracking-wider font-semibold">
                  <th className="p-4 sm:p-5">Quality Dimension</th>
                  <th className="p-4 sm:p-5 bg-[#1d392a] text-[#B89A63]">TITAN SHILAJIT</th>
                  <th className="p-4 sm:p-5">Generic Resin Options</th>
                  <th className="p-4 sm:p-5">Powder / Capsule Blends</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E6DE] text-xs sm:text-sm text-[#292D29]">
                <tr>
                  <td className="p-4 sm:p-5 font-semibold">Harvest Altitude</td>
                  <td className="p-4 sm:p-5 bg-[#A8B59A]/15 font-bold text-[#254735]">
                    <span className="inline-flex items-center gap-1.5"><Check className="w-4 h-4 shrink-0" /> 16,000+ ft High Himalayas</span>
                  </td>
                  <td className="p-4 sm:p-5 text-[#747970]">Varies / often undisclosed</td>
                  <td className="p-4 sm:p-5 text-[#747970]">Undisclosed / extract blends</td>
                </tr>
                <tr>
                  <td className="p-4 sm:p-5 font-semibold">Purification Method</td>
                  <td className="p-4 sm:p-5 bg-[#A8B59A]/15 font-bold text-[#254735]">
                    <span className="inline-flex items-center gap-1.5"><Check className="w-4 h-4 shrink-0" /> Triphala Shodhana &amp; Sun Drying</span>
                  </td>
                  <td className="p-4 sm:p-5 text-[#747970]">Often not disclosed</td>
                  <td className="p-4 sm:p-5 text-[#747970]">Typically spray-dried extracts</td>
                </tr>
                <tr>
                  <td className="p-4 sm:p-5 font-semibold">Fulvic Acid Documentation</td>
                  <td className="p-4 sm:p-5 bg-[#A8B59A]/15 font-bold text-[#254735]">
                    <span className="inline-flex items-center gap-1.5"><Check className="w-4 h-4 shrink-0" /> 74.4% w/w (Titrimetric COA)</span>
                  </td>
                  <td className="p-4 sm:p-5 text-[#747970]">Claimed without test method</td>
                  <td className="p-4 sm:p-5 text-[#747970]">Varies widely by extract ratio</td>
                </tr>
                <tr>
                  <td className="p-4 sm:p-5 font-semibold">Packaging &amp; Format</td>
                  <td className="p-4 sm:p-5 bg-[#A8B59A]/15 font-bold text-[#254735]">
                    <span className="inline-flex items-center gap-1.5"><Check className="w-4 h-4 shrink-0" /> Amber Glass Jar &amp; 600mg Sticks</span>
                  </td>
                  <td className="p-4 sm:p-5 text-[#747970]">Standard jar packaging</td>
                  <td className="p-4 sm:p-5 text-[#747970]">May include capsule excipients</td>
                </tr>
                <tr>
                  <td className="p-4 sm:p-5 font-semibold">Heavy Metal Testing</td>
                  <td className="p-4 sm:p-5 bg-[#A8B59A]/15 font-bold text-[#254735]">
                    <span className="inline-flex items-center gap-1.5"><Check className="w-4 h-4 shrink-0" /> Published In-House COA (ICP-MS)</span>
                  </td>
                  <td className="p-4 sm:p-5 text-[#747970]">Sometimes available on request</td>
                  <td className="p-4 sm:p-5 text-[#747970]">Rarely shown per batch online</td>
                </tr>
                <tr>
                  <td className="p-4 sm:p-5 font-semibold">Direct Brand Support</td>
                  <td className="p-4 sm:p-5 bg-[#A8B59A]/15 font-bold text-[#254735]">
                    <span className="inline-flex items-center gap-1.5"><Check className="w-4 h-4 shrink-0" /> Direct Delhi Dispatch (Shri Ram Traders)</span>
                  </td>
                  <td className="p-4 sm:p-5 text-[#747970]">Third-party marketplace sellers</td>
                  <td className="p-4 sm:p-5 text-[#747970]">Generic reseller distribution</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-[#747970] mt-3">
            Note: Titan Shilajit publishes in-house Certificates of Analysis issued by Herbified Healthcare (Okhla Industrial Area, Phase-2, New Delhi-110020). Read more on how to evaluate Shilajit reports in our{' '}
            <Link to="/shilajit-guide#how-to-read-coa" className="text-[#254735] font-semibold underline">
              Complete Shilajit Guide
            </Link>.
          </p>
        </div>

        {/* Bottom CTA Banner */}
        <div className="p-8 sm:p-12 rounded-xl bg-[#254735] text-[#F7F5EF] border border-[#254735] flex flex-col md:flex-row items-center justify-between gap-8 shadow-md">
          <div className="flex flex-col gap-2 text-center md:text-left">
            <h3 className="font-serif text-2xl sm:text-3xl font-normal text-[#F7F5EF]">
              Compare Resin &amp; 600mg Honey Sticks
            </h3>
            <p className="text-xs sm:text-sm text-[#F7F5EF]/80 max-w-lg">
              Explore our purified resin jar or single-serve raw honey sticks in Classic, Dark Chocolate, and Strawberry.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <Link
              to="/shop"
              className="px-6 py-3.5 rounded-lg bg-[#B89A63] hover:bg-[#c8aa74] text-[#292D29] font-bold text-xs uppercase tracking-wider text-center transition-colors whitespace-nowrap"
            >
              SHOP THE COLLECTION
            </Link>

            <Link
              to="/shilajit-guide"
              className="px-6 py-3.5 rounded-lg bg-white/10 hover:bg-white/20 text-[#F7F5EF] font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors border border-white/20 whitespace-nowrap"
            >
              <span>SHILAJIT GUIDE</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
