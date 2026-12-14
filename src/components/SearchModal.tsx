import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, X, ArrowRight, Delete, XCircle } from 'lucide-react';
import { useStoreContent } from '../context/StoreContentContext';
import { PRODUCTS as DEFAULT_PRODUCTS } from '../data/products';
import { FAQS } from '../data/content';
import { normalizeImageUrl, handleImageError, getProductFallbackImage } from '../utils/imageUrl';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({ isOpen, onClose }) => {
  const { products: storeProducts } = useStoreContent();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const activeProducts = storeProducts && storeProducts.length > 0 ? storeProducts : DEFAULT_PRODUCTS;

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleClear = () => {
    setQuery('');
    inputRef.current?.focus();
  };

  const handleBackspace = () => {
    setQuery((prev) => prev.slice(0, -1));
    inputRef.current?.focus();
  };

  const cleanQuery = query.trim().toLowerCase();

  const filteredProducts = cleanQuery === ''
    ? []
    : activeProducts.filter(
        (p) =>
          p.name.toLowerCase().includes(cleanQuery) ||
          p.shortDescription?.toLowerCase().includes(cleanQuery) ||
          p.category?.toLowerCase().includes(cleanQuery) ||
          p.tagline?.toLowerCase().includes(cleanQuery) ||
          p.fulvicAcidContent?.toLowerCase().includes(cleanQuery) ||
          (p.badgeTag && p.badgeTag.toLowerCase().includes(cleanQuery))
      );

  const filteredFaqs = cleanQuery === ''
    ? []
    : FAQS.filter(
        (f) =>
          f.question.toLowerCase().includes(cleanQuery) ||
          f.answer.toLowerCase().includes(cleanQuery)
      );

  return (
    <div
      id="search-modal-backdrop"
      className="fixed inset-0 z-50 bg-[#292D29]/60 backdrop-blur-sm flex items-start justify-center p-4 pt-16 sm:pt-20 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        id="search-modal-panel"
        className="w-full max-w-2xl bg-[#FFFFFF] rounded-xl shadow-2xl overflow-hidden border border-[#E8E6DE] p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar with Clear & Backspace */}
        <form
          onSubmit={(e) => e.preventDefault()}
          toolname="search_storefront_and_faqs"
          tooldescription="Search Titan Shilajit products, honey sticks, usage guides, and frequently asked questions."
          className="relative flex items-center border-b-2 border-[#254735] pb-3"
        >
          <Search className="w-5 h-5 sm:w-6 sm:h-6 text-[#254735] mr-2.5 sm:mr-3 shrink-0" />
          <input
            ref={inputRef}
            name="query"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            toolparamdescription="Keyword query for Shilajit products or FAQs"
            placeholder="Search pure resin, honey sticks, guides, dosage..."
            className="w-full bg-transparent font-serif text-lg sm:text-2xl text-[#292D29] placeholder:text-[#747970]/60 focus:outline-none pr-2"
          />

          {/* Action buttons: Backspace, Clear, Close */}
          <div className="flex items-center gap-1.5 shrink-0 ml-1 sm:ml-2">
            {query.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={handleBackspace}
                  title="Backspace (Delete last character)"
                  aria-label="Backspace delete last character"
                  className="px-2 sm:px-2.5 py-1.5 rounded-md bg-[#F7F5EF] hover:bg-[#254735] hover:text-white text-[#292D29] text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer border border-[#E8E6DE]"
                >
                  <Delete className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span className="text-[10px] uppercase font-sans tracking-wider hidden sm:inline">Backspace</span>
                </button>

                <button
                  type="button"
                  onClick={handleClear}
                  title="Clear search text"
                  aria-label="Clear all search text"
                  className="px-2 sm:px-2.5 py-1.5 rounded-md bg-[#254735] hover:bg-[#1d392a] text-white text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#B89A63]" />
                  <span className="text-[10px] uppercase font-sans tracking-wider">Clear</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close search modal"
              title="Close search modal"
              className="p-1.5 text-[#747970] hover:text-[#292D29] hover:bg-[#F7F5EF] rounded-md transition-colors cursor-pointer ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </form>

        {/* Popular searches suggestions */}
        {cleanQuery === '' && (
          <div className="py-6 flex flex-col gap-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#747970]">
              Quick Inquiries
            </span>
            <div className="flex flex-wrap gap-2">
              {['Pure Resin 50g', 'Honey Sticks Classic', 'Triphala Purification', '70%+ Fulvic Acid', 'Dark Chocolate', 'How to use', 'Heavy metal testing'].map((item) => (
                <button
                  key={item}
                  onClick={() => setQuery(item)}
                  className="px-3 py-1.5 rounded-md bg-[#F7F5EF] border border-[#E8E6DE] text-xs font-medium text-[#292D29] hover:bg-[#254735] hover:text-white hover:border-[#254735] transition-colors cursor-pointer"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Results */}
        {cleanQuery !== '' && (
          <div className="py-6 max-h-[60vh] overflow-y-auto divide-y divide-[#E8E6DE] flex flex-col gap-4 pr-1">
            {filteredProducts.length > 0 && (
              <div className="flex flex-col gap-2">
                <span className="text-xs uppercase font-bold tracking-widest text-[#254735]">
                  Products ({filteredProducts.length})
                </span>
                {filteredProducts.map((p) => {
                  const cover = normalizeImageUrl(p.homepageImages?.coverImage || p.image || p.images?.[0] || '');
                  return (
                    <Link
                      key={p.id}
                      to={`/product/${p.slug}`}
                      onClick={onClose}
                      className="flex items-center justify-between p-3 rounded-lg hover:bg-[#F7F5EF] transition-colors group border border-transparent hover:border-[#E8E6DE]"
                    >
                      <div className="flex items-center gap-3">
                        {cover ? (
                          <img
                            key={cover}
                            src={cover}
                            alt={p.name}
                            referrerPolicy="no-referrer"
                            onError={(e) => handleImageError(e, getProductFallbackImage(p.slug))}
                            className="w-12 h-12 rounded-md object-contain bg-[#F7F5EF] border border-[#E8E6DE]"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-md bg-[#254735] text-[#B89A63] flex items-center justify-center font-bold text-xs">
                            TITAN
                          </div>
                        )}
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-serif font-normal text-base text-[#292D29] group-hover:text-[#254735]">
                              {p.name}
                            </h4>
                            {p.badgeTag && p.badgeTag !== 'none' && (
                              <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-sm bg-[#254735] text-white">
                                {p.badgeTag.replace(/_/g, ' ')}
                              </span>
                            )}
                          </div>
                          <span className="text-xs text-[#747970] tabular-nums">₹{p.price.toLocaleString('en-IN')} • {p.size}</span>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#B89A63] opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                    </Link>
                  );
                })}
              </div>
            )}

            {filteredFaqs.length > 0 && (
              <div className="pt-4 flex flex-col gap-2">
                <span className="text-xs uppercase font-bold tracking-widest text-[#254735]">
                  Educational Answers &amp; FAQs
                </span>
                {filteredFaqs.map((faq, i) => (
                  <div key={i} className="p-3.5 bg-[#F7F5EF] border border-[#E8E6DE] rounded-lg">
                    <h5 className="font-serif font-normal text-sm sm:text-base text-[#292D29]">
                      {faq.question}
                    </h5>
                    <p className="text-xs text-[#747970] mt-1 leading-relaxed">
                      {faq.answer}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {filteredProducts.length === 0 && filteredFaqs.length === 0 && (
              <div className="py-8 text-center text-sm text-[#747970] space-y-2">
                <p className="font-medium text-[#292D29]">No matching results found for "{query}".</p>
                <p className="text-xs">
                  Try using the <button type="button" onClick={handleClear} className="text-[#254735] font-bold underline cursor-pointer">Clear</button> button to browse our complete catalog or visit our Help &amp; FAQ desk.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
