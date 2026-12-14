import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useStoreContent } from '../context/StoreContentContext';
import { ProductCard } from './ProductCard';
import { QuickViewModal } from './QuickViewModal';
import { Product } from '../types';

export const ProductShowcaseSection: React.FC = () => {
  const { products } = useStoreContent();
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'resin' | 'honey-sticks' | 'bundles'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  const q = searchQuery.trim().toLowerCase();
  const filteredProducts = products.filter((p) => {
    const catMatch = selectedCategory === 'all' || p.category === selectedCategory;
    if (!catMatch) return false;
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      (p.shortDescription || '').toLowerCase().includes(q) ||
      (p.tagline || '').toLowerCase().includes(q) ||
      (p.category || '').toLowerCase().includes(q)
    );
  });

  return (
    <section id="collection-showcase-section" className="py-16 lg:py-24 bg-[#F7F5EF] text-[#292D29] relative border-b border-[#E8E6DE]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 sm:mb-10">
          <div className="flex flex-col">
            <span className="text-[#254735] font-bold text-xs tracking-[0.22em] uppercase block mb-2">
              Pure Himalayan Formulations
            </span>
            <h2 className="font-serif text-3xl sm:text-5xl text-[#292D29] tracking-tight">
              THE TITAN COLLECTION
            </h2>
            <p className="text-sm text-[#747970] font-sans max-w-lg mt-2 leading-relaxed">
              Explore our core Shilajit-based wellness range. Pure Grade-A resin and portable raw honey sticks.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* Declarative WebMCP Catalog Search Form */}
            <form
              onSubmit={(e) => e.preventDefault()}
              toolname="search_titan_catalog"
              tooldescription="Filter Titan Shilajit Resin and Honey Sticks products by keyword or flavor."
              className="flex items-center bg-[#FFFFFF] rounded-lg border border-[#E8E6DE] px-3 py-1.5"
            >
              <input
                type="search"
                name="query"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                toolparamdescription="Search keyword such as resin, classic, dark chocolate, or strawberry"
                placeholder="Search resin, honey sticks..."
                aria-label="Search Titan collection"
                className="bg-transparent text-xs text-[#292D29] placeholder:text-[#747970] focus:outline-none w-44 sm:w-48 py-1"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-[10px] font-bold uppercase text-[#254735] px-1.5 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </form>

            {/* Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 bg-[#FFFFFF] p-1.5 rounded-lg border border-[#E8E6DE]">
              {(
                [
                  { id: 'all', label: 'All Products' },
                  { id: 'resin', label: 'Pure Resin' },
                  { id: 'honey-sticks', label: 'Honey Sticks' },
                  { id: 'bundles', label: 'Bundles & Rituals' },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3.5 py-2 rounded-md text-[11px] font-bold tracking-[0.12em] uppercase transition-colors cursor-pointer whitespace-nowrap ${
                    selectedCategory === cat.id
                      ? 'bg-[#254735] text-[#FFFFFF]'
                      : 'text-[#747970] hover:text-[#254735] hover:bg-[#F7F5EF]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Product Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              isHomeScreen={true}
              onQuickView={(p) => setQuickViewProduct(p)}
            />
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="mt-12 text-center">
          <Link
            to="/shop"
            className="inline-flex items-center gap-2.5 px-8 py-3.5 rounded-md bg-[#254735] hover:bg-[#292D29] text-[#FFFFFF] text-xs font-bold tracking-[0.16em] uppercase transition-colors"
          >
            <span>View Complete Catalog</span>
            <ArrowRight className="w-4 h-4 text-[#B89A63]" />
          </Link>
        </div>
      </div>

      {/* Quick View Modal */}
      {quickViewProduct && (
        <QuickViewModal
          product={quickViewProduct}
          onClose={() => setQuickViewProduct(null)}
        />
      )}
    </section>
  );
};
