import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Instagram, Facebook, MessageCircle, MapPin, Phone, Mail, ShieldCheck, RotateCcw } from 'lucide-react';
import { BRAND_CONTACT, getStoredBrandContact } from '../data/content';
import { useStoreContent } from '../context/StoreContentContext';
import { ReturnProductModal } from './ReturnProductModal';
import { AmazonFlipkartBadge } from './AmazonFlipkartBadge';
import { PaymentDeliveryTrustBar } from './PaymentDeliveryTrustBar';
import { handleImageError } from '../utils/imageUrl';

export const Footer: React.FC = () => {
  const { content } = useStoreContent();
  const footerConfig = content.footer;
  const contact = content.contact || getStoredBrandContact();
  const [returnModalOpen, setReturnModalOpen] = useState(false);

  const activeWhatsAppRaw = contact.whatsappNumber || contact.phoneRaw || BRAND_CONTACT.phoneRaw;
  const whatsAppDirectUrl =
    contact.ctaWhatsappLink ||
    `https://wa.me/${activeWhatsAppRaw}?text=${encodeURIComponent(
      contact.whatsappDefaultMessage || 'Hello Titan Shilajit Team, I would like to inquire about authentic Himalayan Shilajit.'
    )}`;

  return (
    <>
      <footer id="main-footer" className="bg-[#254735] text-[#F7F5EF] border-t border-[#B89A63]/30 pt-14 pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          {/* Authorized Pan-India Platforms Banner */}
          <div className="mb-12 p-5 rounded-xl bg-[#FFFFFF]/10 border border-[#FFFFFF]/15 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-full bg-[#FFFFFF]/15 text-[#B89A63] flex items-center justify-center shrink-0 border border-[#B89A63]/40">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#B89A63]">
                  Authorized Pan-India Platforms
                </span>
                <h4 className="font-serif text-lg text-[#FFFFFF] mt-0.5">
                  We are on Amazon and Flipkart as well
                </h4>
                <p className="text-xs text-[#F7F5EF]/80">
                  Order directly here with Free Delivery &amp; live Delhivery tracking, or find Titan Shilajit on leading marketplaces.
                </p>
              </div>
            </div>
            <AmazonFlipkartBadge variant="compact" className="bg-[#FFFFFF] text-[#292D29]" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-[#FFFFFF]/15">
            {/* Brand Col */}
            <div className="lg:col-span-2 flex flex-col gap-5">
              <Link to="/" className="flex items-center gap-2.5">
                {content.logo?.useCustomImage && content.logo?.imageUrl ? (
                  <div className="flex items-center gap-2.5">
                    <img
                      src={content.logo.imageUrl}
                      alt={content.logo.titlePrefix ? `${content.logo.titlePrefix}${content.logo.titleSuffix || ''}` : 'Titan Shilajit'}
                      referrerPolicy="no-referrer"
                      style={{ height: `${Math.min(content.logo.heightPx || 44, 40)}px` }}
                      className="w-auto object-contain rounded-full border border-[#B89A63]/50"
                      onError={(e) => handleImageError(e, '/assets/titan_official_logo.jpg')}
                    />
                    <div className="flex flex-col">
                      <span className="font-serif tracking-tight text-xl text-[#FFFFFF] uppercase">
                        {(content.logo?.titlePrefix || 'Titan ') + (content.logo?.titleSuffix || 'Shilajit')}
                      </span>
                      <span className="text-[9px] tracking-[0.25em] uppercase text-[#B89A63] font-semibold font-sans">
                        {content.logo?.tagline || 'Pure Power of the Himalayas'}
                      </span>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="w-8 h-8 rounded-md bg-[#FFFFFF]/15 text-[#B89A63] border border-[#B89A63]/40 flex items-center justify-center font-serif text-lg">
                      {content.logo?.symbolText || 'T'}
                    </div>
                    <div className="flex flex-col">
                      <span className="font-serif tracking-tight text-xl text-[#FFFFFF] uppercase">
                        {(content.logo?.titlePrefix || 'Titan ') + (content.logo?.titleSuffix || 'Shilajit')}
                      </span>
                      <span className="text-[9px] tracking-[0.25em] uppercase text-[#B89A63] font-semibold font-sans">
                        {content.logo?.tagline || 'Pure Power of the Himalayas'}
                      </span>
                    </div>
                  </>
                )}
              </Link>

              <p className="text-xs sm:text-sm text-[#F7F5EF]/80 font-sans leading-relaxed max-w-sm">
                {footerConfig.tagline ||
                  'Titan Shilajit brings the ancient strength of pure Himalayan Shilajit into the rhythm of modern life. Naturally rich, traditionally purified, and lab-tested for uncompromising daily vitality.'}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href={contact.instagramUrl || BRAND_CONTACT.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Follow SRT Wellbeing & Titan Shilajit on Instagram"
                  title="Follow us on Instagram"
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full border border-[#B89A63]/60 text-[#B89A63] hover:border-[#FFFFFF] hover:text-[#FFFFFF] hover:bg-[#FFFFFF]/10 transition-colors text-xs font-semibold"
                >
                  <Instagram className="w-4 h-4" />
                  <span>{contact.instagram || BRAND_CONTACT.instagram}</span>
                </a>
                {contact.facebookUrl && (
                  <a
                    href={contact.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Follow Titan Shilajit on Facebook"
                    title="Follow us on Facebook"
                    className="w-9 h-9 rounded-full border border-[#FFFFFF]/25 flex items-center justify-center text-[#B89A63] hover:border-[#B89A63] hover:bg-[#FFFFFF]/10 transition-colors"
                  >
                    <Facebook className="w-4 h-4" />
                  </a>
                )}
                <a
                  href={whatsAppDirectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Chat with Titan Shilajit on WhatsApp"
                  title="Direct WhatsApp Concierge"
                  className="w-9 h-9 rounded-full border border-[#FFFFFF]/25 flex items-center justify-center text-[#A8B59A] hover:border-[#A8B59A] hover:bg-[#FFFFFF]/10 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                </a>
              </div>

              <div className="flex flex-col gap-2 pt-1 text-xs text-[#F7F5EF]/80">
                <div className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#B89A63] shrink-0 mt-0.5" />
                  <span>{contact.address || contact.location || BRAND_CONTACT.address}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-[#B89A63] shrink-0" />
                  <span>Customer Care: {contact.phoneDisplay || contact.phone || BRAND_CONTACT.phoneDisplay}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-[#B89A63] shrink-0" />
                  <span>{contact.email || BRAND_CONTACT.email}</span>
                </div>
              </div>
            </div>

            {/* Col 1: Shop */}
            <div className="flex flex-col gap-4">
              <span className="footer-heading text-[#B89A63]">
                Shop
              </span>
              <ul className="flex flex-col gap-2.5 text-xs text-[#F7F5EF]/85">
                <li>
                  <Link to="/product/titan-shilajit-resin" className="hover:text-[#B89A63] transition-colors">
                    Shilajit Pure Resin (10g)
                  </Link>
                </li>
                <li>
                  <Link to="/product/titan-honey-sticks-classic" className="hover:text-[#B89A63] transition-colors">
                    Classic Raw Honey Sticks
                  </Link>
                </li>
                <li>
                  <Link to="/product/titan-honey-sticks-dark-chocolate" className="hover:text-[#B89A63] transition-colors">
                    Dark Chocolate Honey Sticks
                  </Link>
                </li>
                <li>
                  <Link to="/product/titan-honey-sticks-strawberry" className="hover:text-[#B89A63] transition-colors">
                    Wild Strawberry Honey Sticks
                  </Link>
                </li>
                <li>
                  <Link to="/shop" className="hover:text-[#B89A63] transition-colors">
                    All Packs &amp; Value Combos
                  </Link>
                </li>
                <li>
                  <Link to="/shop" className="hover:text-[#B89A63] transition-colors">
                    View Full Catalog
                  </Link>
                </li>
              </ul>
            </div>

            {/* Col 2: Discover */}
            <div className="flex flex-col gap-4">
              <span className="footer-heading text-[#B89A63]">
                Discover
              </span>
              <ul className="flex flex-col gap-2.5 text-xs text-[#F7F5EF]/85">
                {content.newYearSale?.enabled && !content.newYearSale?.isHidden && (
                  <li>
                    <Link to="/new-year-sale" className="text-[#D4B66A] font-semibold hover:underline transition-colors">
                      {content.newYearSale.navLabel || 'New Year Sale'}
                    </Link>
                  </li>
                )}
                <li>
                  <Link to="/why-titan" className="hover:text-[#B89A63] transition-colors">
                    Why Titan
                  </Link>
                </li>
                <li>
                  <Link to="/shilajit-guide" className="hover:text-[#B89A63] transition-colors">
                    Shilajit Education Guide
                  </Link>
                </li>
                <li>
                  <Link to="/mens-wellness" className="hover:text-[#B89A63] transition-colors">
                    Men&apos;s Wellness Library
                  </Link>
                </li>
                <li>
                  <Link to="/shilajit-scientific-research" className="hover:text-[#B89A63] transition-colors">
                    Scientific Research &amp; COAs
                  </Link>
                </li>
                <li>
                  <Link to="/wellness-assessment" className="text-[#B89A63] hover:underline transition-colors flex items-center gap-1 font-medium">
                    <span>Wellness Assessment</span>
                  </Link>
                </li>
                <li>
                  <Link to="/about" className="hover:text-[#B89A63] transition-colors">
                    About Our Brand
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="hover:text-[#B89A63] transition-colors">
                    Contact Us
                  </Link>
                </li>
                <li>
                  <Link to="/faq" className="hover:text-[#B89A63] transition-colors">
                    Frequently Asked Questions (FAQ)
                  </Link>
                </li>
              </ul>
            </div>

            {/* Col 3: Support & Legal */}
            <div className="flex flex-col gap-4">
              <span className="footer-heading text-[#B89A63]">
                Policies
              </span>
              <ul className="flex flex-col gap-2.5 text-xs text-[#F7F5EF]/85">
                <li>
                  <Link to="/faq" className="hover:text-[#B89A63] transition-colors">
                    Help Desk &amp; FAQ
                  </Link>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setReturnModalOpen(true)}
                    className="hover:text-[#FFFFFF] transition-colors flex items-center gap-1.5 text-[#B89A63] font-medium cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-[#B89A63]" />
                    <span>Want to Return Product?</span>
                  </button>
                </li>
                <li>
                  <Link to="/shipping-policy" className="hover:text-[#B89A63] transition-colors">
                    Shipping Policy
                  </Link>
                </li>
                <li>
                  <Link to="/refund-policy" className="hover:text-[#B89A63] transition-colors">
                    Returns &amp; Cancellations
                  </Link>
                </li>
                <li>
                  <Link to="/privacy-policy" className="hover:text-[#B89A63] transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link to="/terms-and-conditions" className="hover:text-[#B89A63] transition-colors">
                    Terms &amp; Conditions
                  </Link>
                </li>
                <li>
                  <Link to="/disclaimer" className="hover:text-[#B89A63] transition-colors">
                    Health Disclaimer
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          {/* Official Payment & Delivery Partners + Accepted Payment Sources */}
          <PaymentDeliveryTrustBar />

          {/* Health Disclaimer Strip */}
          <div className="pt-7 pb-5 text-xs text-[#F7F5EF]/75 leading-relaxed border-b border-[#FFFFFF]/15">
            <div className="flex items-start gap-2.5 max-w-4xl">
              <ShieldCheck className="w-4 h-4 text-[#B89A63] shrink-0 mt-0.5" />
              <p>
                <strong>Health Disclaimer:</strong> Titan Shilajit products are dietary wellness supplements crafted from purified Himalayan botanical exudates and wild forest honey. Statements on this website have not been evaluated by regulatory drug authorities. These products are not intended to diagnose, treat, cure, or prevent any medical condition or disease. Consult a qualified physician prior to use if you have an underlying medical condition, take prescription medication, or are pregnant or nursing. Individual results may vary.
              </p>
            </div>
          </div>

          {/* Copyright & Attribution */}
          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-[#F7F5EF]/75 gap-4">
            <p>© {new Date().getFullYear()} Titan Shilajit. All rights reserved. Crafted in Delhi, India.</p>

            <div className="flex items-center gap-2">
              <a
                href="https://wa.me/919667173693?text=Hello%20Supreme%20Ads,%20I%20am%20interested%20in%20Digital%20Marketing%20Services."
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Digital Marketing Service Enquiry on WhatsApp by Supreme Ads"
                className="text-[#B89A63] hover:text-[#FFFFFF] transition-colors font-medium tracking-wide flex items-center gap-1.5 underline decoration-[#B89A63]/40 hover:decoration-[#FFFFFF]"
              >
                <span>Designed by Supreme Ads</span>
                <span className="text-[10px] uppercase font-sans tracking-wider bg-[#FFFFFF]/10 px-1.5 py-0.5 rounded text-[#F7F5EF] border border-[#B89A63]/40">
                  Marketing Enquiry
                </span>
              </a>
            </div>

            <p className="flex items-center gap-2 text-[#F7F5EF]/70">
              <span>Pure Himalayan Origin</span>
              <span>•</span>
              <span>Lab Verified Purity</span>
              <span>•</span>
              <span>Delhivery Express Pan-India</span>
            </p>
          </div>
        </div>
      </footer>

      <ReturnProductModal
        isOpen={returnModalOpen}
        onClose={() => setReturnModalOpen(false)}
      />
    </>
  );
};
