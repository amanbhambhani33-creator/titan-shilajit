/**
 * Google Sheets OAuth integration via Firebase Auth.
 * Stores Google OAuth access tokens strictly in module memory (never localStorage/sessionStorage).
 */
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User,
  Auth,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const SCOPES = [
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.readonly',
];

let firebaseApp: FirebaseApp | null = null;
let firebaseAuth: Auth | null = null;
let authListenerAttached = false;

// In-memory token cache only — NEVER persist OAuth access tokens to Web Storage
let cachedAccessToken: string | null = null;
let cachedUserEmail: string | null = null;

function ensureFirebaseAuth(): Auth {
  if (!firebaseApp) {
    firebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  }
  if (!firebaseAuth) {
    firebaseAuth = getAuth(firebaseApp);
  }
  if (!authListenerAttached) {
    authListenerAttached = true;
    onAuthStateChanged(firebaseAuth, (user) => {
      if (!user) {
        cachedAccessToken = null;
        cachedUserEmail = null;
      } else {
        cachedUserEmail = user.email || null;
      }
    });
  }
  return firebaseAuth;
}

export function initGoogleSheetsAuth(onUserChange?: (user: User | null) => void): () => void {
  const auth = ensureFirebaseAuth();
  if (!onUserChange) return () => {};
  return onAuthStateChanged(auth, (user) => {
    if (!user) {
      cachedAccessToken = null;
      cachedUserEmail = null;
    } else {
      cachedUserEmail = user.email || null;
    }
    onUserChange(user);
  });
}

export function getCurrentGoogleSheetsUser(): User | null {
  try {
    return ensureFirebaseAuth().currentUser;
  } catch {
    return null;
  }
}

export function getCachedGoogleUserEmail(): string | null {
  return cachedUserEmail || getCurrentGoogleSheetsUser()?.email || null;
}

export function hasInMemoryGoogleToken(): boolean {
  return Boolean(cachedAccessToken);
}

export function clearInMemoryGoogleToken(): void {
  cachedAccessToken = null;
}

export async function googleSheetsSignIn(): Promise<{ accessToken: string; user: User }> {
  const auth = ensureFirebaseAuth();
  const provider = new GoogleAuthProvider();
  for (const scope of SCOPES) {
    provider.addScope(scope);
  }
  provider.setCustomParameters({ prompt: 'consent select_account' });

  const result = await signInWithPopup(auth, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  const token = credential?.accessToken;
  if (!token) {
    throw new Error('Google sign-in completed, but no Google Workspace access token was returned. Please try signing in again.');
  }
  cachedAccessToken = token;
  cachedUserEmail = result.user.email || null;
  return { accessToken: token, user: result.user };
}

export const googleWorkspaceSignIn = googleSheetsSignIn;

export async function googleSheetsSignOut(): Promise<void> {
  cachedAccessToken = null;
  cachedUserEmail = null;
  const auth = ensureFirebaseAuth();
  await signOut(auth);
}

/**
 * Returns the cached in-memory Google OAuth access token, or throws NeedsGoogleAuthError
 * so the UI can cleanly show the official "Sign in with Google" button on user click.
 */
export class NeedsGoogleAuthError extends Error {
  reason: 'missing' | 'expired' | 'insufficient_scope';

  constructor(
    message = 'Sign in with Google to authorize access to Google Workspace.',
    reason: 'missing' | 'expired' | 'insufficient_scope' = 'missing'
  ) {
    super(message);
    this.name = 'NeedsGoogleAuthError';
    this.reason = reason;
  }
}

export function getGoogleSheetsAccessToken(): string {
  if (!cachedAccessToken) {
    throw new NeedsGoogleAuthError();
  }
  return cachedAccessToken;
}

export const getGoogleWorkspaceAccessToken = getGoogleSheetsAccessToken;
