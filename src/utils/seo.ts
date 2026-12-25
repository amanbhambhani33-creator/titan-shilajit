import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Product } from '../types';
import { normalizeImageUrl } from './imageUrl';
import { FAQS } from '../data/content';
import { EDITORIAL_ARTICLE_BY_PATH } from '../data/editorialArticles';

export const SITE_ORIGIN = 'https://srtwellbeing.com';
const ORG_ID = `${SITE_ORIGIN}/#organization`;
const WEBSITE_ID = `${SITE_ORIGIN}/#website`;
const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/uploads/products/titan-shilajit-resin/banner.jpg`;

export interface RouteMeta {
  title: string;
  description: string;
  canonicalPath: string;
  robots: string;
  ogType: 'website' | 'product' | 'article';
  ogImage: string;
  jsonLd: Record<string, unknown>;
}

function toAbsoluteUrl(rawUrl?: string): string {
  if (!rawUrl) return DEFAULT_OG_IMAGE;
  const cleaned = normalizeImageUrl(rawUrl);
  if (/^https?:\/\//i.test(cleaned)) return cleaned;
  return `${SITE_ORIGIN}${cleaned.startsWith('/') ? '' : '/'}${cleaned}`;
}

function normalizePath(pathname: string): string {
  const clean = (pathname || '/').split('?')[0].split('#')[0] || '/';
  if (clean.length > 1 && clean.endsWith('/')) return clean.slice(0, -1);
  return clean;
}

function buildBreadcrumb(items: { name: string; path: string }[]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: `${SITE_ORIGIN}${item.path}`,
    })),
  };
}

function buildWebPageNode(path: string, name: string, description: string, type = 'WebPage') {
  const url = `${SITE_ORIGIN}${path}`;
  return {
    '@type': type,
    '@id': `${url}#webpage`,
    url,
    name,
    description,
    isPartOf: { '@id': WEBSITE_ID },
    about: { '@id': ORG_ID },
    inLanguage: 'en-IN',
  };
}

function buildProductSchema(product: Product) {
  const productUrl = `${SITE_ORIGIN}/product/${product.slug}`;
  const productImage = toAbsoluteUrl(product.image);
  const packs = Array.isArray(product.packs) && product.packs.length > 0 ? product.packs : null;

  const offers = packs
    ? packs.map((pack) => ({
        '@type': 'Offer',
        sku: `${product.slug}-${pack.id}`,
        name: `${product.name} — ${pack.name} (${pack.quantityText})`,
        priceCurrency: 'INR',
        price: pack.price,
        availability: product.inStock !== false
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
        url: productUrl,
        seller: { '@id': ORG_ID },
        itemCondition: 'https://schema.org/NewCondition',
      }))
    : [
        {
          '@type': 'Offer',
          sku: product.slug,
          priceCurrency: 'INR',
          price: product.price,
          availability: product.inStock !== false
            ? 'https://schema.org/InStock'
            : 'https://schema.org/OutOfStock',
          url: productUrl,
          seller: { '@id': ORG_ID },
          itemCondition: 'https://schema.org/NewCondition',
        },
      ];

  const prices = offers.map((o) => Number(o.price)).filter((n) => Number.isFinite(n) && n > 0);
  const lowPrice = prices.length > 0 ? Math.min(...prices) : product.price;
  const highPrice = prices.length > 0 ? Math.max(...prices) : product.price;

  return {
    '@type': 'Product',
    '@id': `${productUrl}#product`,
    name: product.name,
    sku: product.slug,
    description: product.shortDescription || product.description,
    image: (Array.isArray(product.images) && product.images.length > 0
      ? product.images.map((img) => toAbsoluteUrl(img))
      : [productImage]),
    url: productUrl,
    category: product.category === 'resin' ? 'Shilajit Resin' : 'Shilajit Honey Sticks',
    brand: {
      '@type': 'Brand',
      name: 'Titan Shilajit',
    },
    offers:
      offers.length > 1
        ? {
            '@type': 'AggregateOffer',
            priceCurrency: 'INR',
            lowPrice,
            highPrice,
            offerCount: offers.length,
            availability: product.inStock !== false
              ? 'https://schema.org/InStock'
              : 'https://schema.org/OutOfStock',
            url: productUrl,
            offers,
          }
        : offers[0],
  };
}

export function getRouteMeta(pathname: string, products: Product[] = []): RouteMeta {
  const path = normalizePath(pathname);

  if (path === '/') {
    const title = 'Titan Shilajit — Pure Himalayan Shilajit Resin & Honey Sticks';
    const description =
      'Shop Titan Pure Himalayan Shilajit Resin and single-serve Honey Sticks (Classic, Dark Chocolate & Strawberry). Free Pan-India delivery and COD available.';
    return {
      title,
      description,
      canonicalPath: '/',
      robots: 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1',
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          buildWebPageNode('/', title, description),
          buildBreadcrumb([{ name: 'Home', path: '/' }]),
        ],
      },
    };
  }

  if (path === '/shop') {
    const title = 'Shop Pure Himalayan Shilajit Resin & Honey Sticks | Titan Shilajit';
    const description =
      'Browse the complete Titan Shilajit catalog: pure Himalayan Shilajit resin jars (10g–30g packs) and Classic, Dark Chocolate & Strawberry honey sticks.';
    return {
      title,
      description,
      canonicalPath: '/shop',
      robots: 'index, follow',
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          buildWebPageNode('/shop', title, description, 'CollectionPage'),
          buildBreadcrumb([
            { name: 'Home', path: '/' },
            { name: 'Shop', path: '/shop' },
          ]),
        ],
      },
    };
  }

  if (path === '/new-year-sale') {
    const title = 'New Year & Festive Sale — Titan Shilajit Resin & Honey Sticks';
    const description =
      'Explore seasonal offers on Titan Pure Himalayan Shilajit Resin and Honey Sticks. Free Pan-India delivery with Cash on Delivery.';
    return {
      title,
      description,
      canonicalPath: '/new-year-sale',
      robots: 'index, follow',
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          buildWebPageNode('/new-year-sale', title, description, 'CollectionPage'),
          buildBreadcrumb([
            { name: 'Home', path: '/' },
            { name: 'Festive Sale', path: '/new-year-sale' },
          ]),
        ],
      },
    };
  }

  if (path.startsWith('/product/')) {
    const slug = decodeURIComponent(path.slice('/product/'.length));
    const product = products.find((p) => p.slug === slug);
    if (!product) {
      return {
        title: 'Product Not Found | Titan Shilajit',
        description: 'The requested product could not be found on Titan Shilajit.',
        canonicalPath: path,
        robots: 'noindex, nofollow',
        ogType: 'website',
        ogImage: DEFAULT_OG_IMAGE,
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [buildBreadcrumb([{ name: 'Home', path: '/' }, { name: 'Shop', path: '/shop' }])],
        },
      };
    }

    const title = `${product.name} — Price, Packs & Details | Titan Shilajit`;
    const rawDesc =
      product.shortDescription ||
      product.description ||
      `Buy ${product.name} online at Titan Shilajit with free Pan-India delivery.`;
    const description = rawDesc.length > 158 ? `${rawDesc.slice(0, 155).trim()}...` : rawDesc;
    const ogImage = toAbsoluteUrl(product.image);

    return {
      title,
      description,
      canonicalPath: `/product/${product.slug}`,
      robots: 'index, follow, max-image-preview:large',
      ogType: 'product',
      ogImage,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          buildWebPageNode(`/product/${product.slug}`, title, description),
          buildProductSchema(product),
          buildBreadcrumb([
            { name: 'Home', path: '/' },
            { name: 'Shop', path: '/shop' },
            { name: product.name, path: `/product/${product.slug}` },
          ]),
        ],
      },
    };
  }

  if (path === '/mens-wellness') {
    const title = "Men's Wellness, Testosterone & Fitness Library | Titan Shilajit";
    const description =
      "Evidence-based guides on men's wellness, testosterone research, pre-workout comparisons, caffeine-free routines, and Shilajit batch testing.";
    return {
      title,
      description,
      canonicalPath: '/mens-wellness',
      robots: 'index, follow',
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          buildWebPageNode('/mens-wellness', title, description, 'CollectionPage'),
          buildBreadcrumb([
            { name: 'Home', path: '/' },
            { name: "Men's Wellness", path: '/mens-wellness' },
          ]),
        ],
      },
    };
  }

  const editorialArticle = EDITORIAL_ARTICLE_BY_PATH[path];
  if (editorialArticle) {
    const baseNode = buildWebPageNode(
      editorialArticle.path,
      editorialArticle.metaTitle,
      editorialArticle.metaDescription,
      'Article'
    );
    const graph: Record<string, unknown>[] = [
      {
        ...baseNode,
        headline: editorialArticle.h1,
        datePublished: editorialArticle.datePublished,
        dateModified: editorialArticle.dateModified,
        publisher: { '@id': ORG_ID },
        author: { '@id': ORG_ID },
        keywords: [editorialArticle.primaryKeyword, ...editorialArticle.secondaryKeywords].join(', '),
      },
      buildBreadcrumb([
        { name: 'Home', path: '/' },
        { name: "Men's Wellness", path: '/mens-wellness' },
        { name: editorialArticle.breadcrumb, path: editorialArticle.path },
      ]),
    ];

    if (editorialArticle.faqs.length > 0) {
      graph.push({
        '@type': 'FAQPage',
        '@id': `${SITE_ORIGIN}${editorialArticle.path}#faq`,
        mainEntity: editorialArticle.faqs.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      });
    }

    return {
      title: editorialArticle.metaTitle,
      description: editorialArticle.metaDescription,
      canonicalPath: editorialArticle.path,
      robots: 'index, follow, max-snippet:-1, max-image-preview:large',
      ogType: 'article',
      ogImage: DEFAULT_OG_IMAGE,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': graph,
      },
    };
  }

  const staticPages: Record<string, { title: string; description: string; breadcrumb: string; canonicalPath?: string; type?: string }> = {
    '/why-titan': {
      title: 'Why Titan Shilajit — Sourcing, Purification & Quality Standards',
      description:
        'Learn how Titan Shilajit sources Himalayan resin, follows Surya Tapi Triphala purification, and verifies quality standards.',
      breadcrumb: 'Why Titan',
    },
    '/shilajit-guide': {
      title: 'Complete Shilajit Guide — Usage, Purity Tests & Storage | Titan',
      description:
        'Read our practical guide to what Shilajit is, how to dissolve resin properly, how to store it, and what buyers should check before purchasing.',
      breadcrumb: 'Shilajit Guide',
      type: 'Article',
    },
    '/wellness-assessment': {
      title: 'Shilajit Wellness Assessment — Find Resin or Honey Sticks | Titan',
      description:
        'Answer a few quick questions to compare Titan Pure Himalayan Shilajit Resin and single-serve Honey Sticks for your daily routine.',
      breadcrumb: 'Wellness Assessment',
    },
    '/about': {
      title: 'About Titan Shilajit (SRT Wellbeing) — Our Story & Standards',
      description:
        'Discover the story behind Titan Shilajit (SRT Wellbeing), our sourcing philosophy, Delhi dispatch desk, and customer care commitments.',
      breadcrumb: 'About Us',
    },
    '/contact': {
      title: 'Contact Titan Shilajit — Phone, WhatsApp & Support Desk',
      description:
        'Reach Titan Shilajit customer care by phone, WhatsApp, or email for product questions, pack sizing, lab report requests, or order support.',
      breadcrumb: 'Contact Us',
    },
    '/faq': {
      title: 'Frequently Asked Questions — Usage, Testing & Orders | Titan Shilajit',
      description:
        'Get answers on consuming Shilajit resin and honey sticks, delivery timelines, Cash on Delivery, lab testing, and return policies.',
      breadcrumb: 'FAQ',
    },
    '/faqs': {
      title: 'Frequently Asked Questions — Usage, Testing & Orders | Titan Shilajit',
      description:
        'Get answers on consuming Shilajit resin and honey sticks, delivery timelines, Cash on Delivery, lab testing, and return policies.',
      breadcrumb: 'FAQ',
      canonicalPath: '/faq',
    },
    '/shipping-policy': {
      title: 'Shipping & Delivery Policy | Titan Shilajit',
      description:
        'Complimentary Pan-India express delivery timelines, 24–48 hour dispatch details, and shipment tracking information from Titan Shilajit.',
      breadcrumb: 'Shipping Policy',
    },
    '/refund-policy': {
      title: 'Cancellation & Returns Policy | Titan Shilajit',
      description:
        'Review our 6-hour order cancellation window and 24-hour post-delivery return policy for transit damage or broken seals.',
      breadcrumb: 'Cancellation & Returns',
    },
    '/privacy-policy': {
      title: 'Privacy Policy | Titan Shilajit (SRT Wellbeing)',
      description:
        'Read how Titan Shilajit collects, uses, and protects customer contact and order information.',
      breadcrumb: 'Privacy Policy',
    },
    '/terms-and-conditions': {
      title: 'Terms & Conditions | Titan Shilajit (SRT Wellbeing)',
      description:
        'Terms of sale, pricing, festive offer rules, cancellations, and responsible supplement use policies for srtwellbeing.com.',
      breadcrumb: 'Terms & Conditions',
    },
    '/disclaimer': {
      title: 'Health & Medical Disclaimer | Titan Shilajit',
      description:
        'Important wellness supplement notice and physician consultation guidance for Titan Shilajit products.',
      breadcrumb: 'Health Disclaimer',
    },
  };

  if (staticPages[path]) {
    const page = staticPages[path];
    const canonicalPath = page.canonicalPath || path;
    const baseNode = buildWebPageNode(canonicalPath, page.title, page.description, page.type || 'WebPage');
    const graph: Record<string, unknown>[] = [
      page.type === 'Article'
        ? {
            ...baseNode,
            headline: page.title,
            datePublished: '2026-09-01',
            dateModified: '2026-12-25',
            publisher: { '@id': ORG_ID },
            author: { '@id': ORG_ID },
          }
        : baseNode,
      buildBreadcrumb([
        { name: 'Home', path: '/' },
        { name: page.breadcrumb, path: canonicalPath },
      ]),
    ];

    if (canonicalPath === '/faq' && Array.isArray(FAQS) && FAQS.length > 0) {
      graph.push({
        '@type': 'FAQPage',
        '@id': `${SITE_ORIGIN}/faq#faq`,
        mainEntity: FAQS.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      });
    }

    return {
      title: page.title,
      description: page.description,
      canonicalPath,
      robots: 'index, follow',
      ogType: page.type === 'Article' ? 'article' : 'website',
      ogImage: DEFAULT_OG_IMAGE,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': graph,
      },
    };
  }

  if (
    path === '/checkout' ||
    path === '/billing' ||
    path === '/order-confirmation' ||
    path.startsWith('/supreme-titanadmin') ||
    path === '/admin' ||
    path === '/admin-desk'
  ) {
    return {
      title: path.startsWith('/supreme-titanadmin')
        ? 'Admin Desk | Titan Shilajit'
        : 'Secure Checkout | Titan Shilajit',
      description: 'Titan Shilajit order checkout and account portal.',
      canonicalPath: path,
      robots: 'noindex, nofollow',
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      jsonLd: { '@context': 'https://schema.org', '@graph': [] },
    };
  }

  return {
    title: 'Page Not Found | Titan Shilajit',
    description: 'The requested page could not be found on Titan Shilajit.',
    canonicalPath: path,
    robots: 'noindex, nofollow',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    jsonLd: { '@context': 'https://schema.org', '@graph': [] },
  };
}

function upsertMetaTag(attr: 'name' | 'property', key: string, content: string) {
  let tag = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

function upsertCanonical(href: string) {
  let link = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export function RouteSeoManager({ products }: { products: Product[] }) {
  const location = useLocation();

  useEffect(() => {
    const meta = getRouteMeta(location.pathname, products);
    const canonicalUrl = `${SITE_ORIGIN}${meta.canonicalPath}`;

    document.title = meta.title;
    upsertCanonical(canonicalUrl);
    upsertMetaTag('name', 'description', meta.description);
    upsertMetaTag('name', 'robots', meta.robots);
    upsertMetaTag('property', 'og:type', meta.ogType);
    upsertMetaTag('property', 'og:url', canonicalUrl);
    upsertMetaTag('property', 'og:title', meta.title);
    upsertMetaTag('property', 'og:description', meta.description);
    upsertMetaTag('property', 'og:image', meta.ogImage);
    upsertMetaTag('name', 'twitter:title', meta.title);
    upsertMetaTag('name', 'twitter:description', meta.description);
    upsertMetaTag('name', 'twitter:image', meta.ogImage);

    const scriptId = 'titan-route-schema';
    const existing = document.getElementById(scriptId);
    const graph = (meta.jsonLd as { '@graph'?: unknown[] })['@graph'];
    if (Array.isArray(graph) && graph.length > 0) {
      const script = (existing as HTMLScriptElement | null) || document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(meta.jsonLd);
      if (!existing) document.head.appendChild(script);
    } else if (existing) {
      existing.remove();
    }
  }, [location.pathname, products]);

  return null;
}
