// Custom auth service — replaces Firebase Auth entirely.
// Uses the backend /api/auth/* endpoints with tokens stored in localStorage.

export interface AppUser {
  uid: string;
  email: string;
  displayName: string;
  institution?: string;
  role?: 'admin' | 'user' | 'ban';
  memberSince?: string;
  totalScans?: number;
  speciesFound?: number;
  highRiskCases?: number;
  customModelId?: string;
}

const TOKEN_KEY = 'swayam_token';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

async function authFetch(path: string, options: RequestInit = {}) {
  const token = getToken();
  return fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    }
  });
}

export async function register(
  email: string,
  password: string,
  displayName: string,
  institution?: string
): Promise<AppUser> {
  const res = await authFetch('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password, displayName, institution })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Registration failed.');
  setToken(data.token);
  return data.user as AppUser;
}

export async function login(email: string, password: string): Promise<AppUser> {
  const res = await authFetch('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Login failed.');
  setToken(data.token);
  return data.user as AppUser;
}

export async function logout(): Promise<void> {
  await authFetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
  clearToken();
}

export async function googleLogin(credential: string): Promise<AppUser> {
  const res = await fetch('/api/auth/google', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ credential })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Google login failed.');
  setToken(data.token);
  return data.user as AppUser;
}

export async function getCurrentUser(): Promise<AppUser | null> {
  const token = getToken();
  if (!token) return null;
  const res = await authFetch('/api/auth/me');
  if (!res.ok) {
    clearToken();
    return null;
  }
  const data = await res.json();
  return data.user as AppUser;
}
