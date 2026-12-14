import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { MessageCircle, ArrowUp } from 'lucide-react';
import { getGeneralConciergeWhatsAppUrl } from '../utils/whatsapp';
import { useStoreContent } from '../context/StoreContentContext';
import { getStoredBrandContact } from '../data/content';

export const FloatingWhatsApp: React.FC = () => {
  const [showScrollTop, setShowScrollTop] = useState(false);
  const location = useLocation();
  const { content } = useStoreContent();
  const contact = content.contact || getStoredBrandContact();

  const activeWhatsAppUrl = contact.ctaWhatsappLink || getGeneralConciergeWhatsAppUrl(contact.whatsappNumber || contact.phoneRaw);

  // Only allow floating WhatsApp on the Help & FAQ page and Return / Refund Policy page
  const isHelpOrReturnPage =
    location.pathname === '/faq' ||
    location.pathname === '/faqs' ||
    location.pathname === '/refund-policy';

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 400) {
        setShowScrollTop(true);
      } else {
        setShowScrollTop(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end gap-2.5 sm:gap-3 pointer-events-auto">
      {/* Back to Top */}
      {showScrollTop && (
        <button
          onClick={scrollToTop}
          aria-label="Scroll back to top"
          className="w-10 h-10 rounded-full bg-white text-[#254735] border border-[#E8E6DE] shadow-md flex items-center justify-center hover:bg-[#254735] hover:text-white transition-all cursor-pointer"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      )}

      {/* Sleek WhatsApp Support Button - Only visible on Help page & Return page */}
      {isHelpOrReturnPage && (
        <a
          id="floating-whatsapp-trigger"
          href={activeWhatsAppUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat directly on WhatsApp with Titan Shilajit helpdesk"
          className="w-12 h-12 sm:w-14 sm:h-14 bg-[#254735] rounded-full flex items-center justify-center text-white shadow-xl border-2 border-[#B89A63] hover:scale-105 hover:bg-[#1d392a] transition-all group relative cursor-pointer"
        >
          <MessageCircle className="w-5 h-5 sm:w-6 sm:h-6 text-[#F7F5EF] group-hover:text-[#25D366] transition-colors" />

          {/* Tooltip */}
          <span className="hidden sm:block absolute right-16 px-3 py-1.5 rounded-md bg-[#254735] text-[#F7F5EF] text-[10px] font-bold tracking-widest uppercase border border-[#B89A63]/40 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
            Help & Support
          </span>
        </a>
      )}
    </div>
  );
};
