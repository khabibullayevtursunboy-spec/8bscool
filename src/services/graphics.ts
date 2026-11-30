// Grafika sifati sozlamasi. Kuchsiz telefonlar uchun soddalashtirish + tiklash.
//   'low'  -> juda sodda dizayn (animatsiya/blur/shadow/filter o'chiq, sodda)
//   'high' -> to'liq grafika (asl holat)
//   'auto' -> qurilma kuchini aniqlab avtomatik (kuchsiz -> low)
const KEY = 'maktab29_gfx';

export type GfxQuality = 'low' | 'high' | 'auto';

export function isLowEnd(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string } };
  const cores = nav.hardwareConcurrency ?? 8;
  const mem = nav.deviceMemory ?? 8;
  const saveData = nav.connection?.saveData === true;
  const slow = nav.connection?.effectiveType === 'slow-2g' || nav.connection?.effectiveType === '2g' || nav.connection?.effectiveType === '3g';
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  return cores <= 4 || mem <= 4 || saveData || slow || reduced;
}

export function getGraphicsQuality(): GfxQuality {
  try { const v = localStorage.getItem(KEY); if (v === 'low' || v === 'high' || v === 'auto') return v; } catch { /* ignore */ }
  return 'auto';
}

/** Joriy effektiv rejim: low -> sodda; high -> to'liq; auto -> qurilmaga qarab */
export function effectiveGfx(): 'low' | 'high' {
  const q = getGraphicsQuality();
  if (q === 'low') return 'low';
  if (q === 'high') return 'high';
  return isLowEnd() ? 'low' : 'high';
}

export function applyGraphics(quality?: GfxQuality) {
  const q = quality ?? getGraphicsQuality();
  const html = document.documentElement;
  const eff = q === 'low' ? 'low' : q === 'high' ? 'high' : (isLowEnd() ? 'low' : 'high');
  html.dataset.gfx = q;                 // 'low'|'high'|'auto'
  html.classList.toggle('gfx-low', eff === 'low');
  html.classList.toggle('gfx-high', eff === 'high');
  let animOff = false;
  try { animOff = localStorage.getItem('maktab29_anim') === 'off'; } catch { /* ignore */ }
  html.classList.toggle('no-anim', eff === 'low' || animOff); // animatsiya o'chiq
}

export function setGraphicsQuality(q: GfxQuality) {
  try { localStorage.setItem(KEY, q); } catch { /* ignore */ }
  applyGraphics(q);
}

export function initGraphics() {
  if (typeof window === 'undefined') return;
  applyGraphics();
  window.matchMedia?.('(prefers-reduced-motion: reduce)').addEventListener?.('change', () => applyGraphics());
}
