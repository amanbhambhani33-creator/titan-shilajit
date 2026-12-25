import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { SlidersHorizontal, ShieldCheck, Award } from 'lucide-react';
import { useStoreContent } from '../context/StoreContentContext';
import { ProductCard } from '../components/ProductCard';
import { QuickViewModal } from '../components/QuickViewModal';
import { Product } from '../types';
import { trackViewItemList } from '../utils/metaPixel';

export const ShopPage: React.FC = () => {
  const { products } = useStoreContent();
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryParam = searchParams.get('category') || 'all';

  const [activeCategory, setActiveCategory] = useState<string>(categoryParam);
  const [sortBy, setSortBy] = useState<'featured' | 'price-low' | 'price-high' | 'rating'>('featured');
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  const handleCategoryChange = (cat: string) => {
    setActiveCategory(cat);
    if (cat === 'all') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', cat);
    }
    setSearchParams(searchParams);
  };

  const filteredProducts = useMemo(() => {
    let list = activeCategory === 'all'
      ? [...products]
      : products.filter((p) => p.category === activeCategory);

    if (sortBy === 'price-low') {
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-high') {
      list.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'rating') {
      list.sort((a, b) => b.rating - a.rating);
    }

    return list;
  }, [products, activeCategory, sortBy]);

  const lastTrackedListRef = useRef<string>('');
  useEffect(() => {
    if (filteredProducts.length === 0) return;
    const key = `${activeCategory}:${filteredProducts.map((p) => p.id).join(',')}`;
    if (lastTrackedListRef.current === key) return;
    lastTrackedListRef.current = key;
    const listLabel =
      activeCategory === 'all' ? 'Shop Catalog' : `Shop — ${activeCategory}`;
    trackViewItemList(
      listLabel,
      filteredProducts.map((p) => ({
        id: p.id,
        slug: p.slug,
        name: p.name,
        price: p.price,
        category: p.category,
      }))
    );
  }, [activeCategory, filteredProducts]);

  return (
    <div id="shop-page" className="min-h-screen pt-8 sm:pt-12 pb-20 bg-[#F7F5EF] text-[#292D29]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Editorial Shop Header */}
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12 flex flex-col items-center gap-3">
          <div className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.2em] uppercase text-[#254735]">
            <Award className="w-4 h-4 text-[#B89A63]" />
            <span>AUTHENTIC HIMALAYAN APOTHECARY</span>
          </div>

          <h1 className="font-serif text-4xl sm:text-5xl font-normal text-[#292D29]">
            THE TITAN SHOP
          </h1>

          <p className="text-sm sm:text-base text-[#747970] font-sans leading-relaxed">
            Every batch of Titan Shilajit is hand-harvested from high Himalayan altitudes, traditionally sun-cured, and verified for maximum bioactive purity.
          </p>
        </div>

        {/* Filter and Sort Toolbar */}
        <div className="bg-white rounded-xl border border-[#E8E6DE] p-4 mb-8 flex flex-col md:flex-row items-center justify-between gap-4 shadow-2xs">
          {/* Category Tabs */}
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            {[
              { id: 'all', label: 'All Catalog' },
              { id: 'resin', label: 'Pure Resin' },
              { id: 'honey-sticks', label: 'Honey Sticks' },
              { id: 'bundles', label: 'Ritual Boxes' },
            ].map((cat) => (
              <button
                key={cat.id}
                onClick={() => handleCategoryChange(cat.id)}
                className={`px-4 py-2 rounded-lg text-xs font-bold tracking-wider uppercase transition-colors cursor-pointer whitespace-nowrap ${
                  activeCategory === cat.id
                    ? 'bg-[#254735] text-white shadow-2xs'
                    : 'bg-[#F7F5EF] text-[#292D29] border border-[#E8E6DE] hover:bg-[#254735] hover:text-white hover:border-[#254735]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Sort Dropdown */}
          <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end">
            <div className="flex items-center gap-1.5 text-xs text-[#747970] font-semibold uppercase">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#254735]" />
              <span>Sort:</span>
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-[#F7F5EF] border border-[#E8E6DE] rounded-lg px-3.5 py-2 text-xs font-medium text-[#292D29] focus:outline-none focus:border-[#254735]"
            >
              <option value="featured">Featured Curations</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="rating">Highest Rated</option>
            </select>
          </div>
        </div>

        {/* Product Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onQuickView={(p) => setQuickViewProduct(p)}
            />
          ))}
        </div>

        {/* Direct Help Desk Banner */}
        <div className="mt-16 p-8 rounded-xl bg-[#254735] text-[#F7F5EF] border border-[#254735] flex flex-col md:flex-row items-center justify-between gap-6 shadow-md">
          <div className="flex flex-col gap-2 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-2 text-[#B89A63] text-xs font-bold uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" />
              <span>DELHI DIRECT DISPATCH</span>
            </div>
            <h3 className="font-serif text-2xl sm:text-3xl font-normal text-[#F7F5EF]">
              Need help selecting your Titan product?
            </h3>
            <p className="text-xs sm:text-sm text-[#F7F5EF]/80 max-w-lg">
              Connect with our wellness team via our Help & FAQ desk for personalized product guidance, batch certificates, and express Indian delivery.
            </p>
          </div>

          <Link
            to="/faq"
            className="px-6 py-3.5 rounded-lg bg-[#B89A63] hover:bg-[#c8aa74] text-[#292D29] font-bold text-xs uppercase tracking-widest flex items-center gap-2 shadow-sm transition-colors shrink-0 cursor-pointer whitespace-nowrap"
          >
            <span>VISIT HELP & FAQ</span>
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
    </div>
  );
};
