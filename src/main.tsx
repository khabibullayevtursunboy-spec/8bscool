import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import './mobile.css'; // mobil layout + reduced-motion + safe-area
import { initViewportMode } from './services/desktopMode';
import { initGraphics } from './services/graphics';

// Viewport rejimini (mobil/desktop) darhol tiklash — layout sakrashining oldini oladi
initViewportMode();
initGraphics();
// Ko'rinish sozlamalari tiklash: animatsiya, shrift o'lchami
try {
  if (localStorage.getItem('maktab29_anim') === 'off') document.documentElement.classList.add('no-anim');
  const fs = Number(localStorage.getItem('maktab29_font_scale'));
  if (fs && fs > 0) document.documentElement.style.fontSize = `${fs * 100}%`;
} catch { /* ignore */ }

createRoot(document.getElementById('root')!).render(<App />);

// PWA: service worker (production)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js', { updateViaCache: 'none' })
      .then((reg) => reg.update().catch(() => {}))
      .catch(() => {});
  });
}
