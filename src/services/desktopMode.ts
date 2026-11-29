// Mobil / Desktop ko'rinish rejimi. force-desktop: telefonda ham desktop layout (viewport width=1024).
const KEY = 'maktab29_view_mode'; // 'mobile' | 'desktop' | 'auto'
const DESKTOP_WIDTH = 1024;

export type ViewMode = 'mobile' | 'desktop' | 'auto';

let deferredPrompt: BeforeInstallPromptEvent | null = null;

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function getStoredMode(): ViewMode {
  try { const v = localStorage.getItem(KEY); if (v === 'mobile' || v === 'desktop' || v === 'auto') return v; } catch { /* ignore */ }
  return 'auto';
}

export function isTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window || navigator.maxTouchPoints > 0;
}

export function isLowEndDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string } };
  const cores = nav.hardwareConcurrency ?? 8;
  const mem = nav.deviceMemory ?? 8;
  const saveData = nav.connection?.saveData === true;
  const slow = nav.connection?.effectiveType === 'slow-2g' || nav.connection?.effectiveType === '2g' || nav.connection?.effectiveType === '3g';
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  return cores <= 4 || mem <= 4 || saveData || slow || reduced;
}

function setViewport(widthMode: 'device-width' | number) {
  let meta = document.querySelector('meta[name="viewport"]') as HTMLMetaElement | null;
  if (!meta) { meta = document.createElement('meta'); meta.name = 'viewport'; document.head.appendChild(meta); }
  meta.content = widthMode === 'device-width'
    ? 'width=device-width, initial-scale=1.0, viewport-fit=cover'
    : `width=${widthMode}, initial-scale=1.0, user-scalable=yes, viewport-fit=cover`;
}

export function applyViewMode(mode: ViewMode) {
  const html = document.documentElement;
  const desktop = mode === 'desktop';
  html.classList.toggle('force-desktop', desktop);
  html.classList.toggle('force-mobile', mode === 'mobile');
  html.classList.toggle('is-touch', isTouchDevice());
  html.classList.toggle('is-low-end', isLowEndDevice());
  html.classList.toggle('is-mobile', isTouchDevice() || window.innerWidth < 768);
  setViewport(desktop ? DESKTOP_WIDTH : 'device-width');
  try { localStorage.setItem(KEY, mode); } catch { /* ignore */ }
}

export function initViewportMode() {
  if (typeof window === 'undefined') return;
  applyViewMode(getStoredMode());

  // PWA install event
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    window.dispatchEvent(new Event('pwa-install-available'));
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    window.dispatchEvent(new Event('pwa-installed'));
  });
  // recalc on resize / orientation
  window.addEventListener('resize', () => {
    const mode = getStoredMode();
    document.documentElement.classList.toggle('is-mobile', isTouchDevice() || window.innerWidth < 768);
    if (mode !== 'desktop') document.documentElement.classList.toggle('is-low-end', isLowEndDevice());
  });
}

export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export async function promptInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  if (!deferredPrompt) return 'unavailable';
  await deferredPrompt.prompt();
  const { outcome } = await deferredPrompt.userChoice;
  deferredPrompt = null;
  return outcome;
}

export function isInstallAvailable(): boolean { return deferredPrompt !== null; }

export function setViewMode(mode: ViewMode) { applyViewMode(mode); }
export function getViewMode(): ViewMode { return getStoredMode(); }
