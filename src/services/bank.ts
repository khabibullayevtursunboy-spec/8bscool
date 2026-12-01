import { StorageService } from './storage';
import { CoinCredit, SpinState, User, WheelKey, WheelSegment } from '../types';

// ===================== BANK: coin kredit + bo'lib to'lash =====================
export const CREDIT_MIN_COINS = 880;      // kredit olish uchun kamida shuncha coin hisobda
export const CREDIT_DEFAULT_INSTALLMENTS = 4;
export const CREDIT_INTEREST_PCT = 10;    // kredit foizi (qarz qaytarishda; inflyatsiya↓ + bank barqarorligi)
export const CREDIT_MAX_PRINCIPAL = 100000; // kredit limiti

export function activeCredit(userId: string): CoinCredit | null {
  return StorageService.getCredits().find(c => c.userId === userId && c.status === 'active') || null;
}

export function canTakeCredit(user: User): { ok: boolean; reason?: string } {
  if (activeCredit(user.id)) return { ok: false, reason: 'Sizda allaqachon faol kredit bor.' };
  if ((user.coins || 0) < CREDIT_MIN_COINS) return { ok: false, reason: `Kredit uchun kamida ${CREDIT_MIN_COINS} coin hisobda bo'lishi kerak.` };
  return { ok: true };
}

/** Coin kredit olish (qarz olinadi, keyin bo'lib to'lanadi). */
export function takeCredit(user: User, principal: number, installments = CREDIT_DEFAULT_INSTALLMENTS): { success: boolean; message: string; credit?: CoinCredit } {
  const p = Math.floor(principal);
  if (!Number.isFinite(p) || p <= 0) return { success: false, message: 'Kredit summasini to‘g‘ri kiriting!' };
  const check = canTakeCredit(user);
  if (!check.ok) return { success: false, message: check.reason || 'Kredit berilmadi.' };
  if (p > CREDIT_MAX_PRINCIPAL) return { success: false, message: `Kredit limiti ${CREDIT_MAX_PRINCIPAL} coin.` };
  const n = Math.max(1, Math.floor(installments));

  // qarz hisobga qo'shiladi (kunlik earn cap'dan MUSTASNO — kredit)
  StorageService.addCoinsAndXp(user.id, p, 0, undefined, { bypassCap: true, bypassTeamShare: true });

  const total = Math.ceil(p * (1 + CREDIT_INTEREST_PCT / 100)); // +foiz qaytariladi
  const credit: CoinCredit = {
    id: 'cr_' + Date.now() + Math.random().toString(36).slice(2, 5),
    userId: user.id,
    principal: p, total, paid: 0, remaining: total,
    installmentAmount: Math.ceil(total / n),
    installmentsTotal: n, installmentsPaid: 0, status: 'active',
    createdAt: new Date().toISOString(),
  };
  StorageService.addCredit(credit);
  StorageService.addNotification({ title: 'Kredit berildi', body: `+${p} coin. ${n} bo'lib to'lash.`, type: 'system', userId: user.id, link: 'bank' });
  StorageService.audit('credit_take', `${user.fullName}: ${p} coin / ${n}`, user.id);
  return { success: true, message: `Kredit berildi: +${p} coin. ${n} bo'lib to'lang.`, credit };
}

/** Bitta bo'libni to'lash. */
export function payInstallment(userId: string): { success: boolean; message: string; credit?: CoinCredit } {
  const credit = activeCredit(userId);
  if (!credit) return { success: false, message: 'Faol kredit yo‘q.' };
  const user = StorageService.getCurrentUser();
  const due = Math.min(credit.installmentAmount, credit.remaining);
  if ((user?.coins || 0) < due) return { success: false, message: `Bu bo'lib uchun ${due} coin kerak; hisobingizda ${user?.coins || 0}.` };

  StorageService.addCoinsAndXp(userId, -due, 0);
  const updated: CoinCredit = {
    ...credit,
    paid: credit.paid + due,
    remaining: Math.max(0, credit.remaining - due),
    installmentsPaid: credit.installmentsPaid + 1,
  };
  if (updated.remaining <= 0) { updated.status = 'paid'; updated.paidAt = new Date().toISOString(); }
  StorageService.updateCredit(updated);
  StorageService.addNotification({ title: 'Kredit bo\'libi to\'landi', body: `-${due} coin. Qolgan: ${updated.remaining}.`, type: 'system', userId: userId, link: 'bank' });
  StorageService.audit('credit_pay', `-${due}; qolgan ${updated.remaining}`, userId);
  return { success: true, message: updated.status === 'paid' ? 'Kredit to‘liq to‘landi!' : `Bo'lib to'landi: -${due} coin.`, credit: updated };
}

// ===================== BARABAN (spin wheel) =====================
export const SPINS_PER_DAY = 3;

export const WHEEL_SEGMENTS: WheelSegment[] = [
  { key: 'c1', label: '1 coin', coins: 1, weight: 50, color: '#22d3ee' },
  { key: 'c100', label: '100 coin', coins: 100, weight: 28, color: '#3b82f6' },
  { key: 'c500', label: '500 coin', coins: 500, weight: 12, color: '#a855f7' },
  { key: 'unlucky', label: 'Omadsizlik', coins: 0, weight: 10, color: '#64708b' },
  // 7000 coin — ko'rsatiladi, LEKIN xech qachon tushmaydi (weight=0, never)
  { key: 'c7000', label: '7000 coin (xech qachon tushmaydi)', coins: 7000, weight: 0, never: true, color: '#f59e0b' },
];

export function pickWheelOutcome(): WheelSegment {
  // `never`/weight=0 segmentlar tanlanmaydi (7000 xech qachon tushmaydi)
  const pool = WHEEL_SEGMENTS.filter(s => !s.never && s.weight > 0);
  const totalW = pool.reduce((s, x) => s + x.weight, 0);
  let r = Math.random() * totalW;
  for (const seg of pool) { r -= seg.weight; if (r <= 0) return seg; }
  return pool[0];
}

export function spinsLeftToday(userId: string): number {
  const today = new Date().toISOString().split('T')[0];
  const st = StorageService.getSpins().find(s => s.userId === userId && s.date === today);
  return Math.max(0, SPINS_PER_DAY - (st?.used || 0));
}

/** Bepul aylantirish (kuniga 3 ta). */
export function spinWheel(userId: string): { success: boolean; message: string; segment?: WheelSegment; spinsLeft?: number } {
  const today = new Date().toISOString().split('T')[0];
  const list = StorageService.getSpins();
  let st = list.find(s => s.userId === userId && s.date === today);
  if (!st) { st = { userId, date: today, used: 0 }; list.push(st); }
  if (st.used >= SPINS_PER_DAY) return { success: false, message: `Bugungi ${SPINS_PER_DAY} bepul aylantirish tugadi. Ertaga yana!`, spinsLeft: 0 };

  const seg = pickWheelOutcome();
  st.used += 1;
  StorageService.saveSpins(list);

  if (seg.coins > 0) {
    StorageService.addCoinsAndXp(userId, seg.coins, 0);
    StorageService.addNotification({ title: 'Baraban', body: `+${seg.coins} coin!`, type: 'system', userId, link: 'bank' });
  } else {
    StorageService.addNotification({ title: 'Baraban', body: 'Omadsizlik. Keyingi safar!', type: 'system', userId, link: 'bank' });
  }
  StorageService.audit('wheel_spin', `${seg.label} (+${seg.coins})`, userId);
  return { success: true, message: seg.coins > 0 ? `${seg.label}! +${seg.coins} coin` : 'Omadsizlik. Keyingi safar!', segment: seg, spinsLeft: SPINS_PER_DAY - st.used };
}

export type { WheelKey };
