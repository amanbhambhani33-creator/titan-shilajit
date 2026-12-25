import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  ChevronDown,
  ExternalLink,
  ShieldCheck,
  Clock,
  Info,
} from 'lucide-react';
import {
  EDITORIAL_ARTICLE_BY_PATH,
  EDITORIAL_REVIEW_NOTICE,
  REGULATORY_COMPLIANCE_NOTE,
} from '../data/editorialArticles';
import { NotFoundPage } from './NotFoundPage';

export const EditorialArticlePage: React.FC = () => {
  const location = useLocation();
  const cleanPath =
    location.pathname.length > 1 && location.pathname.endsWith('/')
      ? location.pathname.slice(0, -1)
      : location.pathname;

  const article = EDITORIAL_ARTICLE_BY_PATH[cleanPath];
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  if (!article) {
    return <NotFoundPage />;
  }

  const relatedArticles = article.relatedPaths
    .map((p) => EDITORIAL_ARTICLE_BY_PATH[p])
    .filter(Boolean);

  const staticExtras = article.relatedPaths
    .filter((p) => !EDITORIAL_ARTICLE_BY_PATH[p])
    .map((p) => ({
      path: p,
      label:
        p === '/shilajit-guide'
          ? 'Complete Shilajit Guide'
          : p === '/why-titan'
          ? 'Why Titan Shilajit — Testing & Standards'
          : p,
    }));

  return (
    <article className="min-h-screen bg-[#F7F5EF] text-[#292D29] py-10 sm:py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="text-xs text-[#747970] flex flex-wrap items-center gap-2">
          <Link to="/" className="hover:text-[#254735] transition-colors">
            Home
          </Link>
          <span>/</span>
          <Link to="/mens-wellness" className="hover:text-[#254735] transition-colors">
            Men&apos;s Wellness
          </Link>
          <span>/</span>
          <span className="text-[#254735] font-medium">{article.breadcrumb}</span>
        </nav>

        {/* Article Header */}
        <header className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold uppercase tracking-[0.18em] text-[#254735]">
            <span className="inline-flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-[#B89A63]" />
              {article.pillarLabel}
            </span>
            <span className="text-[#B89A63]">•</span>
            <span className="inline-flex items-center gap-1 text-[#747970] font-semibold tracking-normal uppercase">
              <Clock className="w-3.5 h-3.5" />
              {article.readTime}
            </span>
          </div>

          <h1 className="font-serif text-3xl sm:text-5xl font-normal text-[#292D29] leading-tight">
            {article.h1}
          </h1>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#747970]">
            <span>Published: {article.datePublished}</span>
            <span>•</span>
            <span>Updated: {article.dateModified}</span>
            <span>•</span>
            <span>Author: SRT Wellbeing Editorial Team</span>
          </div>

          {/* Direct Answer Summary Box (AEO / AI Overview friendly) */}
          <div className="p-5 sm:p-6 rounded-xl bg-white border-l-4 border-[#254735] border-y border-r border-y-[#E8E6DE] border-r-[#E8E6DE] shadow-2xs space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#B89A63]">
              Quick Direct Answer
            </span>
            <p className="text-sm sm:text-base text-[#292D29] leading-relaxed font-medium">
              {article.directAnswer}
            </p>
          </div>

          {/* Honest Non-Medical Review Notice */}
          <div className="p-3.5 rounded-lg bg-[#FFFFFF] border border-[#E8E6DE] flex items-start gap-2.5 text-[11.5px] text-[#747970] leading-relaxed">
            <Info className="w-4 h-4 text-[#B89A63] shrink-0 mt-0.5" />
            <span>{EDITORIAL_REVIEW_NOTICE}</span>
          </div>
        </header>

        {/* Key Takeaways */}
        <section className="p-5 sm:p-6 rounded-xl bg-white border border-[#E8E6DE] space-y-3">
          <h2 className="font-serif text-2xl font-normal text-[#254735]">Key Takeaways</h2>
          <ul className="space-y-2.5 text-sm text-[#292D29]">
            {article.keyTakeaways.map((point, idx) => (
              <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                <CheckCircle2 className="w-4 h-4 text-[#254735] shrink-0 mt-1" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Article Body Sections */}
        <div className="space-y-10">
          {article.sections.map((section) => (
            <section key={section.id} id={section.id} className="space-y-4">
              <h2 className="font-serif text-2xl sm:text-3xl font-normal text-[#292D29] border-b border-[#E8E6DE] pb-2">
                {section.heading}
              </h2>

              {section.paragraphs.map((p, idx) => (
                <p key={idx} className="text-sm sm:text-base text-[#292D29]/90 leading-relaxed">
                  {p}
                </p>
              ))}

              {section.bullets && (
                <ul className="space-y-2 pl-1 text-sm sm:text-base text-[#292D29]/90">
                  {section.bullets.map((b, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#B89A63] shrink-0 mt-2.5" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              )}

              {section.subheadings?.map((sub, sIdx) => (
                <div key={sIdx} className="pt-2 space-y-2.5">
                  <h3 className="font-serif text-xl sm:text-2xl font-normal text-[#254735]">
                    {sub.title}
                  </h3>
                  {sub.paragraphs.map((sp, spIdx) => (
                    <p key={spIdx} className="text-sm sm:text-base text-[#292D29]/90 leading-relaxed">
                      {sp}
                    </p>
                  ))}
                  {sub.bullets && (
                    <ul className="space-y-2 pl-1 text-sm sm:text-base text-[#292D29]/90">
                      {sub.bullets.map((sb, sbIdx) => (
                        <li key={sbIdx} className="flex items-start gap-2.5 leading-relaxed">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#254735] shrink-0 mt-2.5" />
                          <span>{sb}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}

              {section.table && (
                <div className="overflow-x-auto rounded-xl border border-[#E8E6DE] bg-white shadow-2xs">
                  {section.table.caption && (
                    <div className="px-4 py-2.5 bg-[#254735] text-[#F7F5EF] text-xs font-semibold uppercase tracking-wider">
                      {section.table.caption}
                    </div>
                  )}
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-[#F7F5EF] border-b border-[#E8E6DE]">
                        {section.table.headers.map((h, hIdx) => (
                          <th key={hIdx} className="p-3.5 font-semibold text-[#254735]">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8E6DE]">
                      {section.table.rows.map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-[#F7F5EF]/60 transition-colors">
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className={`p-3.5 leading-relaxed ${
                                cIdx === 0 ? 'font-semibold text-[#292D29]' : 'text-[#292D29]/85'
                              }`}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {section.callout && (
                <div
                  className={`p-4 sm:p-5 rounded-xl border text-xs sm:text-sm leading-relaxed flex items-start gap-3 ${
                    section.callout.tone === 'caution'
                      ? 'bg-amber-50 border-amber-200 text-amber-950'
                      : section.callout.tone === 'evidence'
                      ? 'bg-[#254735]/6 border-[#254735]/20 text-[#292D29]'
                      : 'bg-white border-[#E8E6DE] text-[#292D29]'
                  }`}
                >
                  {section.callout.tone === 'caution' ? (
                    <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  ) : (
                    <ShieldCheck className="w-4 h-4 text-[#254735] shrink-0 mt-0.5" />
                  )}
                  <div>
                    <strong className="block font-semibold mb-0.5">{section.callout.title}</strong>
                    <span>{section.callout.body}</span>
                  </div>
                </div>
              )}
            </section>
          ))}
        </div>

        {/* Evidence Boundary Matrix */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-5 rounded-xl bg-white border border-[#E8E6DE] space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#254735] flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#254735]" />
              What Research Supports
            </h2>
            <ul className="space-y-2 text-xs sm:text-sm text-[#292D29]/90 leading-relaxed">
              {article.evidenceBoundary.supported.map((item, idx) => (
                <li key={idx}>• {item}</li>
              ))}
            </ul>
          </div>
          <div className="p-5 rounded-xl bg-white border border-[#E8E6DE] space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-700" />
              Important Limitations
            </h2>
            <ul className="space-y-2 text-xs sm:text-sm text-[#292D29]/90 leading-relaxed">
              {article.evidenceBoundary.limitations.map((item, idx) => (
                <li key={idx}>• {item}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* FAQs */}
        {article.faqs.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-serif text-2xl sm:text-3xl font-normal text-[#292D29]">
              Frequently Asked Questions
            </h2>
            <div className="space-y-2.5">
              {article.faqs.map((faq, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div
                    key={idx}
                    className="rounded-xl bg-white border border-[#E8E6DE] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full p-4 sm:p-5 text-left flex items-center justify-between gap-4 cursor-pointer"
                    >
                      <span className="font-medium text-sm sm:text-base text-[#292D29]">
                        {faq.question}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#254735] shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-4 sm:px-5 pb-4 sm:pb-5 text-xs sm:text-sm text-[#747970] leading-relaxed border-t border-[#E8E6DE] pt-3">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Scientific References */}
        {article.references.length > 0 && (
          <section className="p-5 sm:p-6 rounded-xl bg-white border border-[#E8E6DE] space-y-3">
            <h2 className="font-serif text-2xl font-normal text-[#254735]">
              Scientific References
            </h2>
            <ol className="space-y-2.5 text-xs sm:text-sm text-[#292D29]/90 list-decimal list-inside">
              {article.references.map((ref, idx) => (
                <li key={idx} className="leading-relaxed">
                  <strong className="font-semibold">{ref.citation}:</strong> {ref.detail}{' '}
                  <a
                    href={ref.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#254735] underline font-medium hover:text-[#B89A63]"
                  >
                    Source
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </li>
              ))}
            </ol>
          </section>
        )}

        {/* Non-Misleading Product Comparison Links */}
        {article.productCtas.length > 0 && (
          <section className="p-6 rounded-xl bg-[#254735] text-[#F7F5EF] space-y-4">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#B89A63]">
                Inspect Ingredients &amp; Batch COAs
              </span>
              <h2 className="font-serif text-2xl font-normal text-white">
                Explore Titan Shilajit Products
              </h2>
              <p className="text-xs text-[#F7F5EF]/80">
                Always verify ingredients, serving quantity, and published Herbified Healthcare batch Certificates of Analysis before purchasing.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {article.productCtas.map((cta) => (
                <Link
                  key={cta.href}
                  to={cta.href}
                  className="p-4 rounded-lg bg-white/10 border border-white/20 hover:bg-white/15 transition-colors flex flex-col justify-between gap-2"
                >
                  <div>
                    <span className="font-serif text-lg text-white block">{cta.name}</span>
                    <span className="text-[11px] text-[#F7F5EF]/80 block mt-0.5">{cta.specLine}</span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B89A63]">
                    View Product &amp; COA
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Related Reading */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl font-normal text-[#292D29]">Continue Reading</h2>
            <Link
              to="/mens-wellness"
              className="text-xs font-semibold text-[#254735] hover:underline flex items-center gap-1"
            >
              All Men&apos;s Wellness Guides
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {relatedArticles.map((rel) => (
              <Link
                key={rel.path}
                to={rel.path}
                className="p-4 rounded-xl bg-white border border-[#E8E6DE] hover:border-[#254735] transition-colors flex items-center justify-between gap-3"
              >
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#B89A63] block">
                    {rel.pillarLabel}
                  </span>
                  <span className="font-serif text-lg text-[#292D29]">{rel.breadcrumb}</span>
                </div>
                <ArrowRight className="w-4 h-4 text-[#254735] shrink-0" />
              </Link>
            ))}
            {staticExtras.map((extra) => (
              <Link
                key={extra.path}
                to={extra.path}
                className="p-4 rounded-xl bg-white border border-[#E8E6DE] hover:border-[#254735] transition-colors flex items-center justify-between gap-3"
              >
                <span className="font-serif text-lg text-[#292D29]">{extra.label}</span>
                <ArrowRight className="w-4 h-4 text-[#254735] shrink-0" />
              </Link>
            ))}
          </div>
        </section>

        {/* Compliance Footer Notice */}
        <footer className="p-4 sm:p-5 rounded-xl bg-[#A8B59A]/15 border border-[#A8B59A]/30 flex items-start gap-3 text-xs text-[#292D29] leading-relaxed">
          <ShieldCheck className="w-4 h-4 text-[#254735] shrink-0 mt-0.5" />
          <p>{REGULATORY_COMPLIANCE_NOTE}</p>
        </footer>
      </div>
    </article>
  );
};
