/**
 * Utility helpers for ultra-reliable image handling across Titan Shilajit store.
 * Resolves external URLs, Google Drive viewer links, Dropbox links, hotlinking blocks,
 * and provides resilient proxy fallback and server caching.
 */
import type React from 'react';
import { authFetch } from './authSession';


// Clean transparent 1x1 data-uri placeholder (no fixed dummy photo, respects user's exact URL)
export const DEFAULT_PRODUCT_FALLBACK = '';

const TITAN_RESIN_IMG_VERSION = '20261215';
const TITAN_CLASSIC_IMG_VERSION = '20261215b';
const TITAN_STRAWBERRY_IMG_VERSION = '20261215c';
const TITAN_DARKCHOC_IMG_VERSION = '20261215d';

const KNOWN_PRODUCT_FALLBACKS: Record<string, string> = {
  'titan-shilajit-resin': `/uploads/products/titan-shilajit-resin/banner.jpg?v=${TITAN_RESIN_IMG_VERSION}`,
  'titan-honey-sticks-classic': `/uploads/products/titan-honey-sticks-classic/banner.jpg?v=${TITAN_CLASSIC_IMG_VERSION}`,
  'titan-honey-sticks-dark-chocolate': `/uploads/products/titan-honey-sticks-dark-chocolate/banner.jpg?v=${TITAN_DARKCHOC_IMG_VERSION}`,
  'titan-honey-sticks-strawberry': `/uploads/products/titan-honey-sticks-strawberry/banner.jpg?v=${TITAN_STRAWBERRY_IMG_VERSION}`,
};

export function getProductFallbackImage(slugOrId?: string): string {
  if (slugOrId && KNOWN_PRODUCT_FALLBACKS[slugOrId]) {
    return KNOWN_PRODUCT_FALLBACKS[slugOrId];
  }
  return '';
}

export function isExpiredSocialCdnUrl(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return false;
  const lower = url.toLowerCase();
  return lower.includes('fbcdn.net') || lower.includes('scontent.');
}

export function hasBrokenLegacyThumb(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return false;
  return url.includes('846612785_122096826897513507_8894283307521825684_n__1__1dd8421e');
}

export function isBrokenOrExpiredImageUrl(url?: string | null): boolean {
  return isExpiredSocialCdnUrl(url) || hasBrokenLegacyThumb(url);
}

/**
 * Normalizes user-entered image URLs:
 * - Trims whitespace and quotes
 * - Rejects known expired Facebook CDN links & legacy broken thumbnails
 * - Converts Google Drive share/view links to direct high-res image stream URLs
 * - Converts Dropbox dl=0 preview links to raw=1 direct media
 * - Preserves local asset and upload paths
 */
export function normalizeImageUrl(rawUrl: string | undefined | null): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  let url = rawUrl
    .replace(/[\u200B-\u200D\uFEFF\r\n]/g, '')
    .trim()
    .replace(/^["']|["']$/g, '');

  if (!url) return '';
  if (isBrokenOrExpiredImageUrl(url)) return '';

  // Protocol-relative URLs (//cdn.example.com/img.jpg)
  if (url.startsWith('//')) {
    url = `https:${url}`;
  }

  // Local uploads or assets or data URIs
  if (url.startsWith('/') || url.startsWith('data:image')) {
    if (url.includes('/uploads/')) {
      const cleanLocal = url.substring(url.indexOf('/uploads/'));
      const bareLocal = cleanLocal.split('?')[0];
      if (/^\/uploads\/products\/titan-shilajit-resin\/(banner|trial|popular|super-saver)\.jpg$/i.test(bareLocal)) {
        return `${bareLocal}?v=${TITAN_RESIN_IMG_VERSION}`;
      }
      if (/^\/uploads\/products\/titan-honey-sticks-classic\/(banner|trial|popular|super-saver)\.jpg$/i.test(bareLocal)) {
        return `${bareLocal}?v=${TITAN_CLASSIC_IMG_VERSION}`;
      }
      if (/^\/uploads\/products\/titan-honey-sticks-strawberry\/(banner|trial|popular|super-saver)\.jpg$/i.test(bareLocal)) {
        return `${bareLocal}?v=${TITAN_STRAWBERRY_IMG_VERSION}`;
      }
      if (/^\/uploads\/products\/titan-honey-sticks-dark-chocolate\/(banner|trial|popular|super-saver)\.jpg$/i.test(bareLocal)) {
        return `${bareLocal}?v=${TITAN_DARKCHOC_IMG_VERSION}`;
      }
      return cleanLocal;
    }
    return url;
  }

  // Google Drive URL transformations
  // Format 1: https://drive.google.com/file/d/FILE_ID/view...
  const driveFileMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (driveFileMatch && driveFileMatch[1]) {
    return `https://lh3.googleusercontent.com/d/${driveFileMatch[1]}`;
  }

  // Format 2: https://drive.google.com/open?id=FILE_ID, uc?id=FILE_ID, thumbnail?id=FILE_ID, or drive.usercontent.google.com
  const driveIdMatch = url.match(
    /(?:drive\.google\.com\/(?:open|uc|thumbnail)|drive\.usercontent\.google\.com\/download)\?[^#]*id=([a-zA-Z0-9_-]+)/
  );
  if (driveIdMatch && driveIdMatch[1]) {
    return `https://lh3.googleusercontent.com/d/${driveIdMatch[1]}`;
  }

  // Dropbox transformation: dl=0 / dl=1 -> raw=1
  if (url.includes('dropbox.com')) {
    if (url.includes('dl=0')) {
      return url.replace('dl=0', 'raw=1');
    }
    if (url.includes('dl=1')) {
      return url.replace('dl=1', 'raw=1');
    }
    if (!url.includes('raw=1')) {
      url += (url.includes('?') ? '&' : '?') + 'raw=1';
    }
    return url;
  }

  return url;
}

/**
 * Returns a server proxy URL for any external image that might be blocked by CORS or Referer
 */
export function getProxyImageUrl(url: string): string {
  if (!url) return '';
  const clean = normalizeImageUrl(url);
  if (clean.startsWith('http://') || clean.startsWith('https://')) {
    return `/api/proxy-image?url=${encodeURIComponent(clean)}`;
  }
  return clean;
}

/**
 * Handles image load errors gracefully by first attempting the server proxy,
 * plus Google Drive thumbnail fallback when lh3.googleusercontent returns 403/404.
 * Never replaces user-entered URLs with a hardcoded fixed dummy picture.
 */
function clearPictureSources(img: HTMLImageElement): void {
  const parent = img.parentElement;
  if (parent && parent.tagName === 'PICTURE') {
    parent.querySelectorAll('source').forEach((s) => s.remove());
  }
}

export function handleImageError(
  e: React.SyntheticEvent<HTMLImageElement, Event>,
  customFallback?: string
): void {
  const target = e.currentTarget;
  const rawAttrSrc = target.getAttribute('src') || '';
  if (!rawAttrSrc) return;

  // Already on /api/proxy-image — try Google Drive thumbnail/download fallbacks if applicable
  if (rawAttrSrc.includes('/api/proxy-image?url=')) {
    try {
      const urlParam = rawAttrSrc.split('/api/proxy-image?url=')[1]?.split('&')[0] || '';
      const decodedUrl = decodeURIComponent(urlParam);
      const driveIdMatch = decodedUrl.match(
        /(?:lh3\.googleusercontent\.com\/d\/|drive\.google\.com\/(?:thumbnail|file\/d)\/?(?:[^?]*[?&]id=)?|drive\.usercontent\.google\.com\/download\?[^#]*id=)([a-zA-Z0-9_-]+)/
      );
      const fileId = driveIdMatch?.[1];
      if (fileId) {
        if (!target.dataset.triedDriveThumb) {
          target.dataset.triedDriveThumb = '1';
          clearPictureSources(target);
          const thumbUrl = `https://drive.google.com/thumbnail?id=${fileId}&sz=w2400`;
          target.src = `/api/proxy-image?url=${encodeURIComponent(thumbUrl)}`;
          return;
        }
        if (!target.dataset.triedDriveDownload) {
          target.dataset.triedDriveDownload = '1';
          clearPictureSources(target);
          const dlUrl = `https://drive.usercontent.google.com/download?id=${fileId}&export=view`;
          target.src = `/api/proxy-image?url=${encodeURIComponent(dlUrl)}`;
          return;
        }
      }
    } catch {
      // ignore parse errors
    }

    const cleanFallback = customFallback ? normalizeImageUrl(customFallback) : '';
    if (
      cleanFallback &&
      cleanFallback !== rawAttrSrc &&
      !cleanFallback.includes('photo-1608571423902') &&
      !target.dataset.triedFallback
    ) {
      target.dataset.triedFallback = '1';
      clearPictureSources(target);
      target.src = cleanFallback;
    }
    return;
  }

  // First retry via server proxy for external HTTP(S) URLs (helps bypass CORS, Referer & CDN blocks)
  if (
    (rawAttrSrc.startsWith('http://') || rawAttrSrc.startsWith('https://')) &&
    !target.dataset.triedProxy
  ) {
    target.dataset.triedProxy = '1';
    clearPictureSources(target);
    target.src = `/api/proxy-image?url=${encodeURIComponent(rawAttrSrc)}`;
    return;
  }

  const cleanFallback = customFallback ? normalizeImageUrl(customFallback) : '';
  if (
    cleanFallback &&
    cleanFallback !== rawAttrSrc &&
    !cleanFallback.includes('photo-1608571423902') &&
    !target.dataset.triedFallback
  ) {
    target.dataset.triedFallback = '1';
    clearPictureSources(target);
    target.src = cleanFallback;
  }
}

/**
 * Prepares an uploaded image File at original full quality:
 * - Files up to `skipBelowBytes` (default 15MB) keep 100% exact original bytes, resolution & PNG/WebP transparency untouched.
 * - Ultra-large files (>15MB) scale smoothly up to `maxDim` (default 3840px) at 0.96 quality to fit server limit.
 */
export function prepareCrispImageDataUrl(
  file: File,
  options: { maxDim?: number; quality?: number; skipBelowBytes?: number } = {}
): Promise<string> {
  const maxDim = options.maxDim ?? 3840;
  const quality = options.quality ?? 0.96;
  const skipBelowBytes = options.skipBelowBytes ?? 15_000_000;

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const rawDataUrl = String(e.target?.result || '');
      if (!rawDataUrl) {
        resolve('');
        return;
      }
      // Preserve 100% exact original pixels & transparency for files within Hostinger upload limit
      if (file.size > 0 && file.size <= skipBelowBytes) {
        resolve(rawDataUrl);
        return;
      }

      const img = new Image();
      img.onload = () => {
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;
        if (!width || !height) {
          resolve(rawDataUrl);
          return;
        }
        if (width <= maxDim && height <= maxDim && rawDataUrl.length < 20_000_000) {
          resolve(rawDataUrl);
          return;
        }
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);
        const outputMime =
          file.type === 'image/png'
            ? 'image/png'
            : file.type === 'image/webp'
            ? 'image/webp'
            : 'image/jpeg';
        resolve(canvas.toDataURL(outputMime, quality));
      };
      img.onerror = () => resolve(rawDataUrl);
      img.src = rawDataUrl;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/**
 * Calls the server to permanently download and cache an external image URL to local server storage (/uploads/...)
 */
export async function downloadAndCacheImageUrl(
  url: string,
  prefix = 'product',
  folder = 'products'
): Promise<{ success: boolean; url: string; storedOnHostinger?: boolean; error?: string }> {
  try {
    const cleanUrl = normalizeImageUrl(url);
    if (!cleanUrl) return { success: false, url, error: 'Empty URL' };

    // Already a local path on Hostinger
    if (cleanUrl.startsWith('/') && !cleanUrl.startsWith('//')) {
      return { success: true, url: cleanUrl, storedOnHostinger: cleanUrl.startsWith('/uploads/') };
    }

    const res = await authFetch('/api/cache-image-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: cleanUrl,
        filenameHint: `${prefix}-${Date.now()}`,
        prefix,
        folder,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (res.ok && data.success && data.url) {
      return { success: true, url: data.url, storedOnHostinger: true };
    }
    return {
      success: false,
      url: cleanUrl,
      error: data?.error || `Hostinger cache failed (HTTP ${res.status})`,
    };
  } catch (err: any) {
    return { success: false, url, error: err?.message || 'Network error caching image' };
  }
}

/**
 * Uploads a base64 / data URL image directly to Hostinger /uploads storage.
 */
export async function uploadImageDataUrlToHostinger(
  dataUrl: string,
  filename = `product-${Date.now()}.jpg`,
  folder = 'products'
): Promise<{ success: boolean; url: string; storedOnHostinger: boolean; error?: string }> {
  try {
    if (!dataUrl || !dataUrl.startsWith('data:image')) {
      const clean = normalizeImageUrl(dataUrl);
      return {
        success: Boolean(clean),
        url: clean,
        storedOnHostinger: clean.startsWith('/uploads/'),
      };
    }

    const res = await authFetch('/api/upload-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dataUrl, filename, folder }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data?.success && data?.url) {
      return { success: true, url: data.url, storedOnHostinger: true };
    }
    return {
      success: false,
      url: dataUrl,
      storedOnHostinger: false,
      error: data?.error || `Hostinger upload failed (HTTP ${res.status})`,
    };
  } catch (err: any) {
    return {
      success: false,
      url: dataUrl,
      storedOnHostinger: false,
      error: err?.message || 'Network error uploading to Hostinger',
    };
  }
}
