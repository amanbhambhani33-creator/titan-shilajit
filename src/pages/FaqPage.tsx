import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  HelpCircle,
  ChevronDown,
  ChevronUp,
  MessageCircle,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import { useStoreContent } from '../context/StoreContentContext';
import { getGeneralConciergeWhatsAppUrl } from '../utils/whatsapp';

export const FaqPage: React.FC = () => {
  const { faqs } = useStoreContent();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [openIndexes, setOpenIndexes] = useState<number[]>([0, 1]);

  const toggleAccordion = (idx: number) => {
    setOpenIndexes((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  const filteredFaqs = useMemo(() => {
    if (!faqs || faqs.length === 0) return [];
    if (selectedCategory === 'all') return faqs;
    return faqs.filter((faq) => {
      const cat = (faq.category || 'purity').toLowerCase();
      return cat.includes(selectedCategory.toLowerCase());
    });
  }, [faqs, selectedCategory]);

  return (
    <div id="faq-dedicated-page" className="min-h-screen pt-8 sm:pt-12 pb-20 bg-[#F7F5EF] text-[#292D29]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header Breadcrumbs / Badge */}
        <div className="text-center mb-8 flex flex-col items-center">
          <div className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.2em] uppercase text-[#254735] mb-3">
            <HelpCircle className="w-4 h-4 text-[#B89A63]" />
            <span>KNOWLEDGE BASE &amp; APOTHECARY HELP</span>
          </div>

          <h1 className="font-serif text-3xl sm:text-5xl font-normal tracking-tight text-[#292D29] mb-3">
            FREQUENTLY ASKED QUESTIONS
          </h1>

          <p className="text-sm sm:text-base text-[#747970] font-sans max-w-xl font-light leading-relaxed">
            Everything you need to know about Titan pure Himalayan Shilajit, authentic Triphala purification, batch lab certificates, and daily ritual guidance.
          </p>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-10">
          {[
            { id: 'all', label: 'All FAQs' },
            { id: 'purity', label: 'Purity & Harvesting' },
            { id: 'dosage', label: 'Dosage & Ritual' },
            { id: 'safety', label: 'Safety & Storage' },
            { id: 'shipping', label: 'Shipping & Orders' },
            { id: 'aeo', label: 'Quick Answers' },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-4 py-2 rounded-lg text-[11px] font-bold tracking-wider uppercase transition-colors cursor-pointer whitespace-nowrap ${
                selectedCategory === cat.id
                  ? 'bg-[#254735] text-white shadow-2xs'
                  : 'bg-white hover:bg-[#254735] hover:text-white text-[#292D29] border border-[#E8E6DE]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* FAQs Accordion List */}
        <div className="bg-white rounded-xl border border-[#E8E6DE] shadow-2xs divide-y divide-[#E8E6DE] overflow-hidden mb-12">
          {filteredFaqs.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#747970]">
              <p>No questions available in this category.</p>
              <button
                onClick={() => setSelectedCategory('all')}
                className="mt-3 text-xs font-bold uppercase tracking-wider text-[#254735] underline cursor-pointer"
              >
                View all FAQs
              </button>
            </div>
          ) : (
            filteredFaqs.map((faq, idx) => {
              const isOpen = openIndexes.includes(idx);
              return (
                <div key={idx} className="transition-colors">
                  <button
                    onClick={() => toggleAccordion(idx)}
                    aria-expanded={isOpen}
                    className="w-full p-5 sm:p-6 text-left flex items-center justify-between gap-4 hover:bg-[#F7F5EF]/60 transition-colors focus:outline-none cursor-pointer"
                  >
                    <span className="font-serif font-normal text-base sm:text-lg text-[#292D29] leading-snug">
                      {faq.question}
                    </span>
                    <span className="p-1.5 rounded-md bg-[#F7F5EF] shrink-0 border border-[#E8E6DE]">
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-[#254735]" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-[#747970]" />
                      )}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="px-5 sm:px-6 pb-6 pt-2 text-xs sm:text-sm text-[#747970] font-sans leading-relaxed border-t border-dashed border-[#E8E6DE] bg-[#F7F5EF]/40 animate-in fade-in duration-200">
                      <p>{faq.answer}</p>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Helpful Research & Policy Links */}
        <div className="mb-10 p-5 sm:p-6 rounded-xl bg-white border border-[#E8E6DE] shadow-2xs">
          <h2 className="font-serif text-lg sm:text-xl text-[#292D29] mb-3">
            Continue Your Research
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <Link to="/shilajit-guide" className="p-3 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE] hover:border-[#254735] transition-colors flex items-center justify-between gap-2 font-semibold text-[#292D29]">
              <span>Resin vs Honey Sticks</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#254735] shrink-0" />
            </Link>
            <Link to="/product/titan-shilajit-resin#quality-lab-verification" className="p-3 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE] hover:border-[#254735] transition-colors flex items-center justify-between gap-2 font-semibold text-[#292D29]">
              <span>Batch COA Reports</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#254735] shrink-0" />
            </Link>
            <Link to="/shipping-policy" className="p-3 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE] hover:border-[#254735] transition-colors flex items-center justify-between gap-2 font-semibold text-[#292D29]">
              <span>Shipping Policy</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#254735] shrink-0" />
            </Link>
            <Link to="/refund-policy" className="p-3 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE] hover:border-[#254735] transition-colors flex items-center justify-between gap-2 font-semibold text-[#292D29]">
              <span>6h Cancel &amp; Returns</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#254735] shrink-0" />
            </Link>
          </div>
        </div>

        {/* WhatsApp Direct Help Card */}
        <div className="bg-[#254735] text-[#F7F5EF] p-6 sm:p-8 rounded-xl border border-[#254735] shadow-md flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="text-center sm:text-left space-y-1">
            <div className="flex items-center justify-center sm:justify-start gap-2 text-[#B89A63] text-xs font-bold uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" />
              <span>DIRECT AYURVEDIC APOTHECARY SUPPORT</span>
            </div>
            <h3 className="font-serif text-xl sm:text-2xl font-normal text-[#F7F5EF]">
              Have a question not listed here?
            </h3>
            <p className="text-xs text-[#F7F5EF]/80 max-w-md font-light">
              Chat live with our botanical team on WhatsApp for personalized dosage guidance, timing recommendations, and batch test verification.
            </p>
          </div>

          <a
            href={getGeneralConciergeWhatsAppUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="px-6 py-3.5 rounded-lg bg-[#25D366] hover:bg-[#1EBE5D] text-[#292D29] text-xs font-bold uppercase tracking-widest flex items-center gap-2 shadow-sm transition-colors shrink-0 cursor-pointer whitespace-nowrap"
          >
            <MessageCircle className="w-4 h-4 text-[#292D29]" />
            <span>ASK ON WHATSAPP</span>
          </a>
        </div>
      </div>
    </div>
  );
};
export default FaqPage;
