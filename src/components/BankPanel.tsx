import React, { useState } from 'react';
import { User, WheelSegment } from '../types';
import { StorageService } from '../services/storage';
import {
  takeCredit, payInstallment, activeCredit, canTakeCredit, CREDIT_MIN_COINS,
  spinWheel, spinsLeftToday, WHEEL_SEGMENTS, SPINS_PER_DAY, CREDIT_INTEREST_PCT, CREDIT_MAX_PRINCIPAL,
} from '../services/bank';
import { Landmark, Coins, RefreshCw, CheckCircle2, Sparkles, Trophy } from 'lucide-react';

export const BankPanel: React.FC<{ currentUser: User; onUserUpdated?: (u: User) => void }> = ({ currentUser, onUserUpdated }) => {
  const [, force] = useState(0);
  const refresh = () => { force(x => x + 1); onUserUpdated?.(StorageService.getCurrentUser() || currentUser); };

  const [amount, setAmount] = useState('');
  const [installments, setInstallments] = useState('4');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // baraban
  const [spinning, setSpinning] = useState(false);
  const [winSeg, setWinSeg] = useState<WheelSegment | null>(null);
  const [winMsg, setWinMsg] = useState<string | null>(null);

  const user = StorageService.getCurrentUser() || currentUser;
  const coins = user.coins || 0;
  const credit = activeCredit(user.id);
  const check = canTakeCredit(user);
  const left = spinsLeftToday(user.id);

  const take = (e: React.FormEvent) => {
    e.preventDefault();
    const r = takeCredit(user, Number(amount), Number(installments));
    setMsg({ ok: r.success, text: r.message });
    if (r.success) setAmount('');
    refresh();
  };
  const pay = () => { const r = payInstallment(user.id); setMsg({ ok: r.success, text: r.message }); refresh(); };

  const spin = () => {
    if (spinning || left <= 0) return;
    setSpinning(true); setWinMsg(null);
    // baraban "aylanishi" effekti
    const seg = null; // pick inside service
    setTimeout(() => {
      const r = spinWheel(user.id);
      setWinSeg(r.segment || null);
      setWinMsg(r.message);
      setSpinning(false);
      refresh();
    }, 1200);
    void seg;
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-fadeIn pb-16">
      {/* Header */}
      <div className="relative overflow-hidden rounded-3xl p-6 sm:p-8 bg-gradient-to-br from-indigo-600 via-purple-600 to-fuchsia-600 text-white shadow-2xl">
        <div className="absolute -top-10 -right-10 w-48 h-48 bg-white/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 -left-10 w-48 h-48 bg-white/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-2xl bg-white/20 border border-white/30 grid place-items-center backdrop-blur"><Landmark className="w-7 h-7" /></div>
            <div><h2 className="text-2xl sm:text-3xl font-black tracking-tight">Bank</h2><p className="text-white/80 text-sm">Coin kredit + bo'lib to'lash · Kunlik baraban</p></div>
          </div>
          <div className="px-4 py-2 rounded-2xl bg-white/20 border border-white/30 backdrop-blur text-right">
            <div className="text-xs text-white/80">Balans</div><div className="text-2xl font-black flex items-center gap-1 justify-end"><Coins className="w-5 h-5" />{coins.toLocaleString('uz-UZ')}</div>
          </div>
        </div>
      </div>

      {msg && <div className={`p-3 rounded-xl text-sm font-semibold ${msg.ok ? 'bg-emerald-500/10 text-emerald-600' : 'bg-rose-500/10 text-rose-600'}`}>{msg.text}</div>}

      <div className="grid lg:grid-cols-2 gap-5">
        {/* ---- KREDIT ---- */}
        <div className="game-card p-5 space-y-4">
          <h3 className="font-black text-lg flex items-center gap-2"><Landmark className="w-5 h-5 text-indigo-500" /> Coin kredit (bo'lib to'lash)</h3>
          <p className="text-sm text-slate-500">Bank sizga coin beradi, keyin <b>bo'lib to'laysiz</b>. Kredit olish uchun <b>kamida {CREDIT_MIN_COINS} coin</b> hisobda bo'lishi kerak.</p>

          {/* shart holati */}
          <div className={`flex items-center gap-2 text-sm rounded-xl p-3 border ${check.ok ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600' : 'bg-amber-500/10 border-amber-500/30 text-amber-600'}`}>
            <CheckCircle2 className="w-4 h-4" /> {check.ok ? `Siz kreditga mos (${coins} ≥ ${CREDIT_MIN_COINS})` : check.reason}
          </div>

          {!credit ? (
            <form onSubmit={take} className="space-y-2">
              <input value={amount} onChange={e => setAmount(e.target.value.replace(/\D/g, ''))} inputMode="numeric" placeholder="Kredit summasi (coin)" disabled={!check.ok} className="w-full px-3 py-2.5 rounded-xl border dark:border-slate-700 bg-transparent disabled:opacity-50" />
              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-500">Bo'lib soni</label>
                <input value={installments} onChange={e => setInstallments(e.target.value.replace(/\D/g, ''))} inputMode="numeric" className="w-20 px-3 py-2 rounded-xl border dark:border-slate-700 bg-transparent" />
              </div>
              <button type="submit" disabled={!check.ok || !(Number(amount) > 0)} className="w-full px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold">Kredit olish</button>
            </form>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-slate-100 dark:bg-slate-800 p-2"><div className="text-[11px] text-slate-500">Qarz</div><div className="font-black">{credit.total}</div></div>
                <div className="rounded-xl bg-slate-100 dark:bg-slate-800 p-2"><div className="text-[11px] text-slate-500">To'landi</div><div className="font-black text-emerald-600">{credit.paid}</div></div>
                <div className="rounded-xl bg-slate-100 dark:bg-slate-800 p-2"><div className="text-[11px] text-slate-500">Qolgan</div><div className="font-black text-rose-600">{credit.remaining}</div></div>
              </div>
              <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden"><div className="h-full bg-emerald-500" style={{ width: `${credit.total ? (credit.paid / credit.total) * 100 : 0}%` }} /></div>
              <div className="text-xs text-slate-500">{credit.installmentsPaid}/{credit.installmentsTotal} bo'lib · har bo'lib ~{credit.installmentAmount} coin</div>
              <button onClick={pay} className="w-full px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-1.5"><CheckCircle2 className="w-4 h-4" /> Bo'lib to'lash ({Math.min(credit.installmentAmount, credit.remaining)})</button>
            </div>
          )}
          <p className="text-[11px] text-slate-400">Kredit: +{CREDIT_INTEREST_PCT}% foiz; qarz + foiz qaytariladi. Limit {CREDIT_MAX_PRINCIPAL}. Production'da server-authoritative.</p>
        </div>

        {/* ---- BARABAN ---- */}
        <div className="game-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-black text-lg flex items-center gap-2"><Sparkles className="w-5 h-5 text-amber-500" /> Kunlik baraban</h3>
            <span className="text-xs font-bold px-2 py-1 rounded-full bg-amber-500/10 text-amber-600">{left}/{SPINS_PER_DAY} bepul</span>
          </div>

          {/* baraban */}
          <div className="relative grid place-items-center py-4">
            <div className={`relative w-56 h-56 rounded-full border-4 border-white/80 shadow-2xl ${spinning ? 'animate-spin' : ''}`}
              style={{ background: `conic-gradient(${WHEEL_SEGMENTS.map((s, i) => `${s.color} ${(i / WHEEL_SEGMENTS.length) * 100}% ${((i + 1) / WHEEL_SEGMENTS.length) * 100}%`).join(',')})`, animationDuration: '1s' }}>
              {WHEEL_SEGMENTS.map((s, i) => (
                <span key={s.key} className="absolute inset-0 text-[10px] font-black text-white" style={{ transform: `rotate(${(i + 0.5) * (360 / WHEEL_SEGMENTS.length)}deg)`, transformOrigin: '50% 50%', display: 'block', paddingTop: 6, textAlign: 'center' }}>
                  <span style={{ display: 'inline-block', transform: `translateY(78px) rotate(-${(i + 0.5) * (360 / WHEEL_SEGMENTS.length)}deg)` }}>{s.coins ? `${s.coins}` : '😕'}</span>
                </span>
              ))}
              <div className="absolute inset-0 m-auto w-16 h-16 rounded-full bg-white dark:bg-slate-900 grid place-items-center shadow-inner border border-slate-200 dark:border-slate-700"><Coins className="w-7 h-7 text-amber-500" /></div>
            </div>
            {/* ko'rsatgich */}
            <div className="absolute top-2 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[8px] border-r-[8px] border-t-[12px] border-l-transparent border-r-transparent border-t-rose-500" />
          </div>

          <button onClick={spin} disabled={spinning || left <= 0} className="w-full px-4 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-110 disabled:opacity-50 text-white font-black flex items-center justify-center gap-2 shadow-lg">
            <RefreshCw className={`w-5 h-5 ${spinning ? 'animate-spin' : ''}`} /> {spinning ? 'Aylanmoqda...' : 'Aylantirish'}
          </button>

          {winMsg && <div className={`p-3 rounded-xl text-sm font-bold text-center ${winSeg?.coins ? 'bg-emerald-500/10 text-emerald-600' : 'bg-slate-500/10 text-slate-500'}`}>{winMsg}{winSeg?.coins ? <Trophy className="w-4 h-4 inline ml-1" /> : null}</div>}

          {/* variantlar */}
          <div className="grid grid-cols-2 gap-1.5 text-xs">
            {WHEEL_SEGMENTS.map(s => (
              <div key={s.key} className="flex items-center gap-1.5 p-2 rounded-lg border border-slate-200 dark:border-slate-800" style={{ opacity: s.never ? 0.5 : 1 }}>
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: s.color }} /> <span className="font-semibold">{s.label}</span>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-slate-400">Har kuni {SPINS_PER_DAY} ta bepul aylantirish. <b>7000 coin xech qachon tushmaydi.</b> Natija tasodifiy; kafolat yo'q.</p>
        </div>
      </div>
    </div>
  );
};
