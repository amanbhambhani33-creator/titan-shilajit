/**
 * Google Drive v3 API helper for browsing, uploading, and importing product photos
 * into Hostinger /uploads storage using the in-memory Google OAuth access token.
 */
import { clearInMemoryGoogleToken, NeedsGoogleAuthError } from './googleSheetsAuth';

const DRIVE_FILES_API = 'https://www.googleapis.com/drive/v3/files';
const DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3/files';
export const TITAN_DRIVE_FOLDER_NAME = 'Titan Shilajit Product Images';

export interface DriveImageFile {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  thumbnailLink?: string;
  webViewLink?: string;
  parents?: string[];
}

async function parseDriveError(res: Response): Promise<never> {
  const errData = await res.json().catch(() => ({}));
  const msg = errData?.error?.message || `Google Drive request failed (HTTP ${res.status})`;
  const reasons: string[] = Array.isArray(errData?.error?.errors)
    ? errData.error.errors.map((e: any) => String(e?.reason || ''))
    : [];

  if (res.status === 401) {
    clearInMemoryGoogleToken();
    throw new NeedsGoogleAuthError(
      'Google session expired. Click "Sign in with Google" to reconnect.',
      'expired'
    );
  }

  if (
    res.status === 403 &&
    (reasons.some((r) => r.includes('insufficient')) ||
      msg.toLowerCase().includes('insufficient') ||
      msg.toLowerCase().includes('scope'))
  ) {
    clearInMemoryGoogleToken();
    throw new NeedsGoogleAuthError(
      'Google Drive permission is required. Click "Sign in with Google" and allow Google Drive access.',
      'insufficient_scope'
    );
  }

  throw new Error(msg);
}

/**
 * Finds or creates the dedicated "Titan Shilajit Product Images" folder in Google Drive.
 */
export async function ensureTitanDriveFolder(
  accessToken: string,
  folderName = TITAN_DRIVE_FOLDER_NAME
): Promise<{ id: string; name: string }> {
  const escaped = folderName.replace(/'/g, "\\'");
  const q = `name = '${escaped}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
  const params = new URLSearchParams({
    q,
    fields: 'files(id, name)',
    pageSize: '5',
    supportsAllDrives: 'true',
    includeItemsFromAllDrives: 'true',
  });

  const searchRes = await fetch(`${DRIVE_FILES_API}?${params.toString()}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!searchRes.ok) {
    await parseDriveError(searchRes);
  }
  const searchData = await searchRes.json();
  if (Array.isArray(searchData.files) && searchData.files.length > 0) {
    return { id: searchData.files[0].id, name: searchData.files[0].name };
  }

  const createRes = await fetch(`${DRIVE_FILES_API}?fields=id,name`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: folderName,
      mimeType: 'application/vnd.google-apps.folder',
    }),
  });
  if (!createRes.ok) {
    await parseDriveError(createRes);
  }
  const created = await createRes.json();
  return { id: created.id, name: created.name || folderName };
}

/**
 * Lists image files stored in the user's Google Drive.
 */
export async function listDriveImages(
  accessToken: string,
  options: {
    searchQuery?: string;
    folderId?: string;
    pageToken?: string;
    pageSize?: number;
  } = {}
): Promise<{ files: DriveImageFile[]; nextPageToken?: string }> {
  const clauses = ["mimeType contains 'image/'", 'trashed = false'];
  if (options.folderId) {
    clauses.push(`'${options.folderId.replace(/'/g, "\\'")}' in parents`);
  }
  if (options.searchQuery && options.searchQuery.trim()) {
    const safeQ = options.searchQuery.trim().replace(/'/g, "\\'");
    clauses.push(`name contains '${safeQ}'`);
  }

  const params = new URLSearchParams({
    q: clauses.join(' and '),
    orderBy: 'modifiedTime desc',
    pageSize: String(options.pageSize || 30),
    fields: 'nextPageToken, files(id, name, mimeType, size, modifiedTime, thumbnailLink, webViewLink, parents)',
    supportsAllDrives: 'true',
    includeItemsFromAllDrives: 'true',
  });
  if (options.pageToken) {
    params.set('pageToken', options.pageToken);
  }

  const res = await fetch(`${DRIVE_FILES_API}?${params.toString()}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    await parseDriveError(res);
  }
  const data = await res.json();
  return {
    files: Array.isArray(data.files) ? data.files : [],
    nextPageToken: data.nextPageToken,
  };
}

/**
 * Uploads an image File or Blob directly to Google Drive (inside folderId if provided).
 */
export async function uploadImageToGoogleDrive(
  accessToken: string,
  file: Blob,
  fileName: string,
  folderId?: string
): Promise<DriveImageFile> {
  const metadata = {
    name: fileName,
    ...(folderId ? { parents: [folderId] } : {}),
  };

  const form = new FormData();
  form.append(
    'metadata',
    new Blob([JSON.stringify(metadata)], { type: 'application/json' })
  );
  form.append('file', file, fileName);

  const params = new URLSearchParams({
    uploadType: 'multipart',
    fields: 'id, name, mimeType, size, modifiedTime, thumbnailLink, webViewLink, parents',
    supportsAllDrives: 'true',
  });

  const res = await fetch(`${DRIVE_UPLOAD_API}?${params.toString()}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    body: form,
  });

  if (!res.ok) {
    await parseDriveError(res);
  }
  return (await res.json()) as DriveImageFile;
}

/**
 * Downloads raw image bytes from Google Drive (`alt=media`) with OAuth Bearer auth
 * and converts to an optimized data URL ready to hold on Hostinger `/uploads/...`.
 */
export async function fetchDriveFileDataUrl(
  accessToken: string,
  fileId: string,
  mimeHint = 'image/jpeg'
): Promise<string> {
  const res = await fetch(
    `${DRIVE_FILES_API}/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) {
    await parseDriveError(res);
  }

  const blob = await res.blob();
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read Google Drive image stream'));
    reader.readAsDataURL(blob);
  });

  // Preserve 100% original bytes & resolution up to ~15MB raw (~20MB data URL); only scale giant 4K+ files
  if (rawDataUrl.length < 20_000_000) {
    return rawDataUrl;
  }

  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 3840;
      let width = img.naturalWidth || img.width;
      let height = img.naturalHeight || img.height;
      if (!width || !height) {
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
      const isPng = mimeHint.includes('png');
      const isWebp = mimeHint.includes('webp');
      const outputMime = isPng ? 'image/png' : isWebp ? 'image/webp' : 'image/jpeg';
      resolve(canvas.toDataURL(outputMime, 0.96));
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

/**
 * Fetches a Drive thumbnail/preview blob URL using Bearer auth (works even on private Drive files).
 */
export async function fetchDrivePreviewObjectUrl(
  accessToken: string,
  file: DriveImageFile
): Promise<string | null> {
  try {
    if (file.thumbnailLink) {
      const res = await fetch(file.thumbnailLink, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (res.ok) {
        const blob = await res.blob();
        return URL.createObjectURL(blob);
      }
    }
    const mediaRes = await fetch(
      `${DRIVE_FILES_API}/${encodeURIComponent(file.id)}?alt=media&supportsAllDrives=true`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    if (mediaRes.ok) {
      const blob = await mediaRes.blob();
      return URL.createObjectURL(blob);
    }
  } catch {
    // ignore preview errors
  }
  return null;
}
