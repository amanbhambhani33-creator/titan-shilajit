// In-memory session bearer token store (never persisted in localStorage or sessionStorage)
let inMemoryAdminToken: string | null = null;

export function setInMemoryAuthToken(token: string | null) {
  inMemoryAdminToken = token ? String(token).trim() : null;
}

export function getInMemoryAuthToken(): string | null {
  return inMemoryAdminToken;
}

export async function authFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers || {});
  headers.set('X-Requested-With', 'XMLHttpRequest');
  if (inMemoryAdminToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${inMemoryAdminToken}`);
  }
  return fetch(input, {
    ...init,
    credentials: 'include',
    headers,
  });
}
