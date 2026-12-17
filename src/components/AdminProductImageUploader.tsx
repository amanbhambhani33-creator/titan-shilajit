import React, { useRef, useState } from 'react';
import { Upload, X, Image as ImageIcon, Plus, ArrowLeft, ArrowRight, Check, Star, RefreshCw } from 'lucide-react';
import {
  handleImageError,
  uploadImageDataUrlToHostinger,
  prepareCrispImageDataUrl,
} from '../utils/imageUrl';

interface AdminProductImageUploaderProps {
  images: string[];
  onChange: (images: string[]) => void;
  coverImage?: string;
  onCoverChange?: (url: string) => void;
  maxImages?: number;
  uploadFolder?: string;
}

export const AdminProductImageUploader: React.FC<AdminProductImageUploaderProps> = ({
  images,
  onChange,
  coverImage,
  onCoverChange,
  maxImages = 6,
  uploadFolder = 'products',
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const coverFileInputRef = useRef<HTMLInputElement | null>(null);
  const slotReplaceInputRef = useRef<HTMLInputElement | null>(null);

  const [targetSlotIdx, setTargetSlotIdx] = useState<number | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const safeImages = Array.isArray(images) ? images.filter(Boolean) : [];
  const currentCover = coverImage || safeImages[0] || '';

  const processAndUploadFiles = async (files: FileList | null, mode: 'append' | 'cover' | 'slot') => {
    if (!files || files.length === 0) return;

    const targetMaxDim = uploadFolder.includes('banner') ? 2400 : 1800;

    if (mode === 'append') {
      const remainingSlots = maxImages - safeImages.length;
      if (remainingSlots <= 0) {
        setUploadNotice(`Maximum of ${maxImages} images already reached.`);
        setTimeout(() => setUploadNotice(null), 3000);
        return;
      }

      setIsProcessing(true);
      setUploadNotice('Uploading high-resolution image(s) to server storage...');
      const filesToProcess = (Array.from(files) as File[]).slice(0, remainingSlots);
      try {
        const processedUrls: string[] = [];
        let uploadedCount = 0;
        let lastError = '';
        for (const file of filesToProcess) {
          const dataUrl = await prepareCrispImageDataUrl(file, {
            maxDim: targetMaxDim,
            quality: 0.92,
          });
          const uploaded = await uploadImageDataUrlToHostinger(dataUrl, file.name, uploadFolder);
          if (uploaded.storedOnHostinger && uploaded.url) {
            processedUrls.push(uploaded.url);
            uploadedCount += 1;
          } else {
            lastError = uploaded.error || 'Server upload failed';
          }
        }
        if (processedUrls.length > 0) {
          const updated = [...safeImages, ...processedUrls].slice(0, maxImages);
          onChange(updated);
          if (onCoverChange && updated[0]) {
            onCoverChange(updated[0]);
          }
          setUploadNotice(
            `Uploaded ${uploadedCount} image(s) permanently. Click Save Product to publish.`
          );
        } else {
          setUploadNotice(
            `Could not upload image (${lastError}). Please verify admin sign-in and try again.`
          );
        }
      } catch {
        setUploadNotice('Failed to process image file.');
      } finally {
        setIsProcessing(false);
        setTimeout(() => setUploadNotice(null), 5000);
      }
      return;
    }

    const file = files[0];
    if (!file) return;

    setIsProcessing(true);
    setUploadNotice('Uploading high-resolution image to server storage...');
    try {
      const dataUrl = await prepareCrispImageDataUrl(file, {
        maxDim: targetMaxDim,
        quality: 0.92,
      });
      const uploaded = await uploadImageDataUrlToHostinger(dataUrl, file.name, uploadFolder);
      if (!uploaded.storedOnHostinger || !uploaded.url) {
        setUploadNotice(
          `Could not upload image (${uploaded.error || 'Server upload failed'}). Please verify admin sign-in.`
        );
        return;
      }

      if (mode === 'cover') {
        const next = [...safeImages];
        if (next.length > 0) {
          next[0] = uploaded.url;
        } else {
          next.push(uploaded.url);
        }
        onChange(next);
        if (onCoverChange) {
          onCoverChange(uploaded.url);
        }
        setUploadNotice('Cover image uploaded permanently! Click Save Product to publish.');
      } else if (mode === 'slot' && targetSlotIdx !== null) {
        const next = [...safeImages];
        if (targetSlotIdx < next.length) {
          next[targetSlotIdx] = uploaded.url;
        } else {
          next.push(uploaded.url);
        }
        onChange(next.slice(0, maxImages));
        if (targetSlotIdx === 0 && onCoverChange) {
          onCoverChange(uploaded.url);
        }
        setUploadNotice(`Image #${Math.min(targetSlotIdx + 1, next.length)} uploaded! Click Save Product to publish.`);
      }
    } catch {
      setUploadNotice('Failed to upload image file.');
    } finally {
      setIsProcessing(false);
      setTargetSlotIdx(null);
      setTimeout(() => setUploadNotice(null), 5000);
    }
  };

  const handleClearCover = () => {
    const next = [...safeImages];
    next.splice(0, 1);
    onChange(next);
    if (onCoverChange) {
      onCoverChange(next[0] || '');
    }
  };

  const handleSetAsCover = (index: number) => {
    if (index === 0 || index >= safeImages.length) return;
    const next = [...safeImages];
    const [target] = next.splice(index, 1);
    next.unshift(target);
    onChange(next);
    if (onCoverChange) {
      onCoverChange(target);
    }
    setUploadNotice('Image set as primary Cover Image!');
    setTimeout(() => setUploadNotice(null), 2500);
  };

  const handleRemoveImage = (indexToRemove: number) => {
    const updated = safeImages.filter((_, idx) => idx !== indexToRemove);
    onChange(updated);
    if (indexToRemove === 0 && onCoverChange) {
      onCoverChange(updated[0] || '');
    }
  };

  const handleMoveImage = (index: number, direction: 'left' | 'right') => {
    const newIdx = direction === 'left' ? index - 1 : index + 1;
    if (newIdx < 0 || newIdx >= safeImages.length) return;
    const next = [...safeImages];
    const temp = next[index];
    next[index] = next[newIdx];
    next[newIdx] = temp;
    onChange(next);
    if (onCoverChange && next[0]) {
      onCoverChange(next[0]);
    }
  };

  return (
    <div className="space-y-4 bg-[#F7F3E8]/90 p-4 sm:p-5 rounded-xs border border-[#10110F]/15">
      {/* Header Info */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ImageIcon className="w-4 h-4 text-[#183D27]" />
          <span className="text-xs font-bold uppercase tracking-wider text-[#10110F]">
            Product Images &amp; Cover Photo Upload
          </span>
        </div>
        <span
          className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-xs ${
            safeImages.length === maxImages
              ? 'bg-amber-100 text-amber-800'
              : 'bg-[#183D27]/10 text-[#183D27]'
          }`}
        >
          {safeImages.length} of {maxImages} images
        </span>
      </div>

      {/* DEDICATED COVER IMAGE UPLOAD WITH LIVE PREVIEW */}
      <div className="p-3.5 bg-white rounded-xs border-2 border-[#183D27] shadow-xs space-y-2.5">
        <div className="flex items-center justify-between flex-wrap gap-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#10110F]">
            <Star className="w-4 h-4 text-[#B88A32] fill-[#B88A32]" />
            <span className="uppercase tracking-wider">
              Cover Image (Primary Storefront Photo)
            </span>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#183D27] bg-[#183D27]/10 px-2 py-0.5 rounded-xs">
            {currentCover ? '✓ Active Cover Uploaded' : 'Primary Photo'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Live Cover Thumbnail Preview */}
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xs border-2 border-[#183D27]/40 bg-[#F7F3E8] overflow-hidden shrink-0 flex items-center justify-center relative">
            {currentCover ? (
              <img
                key={currentCover}
                src={currentCover}
                alt="Product Cover"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain p-0.5"
                onError={(e) => handleImageError(e)}
              />
            ) : (
              <div className="text-center p-1">
                <ImageIcon className="w-5 h-5 text-gray-400 mx-auto mb-0.5" />
                <span className="text-[8.5px] text-gray-500 font-bold uppercase block">
                  No Cover
                </span>
              </div>
            )}
          </div>

          <div className="flex-1 space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={coverFileInputRef}
                type="file"
                accept="image/png, image/jpeg, image/webp"
                onChange={async (e) => {
                  await processAndUploadFiles(e.target.files, 'cover');
                  e.target.value = '';
                }}
                className="hidden"
                disabled={isProcessing}
              />
              <button
                type="button"
                onClick={() => coverFileInputRef.current?.click()}
                disabled={isProcessing}
                className="px-4 py-2 rounded-xs bg-[#183D27] hover:bg-[#10110F] text-[#D4B66A] text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors disabled:opacity-40 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{isProcessing ? 'Uploading...' : currentCover ? 'Replace Cover Image' : 'Upload Cover Image'}</span>
              </button>

              {safeImages[0] && (
                <button
                  type="button"
                  onClick={handleClearCover}
                  className="px-3 py-2 text-red-600 hover:bg-red-50 border border-red-200 rounded-xs text-[11px] font-bold uppercase cursor-pointer"
                  title="Remove cover image"
                >
                  Remove Cover
                </button>
              )}
            </div>
            <p className="text-[10px] text-[#66704B] leading-tight">
              Upload PNG, JPG, or WebP directly from your device. Stored permanently on server disk.
            </p>
          </div>
        </div>
      </div>

      {/* BULK GALLERY UPLOAD BUTTON */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white p-3 rounded-xs border border-[#10110F]/15">
        <div>
          <span className="block text-[11px] font-bold uppercase tracking-wider text-[#10110F]">
            Upload Gallery Photos
          </span>
          <span className="text-[10px] text-[#66704B]">
            Select one or multiple images from your computer or phone to populate gallery slots.
          </span>
        </div>

        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png, image/jpeg, image/webp"
            multiple
            onChange={async (e) => {
              await processAndUploadFiles(e.target.files, 'append');
              e.target.value = '';
            }}
            className="hidden"
            disabled={safeImages.length >= maxImages || isProcessing}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={safeImages.length >= maxImages || isProcessing}
            className="px-4 py-2 rounded-xs bg-[#B88A32] hover:bg-[#D4B66A] text-[#10110F] text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40 cursor-pointer shrink-0 shadow-xs"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{isProcessing ? 'Uploading...' : 'Upload Product Photos'}</span>
          </button>
        </div>
      </div>

      {uploadNotice && (
        <div className="text-[11px] font-semibold text-[#183D27] bg-[#183D27]/10 p-2.5 rounded-xs border border-[#183D27]/20 flex items-center gap-1.5 animate-fadeIn">
          <Check className="w-3.5 h-3.5 text-[#25D366]" />
          <span>{uploadNotice}</span>
        </div>
      )}

      {/* Hidden single-slot upload input */}
      <input
        ref={slotReplaceInputRef}
        type="file"
        accept="image/png, image/jpeg, image/webp"
        onChange={async (e) => {
          await processAndUploadFiles(e.target.files, 'slot');
          e.target.value = '';
        }}
        className="hidden"
        disabled={isProcessing}
      />

      {/* GALLERY VISUAL GRID */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[11px] font-bold uppercase text-[#66704B]">
            Gallery Slots (Slot 1 is the Cover Image):
          </span>
          <span className="text-[10px] text-[#66704B]">
            Click any slot to upload or replace its image file.
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {Array.from({ length: maxImages }).map((_, index) => {
            const imgUrl = safeImages[index];
            const isCover = index === 0;

            if (imgUrl) {
              return (
                <div
                  key={index}
                  className={`relative group aspect-square rounded-xs overflow-hidden border-2 bg-stone-900 flex flex-col justify-between ${
                    isCover
                      ? 'border-[#B88A32] ring-2 ring-[#B88A32]/40 shadow-sm'
                      : 'border-[#10110F]/20 hover:border-[#183D27]'
                  }`}
                >
                  <img
                    key={imgUrl}
                    src={imgUrl}
                    alt={`Image ${index + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain p-1 bg-white"
                    onError={(e) => handleImageError(e)}
                  />

                  {/* Header Badge */}
                  <div className="absolute top-1 left-1 right-1 flex items-center justify-between pointer-events-none">
                    <span
                      className={`text-[8.5px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-xs shadow-xs ${
                        isCover
                          ? 'bg-[#B88A32] text-[#10110F]'
                          : 'bg-black/75 text-white'
                      }`}
                    >
                      {isCover ? '★ Cover' : `#${index + 1}`}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleRemoveImage(index)}
                      aria-label={`Remove image ${index + 1}`}
                      className="p-1 rounded-full bg-red-600/90 text-white hover:bg-red-700 pointer-events-auto transition-colors cursor-pointer shadow-xs"
                      title="Remove image"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>

                  {/* Quick Action Overlay on Hover */}
                  <div className="absolute bottom-1 inset-x-1 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-black/85 p-1 rounded-xs">
                    {!isCover && (
                      <button
                        type="button"
                        onClick={() => handleSetAsCover(index)}
                        className="w-full py-0.5 text-[8.5px] font-bold uppercase tracking-wider bg-[#B88A32] text-[#10110F] hover:bg-[#D4B66A] rounded-xs cursor-pointer"
                      >
                        ★ Set As Cover
                      </button>
                    )}
                    <div className="flex items-center justify-between px-0.5">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => handleMoveImage(index, 'left')}
                        className="text-white hover:text-[#D4B66A] disabled:opacity-20 cursor-pointer p-0.5"
                        title="Move Left"
                      >
                        <ArrowLeft className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={isProcessing}
                        onClick={() => {
                          setTargetSlotIdx(index);
                          slotReplaceInputRef.current?.click();
                        }}
                        className="text-[8px] text-[#D4B66A] uppercase hover:underline cursor-pointer flex items-center gap-0.5"
                      >
                        <RefreshCw className="w-2.5 h-2.5" />
                        <span>Replace</span>
                      </button>
                      <button
                        type="button"
                        disabled={index === safeImages.length - 1}
                        onClick={() => handleMoveImage(index, 'right')}
                        className="text-white hover:text-[#D4B66A] disabled:opacity-20 cursor-pointer p-0.5"
                        title="Move Right"
                      >
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            }

            // Empty Slot (direct file upload)
            return (
              <button
                key={index}
                type="button"
                disabled={isProcessing}
                onClick={() => {
                  setTargetSlotIdx(index);
                  slotReplaceInputRef.current?.click();
                }}
                className="aspect-square rounded-xs border-2 border-dashed border-[#10110F]/20 hover:border-[#183D27] hover:bg-white/60 flex flex-col items-center justify-center p-2 text-center transition-all group cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-4 h-4 text-[#66704B] group-hover:text-[#183D27] group-hover:scale-110 transition-transform mb-1" />
                <span className="text-[10px] font-bold text-[#66704B] group-hover:text-[#10110F]">
                  {index === 0 ? 'Upload Cover' : `Slot ${index + 1}`}
                </span>
                <span className="text-[8px] text-[#183D27] font-semibold bg-[#183D27]/10 px-1.5 py-0.5 rounded-xs mt-1">
                  Upload File
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default AdminProductImageUploader;
