import React, { useEffect, useState } from 'react';
import { Download, Monitor, Smartphone, Check, Share } from 'lucide-react';
import {
  isInstallAvailable, isStandalone, promptInstall, isTouchDevice,
  getViewMode, setViewMode, type ViewMode,
} from '../services/desktopMode';

// Tepa toolbar: «Yuklab olish» (PWA o'rnatish) + «Desktop/Mobil ko'rinish».
export const TopToolbar: React.FC = () => {
  const [installAvailable, setInstallAvailable] = useState(isInstallAvailable());
  const [installed, setInstalled] = useState(isStandalone());
  const [mode, setMode] = useState<ViewMode>(getViewMode());
  const [iosHint, setIosHint] = useState(false);
  const isIOS = typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent) && !(navigator as Navigator & { standalone?: boolean }).standalone;

  useEffect(() => {
    const onAvail = () => setInstallAvailable(true);
    const onInstalled = () => { setInstalled(true); setInstallAvailable(false); };
    window.addEventListener('pwa-install-available', onAvail);
    window.addEventListener('pwa-installed', onInstalled);
    return () => { window.removeEventListener('pwa-install-available', onAvail); window.removeEventListener('pwa-installed', onInstalled); };
  }, []);

  const handleDownload = async () => {
    if (installed) return;
    if (isIOS && !installAvailable) { setIosHint(v => !v); return; }
    const res = await promptInstall();
    if (res === 'accepted') { setInstalled(true); setInstallAvailable(false); }
    else if (res === 'unavailable' && isIOS) setIosHint(true);
  };

  const toggleDesktop = () => {
    const next = mode === 'desktop' ? 'mobile' : 'desktop';
    setViewMode(next); setMode(next);
  };

  return (
    <div className="relative z-40 w-full border-b border-slate-200/70 dark:border-slate-800/70 bg-white/70 dark:bg-slate-950/70 backdrop-blur-md pt-[env(safe-area-inset-top)]">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-1.5 flex items-center justify-end gap-2">
        {/* «Yuklab olish» — PWA o'rnatish; o'rnatilgan bo'lsa ikonka ochiladi */}
        {!installed && (
          <button
            type="button"
            onClick={handleDownload}
            title="Yuklab olish / ilovani o'rnatish"
            aria-label="Yuklab olish"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm active:scale-95 transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Yuklab olish</span>
          </button>
        )}
        {installed && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold text-emerald-600 dark:text-emerald-400">
            <Check className="w-3.5 h-3.5" /> O'rnatilgan
          </span>
        )}

        {/* Mobil -> Desktop ko'rinish */}
        <button
          type="button"
          onClick={toggleDesktop}
          title={mode === 'desktop' ? "Mobil ko'rinishga qaytish" : "Desktop ko'rinish"}
          aria-label={mode === 'desktop' ? 'Mobil ko\'rinish' : 'Desktop ko\'rinish'}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-all"
        >
          {mode === 'desktop' ? <Smartphone className="w-3.5 h-3.5" /> : <Monitor className="w-3.5 h-3.5" />}
          <span className="hidden sm:inline">{mode === 'desktop' ? 'Mobil' : 'Desktop'}</span>
        </button>
      </div>

      {iosHint && isIOS && (
        <div className="px-3 py-2 text-[11px] text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2">
          <Share className="w-3.5 h-3.5 shrink-0" />
          <span>iPhone: <b>Ulashish</b> → <b>"Bosh ekranga qo'shish"</b> → ochiladi. <button className="underline" onClick={() => setIosHint(false)}>Yopish</button></span>
        </div>
      )}
      {!isTouchDevice() && installed && null}
    </div>
  );
};
