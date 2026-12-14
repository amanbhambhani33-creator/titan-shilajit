import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShoppingBag } from 'lucide-react';

export const NotFoundPage: React.FC = () => {
  return (
    <div id="not-found-page" className="min-h-[70vh] flex items-center justify-center px-4 py-20 bg-[#F7F5EF] text-[#292D29]">
      <div className="max-w-lg w-full bg-white rounded-xl border border-[#E8E6DE] p-8 sm:p-10 text-center space-y-5 shadow-2xs">
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#B89A63] block">
          HTTP 404 • Page Not Found
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[#254735]">
          404 — Page Not Found
        </h1>
        <p className="text-sm text-[#747970] leading-relaxed">
          The page you are looking for could not be found or may have moved. Explore our pure Himalayan Shilajit catalog or reach our support team directly.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            to="/"
            className="px-5 py-3 rounded-md bg-[#254735] hover:bg-[#292D29] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
          <Link
            to="/shop"
            className="px-5 py-3 rounded-md bg-[#F7F5EF] hover:bg-[#A8B59A]/20 text-[#254735] border border-[#E8E6DE] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 transition-colors"
          >
            <ShoppingBag className="w-4 h-4 text-[#B89A63]" />
            <span>Shop Catalog</span>
          </Link>
        </div>
        <div className="pt-4 border-t border-[#E8E6DE] flex flex-wrap justify-center gap-4 text-xs text-[#747970]">
          <Link to="/about" className="hover:text-[#254735] underline">About Us</Link>
          <Link to="/contact" className="hover:text-[#254735] underline">Contact Us</Link>
          <Link to="/terms-and-conditions" className="hover:text-[#254735] underline">Terms &amp; Conditions</Link>
        </div>
      </div>
    </div>
  );
};

export default NotFoundPage;
