import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  ShieldAlert,
  ArrowRight,
  FlaskConical,
  CheckCircle2,
  Scale,
  FileText,
  Calendar,
  UserCheck,
} from 'lucide-react';
import { FAQS } from '../data/content';

export const ShilajitGuidePage: React.FC = () => {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const toggleFaq = (index: number) => {
    setOpenFaqIndex(openFaqIndex === index ? null : index);
  };

  return (
    <div id="shilajit-guide-page" className="min-h-screen pb-24 bg-[#F7F5EF] text-[#292D29]">
      {/* Hero */}
      <section className="relative py-16 lg:py-20 bg-[#254735] text-[#F7F5EF] overflow-hidden mb-14">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 flex flex-col items-center gap-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-md bg-white/10 text-[#B89A63] text-xs font-bold tracking-[0.2em] uppercase border border-white/15">
            <BookOpen className="w-3.5 h-3.5" />
            <span>SHILAJIT EDUCATION &amp; BUYING GUIDE</span>
          </div>

          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal tracking-tight text-[#F7F5EF]">
            The Complete Shilajit Guide
          </h1>

          <p className="text-sm sm:text-lg text-[#F7F5EF]/85 max-w-2xl font-sans font-light leading-relaxed">
            Clear, practical answers on what Shilajit is, how Resin compares with Honey Sticks, how to read a Certificate of Analysis (COA), and how to use and store Titan Shilajit responsibly.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 pt-2 text-[11px] text-[#F7F5EF]/80">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#B89A63]" />
              <span>Published: 2026 • Updated: December 2026</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-[#B89A63]" />
              <span>Prepared by Titan Shilajit (Shri Ram Traders) — informational, not medical advice</span>
            </span>
          </div>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Quick Jump Nav */}
        <nav
          aria-label="Guide sections"
          className="mb-14 p-4 sm:p-5 rounded-xl bg-white border border-[#E8E6DE] flex flex-wrap items-center gap-2.5 text-xs"
        >
          <span className="font-bold uppercase tracking-wider text-[#254735] mr-1">Jump to:</span>
          {[
            ['#what-is-shilajit', 'What Is Shilajit?'],
            ['#fulvic-acid', 'Fulvic Acid'],
            ['#resin-vs-honey-sticks', 'Resin vs Honey Sticks'],
            ['#how-to-read-coa', 'Reading a COA'],
            ['#how-to-use', 'Usage & Storage'],
            ['#guide-faqs', 'FAQs'],
          ].map(([href, label]) => (
            <a
              key={href}
              href={href}
              className="px-3 py-1.5 rounded-md bg-[#F7F5EF] hover:bg-[#254735] hover:text-white border border-[#E8E6DE] font-medium text-[#292D29] transition-colors"
            >
              {label}
            </a>
          ))}
        </nav>

        {/* Section 1: What is Shilajit? */}
        <section id="what-is-shilajit" className="mb-16 scroll-mt-24">
          <span className="text-xs font-bold tracking-[0.2em] uppercase text-[#254735]">
            Chapter 01 • Direct Answer
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#292D29] mt-1 mb-5">
            What Is Shilajit?
          </h2>

          <div className="space-y-4 text-sm sm:text-base text-[#747970] font-sans leading-relaxed">
            <p className="text-[#292D29] font-medium p-4 sm:p-5 rounded-xl bg-white border border-[#E8E6DE]">
              <strong>Short answer:</strong> Shilajit (botanical reference: <em>Asphaltum punjabianum</em>) is a dark, mineral-rich natural exudate that forms slowly inside high-altitude mountain rock crevices and seeps out during warmer months. In Indian traditional wellness (Ayurveda), purified Shilajit has long been used as a daily vitality supplement alongside balanced nutrition.
            </p>
            <p>
              <strong>Important distinction:</strong> Raw, unpurified Shilajit collected directly from mountains may contain sand, plant debris, microbes, or heavy metals. Responsible brands purify the raw resin before packaging and publish batch-level test documentation (Certificates of Analysis) so consumers can inspect what they are buying.
            </p>
            <p>
              <strong>What modern evidence says (and its limits):</strong> Shilajit naturally contains humic substances (including fulvic acid) and trace minerals. While preliminary laboratory and small human studies have explored Shilajit for everyday energy, mineral transport, and exercise support, it is <strong>not a medicine</strong> and is not intended to diagnose, treat, cure, or prevent any disease.
            </p>
          </div>
        </section>

        {/* Section 2: What Is Fulvic Acid? */}
        <section id="fulvic-acid" className="mb-16 p-6 sm:p-8 rounded-xl bg-white border border-[#E8E6DE] shadow-2xs scroll-mt-24">
          <span className="text-xs font-bold tracking-[0.2em] uppercase text-[#254735]">
            Chapter 02 • Key Compound
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl font-normal text-[#292D29] mt-1 mb-4">
            What Is Fulvic Acid — and Why Do Buyers Check It?
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-7 space-y-3 text-xs sm:text-sm text-[#747970] leading-relaxed">
              <p>
                Fulvic acid is a naturally occurring organic compound formed during the long breakdown of plant matter. It is one of the primary markers laboratories measure when assessing Shilajit resin composition and authenticity.
              </p>
              <p>
                Keep in mind that testing methods vary across brands (for example, Titrimetric vs. UV/gravimetric methods can yield different readings). Always read the <strong>percentage alongside the test method and batch number</strong> rather than comparing numbers in isolation.
              </p>
              <div className="p-4 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE] text-[#292D29] text-xs space-y-1">
                <p className="font-bold text-[#254735]">Verified Titan Shilajit Resin Batch Result</p>
                <p>
                  On <strong>Batch HHC-SRSR-09/26-01</strong> (Report <code>HFHC/SRSR/26-27/09-01</code>, issued by Herbified Healthcare, New Delhi), Fulvic Acid measured <strong>74.4% w/w</strong> (spec: NLT 70.0%, method: By Titrimetric), and water-soluble solids measured <strong>99.8% w/w</strong>.
                </p>
              </div>
            </div>

            <div className="md:col-span-5 bg-[#254735] text-[#F7F5EF] p-6 rounded-xl space-y-3">
              <div className="flex items-center gap-2.5">
                <FlaskConical className="w-5 h-5 text-[#B89A63]" />
                <h3 className="font-serif font-normal text-lg text-[#F7F5EF]">Before You Buy Checklist</h3>
              </div>
              <ul className="space-y-2.5 text-xs text-[#F7F5EF]/85">
                {[
                  'Check sourcing altitude and traditional purification method',
                  'Inspect batch number, mfg/expiry date, and test method',
                  'Look for ICP-MS heavy metal compliance (Arsenic, Lead, Mercury, Cadmium)',
                  'Prefer dark amber glass packaging for resin to protect from light',
                  'Verify the exact Shilajit dose per stick in honey-stick formats',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#B89A63] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <Link
                to="/why-titan"
                className="inline-flex items-center gap-1.5 pt-2 text-[11px] font-bold uppercase tracking-wider text-[#B89A63] hover:underline"
              >
                <span>See Titan Purification &amp; Standards</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </section>

        {/* Section 3: Resin vs Honey Sticks Comparison Table */}
        <section id="resin-vs-honey-sticks" className="mb-16 scroll-mt-24">
          <div className="flex items-center gap-2 text-xs font-bold tracking-[0.2em] uppercase text-[#254735]">
            <Scale className="w-4 h-4 text-[#B89A63]" />
            <span>Chapter 03 • Format Comparison</span>
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#292D29] mt-1 mb-3">
            Shilajit Resin vs. Shilajit Honey Sticks
          </h2>
          <p className="text-xs sm:text-sm text-[#747970] mb-6 max-w-3xl">
            Choosing between pure resin and single-serve honey sticks comes down to taste preference, daily routine, and portability. Use this side-by-side comparison to pick the format that fits your habits.
          </p>

          <div className="overflow-x-auto rounded-xl border border-[#E8E6DE] bg-white shadow-2xs">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#254735] text-[#F7F5EF] text-[11px] uppercase tracking-wider">
                  <th className="p-4">Feature</th>
                  <th className="p-4">Pure Resin (10g Jar)</th>
                  <th className="p-4">Classic Honey Sticks</th>
                  <th className="p-4">Dark Chocolate Sticks</th>
                  <th className="p-4">Strawberry Sticks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E6DE]">
                <tr>
                  <td className="p-4 font-semibold text-[#292D29]">Format</td>
                  <td className="p-4 text-[#747970]">Thick semi-solid resin in amber glass jar</td>
                  <td className="p-4 text-[#747970]">Single-serve honey stick (10g each)</td>
                  <td className="p-4 text-[#747970]">Single-serve honey stick (10g each)</td>
                  <td className="p-4 text-[#747970]">Single-serve honey stick (10g each)</td>
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-[#292D29]">Shilajit per Serving</td>
                  <td className="p-4 text-[#292D29] font-medium">250–500mg pea-sized scoop</td>
                  <td className="p-4 text-[#292D29] font-medium">600mg per stick</td>
                  <td className="p-4 text-[#292D29] font-medium">600mg per stick</td>
                  <td className="p-4 text-[#292D29] font-medium">600mg per stick</td>
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-[#292D29]">Taste Profile</td>
                  <td className="p-4 text-[#747970]">Strong, earthy, traditional</td>
                  <td className="p-4 text-[#747970]">Naturally sweet wild honey</td>
                  <td className="p-4 text-[#747970]">Rich dark chocolate &amp; honey</td>
                  <td className="p-4 text-[#747970]">Light strawberry &amp; honey</td>
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-[#292D29]">Best For</td>
                  <td className="p-4 text-[#747970]">Home morning ritual, traditionalists</td>
                  <td className="p-4 text-[#747970]">Travel, office, no-spoon convenience</td>
                  <td className="p-4 text-[#747970]">Pre-workout snack or afternoon routine</td>
                  <td className="p-4 text-[#747970]">First-time buyers preferring milder taste</td>
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-[#292D29]">Trial Pack Price</td>
                  <td className="p-4 font-bold text-[#254735]">₹549 (10g)</td>
                  <td className="p-4 font-bold text-[#254735]">₹749 (30 Sticks)</td>
                  <td className="p-4 font-bold text-[#254735]">₹899 (30 Sticks)</td>
                  <td className="p-4 font-bold text-[#254735]">₹899 (30 Sticks)</td>
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-[#292D29]">Batch COA</td>
                  <td className="p-4 font-mono text-[11px] text-[#747970]">HHC-SRSR-09/26-01</td>
                  <td className="p-4 font-mono text-[11px] text-[#747970]">HHC-SHCSSR-09/26-01</td>
                  <td className="p-4 font-mono text-[11px] text-[#747970]">HHC-SHSDSR-09/26-01</td>
                  <td className="p-4 font-mono text-[11px] text-[#747970]">HHC-SHSSSR-09/26-01</td>
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-[#292D29]">Explore</td>
                  <td className="p-4">
                    <Link to="/product/titan-shilajit-resin" className="font-bold text-[#254735] hover:underline whitespace-nowrap">
                      View Resin →
                    </Link>
                  </td>
                  <td className="p-4">
                    <Link to="/product/titan-honey-sticks-classic" className="font-bold text-[#254735] hover:underline whitespace-nowrap">
                      View Classic →
                    </Link>
                  </td>
                  <td className="p-4">
                    <Link to="/product/titan-honey-sticks-dark-chocolate" className="font-bold text-[#254735] hover:underline whitespace-nowrap">
                      View Chocolate →
                    </Link>
                  </td>
                  <td className="p-4">
                    <Link to="/product/titan-honey-sticks-strawberry" className="font-bold text-[#254735] hover:underline whitespace-nowrap">
                      View Strawberry →
                    </Link>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#747970]">
            <span>Not sure which option suits your daily habits?</span>
            <Link
              to="/wellness-assessment"
              className="font-bold text-[#254735] hover:underline inline-flex items-center gap-1"
            >
              <span>Take the quick Wellness Assessment</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>

        {/* Section 4: How to Read a Shilajit COA */}
        <section id="how-to-read-coa" className="mb-16 p-6 sm:p-8 rounded-xl bg-white border border-[#E8E6DE] shadow-2xs scroll-mt-24">
          <div className="flex items-center gap-2 text-xs font-bold tracking-[0.2em] uppercase text-[#254735]">
            <FileText className="w-4 h-4 text-[#B89A63]" />
            <span>Chapter 04 • Lab Report Transparency</span>
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-normal text-[#292D29] mt-1 mb-4">
            How to Read a Shilajit Certificate of Analysis (COA)
          </h2>
          <p className="text-xs sm:text-sm text-[#747970] leading-relaxed mb-5">
            Every Titan Shilajit product page links directly to a downloadable Certificate of Analysis issued by <strong>Herbified Healthcare</strong> (Okhla Industrial Area, Phase-2, New Delhi-110020). Here is what each section tells you—and what its scope is:
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE] space-y-1.5">
              <h3 className="font-bold text-[#292D29] uppercase tracking-wider text-[11px]">
                1. Heavy Metals (ICP-MS)
              </h3>
              <p className="text-[#747970] leading-relaxed">
                Tests trace elements using Inductively Coupled Plasma Mass Spectrometry against defined upper limits: Arsenic (NMT 1 ppm), Lead (NMT 1 ppm), Mercury (NMT 0.1 ppm), and Cadmium (NMT 0.3 ppm). All four Titan SKUs comply with these listed limits.
              </p>
            </div>
            <div className="p-4 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE] space-y-1.5">
              <h3 className="font-bold text-[#292D29] uppercase tracking-wider text-[11px]">
                2. Physicochemical &amp; Fulvic Acid
              </h3>
              <p className="text-[#747970] leading-relaxed">
                Checks pH (1% w/v solution, spec 3–8), water-soluble solids (NLT 95.0%), and — on the Resin COA — Fulvic Acid via Titrimetric method (74.4% w/w). Honey stick COAs confirm they are made with Shilajit resin containing more than 70% Fulvic Acid.
              </p>
            </div>
            <div className="p-4 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE] space-y-1.5">
              <h3 className="font-bold text-[#292D29] uppercase tracking-wider text-[11px]">
                3. Microbiology &amp; Scope
              </h3>
              <p className="text-[#747970] leading-relaxed">
                The Resin COA additionally reports microbial limits (Total Aerobic Count, Yeast &amp; Mould, and absence of <em>E. coli</em>, <em>Salmonella</em>, and <em>S. aureus</em>). Note that these are <strong>in-house manufacturer COAs</strong>, published transparently for batch inspection.
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-3 text-xs">
            <Link
              to="/product/titan-shilajit-resin#quality-lab-verification"
              className="px-3.5 py-2 rounded-lg bg-[#254735] text-white font-bold hover:bg-[#1d392a] transition-colors"
            >
              Inspect Resin COA (Batch HHC-SRSR-09/26-01)
            </Link>
            <Link
              to="/shop"
              className="px-3.5 py-2 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE] text-[#292D29] font-bold hover:border-[#254735] transition-colors"
            >
              Browse All Products &amp; COAs
            </Link>
          </div>
        </section>

        {/* Section 5: Usage & Storage Protocols */}
        <section id="how-to-use" className="mb-16 scroll-mt-24">
          <span className="text-xs font-bold tracking-[0.2em] uppercase text-[#254735]">
            Chapter 05 • Label Directions &amp; Storage
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#292D29] mt-1 mb-6">
            How to Use &amp; Store Titan Shilajit
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="p-6 rounded-xl bg-white border border-[#E8E6DE] shadow-2xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-[#E8E6DE] mb-4">
                  <h3 className="font-serif font-normal text-xl text-[#292D29]">Pure Resin Routine</h3>
                  <span className="text-[11px] font-bold text-[#254735] bg-[#A8B59A]/25 px-2.5 py-0.5 rounded-md">
                    TRADITIONAL
                  </span>
                </div>
                <div className="space-y-3.5 text-xs sm:text-sm text-[#747970]">
                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-md bg-[#254735] text-[#F7F5EF] flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">1</span>
                    <div><strong className="text-[#292D29]">Measure:</strong> Scoop a pea-sized portion (250mg–500mg) using the included spoon.</div>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-md bg-[#254735] text-[#F7F5EF] flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">2</span>
                    <div><strong className="text-[#292D29]">Dissolve:</strong> Stir into lukewarm water, warm milk, or herbal tea until dissolved. Avoid boiling liquids.</div>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-md bg-[#254735] text-[#F7F5EF] flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">3</span>
                    <div><strong className="text-[#292D29]">Storage:</strong> Keep the amber glass jar tightly closed in a cool, dry place away from direct sunlight. Resin naturally softens in warm weather and firms up in cool temperatures.</div>
                  </div>
                </div>
              </div>
              <div className="mt-6 pt-4 border-t border-[#E8E6DE]">
                <Link
                  to="/product/titan-shilajit-resin"
                  className="text-xs font-bold uppercase tracking-widest text-[#254735] hover:underline flex items-center gap-1"
                >
                  <span>View Pure Resin 10g</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="p-6 rounded-xl bg-white border border-[#E8E6DE] shadow-2xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-[#E8E6DE] mb-4">
                  <h3 className="font-serif font-normal text-xl text-[#292D29]">Honey Sticks Routine</h3>
                  <span className="text-[11px] font-bold text-[#B89A63] bg-[#B89A63]/15 px-2.5 py-0.5 rounded-md">
                    ON-THE-GO
                  </span>
                </div>
                <div className="space-y-3.5 text-xs sm:text-sm text-[#747970]">
                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-md bg-[#B89A63] text-[#292D29] flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">1</span>
                    <div><strong className="text-[#292D29]">Serving:</strong> Tear open 1 stick daily (containing 600mg purified Shilajit) and consume directly or stir into lukewarm water/tea.</div>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-md bg-[#B89A63] text-[#292D29] flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">2</span>
                    <div><strong className="text-[#292D29]">Timing:</strong> Take in the morning with breakfast or around 30 minutes before workouts, depending on personal preference.</div>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-md bg-[#B89A63] text-[#292D29] flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">3</span>
                    <div><strong className="text-[#292D29]">Storage &amp; Caution:</strong> Store in a cool, dry place. Not suitable for infants under 12 months (contains raw honey) or those allergic to honey/cocoa (Dark Chocolate variant).</div>
                  </div>
                </div>
              </div>
              <div className="mt-6 pt-4 border-t border-[#E8E6DE] flex flex-wrap gap-4">
                <Link
                  to="/product/titan-honey-sticks-classic"
                  className="text-xs font-bold uppercase tracking-widest text-[#254735] hover:underline flex items-center gap-1"
                >
                  <span>Classic</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  to="/product/titan-honey-sticks-dark-chocolate"
                  className="text-xs font-bold uppercase tracking-widest text-[#254735] hover:underline flex items-center gap-1"
                >
                  <span>Dark Chocolate</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  to="/product/titan-honey-sticks-strawberry"
                  className="text-xs font-bold uppercase tracking-widest text-[#254735] hover:underline flex items-center gap-1"
                >
                  <span>Strawberry</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Section 6: FAQs Accordion */}
        <section id="guide-faqs" className="mb-16 scroll-mt-24">
          <span className="text-xs font-bold tracking-[0.2em] uppercase text-[#254735]">
            Chapter 06 • Common Questions
          </span>
          <div className="flex flex-wrap items-end justify-between gap-3 mt-1 mb-6">
            <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#292D29]">
              Frequently Asked Questions
            </h2>
            <Link to="/faq" className="text-xs font-bold uppercase tracking-wider text-[#254735] hover:underline">
              View Full Help &amp; FAQ →
            </Link>
          </div>

          <div className="divide-y divide-[#E8E6DE] bg-white rounded-xl border border-[#E8E6DE] overflow-hidden shadow-2xs">
            {FAQS.map((faq, index) => {
              const isOpen = openFaqIndex === index;
              return (
                <div key={index} className="transition-colors">
                  <button
                    onClick={() => toggleFaq(index)}
                    aria-expanded={isOpen}
                    className="w-full p-5 text-left flex items-center justify-between gap-4 hover:bg-[#F7F5EF]/60 transition-colors focus:outline-none cursor-pointer"
                  >
                    <span className="font-serif font-normal text-base sm:text-lg text-[#292D29]">
                      {faq.question}
                    </span>
                    {isOpen ? (
                      <ChevronUp className="w-5 h-5 text-[#254735] shrink-0" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-[#747970] shrink-0" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="p-5 pt-2 text-xs sm:text-sm text-[#747970] font-sans leading-relaxed border-t border-dashed border-[#E8E6DE] bg-[#F7F5EF]/40">
                      <p>{faq.answer}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 7: Safety Advisory Notice */}
        <div className="p-6 rounded-xl bg-[#A8B59A]/20 border border-[#A8B59A]/40 flex items-start gap-4">
          <ShieldAlert className="w-6 h-6 text-[#254735] shrink-0 mt-0.5" />
          <div className="space-y-1.5 text-xs text-[#292D29]">
            <h3 className="font-bold text-[#254735] uppercase tracking-wider">
              Safety &amp; Responsible Use Notice
            </h3>
            <p className="text-[#747970] leading-relaxed">
              Titan Shilajit products are wellness supplements intended for healthy adults and are not intended to diagnose, treat, cure, or prevent any disease. Not recommended for pregnant or breastfeeding women, individuals under 18, infants under 12 months (honey sticks), or people with kidney conditions or elevated uric acid without consulting a qualified healthcare professional.
            </p>
            <p className="pt-1">
              <Link to="/disclaimer" className="font-bold text-[#254735] underline">
                Read Full Health &amp; Medical Disclaimer
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
