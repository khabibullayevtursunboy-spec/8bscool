import React, { useState } from 'react';
import { User } from '../types';
import { StorageService } from '../services/storage';
import { Coins, Send, ShoppingCart, Copy, Check, ExternalLink, User as UserIcon, Search } from 'lucide-react';

const TELEGRAM_URL = StorageService.COIN_TELEGRAM_URL;
const TELEGRAM_HANDLE = StorageService.COIN_TELEGRAM;
const COIN_PRICE_UZS = StorageService.COIN_PRICE_UZS;

function fmt(n: number): string {
  return n.toLocaleString('uz-UZ', { maximumFractionDigits: 2 });
}

export const WalletPanel: React.FC<{ currentUser: User; onUserUpdated?: (u: User) => void }> = ({ currentUser, onUserUpdated }) => {
  const [, force] = useState(0);
  const refresh = () => { force(x => x + 1); onUserUpdated?.(StorageService.getCurrentUser() || currentUser); };

  // Almashish
  const [toNumber, setToNumber] = useState('');
  const [amount, setAmount] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Sotib olish
  const [buyAmount, setBuyAmount] = useState('');
  const [copied, setCopied] = useState<'id' | 'total' | null>(null);

  const myNumber = currentUser.studentNumber || '';
  const coins = currentUser.coins || 0;

  // qidiruv: qabul qiluvchi ma'lumoti
  const found = /^\d{5}$/.test(toNumber.trim()) ? StorageService.getUserByStudentNumber(toNumber.trim()) : null;

  const copy = async (text: string, which: 'id' | 'total') => {
    try { await navigator.clipboard?.writeText(text); setCopied(which); setTimeout(() => setCopied(null), 1500); } catch { /* ignore */ }
  };

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(amount);
    const r = StorageService.transferCoins(currentUser.id, toNumber, amt);
    setMsg({ ok: r.success, text: r.message });
    if (r.success) { setAmount(''); setToNumber(''); refresh(); }
  };

  const buyCoins = Math.max(0, Math.floor(Number(buyAmount) || 0));
  const totalUzs = buyCoins * COIN_PRICE_UZS;

  return (
    <div className="space-y-5 max-w-3xl mx-auto animate-fadeIn pb-16">
      <div className="flex items-center gap-2"><Coins className="w-6 h-6 text-amber-500" /><h2 className="text-2xl font-black">Hamyon</h2></div>

      {/* Mening 5-xonali ID + coin */}
      <div className="game-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs text-slate-500 mb-1">Mening 5-xonali ID raqamim (coin almashish uchun)</div>
            <div className="flex items-center gap-2">
              <span className="text-3xl font-black font-mono tracking-widest text-indigo-600 dark:text-indigo-400">{myNumber || '-----'}</span>
              {myNumber && (
                <button onClick={() => copy(myNumber, 'id')} title="Nusxalash" className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700">
                  {copied === 'id' ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                </button>
              )}
            </div>
            <div className="text-xs text-slate-500 mt-1 flex items-center gap-1"><UserIcon className="w-3 h-3" />{currentUser.fullName} · {currentUser.grade}</div>
          </div>
          <div className="text-right">
            <div className="text-xs text-slate-500">Balans</div>
            <div className="text-3xl font-black text-amber-500 flex items-center gap-1.5 justify-end"><Coins className="w-6 h-6" />{fmt(coins)}</div>
            <div className="text-xs text-slate-500">coin</div>
          </div>
        </div>
      </div>

      {msg && <div className={`p-3 rounded-xl text-sm font-semibold ${msg.ok ? 'bg-emerald-500/10 text-emerald-600' : 'bg-rose-500/10 text-rose-600'}`}>{msg.text}</div>}

      {/* Coin almashish / ulashish */}
      <div className="game-card p-5">
        <h3 className="font-bold mb-1 flex items-center gap-1.5"><Send className="w-5 h-5 text-indigo-500" /> Coin almashish / ulashish</h3>
        <p className="text-sm text-slate-500 mb-3">Boshqa o'quvchining <b>5-xonali ID raqami</b>ni kiriting va coin yuboring.</p>
        <form onSubmit={send} className="space-y-2">
          <div className="grid sm:grid-cols-[1fr_140px] gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                value={toNumber}
                onChange={e => setToNumber(e.target.value.replace(/\D/g, '').slice(0, 5))}
                inputMode="numeric" maxLength={5} placeholder="Qabul qiluvchi 5-xonali ID"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border dark:border-slate-700 bg-transparent font-mono tracking-widest"
              />
            </div>
            <input value={amount} onChange={e => setAmount(e.target.value)} inputMode="numeric" placeholder="Coin soni" className="px-3 py-2.5 rounded-xl border dark:border-slate-700 bg-transparent" />
          </div>
          {toNumber.length === 5 && (
            found ? (
              <div className="text-sm text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                <Check className="w-4 h-4 text-emerald-500" /> {found.fullName} · {found.grade} · {found.studentNumber} · {found.coins} coin
              </div>
            ) : (
              <div className="text-sm text-rose-600">Bunday 5-xonali ID raqamli o'quvchi topilmadi.</div>
            )
          )}
          <button type="submit" disabled={!found || !(Number(amount) > 0)} className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-sm flex items-center gap-1.5">
            <Send className="w-4 h-4" /> Coin yuborish
          </button>
        </form>
      </div>

      {/* Coin sotib olish */}
      <div className="game-card p-5">
        <h3 className="font-bold mb-1 flex items-center gap-1.5"><ShoppingCart className="w-5 h-5 text-emerald-500" /> Coin sotib olish</h3>
        <p className="text-sm text-slate-500 mb-1">Har bir coin narxi: <b className="text-emerald-600">0.5 UZS</b>. Kerakli coin sonini kiriting — sayt jami narxni hisoblab beradi.</p>
        <div className="grid sm:grid-cols-[1fr_160px] gap-2 items-end">
          <div>
            <label className="text-xs text-slate-500">Nechta coin kerak?</label>
            <input value={buyAmount} onChange={e => setBuyAmount(e.target.value.replace(/\D/g, ''))} inputMode="numeric" placeholder="masalan 100" className="w-full px-3 py-2.5 rounded-xl border dark:border-slate-700 bg-transparent" />
          </div>
          <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-center">
            <div className="text-xs text-slate-500">Jami</div>
            <div className="text-xl font-black text-emerald-600 flex items-center justify-center gap-1">
              {fmt(totalUzs)} <span className="text-xs font-bold">UZS</span>
              <button onClick={() => copy(String(totalUzs), 'total')} className="ml-1 p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700">{copied === 'total' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}</button>
            </div>
            <div className="text-[11px] text-slate-500">{buyCoins} coin × 0.5 UZS</div>
          </div>
        </div>

        <div className="mt-4 p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
            <ExternalLink className="w-4 h-4 text-emerald-500" /> Sotib olish uchun Telegramdan <b className="font-mono text-emerald-600">{TELEGRAM_HANDLE}</b> ga uchrang.
          </p>
          <p className="text-xs text-slate-500 mt-1">Unga kerakli coin sonini aytib, <b>{buyCoins ? `${fmt(totalUzs)} UZS` : '0.5 UZS/coin'}</b> to'lovni amalga oshiring. (Avtomatik to'lov emas — admin/ustoz coinni qo'shadi.)</p>
          <a href={`${TELEGRAM_URL}`} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#229ED9] hover:brightness-110 text-white font-bold text-sm">
            Telegram {TELEGRAM_HANDLE} <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
};
