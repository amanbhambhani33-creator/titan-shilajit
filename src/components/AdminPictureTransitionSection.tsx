import React, { useState } from 'react';
import {
  Image as ImageIcon,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Save,
  RotateCcw,
  CheckCircle2,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Sliders,
  Play,
  Layers,
  Smartphone,
  Upload,
  HardDrive,
  Zap,
  Loader2,
} from 'lucide-react';
import { HeroBannerConfig, DEFAULT_HERO_PICTURES } from '../context/StoreContentContext';
import { HeroSlideImage } from '../types';
import {
  normalizeImageUrl,
  handleImageError,
  prepareCrispImageDataUrl,
  uploadImageDataUrlToHostinger,
  downloadAndCacheImageUrl,
} from '../utils/imageUrl';
import { GoogleDriveImagePickerModal } from './GoogleDriveImagePickerModal';

interface AdminPictureTransitionSectionProps {
  hero: HeroBannerConfig;
  updateHeroBanner: (updates: Partial<HeroBannerConfig>) => void;
  showToast: (msg: string) => void;
}

const PRESET_PICTURES: Array<{ label: string; url: string; title: string; link: string }> = [
  {
    label: 'Titan Pure Himalayan Resin (20g Obsidian Jar)',
    url: 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=1920&q=85',
    title: 'Titan Pure Himalayan Shilajit Resin (20g Jar)',
    link: '/product/titan-shilajit-resin',
  },
  {
    label: 'Titan Honey Sticks — Classic Forest Honey (15 Sticks)',
    url: 'https://images.unsplash.com/photo-1587049352851-8d4e89133924?auto=format&fit=crop&w=1920&q=85',
    title: 'Titan Shilajit Honey Sticks — Classic Honey',
    link: '/product/titan-honey-sticks-classic',
  },
  {
    label: 'Titan Honey Sticks — 70% Dark Chocolate (15 Sticks)',
    url: 'https://images.unsplash.com/photo-1511381939415-e44015466834?auto=format&fit=crop&w=1920&q=85',
    title: 'Titan Shilajit Honey Sticks — Dark Chocolate',
    link: '/product/titan-honey-sticks-dark-chocolate',
  },
  {
    label: 'Titan Honey Sticks — Wild Strawberry (15 Sticks)',
    url: 'https://images.unsplash.com/photo-1464965911861-746a04b4bca6?auto=format&fit=crop&w=1920&q=85',
    title: 'Titan Shilajit Honey Sticks — Strawberry',
    link: '/product/titan-honey-sticks-strawberry',
  },
  {
    label: 'The Titan Vitality Ritual Box (Resin + Spoon + Sticks)',
    url: 'https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?auto=format&fit=crop&w=1920&q=85',
    title: 'The Titan Vitality Ritual Box Set',
    link: '/product/titan-vitality-ritual-box',
  },
  {
    label: 'Titan Honey Sticks Discovery Trio (30 Sticks Total)',
    url: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=1920&q=85',
    title: 'Titan Honey Sticks Discovery Trio Variety',
    link: '/product/titan-honey-sticks-trio',
  },
];

export const AdminPictureTransitionSection: React.FC<AdminPictureTransitionSectionProps> = ({
  hero,
  updateHeroBanner,
  showToast,
}) => {
  const pictures: HeroSlideImage[] =
    Array.isArray(hero.pictures) && hero.pictures.length > 0
      ? hero.pictures
      : DEFAULT_HERO_PICTURES;

  const [previewIdx, setPreviewIdx] = useState(0);
  const [newUrl, setNewUrl] = useState('');
  const [newMobileUrl, setNewMobileUrl] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newLink, setNewLink] = useState('/shop');
  const [showAddForm, setShowAddForm] = useState(false);
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const [driveBannerTarget, setDriveBannerTarget] = useState<{
    mode: 'new-desktop' | 'new-mobile' | 'slide-desktop' | 'slide-mobile';
    slideId?: string;
  } | null>(null);

  const autoplayInterval = hero.autoplayInterval || 7500;
  const transitionEffect = hero.transitionEffect || 'fade';
  const showWords = Boolean(hero.showWords);

  // Update whole pictures array
  const setPictures = (nextPictures: HeroSlideImage[]) => {
    updateHeroBanner({ pictures: nextPictures });
  };

  const handleUpdateSlide = (id: string, updates: Partial<HeroSlideImage>) => {
    const next = pictures.map((p) => (p.id === id ? { ...p, ...updates } : p));
    setPictures(next);
  };

  const handleRemoveSlide = (id: string) => {
    if (pictures.length <= 1) {
      showToast('At least one transition picture must remain.');
      return;
    }
    const next = pictures.filter((p) => p.id !== id);
    setPictures(next);
    if (previewIdx >= next.length) {
      setPreviewIdx(Math.max(0, next.length - 1));
    }
    showToast('Picture removed from transition.');
  };

  const handleMoveSlide = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= pictures.length) return;

    const copy = [...pictures];
    const temp = copy[index];
    copy[index] = copy[targetIndex];
    copy[targetIndex] = temp;

    setPictures(copy);
    setPreviewIdx(targetIndex);
  };

  const handleAddNewSlide = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUrl.trim()) {
      showToast('Please enter an image URL.');
      return;
    }

    const newSlide: HeroSlideImage = {
      id: `pic-${Date.now()}`,
      imageUrl: normalizeImageUrl(newUrl),
      mobileImageUrl: normalizeImageUrl(newMobileUrl) || undefined,
      title: newTitle.trim() || 'Himalayan Shilajit Picture',
      linkUrl: newLink.trim() || '/shop',
      altText: newTitle.trim() || 'Titan Shilajit Picture',
    };

    const next = [...pictures, newSlide];
    setPictures(next);
    setNewUrl('');
    setNewMobileUrl('');
    setNewTitle('');
    setShowAddForm(false);
    setPreviewIdx(next.length - 1);
    showToast('New picture added to transition slider!');
  };

  const handleAddPreset = (preset: typeof PRESET_PICTURES[0]) => {
    const newSlide: HeroSlideImage = {
      id: `pic-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      imageUrl: preset.url,
      title: preset.title,
      linkUrl: preset.link,
      altText: preset.title,
    };
    const next = [...pictures, newSlide];
    setPictures(next);
    setPreviewIdx(next.length - 1);
    showToast(`Added preset: "${preset.label}"`);
  };

  const handleResetDefaults = () => {
    setPictures(DEFAULT_HERO_PICTURES);
    updateHeroBanner({
      showWords: false,
      autoplayInterval: 7500,
      transitionEffect: 'fade',
      pictures: DEFAULT_HERO_PICTURES,
    });
    setPreviewIdx(0);
    showToast('Picture transition reset to factory defaults.');
  };

  const handleUploadBannerFile = async (
    file: File | undefined,
    target: { mode: 'new-desktop' | 'new-mobile' | 'slide-desktop' | 'slide-mobile'; slideId?: string }
  ) => {
    if (!file) return;
    setIsUploadingBanner(true);
    try {
      const dataUrl = await prepareCrispImageDataUrl(file, {
        maxDim: 2400,
        quality: 0.92,
      });
      if (!dataUrl) {
        showToast('Could not read banner image file.');
        return;
      }
      const uploaded = await uploadImageDataUrlToHostinger(dataUrl, file.name, 'banners');
      if (!uploaded.storedOnHostinger || !uploaded.url) {
        showToast(uploaded.error || 'Banner upload failed. Verify admin session.');
        return;
      }
      if (target.mode === 'new-desktop') setNewUrl(uploaded.url);
      else if (target.mode === 'new-mobile') setNewMobileUrl(uploaded.url);
      else if (target.mode === 'slide-desktop' && target.slideId) {
        handleUpdateSlide(target.slideId, { imageUrl: uploaded.url });
      } else if (target.mode === 'slide-mobile' && target.slideId) {
        handleUpdateSlide(target.slideId, { mobileImageUrl: uploaded.url });
      }
      showToast('High-resolution banner uploaded to Hostinger (/uploads/banners/...). Click Save to Cloud!');
    } finally {
      setIsUploadingBanner(false);
    }
  };

  const handleCacheBannerUrl = async (
    rawUrl: string,
    target: { mode: 'new-desktop' | 'slide-desktop' | 'slide-mobile'; slideId?: string }
  ) => {
    const clean = normalizeImageUrl(rawUrl);
    if (!clean || (!clean.startsWith('http://') && !clean.startsWith('https://'))) return;
    setIsUploadingBanner(true);
    try {
      const res = await downloadAndCacheImageUrl(clean, 'banner', 'banners');
      if (res.success && res.url) {
        if (target.mode === 'new-desktop') setNewUrl(res.url);
        else if (target.mode === 'slide-desktop' && target.slideId) {
          handleUpdateSlide(target.slideId, { imageUrl: res.url });
        } else if (target.mode === 'slide-mobile' && target.slideId) {
          handleUpdateSlide(target.slideId, { mobileImageUrl: res.url });
        }
        showToast('Banner cached permanently to Hostinger (/uploads/banners/...).');
      } else {
        showToast(res.error || 'Could not cache banner URL.');
      }
    } finally {
      setIsUploadingBanner(false);
    }
  };

  const activePreview = pictures[previewIdx] || pictures[0];

  return (
    <div className="bg-white p-6 sm:p-8 rounded-xs border-2 border-[#B88A32]/40 shadow-md space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#10110F]/10 pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#183D27]/10 text-[#183D27] text-[10px] font-bold uppercase tracking-widest mb-1 border border-[#183D27]/20">
            HERO SHOWCASE • PICTURE TRANSITION
          </div>
          <h3 className="font-serif text-2xl font-bold text-[#10110F]">
            Front Page Picture Transition Slider
          </h3>
          <p className="text-xs text-[#66704B]">
            Configure the transition pictures on the front page. No words required — pure luxury picture transition.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="px-3 py-1.5 rounded-xs border border-[#10110F]/20 text-xs font-semibold text-[#10110F] hover:bg-black/5 flex items-center gap-1.5 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#66704B]" />
            <span>Reset Defaults</span>
          </button>

          <button
            type="button"
            onClick={() => showToast('Picture transition settings saved to cloud!')}
            className="px-4 py-1.5 rounded-xs bg-[#183D27] text-[#F7F3E8] text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 hover:bg-[#10110F] transition-colors shadow-xs"
          >
            <Save className="w-3.5 h-3.5 text-[#D4B66A]" />
            <span>Save to Cloud</span>
          </button>
        </div>
      </div>

      {/* Live Interactive Preview Card */}
      <div className="bg-[#10110F] rounded-sm p-4 sm:p-5 border border-[#B88A32]/30 text-[#F7F3E8] space-y-3">
        <div className="flex items-center justify-between text-xs text-[#D4B66A] font-mono">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-bold tracking-wider uppercase text-[11px]">
              Live Front Page Preview ({pictures.length} Slides)
            </span>
          </div>
          <span>
            Slide {previewIdx + 1} of {pictures.length} • {transitionEffect.toUpperCase()} • {autoplayInterval / 1000}s
          </span>
        </div>

        {/* Preview Frame */}
        <div className="relative aspect-[16/9] sm:aspect-[21/9] w-full bg-[#0A0B0A] rounded-xs overflow-hidden border border-white/10 group">
          {activePreview && (
            <img
              key={normalizeImageUrl(activePreview.imageUrl)}
              src={normalizeImageUrl(activePreview.imageUrl)}
              alt={activePreview.altText || activePreview.title || 'Transition Preview'}
              referrerPolicy="no-referrer"
              onError={(e) => handleImageError(e)}
              className={`w-full h-full object-center animate-in fade-in duration-500 ${
                hero.mobileFit === 'cover' ? 'object-cover' : 'object-contain'
              }`}
            />
          )}

          {/* Subtle bottom label contrast */}
          <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none" />

          {/* Navigation Arrows inside preview */}
          {pictures.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setPreviewIdx((curr) => (curr - 1 + pictures.length) % pictures.length)
                }
                className="absolute left-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-[#10110F]/70 text-white hover:text-[#D4B66A] border border-white/20 transition-all cursor-pointer"
                title="Preview Previous"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setPreviewIdx((curr) => (curr + 1) % pictures.length)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-[#10110F]/70 text-white hover:text-[#D4B66A] border border-white/20 transition-all cursor-pointer"
                title="Preview Next"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}

          {/* Bottom Indicators in Preview */}
          <div className="absolute bottom-2.5 inset-x-0 flex items-center justify-center gap-1.5">
            {pictures.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setPreviewIdx(i)}
                className={`transition-all rounded-full ${
                  previewIdx === i ? 'w-5 h-1.5 bg-[#D4B66A]' : 'w-1.5 h-1.5 bg-white/40'
                }`}
              />
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-[#EEE8D7]/70 pt-1">
          <span className="truncate">
            Current Image Title: <strong className="text-white">{activePreview?.title || 'Pure Himalayan Shilajit'}</strong>
          </span>
          <span className="shrink-0 text-[#D4B66A]">
            Target Link: {activePreview?.linkUrl || 'None'}
          </span>
        </div>
      </div>

      {/* Transition Timing & Animation Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-[#F7F3E8] p-4 rounded-xs border border-[#10110F]/10">
        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-[#10110F] mb-1">
            Autoplay Carousel Speed
          </label>
          <select
            value={autoplayInterval}
            onChange={(e) => updateHeroBanner({ autoplayInterval: Number(e.target.value) })}
            className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs bg-white font-medium cursor-pointer"
          >
            <option value={6000}>6.0 Seconds (Standard)</option>
            <option value={7500}>7.5 Seconds (Calm • Recommended)</option>
            <option value={9000}>9.0 Seconds (Relaxed)</option>
            <option value={11000}>11.0 Seconds (Slow &amp; Cinematic)</option>
            <option value={14000}>14.0 Seconds (Ultra Slow Gallery)</option>
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-[#10110F] mb-1">
            Transition Animation Style
          </label>
          <select
            value={transitionEffect}
            onChange={(e) => updateHeroBanner({ transitionEffect: e.target.value as 'fade' | 'slide' })}
            className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs bg-white font-medium cursor-pointer"
          >
            <option value="fade">Smooth Dissolve / Crossfade</option>
            <option value="slide">Horizontal Eased Slide</option>
          </select>
        </div>

        <div className="flex flex-col justify-end">
          <label className="flex items-center gap-2 cursor-pointer bg-white px-3 py-2 rounded-xs border border-[#10110F]/20 min-h-[38px]">
            <input
              type="checkbox"
              checked={showWords}
              onChange={(e) => updateHeroBanner({ showWords: e.target.checked })}
              className="rounded-xs text-[#183D27] focus:ring-[#183D27]"
            />
            <span className="text-xs font-bold text-[#10110F]">
              Display Words Overlay (Default: OFF)
            </span>
          </label>
        </div>
      </div>

      {/* Mobile Device Automatic Adaptation Settings (iPhone & Samsung Galaxy) */}
      <div className="bg-[#183D27]/10 p-4 rounded-xs border border-[#183D27]/25 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-[#183D27] text-[#D4B66A] flex items-center justify-center shrink-0">
              <Smartphone className="w-4 h-4" />
            </div>
            <div>
              <h5 className="font-serif text-sm font-bold text-[#183D27] uppercase tracking-wider flex items-center gap-2">
                <span>Mobile Banner Auto-Adjustment</span>
                <span className="text-[9px] px-2 py-0.5 rounded-full bg-[#183D27] text-[#D4B66A] font-sans font-bold">
                  iPhone &amp; Samsung Ready
                </span>
              </h5>
              <p className="text-[11px] text-[#66704B]">
                Automatically adjusts aspect ratio and width so banner images and text never get cropped on smartphones.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#10110F] mb-1">
              Banner Image Fit (Desktop &amp; Mobile)
            </label>
            <select
              value={hero.mobileFit || 'auto'}
              onChange={(e) => updateHeroBanner({ mobileFit: e.target.value as any })}
              className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs bg-white font-medium cursor-pointer"
            >
              <option value="auto">Auto-Fit Exact Banner (Zero Crop &amp; Crisp • Recommended)</option>
              <option value="contain">Contain with Soft Aura (100% Complete Banner)</option>
              <option value="cover">Full Bleed Cover (Crops Edges to Fill Box)</option>
            </select>
            <span className="text-[10px] text-[#66704B] block mt-1">
              Auto-Fit matches your banner&apos;s exact aspect ratio on desktop and mobile so nothing gets cropped or blurred.
            </span>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#10110F] mb-1">
              Mobile Screen Aspect Ratio
            </label>
            <select
              value={hero.mobileAspectRatio || 'auto'}
              onChange={(e) => updateHeroBanner({ mobileAspectRatio: e.target.value as any })}
              className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs bg-white font-medium cursor-pointer"
            >
              <option value="auto">Auto-Detect Image Ratio (Exact Match)</option>
              <option value="16/9">16:9 Widescreen Landscape</option>
              <option value="4/3">4:3 Standard Mobile</option>
              <option value="1/1">1:1 Square</option>
              <option value="4/5">4:5 Vertical Portrait</option>
            </select>
            <span className="text-[10px] text-[#66704B] block mt-1">
              Auto-detect adjusts dynamically for every individual slide in the transition.
            </span>
          </div>
        </div>
      </div>

      {/* Picture Slides List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="font-serif text-lg font-bold text-[#10110F] flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-[#B88A32]" />
            <span>Active Transition Pictures ({pictures.length})</span>
          </h4>

          <button
            type="button"
            onClick={() => setShowAddForm(!showAddForm)}
            className="px-3 py-1.5 rounded-xs bg-[#183D27] text-[#F7F3E8] text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 hover:bg-[#10110F] transition-colors"
          >
            <Plus className="w-3.5 h-3.5 text-[#D4B66A]" />
            <span>{showAddForm ? 'Cancel Add' : 'Add Custom Picture'}</span>
          </button>
        </div>

        {/* Add New Slide Form Drawer */}
        {showAddForm && (
          <form
            onSubmit={handleAddNewSlide}
            className="bg-[#F7F3E8] p-4 sm:p-5 rounded-xs border-2 border-dashed border-[#B88A32] space-y-4 animate-in fade-in duration-200"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <h5 className="font-serif text-sm font-bold text-[#183D27] uppercase tracking-wider">
                Add New Picture to Transition
              </h5>
              <span className="text-[10px] font-mono text-[#66704B] bg-white/80 px-2 py-0.5 rounded-xs border border-black/5">
                Recommended: 1920 × 1080 px (16:9 Landscape) • Min: 1280 × 720 px
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#10110F] mb-1">
                  Image URL * (Upload File, Google Drive, or paste direct link)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  <input
                    type="text"
                    required
                    value={newUrl}
                    onChange={(e) => setNewUrl(e.target.value)}
                    placeholder="https://... or /uploads/banners/..."
                    className="flex-1 min-w-[180px] px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs bg-white font-mono"
                  />
                  <label className="px-2.5 py-2 rounded-xs bg-white hover:bg-[#EEE8D7] border border-[#10110F]/20 text-[10px] font-bold uppercase tracking-wider text-[#10110F] flex items-center gap-1 cursor-pointer shrink-0">
                    {isUploadingBanner ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3 text-[#183D27]" />}
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                      className="hidden"
                      disabled={isUploadingBanner}
                      onChange={(e) => {
                        handleUploadBannerFile(e.target.files?.[0], { mode: 'new-desktop' });
                        e.target.value = '';
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    disabled={isUploadingBanner}
                    onClick={() => setDriveBannerTarget({ mode: 'new-desktop' })}
                    className="px-2.5 py-2 rounded-xs bg-[#183D27] hover:bg-[#10110F] text-[#D4B66A] text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <HardDrive className="w-3 h-3" />
                    <span>Drive</span>
                  </button>
                  {newUrl.trim().startsWith('http') && (
                    <button
                      type="button"
                      disabled={isUploadingBanner}
                      onClick={() => handleCacheBannerUrl(newUrl, { mode: 'new-desktop' })}
                      className="px-2.5 py-2 rounded-xs bg-[#B88A32] hover:bg-[#D4B66A] text-[#10110F] text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer shrink-0"
                      title="Save permanent copy to Hostinger"
                    >
                      <Zap className="w-3 h-3" />
                      <span>Cache</span>
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#10110F] mb-1">
                  Target Link (When Clicked)
                </label>
                <input
                  type="text"
                  value={newLink}
                  onChange={(e) => setNewLink(e.target.value)}
                  placeholder="e.g. /shop or /why-titan"
                  className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs bg-white"
                />
              </div>

              <div className="sm:col-span-3">
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#10110F]">
                    Mobile-Specific Image URL (Optional for iPhone &amp; Samsung)
                  </label>
                  <span className="text-[9px] text-[#B88A32] font-semibold">4:5, 1:1 or 9:16 Portrait</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <input
                    type="text"
                    value={newMobileUrl}
                    onChange={(e) => setNewMobileUrl(e.target.value)}
                    placeholder="Leave empty to auto-fit desktop banner cleanly"
                    className="flex-1 min-w-[180px] px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs bg-white font-mono"
                  />
                  <label className="px-2.5 py-2 rounded-xs bg-white hover:bg-[#EEE8D7] border border-[#10110F]/20 text-[10px] font-bold uppercase tracking-wider text-[#10110F] flex items-center gap-1 cursor-pointer shrink-0">
                    <Upload className="w-3 h-3 text-[#183D27]" />
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                      className="hidden"
                      disabled={isUploadingBanner}
                      onChange={(e) => {
                        handleUploadBannerFile(e.target.files?.[0], { mode: 'new-mobile' });
                        e.target.value = '';
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    disabled={isUploadingBanner}
                    onClick={() => setDriveBannerTarget({ mode: 'new-mobile' })}
                    className="px-2.5 py-2 rounded-xs bg-[#183D27] hover:bg-[#10110F] text-[#D4B66A] text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <HardDrive className="w-3 h-3" />
                    <span>Drive</span>
                  </button>
                </div>
              </div>

              <div className="sm:col-span-3">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#10110F] mb-1">
                  Picture Description / Alt Text
                </label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Pure Himalayan Shilajit 20g Glass Jar"
                  className="w-full px-3 py-2 rounded-xs border border-[#10110F]/20 text-xs bg-white"
                />
              </div>
            </div>

            {/* Thumbnail Preview of New URL */}
            {newUrl.trim() && (
              <div className="flex items-center gap-3 p-2 bg-white rounded-xs border border-[#10110F]/10">
                <img
                  key={normalizeImageUrl(newUrl)}
                  src={normalizeImageUrl(newUrl)}
                  alt="Preview"
                  referrerPolicy="no-referrer"
                  className="w-24 h-12 object-contain bg-[#0A0B0A] rounded-xs border border-[#10110F]/10"
                  onError={(e) => handleImageError(e)}
                />
                <span className="text-[11px] text-[#66704B]">Uncropped crisp banner preview ready</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-3 py-1.5 rounded-xs border border-[#10110F]/20 text-xs font-semibold text-[#10110F]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-xs bg-[#183D27] text-[#F7F3E8] text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 hover:bg-[#10110F]"
              >
                <Plus className="w-3.5 h-3.5 text-[#D4B66A]" />
                <span>Confirm &amp; Add Slide</span>
              </button>
            </div>
          </form>
        )}

        {/* Existing Pictures List */}
        <div className="space-y-3">
          {pictures.map((slide, index) => (
            <div
              key={slide.id || index}
              className={`p-3.5 sm:p-4 rounded-xs border transition-all ${
                previewIdx === index
                  ? 'border-[#B88A32] bg-[#F7F3E8]/60 shadow-xs'
                  : 'border-[#10110F]/15 bg-white hover:border-[#10110F]/30'
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-center gap-4">
                {/* Index Pill & Thumbnail */}
                <div className="flex items-center gap-3 shrink-0">
                  <span className="w-6 h-6 rounded-full bg-[#183D27] text-[#D4B66A] font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                    {index + 1}
                  </span>

                  <div
                    onClick={() => setPreviewIdx(index)}
                    className="relative w-20 h-14 bg-black rounded-xs overflow-hidden border border-[#10110F]/20 cursor-pointer group"
                    title="Click to preview this slide above"
                  >
                    <img
                      key={normalizeImageUrl(slide.imageUrl)}
                      src={normalizeImageUrl(slide.imageUrl)}
                      alt={slide.title || 'Slide thumbnail'}
                      referrerPolicy="no-referrer"
                      onError={(e) => handleImageError(e)}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                    <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white text-[9px] font-bold uppercase">
                      View
                    </div>
                  </div>
                </div>

                {/* Form Fields for this slide */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1 min-w-0">
                  <div className="sm:col-span-2">
                    <label className="block text-[9px] font-bold uppercase tracking-wider text-[#66704B] mb-0.5">
                      Image URL (Desktop Banner)
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      <input
                        type="text"
                        value={slide.imageUrl}
                        onChange={(e) => handleUpdateSlide(slide.id, { imageUrl: normalizeImageUrl(e.target.value) })}
                        className="flex-1 min-w-[160px] px-2.5 py-1.5 rounded-xs border border-[#10110F]/20 text-xs font-mono bg-white"
                      />
                      <label className="px-2 py-1.5 rounded-xs bg-[#EEE8D7] hover:bg-stone-300 text-[#10110F] text-[9.5px] font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer shrink-0">
                        <Upload className="w-3 h-3 text-[#183D27]" />
                        <span>Upload</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                          className="hidden"
                          disabled={isUploadingBanner}
                          onChange={(e) => {
                            handleUploadBannerFile(e.target.files?.[0], {
                              mode: 'slide-desktop',
                              slideId: slide.id,
                            });
                            e.target.value = '';
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        disabled={isUploadingBanner}
                        onClick={() =>
                          setDriveBannerTarget({ mode: 'slide-desktop', slideId: slide.id })
                        }
                        className="px-2 py-1.5 rounded-xs bg-[#183D27] hover:bg-[#10110F] text-[#D4B66A] text-[9.5px] font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <HardDrive className="w-3 h-3" />
                        <span>Drive</span>
                      </button>
                      {slide.imageUrl.startsWith('http') && (
                        <button
                          type="button"
                          disabled={isUploadingBanner}
                          onClick={() =>
                            handleCacheBannerUrl(slide.imageUrl, {
                              mode: 'slide-desktop',
                              slideId: slide.id,
                            })
                          }
                          className="px-2 py-1.5 rounded-xs bg-[#B88A32] hover:bg-[#D4B66A] text-[#10110F] text-[9.5px] font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer shrink-0"
                          title="Save URL image onto Hostinger"
                        >
                          <Zap className="w-3 h-3" />
                          <span>Cache</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[9px] font-bold uppercase tracking-wider text-[#66704B] mb-0.5">
                      Target Link
                    </label>
                    <input
                      type="text"
                      value={slide.linkUrl || ''}
                      onChange={(e) => handleUpdateSlide(slide.id, { linkUrl: e.target.value })}
                      placeholder="/shop"
                      className="w-full px-2.5 py-1.5 rounded-xs border border-[#10110F]/20 text-xs bg-white"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <div className="flex items-center justify-between mb-0.5">
                      <label className="block text-[9px] font-bold uppercase tracking-wider text-[#66704B]">
                        Mobile-Specific Image URL (Optional)
                      </label>
                      <span className="text-[9px] text-[#B88A32] font-semibold">iPhone &amp; Samsung</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <input
                        type="text"
                        value={slide.mobileImageUrl || ''}
                        onChange={(e) => handleUpdateSlide(slide.id, { mobileImageUrl: normalizeImageUrl(e.target.value) })}
                        placeholder="Leave blank to auto-fit desktop banner cleanly"
                        className="flex-1 min-w-[160px] px-2.5 py-1.5 rounded-xs border border-[#10110F]/20 text-xs font-mono bg-white"
                      />
                      <label className="px-2 py-1.5 rounded-xs bg-[#EEE8D7] hover:bg-stone-300 text-[#10110F] text-[9.5px] font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer shrink-0">
                        <Upload className="w-3 h-3 text-[#183D27]" />
                        <span>Upload</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                          className="hidden"
                          disabled={isUploadingBanner}
                          onChange={(e) => {
                            handleUploadBannerFile(e.target.files?.[0], {
                              mode: 'slide-mobile',
                              slideId: slide.id,
                            });
                            e.target.value = '';
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        disabled={isUploadingBanner}
                        onClick={() =>
                          setDriveBannerTarget({ mode: 'slide-mobile', slideId: slide.id })
                        }
                        className="px-2 py-1.5 rounded-xs bg-[#183D27] hover:bg-[#10110F] text-[#D4B66A] text-[9.5px] font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <HardDrive className="w-3 h-3" />
                        <span>Drive</span>
                      </button>
                    </div>
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-[9px] font-bold uppercase tracking-wider text-[#66704B] mb-0.5">
                      Description / Alt Label
                    </label>
                    <input
                      type="text"
                      value={slide.title || ''}
                      onChange={(e) =>
                        handleUpdateSlide(slide.id, {
                          title: e.target.value,
                          altText: e.target.value,
                        })
                      }
                      placeholder="Slide Description"
                      className="w-full px-2.5 py-1.5 rounded-xs border border-[#10110F]/20 text-xs bg-white"
                    />
                  </div>
                </div>

                {/* Reorder and Delete Actions */}
                <div className="flex md:flex-col items-center justify-end gap-1.5 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-[#10110F]/10">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => handleMoveSlide(index, 'up')}
                      className="p-1.5 rounded-xs border border-[#10110F]/20 hover:bg-black/5 disabled:opacity-30 disabled:cursor-not-allowed"
                      title="Move slide up"
                    >
                      <ArrowUp className="w-3.5 h-3.5 text-[#10110F]" />
                    </button>
                    <button
                      type="button"
                      disabled={index === pictures.length - 1}
                      onClick={() => handleMoveSlide(index, 'down')}
                      className="p-1.5 rounded-xs border border-[#10110F]/20 hover:bg-black/5 disabled:opacity-30 disabled:cursor-not-allowed"
                      title="Move slide down"
                    >
                      <ArrowDown className="w-3.5 h-3.5 text-[#10110F]" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveSlide(slide.id)}
                    className="p-1.5 rounded-xs border border-red-200 text-red-600 hover:bg-red-50 transition-colors"
                    title="Delete slide"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Image Presets Library */}
      <div className="p-4 bg-[#F7F3E8] rounded-xs border border-[#10110F]/10 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#183D27]">
            Instant Image Preset Library (1-Click Add)
          </span>
          <span className="text-[10px] text-[#66704B]">Click to append to transition</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {PRESET_PICTURES.map((preset, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleAddPreset(preset)}
              className="flex flex-col items-center p-2 rounded-xs bg-white border border-[#10110F]/10 hover:border-[#B88A32] hover:shadow-xs transition-all text-left group cursor-pointer"
            >
              <img
                src={preset.url}
                alt={preset.label}
                className="w-full aspect-[4/3] object-cover rounded-xs mb-1.5 group-hover:scale-102 transition-transform"
              />
              <span className="text-[10px] font-bold text-[#10110F] leading-tight text-center truncate w-full">
                {preset.label}
              </span>
            </button>
          ))}
        </div>
      </div>
      <GoogleDriveImagePickerModal
        isOpen={driveBannerTarget !== null}
        onClose={() => setDriveBannerTarget(null)}
        maxSelect={1}
        uploadFolder="banners"
        title="Choose or Upload Banner Image (Google Drive)"
        onSuccessToast={(msg) => showToast(msg)}
        onSelectUrls={(urls) => {
          const picked = urls[0];
          if (!picked || !driveBannerTarget) return;
          if (driveBannerTarget.mode === 'new-desktop') setNewUrl(picked);
          else if (driveBannerTarget.mode === 'new-mobile') setNewMobileUrl(picked);
          else if (driveBannerTarget.mode === 'slide-desktop' && driveBannerTarget.slideId) {
            handleUpdateSlide(driveBannerTarget.slideId, { imageUrl: picked });
          } else if (driveBannerTarget.mode === 'slide-mobile' && driveBannerTarget.slideId) {
            handleUpdateSlide(driveBannerTarget.slideId, { mobileImageUrl: picked });
          }
          setDriveBannerTarget(null);
        }}
      />
    </div>
  );
};
export default AdminPictureTransitionSection;
