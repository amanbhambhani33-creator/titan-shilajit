/**
 * Utility helpers for ultra-reliable image handling across Titan Shilajit store.
 * Resolves external URLs, Google Drive viewer links, Dropbox links, hotlinking blocks,
 * and provides resilient proxy fallback and server caching.
 */
import type React from 'react';
import { authFetch } from './authSession';


// Clean transparent 1x1 data-uri placeholder (no fixed dummy photo, respects user's exact URL)
export const DEFAULT_PRODUCT_FALLBACK = '';

/**
 * Normalizes user-entered image URLs:
 * - Trims whitespace and quotes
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

  // Protocol-relative URLs (//cdn.example.com/img.jpg)
  if (url.startsWith('//')) {
    url = `https:${url}`;
  }

  // Local uploads or assets or data URIs
  if (url.startsWith('/') || url.startsWith('data:image')) {
    if (url.includes('/uploads/')) {
      return url.substring(url.indexOf('/uploads/'));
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
export function handleImageError(
  e: React.SyntheticEvent<HTMLImageElement, Event>,
  customFallback?: string
): void {
  const target = e.currentTarget;
  const rawAttrSrc = target.getAttribute('src') || '';
  if (!rawAttrSrc) return;

  // Already on /api/proxy-image — check Google Drive thumbnail fallback if original was lh3
  if (rawAttrSrc.includes('/api/proxy-image?url=')) {
    try {
      const urlParam = rawAttrSrc.split('/api/proxy-image?url=')[1]?.split('&')[0] || '';
      const decodedUrl = decodeURIComponent(urlParam);
      const lh3Match = decodedUrl.match(/lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]+)/);
      if (lh3Match && lh3Match[1] && target.dataset.triedDriveThumbFor !== decodedUrl) {
        target.dataset.triedDriveThumbFor = decodedUrl;
        const thumbUrl = `https://drive.google.com/thumbnail?id=${lh3Match[1]}&sz=w1600`;
        target.src = `/api/proxy-image?url=${encodeURIComponent(thumbUrl)}`;
        return;
      }
    } catch {
      // ignore parse errors
    }

    if (
      customFallback &&
      !customFallback.includes('photo-1608571423902') &&
      target.dataset.triedFallbackFor !== rawAttrSrc
    ) {
      target.dataset.triedFallbackFor = rawAttrSrc;
      target.src = customFallback;
    }
    return;
  }

  // First retry via server proxy for external HTTP(S) URLs (helps bypass CORS, Referer & CDN blocks)
  if (
    (rawAttrSrc.startsWith('http://') || rawAttrSrc.startsWith('https://')) &&
    target.dataset.triedProxyFor !== rawAttrSrc
  ) {
    target.dataset.triedProxyFor = rawAttrSrc;
    target.src = `/api/proxy-image?url=${encodeURIComponent(rawAttrSrc)}`;
    return;
  }

  if (
    customFallback &&
    !customFallback.includes('photo-1608571423902') &&
    target.dataset.triedFallbackFor !== rawAttrSrc
  ) {
    target.dataset.triedFallbackFor = rawAttrSrc;
    target.src = customFallback;
  }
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
