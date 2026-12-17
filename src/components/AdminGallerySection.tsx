import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Image as ImageIcon,
  Trash2,
  Upload,
  RefreshCw,
  Search,
  Copy,
  Check,
  X,
  ExternalLink,
  AlertTriangle,
  Server,
  Eye,
  FolderOpen,
  HardDrive,
} from 'lucide-react';
import { Product, HomepageProductImageConfig } from '../types';
import { PageContentConfig } from '../context/StoreContentContext';
import { authFetch } from '../utils/authSession';
import {
  normalizeImageUrl,
  handleImageError,
  prepareCrispImageDataUrl,
  uploadImageDataUrlToHostinger,
} from '../utils/imageUrl';

export interface GalleryMediaItem {
  url: string;
  relativePath: string;
  fileName: string;
  folder: string;
  sizeBytes: number;
  updatedAt: string;
  onDisk: boolean;
  persistedInDatabase: boolean;
  deletable: boolean;
  sourceType: 'upload' | 'asset' | 'external' | 'missing-upload';
  usedIn: string[];
}

interface AdminGallerySectionProps {
  products: Product[];
  content: PageContentConfig;
  showToast: (msg: string) => void;
  onRefreshStore?: () => Promise<void> | void;
}

function stripVersionQuery(url?: string | null): string {
  if (!url || typeof url !== 'string') return '';
  return url.split('?')[0].split('#')[0].trim();
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const AdminGallerySection: React.FC<AdminGallerySectionProps> = ({
  products,
  content,
  showToast,
  onRefreshStore,
}) => {
  const [serverFiles, setServerFiles] = useState<
    Array<{
      url: string;
      relativePath?: string;
      fileName?: string;
      folder?: string;
      sizeBytes?: number;
      updatedAt?: string;
      onDisk?: boolean;
      persistedInDatabase?: boolean;
      deletable?: boolean;
      sourceType?: 'upload' | 'asset';
    }>
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [folderFilter, setFolderFilter] = useState<string>('all');
  const [uploadFolder, setUploadFolder] = useState<string>('general');
  const [isUploading, setIsUploading] = useState(false);
  const [deletingUrl, setDeletingUrl] = useState<string | null>(null);
  const [confirmDeleteItem, setConfirmDeleteItem] = useState<GalleryMediaItem | null>(null);
  const [previewItem, setPreviewItem] = useState<GalleryMediaItem | null>(null);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadGalleryFiles = async () => {
    setIsLoading(true);
    try {
      const res = await authFetch('/api/uploads/list');
      const data = await res.json();
      if (data?.success && Array.isArray(data.files)) {
        setServerFiles(data.files);
      } else {
        showToast(data?.error || 'Could not load website gallery from server.');
      }
    } catch {
      showToast('Failed to reach server gallery endpoint.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadGalleryFiles();
  }, []);

  // Build map of every image URL referenced across live products, homepage, banners, and sale
  const usageMap = useMemo(() => {
    const map = new Map<string, string[]>();
    const record = (rawUrl: string | undefined | null, label: string) => {
      const normalized = normalizeImageUrl(rawUrl || '') || (rawUrl || '').trim();
      const baseKey = stripVersionQuery(normalized);
      if (!baseKey || baseKey.startsWith('data:image')) return;
      const prev = map.get(baseKey) || [];
      if (!prev.includes(label)) {
        prev.push(label);
      }
      map.set(baseKey, prev);
    };

    for (const p of products || []) {
      const pName = p.name || p.id;
      record(p.image, `Product Cover: ${pName}`);
      for (const img of p.images || []) {
        record(img, `Product Gallery: ${pName}`);
      }
      for (const pack of p.packs || []) {
        record(pack.image, `Pack (${pack.label || pack.name}): ${pName}`);
      }
      record(p.homepageImages?.coverImage, `Homepage Cover: ${pName}`);
      record(p.homepageImages?.trialImage, `Homepage Trial: ${pName}`);
      record(p.homepageImages?.popularImage, `Homepage Popular: ${pName}`);
      for (const gImg of p.homepageImages?.galleryImages || []) {
        record(gImg, `Homepage Gallery: ${pName}`);
      }
    }

    if (content?.homepageProducts) {
      for (const [prodId, hpCfg] of Object.entries(content.homepageProducts) as Array<
        [string, HomepageProductImageConfig]
      >) {
        record(hpCfg?.coverImage, `Homepage Card Cover: ${prodId}`);
        record(hpCfg?.trialImage, `Homepage Trial Card: ${prodId}`);
        record(hpCfg?.popularImage, `Homepage Popular Card: ${prodId}`);
      }
    }

    record(content?.logo?.imageUrl, 'Brand Logo');
    record(content?.hero?.bgImageUrl, 'Hero Background');
    record(content?.hero?.productCardImageUrl, 'Hero Featured Jar');
    (content?.hero?.pictures || []).forEach((slide, idx) => {
      record(slide?.imageUrl, `Hero Slide #${idx + 1}: ${slide?.title || 'Slide'}`);
    });
    record(content?.launchBanner?.imageUrl, 'Launch Banner');
    record(content?.brandStory?.imageUrl, 'Brand Story');
    (content?.qualityTrust?.cards || []).forEach((card) => {
      record(card?.imageUrl, `Quality Trust Card: ${card?.title || card?.id}`);
    });
    (content?.productBenefits || []).forEach((b) => {
      record(b?.imageUrl, `Product Benefit: ${b?.title || b?.id}`);
    });
    (content?.newYearSale?.products || []).forEach((sp) => {
      record(sp?.image, `New Year Sale: ${sp?.title || sp?.id}`);
    });

    return map;
  }, [products, content]);

  const galleryItems: GalleryMediaItem[] = useMemo(() => {
    const byBaseUrl = new Map<string, GalleryMediaItem>();

    for (const f of serverFiles) {
      const baseUrl = stripVersionQuery(f.url);
      if (!baseUrl) continue;
      const rel = f.relativePath || baseUrl.replace(/^\/uploads\//, '').replace(/^\//, '');
      const fileName = f.fileName || rel.split('/').pop() || rel;
      const folder = f.folder || (rel.includes('/') ? rel.split('/')[0] : 'general');
      byBaseUrl.set(baseUrl, {
        url: f.url,
        relativePath: rel,
        fileName,
        folder,
        sizeBytes: Number(f.sizeBytes || 0),
        updatedAt: f.updatedAt || new Date().toISOString(),
        onDisk: f.onDisk !== false,
        persistedInDatabase: Boolean(f.persistedInDatabase),
        deletable: f.deletable !== false && f.sourceType !== 'asset',
        sourceType: f.sourceType === 'asset' ? 'asset' : 'upload',
        usedIn: usageMap.get(baseUrl) || [],
      });
    }

    // Include any storefront-referenced URLs missing from Hostinger uploads or hosted externally
    for (const [baseUrl, places] of usageMap.entries()) {
      if (byBaseUrl.has(baseUrl)) continue;
      const isUploadUrl = baseUrl.startsWith('/uploads/');
      const isAssetUrl = baseUrl.startsWith('/assets/');
      const fileName = baseUrl.split('/').pop() || baseUrl;
      byBaseUrl.set(baseUrl, {
        url: baseUrl,
        relativePath: baseUrl.replace(/^\//, ''),
        fileName,
        folder: isAssetUrl ? 'site-assets' : isUploadUrl ? 'missing-upload' : 'external',
        sizeBytes: 0,
        updatedAt: '',
        onDisk: !isUploadUrl,
        persistedInDatabase: false,
        deletable: false,
        sourceType: isAssetUrl ? 'asset' : isUploadUrl ? 'missing-upload' : 'external',
        usedIn: places,
      });
    }

    return Array.from(byBaseUrl.values()).sort((a, b) => {
      if (a.sourceType === 'missing-upload' && b.sourceType !== 'missing-upload') return -1;
      if (b.sourceType === 'missing-upload' && a.sourceType !== 'missing-upload') return 1;
      const tA = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
      const tB = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
      return tB - tA;
    });
  }, [serverFiles, usageMap]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return galleryItems.filter((item) => {
      if (folderFilter === 'unused') {
        if (item.usedIn.length > 0 || !item.deletable) return false;
      } else if (folderFilter === 'missing') {
        if (item.sourceType !== 'missing-upload') return false;
      } else if (folderFilter !== 'all') {
        if (item.folder !== folderFilter) return false;
      }
      if (!q) return true;
      return (
        item.fileName.toLowerCase().includes(q) ||
        item.url.toLowerCase().includes(q) ||
        item.folder.toLowerCase().includes(q) ||
        item.usedIn.some((u) => u.toLowerCase().includes(q))
      );
    });
  }, [galleryItems, folderFilter, searchQuery]);

  const folderOptions = useMemo(() => {
    const counts = new Map<string, number>();
    let unusedCount = 0;
    let missingCount = 0;
    for (const item of galleryItems) {
      counts.set(item.folder, (counts.get(item.folder) || 0) + 1);
      if (item.deletable && item.usedIn.length === 0) unusedCount += 1;
      if (item.sourceType === 'missing-upload') missingCount += 1;
    }
    return {
      folders: Array.from(counts.entries()).sort((a, b) => b[1] - a[1]),
      unusedCount,
      missingCount,
    };
  }, [galleryItems]);

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setIsUploading(true);
    let successCount = 0;
    let lastError = '';

    try {
      for (const file of Array.from(files)) {
        const dataUrl = await prepareCrispImageDataUrl(file);
        const uploaded = await uploadImageDataUrlToHostinger(dataUrl, file.name, uploadFolder);
        if (uploaded.storedOnHostinger && uploaded.url) {
          successCount += 1;
        } else {
          lastError = uploaded.error || 'Upload failed';
        }
      }
      if (successCount > 0) {
        showToast(
          `Uploaded ${successCount} image(s) to Hostinger Gallery (${uploadFolder}) at original quality.`
        );
        await loadGalleryFiles();
      } else {
        showToast(`Upload failed: ${lastError || 'Check admin session and image size/format.'}`);
      }
    } catch {
      showToast('Failed to process uploaded image(s).');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleCopyUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(url);
      showToast('Copied image path to clipboard.');
      setTimeout(() => setCopiedUrl((cur) => (cur === url ? null : cur)), 2000);
    } catch {
      showToast('Could not copy URL.');
    }
  };

  const handleDeleteConfirmed = async (item: GalleryMediaItem) => {
    if (!item.deletable) return;
    setDeletingUrl(item.url);
    try {
      const res = await authFetch('/api/uploads/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: item.url, relativePath: item.relativePath }),
      });
      const data = await res.json();
      if (res.ok && data?.success) {
        setServerFiles((prev) =>
          prev.filter((f) => stripVersionQuery(f.url) !== stripVersionQuery(item.url))
        );
        setConfirmDeleteItem(null);
        if (previewItem && stripVersionQuery(previewItem.url) === stripVersionQuery(item.url)) {
          setPreviewItem(null);
        }
        showToast(
          item.usedIn.length > 0
            ? `Deleted ${item.fileName} from Hostinger storage. Remember to replace it where used (${item.usedIn[0]}).`
            : `Deleted ${item.fileName} permanently from Hostinger storage & MariaDB.`
        );
        if (onRefreshStore) await onRefreshStore();
      } else {
        showToast(data?.error || 'Could not delete image.');
      }
    } catch {
      showToast('Network error while deleting image.');
    } finally {
      setDeletingUrl(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Upload Bar */}
      <div className="bg-white p-6 sm:p-8 rounded-xs border border-[#10110F]/10 shadow-xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#B88A32]">
              <ImageIcon className="w-4 h-4" />
              <span>Hostinger Media & Asset Manager</span>
            </div>
            <h2 className="text-2xl font-bold text-[#10110F] mt-1">
              Website Gallery — All Website Images ({galleryItems.length})
            </h2>
            <p className="text-xs text-[#6B706B] mt-1">
              View every product photo, banner, New Year sale graphic, and uploaded file stored in
              Hostinger storage &amp; MariaDB. Delete unused or unwanted uploads directly in one click.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={uploadFolder}
              onChange={(e) => setUploadFolder(e.target.value)}
              aria-label="Target gallery folder"
              className="px-3 py-2.5 text-xs font-semibold rounded-xs border border-[#10110F]/15 bg-[#F7F3E8]/60 text-[#10110F]"
            >
              <option value="general">Folder: general</option>
              <option value="products">Folder: products</option>
              <option value="hero-slides">Folder: hero-slides</option>
              <option value="banners">Folder: banners</option>
              <option value="new-year-sale">Folder: new-year-sale</option>
              <option value="brand-logo">Folder: brand-logo</option>
            </select>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              multiple
              onChange={(e) => handleUploadFiles(e.target.files)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="px-4 py-2.5 rounded-xs bg-[#183D27] text-[#F7F3E8] text-xs font-bold uppercase tracking-wider flex items-center gap-2 hover:bg-[#10110F] transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Upload className="w-4 h-4 text-[#D4B66A]" />
              <span>{isUploading ? 'Uploading...' : 'Upload Image(s)'}</span>
            </button>

            <button
              type="button"
              onClick={loadGalleryFiles}
              disabled={isLoading}
              className="px-3.5 py-2.5 rounded-xs border border-[#10110F]/20 bg-white text-[#10110F] text-xs font-bold uppercase tracking-wider flex items-center gap-2 hover:bg-[#F7F3E8] transition-colors disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-[#10110F]/10">
          <div className="p-3 rounded-xs bg-[#F7F3E8]/70 border border-[#10110F]/10">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6B706B]">
              Total Tracked Images
            </div>
            <div className="text-xl font-bold text-[#10110F] mt-0.5">{galleryItems.length}</div>
          </div>
          <div className="p-3 rounded-xs bg-emerald-50/70 border border-emerald-200">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
              Hostinger Uploads
            </div>
            <div className="text-xl font-bold text-emerald-900 mt-0.5">
              {galleryItems.filter((i) => i.sourceType === 'upload').length}
            </div>
          </div>
          <div className="p-3 rounded-xs bg-amber-50/70 border border-amber-200">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-800">
              Unused Uploads
            </div>
            <div className="text-xl font-bold text-amber-900 mt-0.5">
              {folderOptions.unusedCount}
            </div>
          </div>
          <div className="p-3 rounded-xs bg-red-50/70 border border-red-200">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-red-800">
              Missing Upload Refs
            </div>
            <div className="text-xl font-bold text-red-900 mt-0.5">
              {folderOptions.missingCount}
            </div>
          </div>
        </div>

        {/* Filter Tabs + Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFolderFilter('all')}
              className={`px-3 py-1.5 rounded-xs text-[11px] font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                folderFilter === 'all'
                  ? 'bg-[#183D27] text-[#F7F3E8]'
                  : 'bg-[#F7F3E8] text-[#10110F] hover:bg-[#10110F]/10'
              }`}
            >
              All ({galleryItems.length})
            </button>
            <button
              type="button"
              onClick={() => setFolderFilter('unused')}
              className={`px-3 py-1.5 rounded-xs text-[11px] font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                folderFilter === 'unused'
                  ? 'bg-[#B88A32] text-white'
                  : 'bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100'
              }`}
            >
              Unused Only ({folderOptions.unusedCount})
            </button>
            {folderOptions.missingCount > 0 && (
              <button
                type="button"
                onClick={() => setFolderFilter('missing')}
                className={`px-3 py-1.5 rounded-xs text-[11px] font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                  folderFilter === 'missing'
                    ? 'bg-red-700 text-white'
                    : 'bg-red-50 text-red-800 border border-red-200 hover:bg-red-100'
                }`}
              >
                Missing Files ({folderOptions.missingCount})
              </button>
            )}
            {folderOptions.folders.map(([folderName, count]) => (
              <button
                key={folderName}
                type="button"
                onClick={() => setFolderFilter(folderName)}
                className={`px-3 py-1.5 rounded-xs text-[11px] font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-colors ${
                  folderFilter === folderName
                    ? 'bg-[#183D27] text-[#F7F3E8]'
                    : 'bg-[#F7F3E8]/80 text-[#10110F] hover:bg-[#10110F]/10'
                }`}
              >
                <FolderOpen className="w-3 h-3 opacity-75" />
                <span>
                  {folderName} ({count})
                </span>
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72 shrink-0">
            <Search className="w-4 h-4 text-[#6B706B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search filename, folder, or product..."
              className="w-full pl-9 pr-8 py-2 text-xs rounded-xs border border-[#10110F]/15 bg-[#F7F3E8]/40 focus:outline-hidden focus:border-[#183D27]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B706B] hover:text-[#10110F]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Gallery Grid */}
      {isLoading ? (
        <div className="bg-white p-12 rounded-xs border border-[#10110F]/10 text-center text-xs text-[#6B706B]">
          Loading website gallery images from Hostinger storage &amp; MariaDB...
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-white p-12 rounded-xs border border-[#10110F]/10 text-center space-y-2">
          <ImageIcon className="w-8 h-8 mx-auto text-[#B88A32]/60" />
          <p className="text-sm font-semibold text-[#10110F]">No matching images found</p>
          <p className="text-xs text-[#6B706B]">
            Try clearing your search or switching back to &ldquo;All&rdquo;.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredItems.map((item) => {
            const isDeleting = deletingUrl === item.url;
            return (
              <div
                key={item.url}
                className="bg-white rounded-xs border border-[#10110F]/12 shadow-xs overflow-hidden flex flex-col justify-between group"
              >
                {/* Preview Thumbnail */}
                <div className="relative h-48 bg-[#F7F3E8]/60 flex items-center justify-center overflow-hidden border-b border-[#10110F]/10">
                  <img
                    src={normalizeImageUrl(item.url) || item.url}
                    alt={item.fileName}
                    onError={(e) => handleImageError(e)}
                    className="w-full h-full object-contain p-2 transition-transform duration-300 group-hover:scale-105"
                  />

                  {/* Source / Status Tags */}
                  <div className="absolute top-2 left-2 flex flex-wrap gap-1">
                    <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-[#10110F]/80 text-[#F7F3E8] rounded-xs">
                      {item.folder}
                    </span>
                    {item.persistedInDatabase && (
                      <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-emerald-700/90 text-white rounded-xs flex items-center gap-1">
                        <Server className="w-2.5 h-2.5" /> DB
                      </span>
                    )}
                    {item.sourceType === 'asset' && (
                      <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-[#B88A32] text-white rounded-xs">
                        Brand Asset
                      </span>
                    )}
                    {item.sourceType === 'missing-upload' && (
                      <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-red-600 text-white rounded-xs flex items-center gap-1">
                        <AlertTriangle className="w-2.5 h-2.5" /> Missing
                      </span>
                    )}
                  </div>

                  {/* Quick Hover Preview */}
                  <button
                    type="button"
                    onClick={() => setPreviewItem(item)}
                    title="View full image"
                    className="absolute bottom-2 right-2 p-1.5 rounded-xs bg-white/90 text-[#10110F] border border-[#10110F]/15 shadow-xs hover:bg-[#183D27] hover:text-white transition-colors cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Metadata & Actions */}
                <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
                  <div className="space-y-1">
                    <div
                      className="text-xs font-bold text-[#10110F] truncate"
                      title={item.fileName}
                    >
                      {item.fileName}
                    </div>
                    <div className="text-[11px] font-mono text-[#6B706B] truncate" title={item.url}>
                      {item.url}
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[#6B706B] pt-0.5">
                      <span className="flex items-center gap-1">
                        <HardDrive className="w-3 h-3" /> {formatBytes(item.sizeBytes)}
                      </span>
                      <span>
                        {item.updatedAt ? new Date(item.updatedAt).toLocaleDateString() : '—'}
                      </span>
                    </div>

                    {/* Live Usage Indicator */}
                    <div className="pt-1">
                      {item.usedIn.length > 0 ? (
                        <div className="text-[11px] bg-emerald-50 text-emerald-900 border border-emerald-200 px-2 py-1 rounded-xs leading-snug">
                          <span className="font-bold">Used in ({item.usedIn.length}):</span>{' '}
                          {item.usedIn.slice(0, 2).join(', ')}
                          {item.usedIn.length > 2 ? ` +${item.usedIn.length - 2} more` : ''}
                        </div>
                      ) : (
                        <div className="text-[11px] bg-amber-50 text-amber-800 border border-amber-200 px-2 py-1 rounded-xs">
                          Not linked to active product or banner
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card Buttons */}
                  <div className="flex items-center gap-2 pt-2 border-t border-[#10110F]/10">
                    <button
                      type="button"
                      onClick={() => handleCopyUrl(item.url)}
                      className="flex-1 py-1.5 px-2 rounded-xs border border-[#10110F]/15 text-[11px] font-bold uppercase tracking-wider text-[#10110F] hover:bg-[#F7F3E8] flex items-center justify-center gap-1 cursor-pointer"
                    >
                      {copiedUrl === item.url ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" /> Copy Path
                        </>
                      )}
                    </button>

                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Open in new tab"
                      className="py-1.5 px-2 rounded-xs border border-[#10110F]/15 text-[#10110F] hover:bg-[#F7F3E8] flex items-center justify-center"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>

                    {item.deletable ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteItem(item)}
                        disabled={isDeleting}
                        className="py-1.5 px-2.5 rounded-xs bg-red-600 text-white text-[11px] font-bold uppercase tracking-wider hover:bg-red-700 disabled:opacity-50 flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Delete</span>
                      </button>
                    ) : (
                      <span
                        title="Built-in brand asset cannot be deleted"
                        className="py-1.5 px-2 rounded-xs bg-[#10110F]/5 text-[#6B706B] text-[10px] font-semibold uppercase"
                      >
                        Protected
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteItem && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xs max-w-md w-full p-6 border border-[#10110F]/15 shadow-xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xs bg-red-100 text-red-700 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#10110F]">Delete Image Permanently?</h3>
                <p className="text-xs text-[#6B706B] mt-1">
                  This removes{' '}
                  <span className="font-mono font-semibold text-[#10110F]">
                    {confirmDeleteItem.fileName}
                  </span>{' '}
                  from Hostinger server disk and MariaDB storage.
                </p>
              </div>
            </div>

            {confirmDeleteItem.usedIn.length > 0 && (
              <div className="p-3 rounded-xs bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                <p className="font-bold">Warning: Currently used on your website:</p>
                <ul className="list-disc pl-4 space-y-0.5 text-[11px]">
                  {confirmDeleteItem.usedIn.map((loc) => (
                    <li key={loc}>{loc}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="h-32 bg-[#F7F3E8]/50 rounded-xs border border-[#10110F]/10 flex items-center justify-center p-2">
              <img
                src={confirmDeleteItem.url}
                alt={confirmDeleteItem.fileName}
                className="max-h-full max-w-full object-contain"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteItem(null)}
                disabled={Boolean(deletingUrl)}
                className="px-4 py-2 rounded-xs border border-[#10110F]/20 text-xs font-bold uppercase tracking-wider text-[#10110F] hover:bg-[#F7F3E8] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDeleteConfirmed(confirmDeleteItem)}
                disabled={Boolean(deletingUrl)}
                className="px-4 py-2 rounded-xs bg-red-600 text-white text-xs font-bold uppercase tracking-wider hover:bg-red-700 disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{deletingUrl ? 'Deleting...' : 'Yes, Delete Image'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Preview Modal */}
      {previewItem && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="bg-white rounded-xs max-w-3xl w-full p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#10110F]/10 pb-2">
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#10110F] truncate">
                  {previewItem.fileName}
                </div>
                <div className="text-xs font-mono text-[#6B706B] truncate">{previewItem.url}</div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="p-1.5 rounded-xs hover:bg-[#F7F3E8] text-[#10110F] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-[70vh] flex items-center justify-center bg-[#F7F3E8]/50 rounded-xs p-4">
              <img
                src={previewItem.url}
                alt={previewItem.fileName}
                className="max-h-[62vh] max-w-full object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
