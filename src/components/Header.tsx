import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShoppingBag, Search, Menu, X, ShieldCheck } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useStoreContent } from '../context/StoreContentContext';
import { AnnouncementBar } from './AnnouncementBar';
import { handleImageError } from '../utils/imageUrl';

interface HeaderProps {
  onOpenSearch: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenSearch }) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { totalItems, openCart } = useCart();
  const { content } = useStoreContent();
  const logoConfig = content.logo;
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 30);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const handleNavClick = (path: string) => {
    if (path === '/') {
      try {
        sessionStorage.setItem('titan_browse_home_direct', '1');
      } catch {}
    }
    if (path === '/' || location.pathname === path) {
      window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    }
  };

  const saleConfig = content.newYearSale;
  const showSaleNav = Boolean(saleConfig?.enabled && !saleConfig?.isHidden);

  const navLinks: Array<{ name: string; path: string; highlight?: boolean; isSale?: boolean }> = [
    { name: 'Home', path: '/' },
    ...(showSaleNav
      ? [{ name: saleConfig?.navLabel || 'New Year Sale', path: '/new-year-sale', isSale: true }]
      : []),
    { name: 'Shop', path: '/shop' },
    { name: 'Why Titan', path: '/why-titan' },
    { name: 'Guide', path: '/shilajit-guide' },
    { name: 'Wellness Quiz', path: '/wellness-assessment', highlight: true },
    { name: 'About', path: '/about' },
    { name: 'Contact', path: '/contact' },
    { name: 'FAQ', path: '/faq' },
  ];

  return (
    <>
      <header
        id="main-header"
        className={`sticky top-0 left-0 right-0 z-50 transition-all duration-300 ${
          isScrolled
            ? 'bg-[#FFFFFF]/95 backdrop-blur-md shadow-xs border-b border-[#E8E6DE] text-[#292D29]'
            : 'bg-[#FFFFFF] border-b border-[#E8E6DE] text-[#292D29]'
        }`}
      >
        {/* Single Clean Announcement Strip */}
        <AnnouncementBar />

        <div className="h-16 sm:h-[72px] max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-4">
          {/* Brand Logo */}
          <Link
            to="/"
            state={{ skipSaleRedirect: true }}
            id="brand-logo-link"
            onClick={() => handleNavClick('/')}
            className="flex items-center gap-2.5 group focus:outline-none min-h-[44px] cursor-pointer shrink-0"
          >
            {logoConfig?.useCustomImage && logoConfig?.imageUrl ? (
              <div className="flex items-center gap-2.5">
                <img
                  src={logoConfig.imageUrl}
                  alt={logoConfig.titlePrefix ? `${logoConfig.titlePrefix}${logoConfig.titleSuffix || ''}` : 'Titan Shilajit'}
                  referrerPolicy="no-referrer"
                  style={{ height: `${Math.min(logoConfig.heightPx || 42, 44)}px` }}
                  className="w-auto max-w-[200px] sm:max-w-[240px] object-contain rounded-full border border-[#E8E6DE] transition-transform group-hover:scale-105"
                  onError={(e) => handleImageError(e, '/assets/titan_official_logo.jpg')}
                />
                <div className="flex flex-col">
                  <span className="font-serif text-lg sm:text-xl tracking-tight leading-none">
                    <span className="text-[#292D29] group-hover:text-[#254735] transition-colors">
                      {logoConfig?.titlePrefix || 'TITAN '}
                    </span>
                    <span className="text-[#B89A63]">
                      {logoConfig?.titleSuffix || 'SHILAJIT'}
                    </span>
                  </span>
                  <span className="text-[9px] uppercase tracking-[0.22em] text-[#747970] font-semibold mt-0.5 block">
                    {logoConfig?.tagline || 'Himalayan Apothecary'}
                  </span>
                </div>
              </div>
            ) : (
              <>
                {logoConfig?.showSymbol && (
                  <div className="w-8 h-8 sm:w-9 sm:h-9 bg-[#254735] border border-[#B89A63]/40 flex items-center justify-center rounded-md transition-transform group-hover:scale-105 shrink-0">
                    <span className="text-[#F7F5EF] font-serif text-lg sm:text-xl">
                      {logoConfig?.symbolText || 'T'}
                    </span>
                  </div>
                )}
                <div className="flex flex-col">
                  <span className="font-serif text-lg sm:text-xl tracking-tight leading-none">
                    <span className="text-[#292D29] group-hover:text-[#254735] transition-colors">
                      {logoConfig?.titlePrefix || 'TITAN '}
                    </span>
                    <span className="text-[#B89A63]">
                      {logoConfig?.titleSuffix || 'SHILAJIT'}
                    </span>
                  </span>
                  <span className="text-[9px] uppercase tracking-[0.22em] text-[#747970] font-semibold mt-0.5 block">
                    {logoConfig?.tagline || 'Himalayan Apothecary'}
                  </span>
                </div>
              </>
            )}
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-4 xl:gap-6 text-[11px] font-semibold tracking-[0.12em] uppercase">
            {navLinks.map((link) => {
              const isActive = location.pathname === link.path;
              return (
                <Link
                  key={link.name}
                  to={link.path}
                  state={link.path === '/' ? { skipSaleRedirect: true } : undefined}
                  onClick={() => handleNavClick(link.path)}
                  className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 ${
                    isActive
                      ? link.isSale
                        ? 'text-[#9B1C2E] border-b-2 border-[#9B1C2E]'
                        : 'text-[#254735] border-b-2 border-[#254735]'
                      : link.isSale
                      ? 'text-[#9B1C2E] hover:text-[#183D27] font-bold'
                      : link.highlight
                      ? 'text-[#254735] hover:text-[#B89A63] flex items-center gap-1'
                      : 'text-[#292D29]/80 hover:text-[#254735]'
                  }`}
                >
                  {link.highlight && <ShieldCheck className="w-3.5 h-3.5 text-[#B89A63] shrink-0" />}
                  <span>{link.name}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Action Icons */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <button
              id="header-search-btn"
              onClick={onOpenSearch}
              aria-label="Search products and guides"
              className="text-[#292D29]/80 hover:text-[#254735] transition-colors p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full hover:bg-[#F7F5EF] cursor-pointer"
            >
              <Search className="w-5 h-5" strokeWidth={1.75} />
            </button>

            <button
              id="header-cart-btn"
              onClick={openCart}
              aria-label={`Shopping Cart with ${totalItems} items`}
              className="text-[#292D29]/80 hover:text-[#254735] relative transition-colors p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full hover:bg-[#F7F5EF] cursor-pointer"
            >
              <ShoppingBag className="w-5 h-5" strokeWidth={1.75} />
              {totalItems > 0 && (
                <span className="absolute top-1 right-1 bg-[#254735] text-[#FFFFFF] text-[9px] font-bold rounded-full w-4 h-4 flex items-center justify-center tabular-nums">
                  {totalItems}
                </span>
              )}
            </button>

            <Link
              to="/shop"
              className="hidden sm:inline-flex bg-[#254735] text-[#FFFFFF] px-4 py-2.5 text-[11px] font-bold tracking-[0.14em] uppercase rounded-md hover:bg-[#292D29] transition-colors items-center gap-1.5 min-h-[38px] whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#B89A63]" />
              <span>Shop Now</span>
            </Link>

            <button
              id="header-mobile-menu-btn"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle navigation menu"
              className="lg:hidden p-2 min-w-[44px] min-h-[44px] flex items-center justify-center text-[#292D29] hover:bg-[#F7F5EF] rounded-md cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </header>

      {/* Bright Warm Ivory Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          id="mobile-nav-drawer"
          className="fixed inset-0 z-50 bg-[#F7F5EF] text-[#292D29] lg:hidden flex flex-col justify-between p-6 pt-20 overflow-y-auto no-scrollbar animate-in fade-in duration-200"
        >
          <button
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close menu"
            className="absolute top-4 right-4 p-2.5 text-[#292D29] rounded-full bg-[#FFFFFF] border border-[#E8E6DE] min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>

          <div className="flex flex-col gap-4 mt-2">
            <span className="text-[11px] uppercase tracking-[0.22em] text-[#254735] font-bold">
              Explore Titan Shilajit
            </span>
            <nav className="flex flex-col">
              {navLinks.map((link) => (
                <Link
                  key={link.name}
                  to={link.path}
                  state={link.path === '/' ? { skipSaleRedirect: true } : undefined}
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleNavClick(link.path);
                  }}
                  className={`text-xl font-serif tracking-wide py-3.5 border-b border-[#E8E6DE] flex items-center justify-between min-h-[48px] cursor-pointer ${
                    location.pathname === link.path
                      ? 'text-[#254735]'
                      : link.isSale
                      ? 'text-[#9B1C2E] font-medium'
                      : 'text-[#292D29]'
                  }`}
                >
                  <span>{link.name}</span>
                  {link.highlight && (
                    <span className="text-[10px] uppercase font-sans tracking-wider font-semibold px-2.5 py-0.5 rounded bg-[#A8B59A]/25 text-[#254735]">
                      Free Guide
                    </span>
                  )}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex flex-col gap-3 pt-6 mt-6 border-t border-[#E8E6DE]">
            <Link
              to="/shop"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full py-3.5 rounded-md bg-[#254735] text-[#FFFFFF] font-sans text-xs font-bold tracking-[0.16em] uppercase flex items-center justify-center gap-2 min-h-[44px]"
            >
              <ShoppingBag className="w-4 h-4 text-[#B89A63]" />
              <span>Shop the Catalog</span>
            </Link>

            <div className="text-center text-xs text-[#747970] pt-1 font-sans">
              Delhi, India • 100% Pure Himalayan Shilajit
            </div>
          </div>
        </div>
      )}
    </>
  );
};
