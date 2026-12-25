import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  ShieldCheck,
  ArrowRight,
  Clock,
  FlaskConical,
  Scale,
  Coffee,
  Dumbbell,
  HeartPulse,
  Info,
} from 'lucide-react';
import {
  EDITORIAL_ARTICLES,
  MENS_WELLNESS_PILLARS,
  EDITORIAL_REVIEW_NOTICE,
  REGULATORY_COMPLIANCE_NOTE,
} from '../data/editorialArticles';

const PILLAR_ICON: Record<string, React.ReactNode> = {
  'mens-wellness': <HeartPulse className="w-4 h-4 text-[#254735]" />,
  testosterone: <Scale className="w-4 h-4 text-[#254735]" />,
  'pre-workout': <Dumbbell className="w-4 h-4 text-[#254735]" />,
  'coffee-alternatives': <Coffee className="w-4 h-4 text-[#254735]" />,
  research: <FlaskConical className="w-4 h-4 text-[#254735]" />,
};

export const MensWellnessHubPage: React.FC = () => {
  const [activePillar, setActivePillar] = useState<string>('all');

  const visibleArticles =
    activePillar === 'all'
      ? EDITORIAL_ARTICLES
      : EDITORIAL_ARTICLES.filter((a) => a.pillar === activePillar);

  return (
    <div className="min-h-screen bg-[#F7F5EF] text-[#292D29] py-10 sm:py-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="text-xs text-[#747970] flex items-center gap-2">
          <Link to="/" className="hover:text-[#254735] transition-colors">
            Home
          </Link>
          <span>/</span>
          <span className="text-[#254735] font-medium">Men&apos;s Wellness</span>
        </nav>

        {/* Hero */}
        <header className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#254735]">
            <BookOpen className="w-4 h-4 text-[#B89A63]" />
            <span>Evidence-Based Editorial Hub</span>
          </div>
          <h1 className="font-serif text-4xl sm:text-5xl font-normal text-[#292D29] leading-tight">
            Men&apos;s Wellness, Research &amp; Fitness Library
          </h1>
          <p className="text-sm sm:text-base text-[#747970] leading-relaxed">
            Straightforward, research-backed guides covering men&apos;s wellness, testosterone science, pre-workout comparisons, caffeine-free routines, and Shilajit batch testing — clearly separating established evidence from preliminary studies and unproven marketing claims.
          </p>

          <div className="p-4 rounded-xl bg-white border border-[#E8E6DE] flex items-start gap-3 text-xs text-[#747970] leading-relaxed">
            <Info className="w-4 h-4 text-[#B89A63] shrink-0 mt-0.5" />
            <span>{EDITORIAL_REVIEW_NOTICE}</span>
          </div>
        </header>

        {/* Pillar Filter Strip */}
        <section aria-label="Browse by topic" className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActivePillar('all')}
            className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
              activePillar === 'all'
                ? 'bg-[#254735] text-[#F7F5EF]'
                : 'bg-white text-[#292D29] border border-[#E8E6DE] hover:border-[#254735]'
            }`}
          >
            All Topics ({EDITORIAL_ARTICLES.length})
          </button>
          {MENS_WELLNESS_PILLARS.map((pillar) => (
            <button
              key={pillar.id}
              type="button"
              onClick={() => setActivePillar(pillar.id)}
              className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                activePillar === pillar.id
                  ? 'bg-[#254735] text-[#F7F5EF]'
                  : 'bg-white text-[#292D29] border border-[#E8E6DE] hover:border-[#254735]'
              }`}
            >
              {pillar.title}
            </button>
          ))}
        </section>

        {/* Articles Grid */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {visibleArticles.map((article) => (
            <Link
              key={article.slug}
              to={article.path}
              className="group bg-white rounded-xl border border-[#E8E6DE] hover:border-[#254735] p-6 flex flex-col justify-between gap-5 transition-all shadow-2xs"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider text-[#254735]">
                    {PILLAR_ICON[article.pillar]}
                    {article.pillarLabel}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#747970]">
                    <Clock className="w-3.5 h-3.5" />
                    {article.readTime}
                  </span>
                </div>

                <h2 className="font-serif text-2xl font-normal text-[#292D29] group-hover:text-[#254735] transition-colors leading-snug">
                  {article.title}
                </h2>

                <p className="text-xs sm:text-sm text-[#747970] leading-relaxed line-clamp-3">
                  {article.directAnswer}
                </p>
              </div>

              <div className="pt-4 border-t border-[#E8E6DE] flex items-center justify-between text-xs font-semibold text-[#254735]">
                <span>{article.intent} Guide</span>
                <span className="inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                  Read Guide
                  <ArrowRight className="w-3.5 h-3.5 text-[#B89A63]" />
                </span>
              </div>
            </Link>
          ))}
        </section>

        {/* Cross-Links to Product Education & Store */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <Link
            to="/shilajit-guide"
            className="p-5 rounded-xl bg-white border border-[#E8E6DE] hover:border-[#254735] transition-colors space-y-1.5"
          >
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#B89A63]">
              Core Guide
            </span>
            <h3 className="font-serif text-xl text-[#292D29]">Complete Shilajit Guide</h3>
            <p className="text-xs text-[#747970]">
              Resin vs. honey sticks comparison, usage steps, storage, and how to read a COA.
            </p>
          </Link>

          <Link
            to="/why-titan"
            className="p-5 rounded-xl bg-white border border-[#E8E6DE] hover:border-[#254735] transition-colors space-y-1.5"
          >
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#B89A63]">
              Sourcing &amp; COAs
            </span>
            <h3 className="font-serif text-xl text-[#292D29]">Why Titan Shilajit</h3>
            <p className="text-xs text-[#747970]">
              16,000+ ft sourcing, Surya Tapi Triphala purification, and published Herbified Healthcare reports.
            </p>
          </Link>

          <Link
            to="/shop"
            className="p-5 rounded-xl bg-[#254735] text-[#F7F5EF] border border-[#254735] hover:bg-[#1d392a] transition-colors space-y-1.5"
          >
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#B89A63]">
              Official Store
            </span>
            <h3 className="font-serif text-xl text-white">Explore Products &amp; Packs</h3>
            <p className="text-xs text-[#F7F5EF]/80">
              Pure Himalayan Shilajit Resin and 10g Honey Sticks (600mg Shilajit) with free Pan-India delivery.
            </p>
          </Link>
        </section>

        {/* Compliance Footer Notice */}
        <footer className="p-5 rounded-xl bg-[#A8B59A]/15 border border-[#A8B59A]/30 flex items-start gap-3 text-xs text-[#292D29] leading-relaxed">
          <ShieldCheck className="w-4 h-4 text-[#254735] shrink-0 mt-0.5" />
          <p>{REGULATORY_COMPLIANCE_NOTE}</p>
        </footer>
      </div>
    </div>
  );
};
