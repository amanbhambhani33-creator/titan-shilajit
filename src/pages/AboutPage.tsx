import React from 'react';
import { Link } from 'react-router-dom';
import { Mountain, ShieldCheck, Heart, MapPin, Phone, Mail, ArrowRight } from 'lucide-react';
import { BRAND_CONTACT, getStoredBrandContact } from '../data/content';
import { useStoreContent } from '../context/StoreContentContext';

export const AboutPage: React.FC = () => {
  const { content } = useStoreContent();
  const contact = content.contact || getStoredBrandContact();
  return (
    <div id="about-page" className="min-h-screen pb-24 bg-[#F7F5EF] text-[#292D29]">
      {/* Hero */}
      <section className="relative py-20 bg-[#254735] text-[#F7F5EF] overflow-hidden mb-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 flex flex-col items-center gap-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-md bg-white/10 text-[#B89A63] text-xs font-bold tracking-[0.2em] uppercase border border-white/15">
            <Mountain className="w-3.5 h-3.5" />
            <span>FOUNDED IN HIMALAYAN PURITY</span>
          </div>

          <h1 className="font-serif text-4xl sm:text-6xl font-normal tracking-tight text-[#F7F5EF]">
            THE STORY OF TITAN
          </h1>

          <p className="text-sm sm:text-lg text-[#F7F5EF]/85 max-w-2xl font-sans font-light leading-relaxed">
            Bridging ancient high-altitude botanical knowledge with modern, lab-tested daily vitality rituals.
          </p>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Story Content */}
        <div className="space-y-8 text-sm sm:text-base text-[#747970] font-sans leading-relaxed mb-16">
          <p className="text-[#292D29] font-serif text-xl sm:text-2xl leading-snug">
            Titan Shilajit was born from a simple realization: in an era of synthetic energy drinks, artificial pre-workouts, and chemical stimulants, the human body yearns for pure, organic, bio-available earth minerals.
          </p>

          <p>
            For thousands of years, Himalayan ascetics and traditional healers revered Shilajit as the king of rasayanas. Yet modern commerce has too often diluted this sacred resin with sugar syrups, chemical extract powders, and low-altitude substitutes.
          </p>

          <p>
            Titan was established to restore uncompromised authenticity. We source exclusively from extreme Himalayan elevations above 16,000 feet, where the air is pure and the mineral deposits remain untainted. We adhere to the traditional Ayurvedic Shodhana method—purifying the raw exudate in natural mountain spring water and sun-curing it for months under open Himalayan skies.
          </p>
        </div>

        {/* 3 Core Values */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
          <div className="p-6 rounded-xl bg-white border border-[#E8E6DE] shadow-2xs">
            <Mountain className="w-6 h-6 text-[#254735] mb-3" />
            <h4 className="font-serif font-normal text-lg text-[#292D29] mb-1">Purity of Origin</h4>
            <p className="text-xs text-[#747970] leading-relaxed">
              Harvested only at peak summer from high-altitude rock faces with zero industrial interference.
            </p>
          </div>

          <div className="p-6 rounded-xl bg-white border border-[#E8E6DE] shadow-2xs">
            <ShieldCheck className="w-6 h-6 text-[#254735] mb-3" />
            <h4 className="font-serif font-normal text-lg text-[#292D29] mb-1">Published Batch COAs</h4>
            <p className="text-xs text-[#747970] leading-relaxed">
              Batch Certificates of Analysis issued by Herbified Healthcare cover ICP-MS heavy metal compliance and 74.4% w/w Fulvic Acid on Resin Batch HHC-SRSR-09/26-01.
            </p>
          </div>

          <div className="p-6 rounded-xl bg-white border border-[#E8E6DE] shadow-2xs">
            <Heart className="w-6 h-6 text-[#254735] mb-3" />
            <h4 className="font-serif font-normal text-lg text-[#292D29] mb-1">Direct Connection</h4>
            <p className="text-xs text-[#747970] leading-relaxed">
              Personalized guidance, downloadable batch certificates, and direct dispatch across India.
            </p>
          </div>
        </div>

        {/* Brand & Legal Entity Clarity */}
        <div className="mb-14 p-6 sm:p-8 rounded-xl bg-white border border-[#E8E6DE] shadow-2xs space-y-4">
          <span className="text-xs font-bold tracking-[0.2em] uppercase text-[#254735] block">
            Brand &amp; Testing Transparency
          </span>
          <h2 className="font-serif text-2xl font-normal text-[#292D29]">
            How Titan Shilajit, SRT Wellbeing &amp; Our Testing Partner Connect
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE]">
              <p className="font-bold text-[#254735] uppercase tracking-wider text-[10px] mb-1">Consumer Brand</p>
              <p className="font-semibold text-[#292D29]">Titan Shilajit</p>
              <p className="text-[#747970] mt-1 leading-relaxed">
                Pure Himalayan Shilajit Resin and single-serve 600mg Shilajit Honey Sticks sold exclusively on srtwellbeing.com.
              </p>
            </div>
            <div className="p-4 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE]">
              <p className="font-bold text-[#254735] uppercase tracking-wider text-[10px] mb-1">Operating Legal Entity</p>
              <p className="font-semibold text-[#292D29]">Shri Ram Traders</p>
              <p className="text-[11px] font-mono text-[#254735] mt-0.5">GSTIN: 07AFQFS1878F1ZG</p>
              <p className="text-[#747970] mt-1 leading-relaxed">
                Operates SRT Wellbeing (srtwellbeing.com), order fulfillment, Delhi dispatch, and customer care.
              </p>
            </div>
            <div className="p-4 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE]">
              <p className="font-bold text-[#254735] uppercase tracking-wider text-[10px] mb-1">Batch COA Issuer</p>
              <p className="font-semibold text-[#292D29]">Herbified Healthcare</p>
              <p className="text-[#747970] mt-1 leading-relaxed">
                D8/2, Second Floor, Okhla Industrial Area, Phase-2, New Delhi-110020 — issuer of the published in-house COAs.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-4 pt-1 text-xs font-bold text-[#254735]">
            <Link to="/why-titan" className="hover:underline">Why Titan →</Link>
            <Link to="/shilajit-guide" className="hover:underline">Shilajit Guide &amp; Comparisons →</Link>
            <Link to="/shop" className="hover:underline">Shop All Formulations →</Link>
          </div>
        </div>

        {/* Delhi Concierge & Contact Card */}
        <div className="p-8 rounded-xl bg-[#254735] text-[#F7F5EF] border border-[#254735] flex flex-col md:flex-row items-center justify-between gap-6 shadow-md">
          <div className="flex flex-col gap-3 text-center md:text-left">
            <span className="text-xs uppercase font-bold tracking-[0.2em] text-[#B89A63]">
              DELHI HEADQUARTERS &amp; DISPATCH
            </span>
            <h3 className="font-serif text-2xl font-normal text-[#F7F5EF]">
              Connect Directly with Titan Shilajit
            </h3>
            <div className="space-y-1.5 text-xs text-[#F7F5EF]/85">
              <p className="flex items-start justify-center md:justify-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#B89A63] shrink-0 mt-0.5" />
                <span>{contact.address || contact.location || BRAND_CONTACT.address}</span>
              </p>
              <p className="flex items-center justify-center md:justify-start gap-2">
                <Phone className="w-3.5 h-3.5 text-[#B89A63] shrink-0" />
                <span>Customer Care: {contact.phoneDisplay || contact.phone || BRAND_CONTACT.phoneDisplay}</span>
              </p>
              <p className="flex items-center justify-center md:justify-start gap-2">
                <Mail className="w-3.5 h-3.5 text-[#B89A63] shrink-0" />
                <span>{contact.email || BRAND_CONTACT.email}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
            <Link
              to="/contact"
              className="px-6 py-3.5 rounded-lg bg-[#B89A63] hover:bg-[#c8aa74] text-[#292D29] font-bold text-xs uppercase tracking-widest flex items-center gap-2 shadow-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>CONTACT US</span>
            </Link>
            <Link
              to="/faq"
              className="px-5 py-3.5 rounded-lg bg-white/10 hover:bg-white/20 text-[#F7F5EF] font-bold text-xs uppercase tracking-widest flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap border border-white/20"
            >
              <span>HELP &amp; FAQ</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
