import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Search,
  RefreshCw,
  Upload,
  Check,
  FolderOpen,
  Image as ImageIcon,
  Loader2,
  AlertCircle,
  HardDrive,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import {
  initGoogleSheetsAuth,
  getCachedGoogleUserEmail,
  hasInMemoryGoogleToken,
  googleWorkspaceSignIn,
  googleSheetsSignOut,
  getGoogleWorkspaceAccessToken,
  NeedsGoogleAuthError,
} from '../utils/googleSheetsAuth';
import {
  DriveImageFile,
  TITAN_DRIVE_FOLDER_NAME,
  ensureTitanDriveFolder,
  listDriveImages,
  uploadImageToGoogleDrive,
  fetchDriveFileDataUrl,
  fetchDrivePreviewObjectUrl,
} from '../utils/googleDriveImages';
import { uploadImageDataUrlToHostinger } from '../utils/imageUrl';

interface GoogleDriveImagePickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectUrls: (urls: string[]) => void;
  maxSelect?: number;
  uploadFolder?: string;
  title?: string;
  onSuccessToast?: (msg: string) => void;
}

const GoogleLogoSvg: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
    />
  </svg>
);

const DriveThumbnail: React.FC<{
  file: DriveImageFile;
  accessToken: string | null;
}> = ({ file, accessToken }) => {
  const [src, setSrc] = useState<string>(file.thumbnailLink || '');
  const [triedBearer, setTriedBearer] = useState(false);
  const objectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    setSrc(file.thumbnailLink || '');
    setTriedBearer(false);
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, [file.id, file.thumbnailLink]);

  useEffect(() => {
    if (!file.thumbnailLink && accessToken && !triedBearer) {
      setTriedBearer(true);
      fetchDrivePreviewObjectUrl(accessToken, file).then((objUrl) => {
        if (objUrl) {
          objectUrlRef.current = objUrl;
          setSrc(objUrl);
        }
      });
    }
  }, [accessToken, file, triedBearer]);

  const handleThumbError = () => {
    if (!triedBearer && accessToken) {
      setTriedBearer(true);
      fetchDrivePreviewObjectUrl(accessToken, file).then((objUrl) => {
        if (objUrl) {
          objectUrlRef.current = objUrl;
          setSrc(objUrl);
        } else {
          setSrc('');
        }
      });
    } else {
      setSrc('');
    }
  };

  if (!src) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center text-stone-400 p-2">
        <ImageIcon className="w-6 h-6 mb-1" />
        <span className="text-[9px] font-mono text-center truncate w-full">{file.name}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={file.name}
      referrerPolicy="no-referrer"
      onError={handleThumbError}
      className="w-full h-full object-contain"
    />
  );
};

export const GoogleDriveImagePickerModal: React.FC<GoogleDriveImagePickerModalProps> = ({
  isOpen,
  onClose,
  onSelectUrls,
  maxSelect = 1,
  uploadFolder = 'products',
  title = 'Google Drive Product Photos',
  onSuccessToast,
}) => {
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const [googleEmail, setGoogleEmail] = useState<string | null>(() => getCachedGoogleUserEmail());
  const [hasToken, setHasToken] = useState<boolean>(() => hasInMemoryGoogleToken());
  const [isConnecting, setIsConnecting] = useState(false);

  const [activeTab, setActiveTab] = useState<'browse' | 'upload'>('browse');
  const [folderScope, setFolderScope] = useState<'all' | 'titan'>('all');
  const [titanFolderId, setTitanFolderId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [files, setFiles] = useState<DriveImageFile[]>([]);
  const [nextPageToken, setNextPageToken] = useState<string | undefined>(undefined);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isImporting, setIsImporting] = useState(false);

  // Pending upload state (requires explicit confirmation before Drive write)
  const [pendingUploadFiles, setPendingUploadFiles] = useState<File[]>([]);
  const [pendingUploadPreviews, setPendingUploadPreviews] = useState<string[]>([]);
  const [alsoApplyToProduct, setAlsoApplyToProduct] = useState(true);
  const [isUploadingToDrive, setIsUploadingToDrive] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [needsDriveReauth, setNeedsDriveReauth] = useState(false);

  useEffect(() => {
    const unsub = initGoogleSheetsAuth((u) => {
      setGoogleEmail(u?.email || null);
      setHasToken(hasInMemoryGoogleToken());
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setStatusMsg(null);
    setSelectedIds([]);
    setPendingUploadFiles([]);
    setPendingUploadPreviews([]);
    const tokenOk = hasInMemoryGoogleToken();
    setHasToken(tokenOk);
    setGoogleEmail(getCachedGoogleUserEmail());
    if (tokenOk) {
      loadDriveFiles({ reset: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, folderScope]);

  // Revoke local object previews when pending upload files change
  useEffect(() => {
    const urls = pendingUploadFiles.map((f) => URL.createObjectURL(f));
    setPendingUploadPreviews(urls);
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [pendingUploadFiles]);

  if (!isOpen) return null;

  const getTokenSafe = (): string | null => {
    try {
      const token = getGoogleWorkspaceAccessToken();
      setNeedsDriveReauth(false);
      return token;
    } catch (err) {
      if (err instanceof NeedsGoogleAuthError) {
        setHasToken(false);
        setNeedsDriveReauth(true);
        setErrorMsg(err.message);
      }
      return null;
    }
  };

  const handleGoogleSignIn = async () => {
    setIsConnecting(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const { user } = await googleWorkspaceSignIn();
      setGoogleEmail(user.email || null);
      setHasToken(true);
      setNeedsDriveReauth(false);
      await loadDriveFiles({ reset: true });
    } catch (err: any) {
      const msg = err?.message || 'Google sign-in was cancelled or failed.';
      if (!msg.toLowerCase().includes('popup-closed')) {
        setErrorMsg(msg);
      }
    } finally {
      setIsConnecting(false);
    }
  };

  const handleGoogleSignOut = async () => {
    await googleSheetsSignOut();
    setHasToken(false);
    setGoogleEmail(null);
    setFiles([]);
    setTitanFolderId(null);
    setNeedsDriveReauth(false);
    setErrorMsg(null);
  };

  const loadDriveFiles = async ({
    reset = true,
    pageTokenOverride,
    searchOverride,
  }: {
    reset?: boolean;
    pageTokenOverride?: string;
    searchOverride?: string;
  } = {}) => {
    const token = getTokenSafe();
    if (!token) return;

    setIsLoadingFiles(true);
    setErrorMsg(null);
    try {
      let targetFolderId: string | undefined;
      if (folderScope === 'titan') {
        if (titanFolderId) {
          targetFolderId = titanFolderId;
        } else {
          const folder = await ensureTitanDriveFolder(token, TITAN_DRIVE_FOLDER_NAME);
          setTitanFolderId(folder.id);
          targetFolderId = folder.id;
        }
      }

      const result = await listDriveImages(token, {
        searchQuery: searchOverride !== undefined ? searchOverride : searchQuery,
        folderId: targetFolderId,
        pageToken: reset ? undefined : pageTokenOverride,
        pageSize: 24,
      });

      setFiles((prev) => (reset ? result.files : [...prev, ...result.files]));
      setNextPageToken(result.nextPageToken);
      setNeedsDriveReauth(false);
    } catch (err: any) {
      if (err instanceof NeedsGoogleAuthError) {
        setHasToken(false);
        setNeedsDriveReauth(true);
        setErrorMsg(err.message);
      } else {
        setErrorMsg(err?.message || 'Could not load Google Drive images.');
      }
    } finally {
      setIsLoadingFiles(false);
    }
  };

  const toggleSelectFile = (id: string) => {
    setErrorMsg(null);
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (maxSelect <= 1) {
        return [id];
      }
      if (prev.length >= maxSelect) {
        setErrorMsg(`You can select up to ${maxSelect} image(s) for this slot.`);
        return prev;
      }
      return [...prev, id];
    });
  };

  const handleImportSelectedToHostinger = async () => {
    const token = getTokenSafe();
    if (!token) return;
    if (selectedIds.length === 0) return;

    const chosen = files.filter((f) => selectedIds.includes(f.id));
    setIsImporting(true);
    setErrorMsg(null);
    setStatusMsg(`Downloading ${chosen.length} image(s) from Google Drive & holding on Hostinger...`);

    try {
      const savedHostingerUrls: string[] = [];
      for (const file of chosen) {
        const dataUrl = await fetchDriveFileDataUrl(token, file.id, file.mimeType);
        const uploaded = await uploadImageDataUrlToHostinger(dataUrl, file.name, uploadFolder);
        if (!uploaded.storedOnHostinger || !uploaded.url) {
          throw new Error(
            uploaded.error ||
              `Failed to hold "${file.name}" on Hostinger /uploads. Verify admin login & server permissions.`
          );
        }
        savedHostingerUrls.push(uploaded.url);
      }

      onSelectUrls(savedHostingerUrls);
      onSuccessToast?.(
        `Imported ${savedHostingerUrls.length} Google Drive photo(s) and saved permanently on Hostinger (/uploads/...).`
      );
      onClose();
    } catch (err: any) {
      if (err instanceof NeedsGoogleAuthError) {
        setHasToken(false);
        setNeedsDriveReauth(true);
      }
      setErrorMsg(err?.message || 'Could not import selected Drive image(s).');
      setStatusMsg(null);
    } finally {
      setIsImporting(false);
    }
  };

  const handlePickFilesForDriveUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files || []) as File[];
    e.target.value = '';
    if (picked.length === 0) return;
    setErrorMsg(null);
    setStatusMsg(null);
    setPendingUploadFiles(picked.slice(0, Math.max(1, maxSelect)));
  };

  const handleConfirmUploadToDrive = async () => {
    const token = getTokenSafe();
    if (!token || pendingUploadFiles.length === 0) return;

    setIsUploadingToDrive(true);
    setErrorMsg(null);
    setStatusMsg(`Uploading ${pendingUploadFiles.length} image(s) to Google Drive folder "${TITAN_DRIVE_FOLDER_NAME}"...`);

    try {
      let folderId = titanFolderId;
      if (!folderId) {
        const folder = await ensureTitanDriveFolder(token, TITAN_DRIVE_FOLDER_NAME);
        folderId = folder.id;
        setTitanFolderId(folder.id);
      }

      const uploadedDriveFiles: DriveImageFile[] = [];
      const hostingerUrls: string[] = [];

      for (const file of pendingUploadFiles) {
        const driveFile = await uploadImageToGoogleDrive(token, file, file.name, folderId);
        uploadedDriveFiles.push(driveFile);

        if (alsoApplyToProduct) {
          const dataUrl = await fetchDriveFileDataUrl(token, driveFile.id, driveFile.mimeType);
          const up = await uploadImageDataUrlToHostinger(dataUrl, driveFile.name, uploadFolder);
          if (!up.storedOnHostinger || !up.url) {
            throw new Error(
              up.error ||
                `Uploaded "${file.name}" to Google Drive, but could not hold copy on Hostinger /uploads.`
            );
          }
          hostingerUrls.push(up.url);
        }
      }

      setPendingUploadFiles([]);

      if (alsoApplyToProduct && hostingerUrls.length > 0) {
        onSelectUrls(hostingerUrls);
        onSuccessToast?.(
          `Uploaded ${uploadedDriveFiles.length} photo(s) to Google Drive & held on Hostinger (/uploads/...).`
        );
        onClose();
        return;
      }

      setStatusMsg(
        `Uploaded ${uploadedDriveFiles.length} photo(s) to Google Drive folder "${TITAN_DRIVE_FOLDER_NAME}".`
      );
      setActiveTab('browse');
      setFolderScope('titan');
      await loadDriveFiles({ reset: true });
    } catch (err: any) {
      if (err instanceof NeedsGoogleAuthError) {
        setHasToken(false);
        setNeedsDriveReauth(true);
      }
      setErrorMsg(err?.message || 'Failed to upload image(s) to Google Drive.');
      setStatusMsg(null);
    } finally {
      setIsUploadingToDrive(false);
    }
  };

  let currentToken: string | null = null;
  try {
    currentToken = hasToken ? getGoogleWorkspaceAccessToken() : null;
  } catch {
    currentToken = null;
  }

  return (
    <div
      className="fixed inset-0 z-[110] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isImporting && !isUploadingToDrive) {
          onClose();
        }
      }}
    >
      <div className="bg-[#FAF8F2] text-[#10110F] w-full max-w-4xl max-h-[90vh] rounded-xs border-2 border-[#183D27] shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-[#183D27] text-[#F7F3E8] px-5 py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xs bg-[#D4B66A]/20 border border-[#D4B66A]/40 flex items-center justify-center shrink-0">
              <HardDrive className="w-5 h-5 text-[#D4B66A]" />
            </div>
            <div className="min-w-0">
              <h3 className="font-serif text-lg sm:text-xl font-bold truncate">{title}</h3>
              <p className="text-[11px] text-[#EEE8D7]/80 truncate">
                Upload photos to Google Drive &amp; choose any Drive picture (saved automatically on Hostinger /uploads).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isImporting || isUploadingToDrive}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-[#F7F3E8] transition-colors cursor-pointer shrink-0 disabled:opacity-40"
            aria-label="Close Google Drive picker"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Google Account Auth Status Bar */}
        <div className="bg-[#F7F3E8] px-5 py-2.5 border-b border-[#10110F]/10 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 text-xs">
            <ShieldCheck className="w-4 h-4 text-[#183D27]" />
            {hasToken && googleEmail ? (
              <span className="font-semibold text-[#183D27]">
                Google Drive Connected: <span className="font-mono">{googleEmail}</span>
              </span>
            ) : (
              <span className="text-stone-600">
                Sign in with Google to browse or upload product photos in Google Drive.
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {(!hasToken || needsDriveReauth) ? (
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isConnecting}
                className="h-9 px-3.5 rounded-xs bg-white hover:bg-gray-50 border border-[#747775]/40 text-[#1F1F1F] text-xs font-semibold flex items-center gap-2 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                {isConnecting ? <Loader2 className="w-4 h-4 animate-spin" /> : <GoogleLogoSvg />}
                <span>{needsDriveReauth ? 'Reconnect Google for Drive' : 'Sign in with Google'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleGoogleSignOut}
                className="px-2.5 py-1.5 rounded-xs border border-[#10110F]/20 hover:bg-white text-[11px] font-bold text-[#10110F] flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 text-stone-600" />
                <span>Switch Account</span>
              </button>
            )}
          </div>
        </div>

        {/* Mode Tabs */}
        {hasToken && (
          <div className="px-5 pt-3 bg-white border-b border-[#10110F]/10 flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveTab('browse');
                setErrorMsg(null);
              }}
              className={`px-4 py-2 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'browse'
                  ? 'border-[#183D27] text-[#183D27]'
                  : 'border-transparent text-stone-500 hover:text-[#10110F]'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Choose From Google Drive</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('upload');
                setErrorMsg(null);
              }}
              className={`px-4 py-2 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'upload'
                  ? 'border-[#183D27] text-[#183D27]'
                  : 'border-transparent text-stone-500 hover:text-[#10110F]'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Photo to Google Drive</span>
            </button>
          </div>
        )}

        {/* Alerts */}
        {(errorMsg || statusMsg) && (
          <div className="px-5 pt-3 shrink-0 space-y-2">
            {errorMsg && (
              <div className="p-2.5 rounded-xs bg-red-50 border border-red-200 text-red-800 text-xs flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
                {needsDriveReauth && (
                  <button
                    type="button"
                    onClick={handleGoogleSignIn}
                    disabled={isConnecting}
                    className="px-2.5 py-1 rounded-xs bg-white border border-red-300 text-[#1F1F1F] text-[11px] font-bold shrink-0 cursor-pointer"
                  >
                    Sign in with Google
                  </button>
                )}
              </div>
            )}
            {statusMsg && (
              <div className="p-2.5 rounded-xs bg-[#183D27]/10 border border-[#183D27]/25 text-[#183D27] text-xs font-semibold flex items-center gap-2">
                {(isImporting || isUploadingToDrive) && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
                <span>{statusMsg}</span>
              </div>
            )}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {!hasToken ? (
            <div className="py-12 flex flex-col items-center justify-center text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-[#183D27]/10 flex items-center justify-center">
                <HardDrive className="w-8 h-8 text-[#183D27]" />
              </div>
              <div className="max-w-md space-y-1.5">
                <h4 className="font-serif text-lg font-bold text-[#10110F]">
                  Connect Your Google Drive
                </h4>
                <p className="text-xs text-[#66704B] leading-relaxed">
                  Authorize Google Drive to upload new product photos into your{' '}
                  <strong>"{TITAN_DRIVE_FOLDER_NAME}"</strong> folder or pick any image already in Drive.
                  Selected images are automatically saved onto Hostinger storage.
                </p>
              </div>
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isConnecting}
                className="h-10 px-5 rounded-xs bg-white hover:bg-gray-50 border border-[#747775]/40 text-[#1F1F1F] text-sm font-semibold flex items-center gap-2.5 shadow-sm transition-colors cursor-pointer disabled:opacity-50"
              >
                {isConnecting ? <Loader2 className="w-4 h-4 animate-spin" /> : <GoogleLogoSvg />}
                <span>Sign in with Google</span>
              </button>
            </div>
          ) : activeTab === 'browse' ? (
            <div className="space-y-4">
              {/* Filter & Search Bar */}
              <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between">
                <div className="flex items-center gap-1.5 bg-white p-1 rounded-xs border border-[#10110F]/15">
                  <button
                    type="button"
                    onClick={() => setFolderScope('all')}
                    className={`px-3 py-1.5 rounded-xs text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                      folderScope === 'all'
                        ? 'bg-[#183D27] text-[#D4B66A]'
                        : 'text-stone-600 hover:bg-[#F7F3E8]'
                    }`}
                  >
                    All Drive Photos
                  </button>
                  <button
                    type="button"
                    onClick={() => setFolderScope('titan')}
                    className={`px-3 py-1.5 rounded-xs text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                      folderScope === 'titan'
                        ? 'bg-[#183D27] text-[#D4B66A]'
                        : 'text-stone-600 hover:bg-[#F7F3E8]'
                    }`}
                  >
                    Titan Folder
                  </button>
                </div>

                <div className="flex items-center gap-2 flex-1 sm:max-w-sm">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-2.5" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          loadDriveFiles({ reset: true });
                        }
                      }}
                      placeholder="Search Drive filename..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-xs border border-[#10110F]/20 bg-white text-xs outline-none focus:border-[#183D27]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => loadDriveFiles({ reset: true })}
                    disabled={isLoadingFiles}
                    className="px-3 py-1.5 rounded-xs bg-[#183D27] hover:bg-[#10110F] text-[#F7F3E8] text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLoadingFiles ? 'animate-spin' : ''}`} />
                    <span>Search</span>
                  </button>
                </div>
              </div>

              {/* Files Grid */}
              {isLoadingFiles && files.length === 0 ? (
                <div className="py-12 flex flex-col items-center justify-center text-stone-500 gap-2">
                  <Loader2 className="w-6 h-6 animate-spin text-[#183D27]" />
                  <span className="text-xs font-medium">Loading photos from Google Drive...</span>
                </div>
              ) : files.length === 0 ? (
                <div className="py-12 text-center border-2 border-dashed border-[#10110F]/15 rounded-xs bg-white/60 space-y-2">
                  <ImageIcon className="w-8 h-8 mx-auto text-stone-300" />
                  <p className="text-xs font-semibold text-stone-600">
                    No matching image files found in this Drive view.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('upload')}
                    className="px-3.5 py-1.5 rounded-xs bg-[#183D27] text-[#D4B66A] text-xs font-bold uppercase tracking-wider cursor-pointer"
                  >
                    Upload Photo to Google Drive
                  </button>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
                    {files.map((file) => {
                      const isSelected = selectedIds.includes(file.id);
                      return (
                        <button
                          key={file.id}
                          type="button"
                          onClick={() => toggleSelectFile(file.id)}
                          className={`group relative text-left rounded-xs border-2 bg-white overflow-hidden transition-all cursor-pointer flex flex-col ${
                            isSelected
                              ? 'border-[#183D27] ring-2 ring-[#B88A32] shadow-md'
                              : 'border-[#10110F]/15 hover:border-[#183D27]/60'
                          }`}
                        >
                          <div className="aspect-square bg-[#F7F3E8] p-1.5 flex items-center justify-center relative">
                            <DriveThumbnail file={file} accessToken={currentToken} />
                            {isSelected && (
                              <div className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-[#183D27] text-[#D4B66A] flex items-center justify-center shadow">
                                <Check className="w-3.5 h-3.5" />
                              </div>
                            )}
                          </div>
                          <div className="px-2 py-1.5 border-t border-[#10110F]/10 bg-white">
                            <p className="text-[10px] font-semibold text-[#10110F] truncate" title={file.name}>
                              {file.name}
                            </p>
                            {file.size && (
                              <p className="text-[9px] text-stone-400 font-mono">
                                {Math.max(1, Math.round(Number(file.size) / 1024))} KB
                              </p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {nextPageToken && (
                    <div className="pt-2 flex justify-center">
                      <button
                        type="button"
                        disabled={isLoadingFiles}
                        onClick={() => loadDriveFiles({ reset: false, pageTokenOverride: nextPageToken })}
                        className="px-4 py-2 rounded-xs border border-[#10110F]/20 bg-white hover:bg-[#F7F3E8] text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
                      >
                        {isLoadingFiles ? 'Loading...' : 'Load More Drive Photos'}
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          ) : (
            /* Upload to Google Drive Tab with Mandatory In-App Confirmation */
            <div className="space-y-4">
              <input
                ref={uploadInputRef}
                type="file"
                accept="image/png, image/jpeg, image/webp"
                multiple={maxSelect > 1}
                onChange={handlePickFilesForDriveUpload}
                className="hidden"
              />

              {pendingUploadFiles.length === 0 ? (
                <div className="border-2 border-dashed border-[#183D27]/35 rounded-xs bg-white p-8 text-center space-y-3">
                  <div className="w-12 h-12 rounded-full bg-[#183D27]/10 mx-auto flex items-center justify-center">
                    <Upload className="w-6 h-6 text-[#183D27]" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-serif text-base font-bold text-[#10110F]">
                      Upload New Product Photo to Google Drive
                    </h4>
                    <p className="text-xs text-[#66704B] max-w-md mx-auto">
                      Files are saved into your Google Drive folder{' '}
                      <strong>"{TITAN_DRIVE_FOLDER_NAME}"</strong> and automatically mirrored onto Hostinger{' '}
                      <code className="font-mono">/uploads</code> so storefront loading stays fast.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => uploadInputRef.current?.click()}
                    className="px-5 py-2.5 rounded-xs bg-[#183D27] hover:bg-[#10110F] text-[#D4B66A] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Select Image File{maxSelect > 1 ? 's' : ''} from Device</span>
                  </button>
                </div>
              ) : (
                <div className="bg-white border-2 border-[#B88A32] rounded-xs p-5 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-bold uppercase tracking-wider text-[#10110F]">
                        Confirm Upload to Google Drive
                      </h4>
                      <p className="text-xs text-[#66704B]">
                        Ready to upload {pendingUploadFiles.length} image(s) to Google Drive folder{' '}
                        <strong>"{TITAN_DRIVE_FOLDER_NAME}"</strong>.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPendingUploadFiles([])}
                      disabled={isUploadingToDrive}
                      className="text-xs font-bold text-stone-500 hover:text-black cursor-pointer"
                    >
                      Change File
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {pendingUploadFiles.map((file, idx) => (
                      <div
                        key={`${file.name}-${idx}`}
                        className="rounded-xs border border-[#10110F]/15 bg-[#F7F3E8] p-2 space-y-1.5"
                      >
                        <div className="aspect-square bg-white rounded-xs overflow-hidden flex items-center justify-center p-1">
                          {pendingUploadPreviews[idx] && (
                            <img
                              src={pendingUploadPreviews[idx]}
                              alt={file.name}
                              className="w-full h-full object-contain"
                            />
                          )}
                        </div>
                        <p className="text-[10px] font-semibold truncate">{file.name}</p>
                      </div>
                    ))}
                  </div>

                  <label className="flex items-center gap-2 text-xs text-[#10110F] font-medium cursor-pointer bg-[#F7F3E8] p-3 rounded-xs border border-[#10110F]/15">
                    <input
                      type="checkbox"
                      checked={alsoApplyToProduct}
                      onChange={(e) => setAlsoApplyToProduct(e.target.checked)}
                      className="w-4 h-4 accent-[#183D27]"
                    />
                    <span>
                      Also save permanently on Hostinger (<code className="font-mono">/uploads</code>) &amp; apply to
                      this product immediately
                    </span>
                  </label>

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setPendingUploadFiles([])}
                      disabled={isUploadingToDrive}
                      className="px-4 py-2 rounded-xs border border-[#10110F]/20 text-xs font-bold uppercase tracking-wider cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmUploadToDrive}
                      disabled={isUploadingToDrive}
                      className="px-5 py-2 rounded-xs bg-[#183D27] hover:bg-[#10110F] text-[#D4B66A] text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      {isUploadingToDrive ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Uploading to Drive...</span>
                        </>
                      ) : (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Confirm &amp; Upload to Google Drive</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-[#F7F3E8] px-5 py-3.5 border-t border-[#10110F]/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <span className="text-[11px] text-[#66704B]">
            {activeTab === 'browse'
              ? `${selectedIds.length} of ${maxSelect} selected • Imported images are stored on Hostinger /uploads`
              : `Uploads are organized inside "${TITAN_DRIVE_FOLDER_NAME}"`}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isImporting || isUploadingToDrive}
              className="px-4 py-2 rounded-xs border border-[#10110F]/20 hover:bg-white text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-40"
            >
              Close
            </button>

            {activeTab === 'browse' && hasToken && (
              <button
                type="button"
                onClick={handleImportSelectedToHostinger}
                disabled={selectedIds.length === 0 || isImporting}
                className="px-5 py-2 rounded-xs bg-[#B88A32] hover:bg-[#D4B66A] text-[#10110F] text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-40"
              >
                {isImporting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Holding on Hostinger...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Use Selected &amp; Hold on Hostinger</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default GoogleDriveImagePickerModal;
