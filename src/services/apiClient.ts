// Django (DRF + simplejwt) backend uchun klient. VITE_API_URL sozlanganda ishlaydi.
import { API_BASE } from './storage';

const ACCESS_KEY = 'maktab29_jwt_access';
const REFRESH_KEY = 'maktab29_jwt_refresh';

export const isBackendConfigured = API_BASE.length > 0;

export function getAccessToken(): string | null {
  try { return localStorage.getItem(ACCESS_KEY); } catch { return null; }
}
export function setTokens(access: string, refresh?: string) {
  try {
    localStorage.setItem(ACCESS_KEY, access);
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
  } catch { /* ignore */ }
}
export function clearTokens() {
  try { localStorage.removeItem(ACCESS_KEY); localStorage.removeItem(REFRESH_KEY); } catch { /* ignore */ }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...(init.headers as Record<string, string> || {}) };
  const token = getAccessToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  if (res.status === 401) {
    const refreshed = await tryRefresh();
    if (refreshed) return request<T>(path, init);
  }
  if (!res.ok) {
    let msg = `API xatosi: ${res.status}`;
    try { const j = await res.json(); msg = j.detail || j.error || msg; } catch { /* ignore */ }
    throw new Error(msg);
  }
  return (await res.json()) as T;
}

async function tryRefresh(): Promise<boolean> {
  let refresh: string | null = null;
  try { refresh = localStorage.getItem(REFRESH_KEY); } catch { /* ignore */ }
  if (!refresh) return false;
  try {
    const res = await fetch(`${API_BASE}/api/auth/refresh/`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    if (data.access) { setTokens(data.access, data.refresh); return true; }
  } catch { /* ignore */ }
  return false;
}

export interface AuthResult { access: string; refresh: string; user?: unknown }

export const apiClient = {
  isBackendConfigured,
  async login(username: string, password: string): Promise<AuthResult> {
    const data = await request<AuthResult>('/api/auth/login/', { method: 'POST', body: JSON.stringify({ username, password }) });
    setTokens(data.access, data.refresh);
    return data;
  },
  async register(payload: { username: string; password: string; first_name: string; last_name: string; school_class: string }): Promise<AuthResult> {
    const data = await request<AuthResult>('/api/auth/register/', { method: 'POST', body: JSON.stringify(payload) });
    if (data.access) setTokens(data.access, data.refresh);
    return data;
  },
  async me(): Promise<unknown> { return request('/api/me/'); },
  async updateMe(patch: Record<string, unknown>): Promise<unknown> { return request('/api/me/', { method: 'PATCH', body: JSON.stringify(patch) }); },
  logout() { clearTokens(); },
  get: <T,>(path: string) => request<T>(path),
  post: <T,>(path: string, body: unknown) => request<T>(path, { method: 'POST', body: JSON.stringify(body) }),
};
