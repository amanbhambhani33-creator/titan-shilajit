import { Product } from '../types';
import { PRODUCTS as DEFAULT_PRODUCTS } from '../data/products';

let registered = false;

export function registerWebMcpTools(getProducts: () => Product[]): void {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return;
  const ctx = navigator.modelContext;
  if (!ctx || typeof ctx.registerTool !== 'function' || registered) return;

  registered = true;

  const tools = [
    {
      name: 'search_products',
      description:
        'Search Titan Shilajit catalog products by name, category (resin, honey-sticks), or wellness benefit.',
      inputSchema: {
        type: 'object' as const,
        properties: {
          query: { type: 'string', description: 'Search keyword e.g. resin, honey, dark chocolate, stamina' },
          category: { type: 'string', description: 'Optional category: resin, honey-sticks, or all' },
        },
      },
      execute: async (args: Record<string, any>) => {
        const list = getProducts();
        const items = list && list.length > 0 ? list : DEFAULT_PRODUCTS;
        const q = String(args?.query || '').trim().toLowerCase();
        const cat = String(args?.category || '').trim().toLowerCase();
        return items
          .filter((p) => {
            if (cat && cat !== 'all' && p.category !== cat) return false;
            if (!q) return true;
            return (
              p.name.toLowerCase().includes(q) ||
              (p.shortDescription || '').toLowerCase().includes(q) ||
              (p.tagline || '').toLowerCase().includes(q)
            );
          })
          .map((p) => ({
            id: p.id,
            slug: p.slug,
            name: p.name,
            priceInr: p.price,
            mrpInr: p.mrp,
            url: `https://srtwellbeing.com/product/${p.slug}`,
          }));
      },
    },
    {
      name: 'get_product_details',
      description: 'Get pack pricing, Fulvic Acid content, and usage details for a Titan Shilajit product slug.',
      inputSchema: {
        type: 'object' as const,
        properties: {
          slug: { type: 'string', description: 'Product slug e.g. titan-shilajit-resin' },
        },
        required: ['slug'],
      },
      execute: async (args: Record<string, any>) => {
        const list = getProducts();
        const items = list && list.length > 0 ? list : DEFAULT_PRODUCTS;
        const found = items.find((p) => p.slug === String(args?.slug || '').trim());
        return found || { error: 'Product not found' };
      },
    },
    {
      name: 'check_delivery_pincode',
      description: 'Check free Delhivery Express Pan-India delivery availability for a 6-digit PIN code.',
      inputSchema: {
        type: 'object' as const,
        properties: {
          pincode: { type: 'string', description: '6-digit Indian PIN code e.g. 110006' },
        },
        required: ['pincode'],
      },
      execute: async (args: Record<string, any>) => {
        const pin = String(args?.pincode || '').trim();
        if (!/^[1-9][0-9]{5}$/.test(pin)) {
          return { serviceable: false, error: 'Please provide a valid 6-digit Indian PIN code.' };
        }
        return {
          pincode: pin,
          serviceable: true,
          carrier: 'Delhivery Express',
          shippingFeeInr: 0,
          codAvailable: true,
          prepaidDiscountInr: 50,
        };
      },
    },
  ];

  for (const tool of tools) {
    try {
      ctx.registerTool(tool);
    } catch {
      // Ignore if browser rejects duplicate or experimental registration
    }
  }
}
