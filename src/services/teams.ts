import { StorageService, genInviteCode } from './storage';
import { Team, User, WeeklyBattleMatch } from '../types';

// Jamoa: o'quvchilar o'zlari jamoa yaratadi, kod orqali taklif qiladi.
export const teams = {
  getTeams(): Team[] { return StorageService.getTeams(); },
  getMine(userId: string): Team[] { return this.getTeams().filter(t => t.memberIds.includes(userId)); },
  getOwned(userId: string): Team[] { return this.getTeams().filter(t => t.ownerId === userId); },

  createTeam(user: User, name: string): { success: boolean; message: string; team?: Team } {
    const clean = name.trim();
    if (!clean) return { success: false, message: 'Jamoa nomini kiriting!' };
    const team: Team = {
      id: 'team_' + Date.now() + Math.random().toString(36).slice(2, 5),
      name: clean,
      ownerId: user.id,
      ownerName: user.fullName,
      memberIds: [user.id],
      inviteCode: genInviteCode(),
      createdAt: new Date().toISOString(),
      coins: 0, weeklyCoins: 0, weekStart: weekStartISO(),
    };
    StorageService.addTeam(team);
    return { success: true, message: `"${clean}" jamoasi yaratildi!`, team };
  },

  joinTeam(userId: string, code: string): { success: boolean; message: string; team?: Team } {
    const clean = code.trim().toUpperCase();
    const list = StorageService.getTeams();
    const team = list.find(t => t.inviteCode.toUpperCase() === clean);
    if (!team) return { success: false, message: 'Bunday jamoa kodi topilmadi!' };
    if (!team.memberIds.includes(userId)) team.memberIds.push(userId);
    StorageService.updateTeam(team);
    return { success: true, message: `Jamoaga qo'shildingiz: ${team.name}`, team };
  },

  leaveTeam(userId: string, teamId: string) {
    const list = StorageService.getTeams();
    const team = list.find(t => t.id === teamId);
    if (!team) return;
    team.memberIds = team.memberIds.filter(m => m !== userId);
    // egasi chiqsa, egalikni keyingi a'zoga o'tkazish; a'zo qolmasa o'chirish
    if (team.ownerId === userId) {
      if (team.memberIds.length === 0) { StorageService.removeTeam(teamId); return; }
      team.ownerId = team.memberIds[0];
    }
    StorageService.updateTeam(team);
  },

  removeTeam(teamId: string, userId: string): { success: boolean; message: string } {
    const team = StorageService.getTeams().find(t => t.id === teamId);
    if (!team) return { success: false, message: 'Jamoa topilmadi.' };
    if (team.ownerId !== userId) return { success: false, message: 'Faqat egasi o‘chira oladi.' };
    StorageService.removeTeam(teamId);
    return { success: true, message: 'Jamoa o‘chirildi.' };
  },
};

// ================= JAMOA COIN + REYTING + HAFTALIK BELLASHUV =================
export const TEAM_SHARE_PCT = 25; // o'quvchi coin yeganda shuncha % jamoaga qo'shiladi (faqat a'zo bo'lsa). StorageService.applyTeamShare.

function weekStartISO(d = new Date()): string {
  const date = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = date.getUTCDay(); // 0=Yak..6=Shan
  const diff = (day + 6) % 7;   // Dushanba hafta boshi
  date.setUTCDate(date.getUTCDate() - diff);
  return date.toISOString().split('T')[0];
}

/** Har haftada `weeklyCoins`ni 0 ga qaytarish (yangi hafta boshida). */
export function resetWeeklyIfNewWeek(team: Team): Team {
  const ws = weekStartISO();
  if (team.weekStart !== ws) return { ...team, weeklyCoins: 0, weekStart: ws };
  return team;
}

export interface TeamRankRow { id: string; name: string; members: number; coins: number; weeklyCoins: number; rank: number }

/** Jamoalar reytingi. period='total'|'weekly'. */
export function getTeamLeaderboard(period: 'total' | 'weekly' = 'total'): TeamRankRow[] {
  const list = StorageService.getTeams().map(resetWeeklyIfNewWeek);
  const field = period === 'weekly' ? 'weeklyCoins' : 'coins';
  const sorted = [...list].sort((a, b) => (b[field] || 0) - (a[field] || 0));
  return sorted.map((t, i) => ({ id: t.id, name: t.name, members: t.memberIds.length, coins: t.coins || 0, weeklyCoins: t.weeklyCoins || 0, rank: i + 1 }));
}

/** Hafta jamoasi: shu hafta eng ko'p coin yig'gan jamoa. */
export function getTeamOfWeek(): TeamRankRow | null {
  const rows = getTeamLeaderboard('weekly');
  return rows.length && rows[0].weeklyCoins > 0 ? rows[0] : null;
}

/** Haftalik bellashuv: reyting birinchi bo'lgan 2 ta jamoa bellashadi. */
export function getWeeklyBattlePair(): [TeamRankRow, TeamRankRow] | null {
  const rows = getTeamLeaderboard('weekly').filter(r => r.weeklyCoins > 0);
  if (rows.length < 2) return null;
  return [rows[0], rows[1]];
}

/**
 * Haqiqiy haftalik bellashuv matchi. Reyting birinchi 2 jamoa; ball = hafta coinlari.
 * G'olib = ko'proq ball; 'hafta jamoasi'. `WeeklyBattleMatch` saqlanadi (history). 
 * (Klient+synced; production'da server-authoritative tavsiya.)
 */
export function runWeeklyBattle(): WeeklyBattleMatch | null {
  const pair = getWeeklyBattlePair();
  if (!pair) return null;
  const [a, b] = pair;
  const scoreA = a.weeklyCoins, scoreB = b.weeklyCoins;
  const winner = scoreA >= scoreB ? a : b;
  const match: WeeklyBattleMatch = {
    id: 'wb_' + Date.now() + Math.random().toString(36).slice(2, 5),
    weekStart: weekStartISO(),
    teamAId: a.id, teamAName: a.name, scoreA,
    teamBId: b.id, teamBName: b.name, scoreB,
    winnerTeamId: winner.id, winnerTeamName: winner.name,
    createdAt: new Date().toISOString(),
  };
  StorageService.addWeeklyBattle(match);
  return match;
}

/** Saqlangan haftalik bellashuvlar (yangilari birinchi). */
export function getWeeklyBattles(): WeeklyBattleMatch[] {
  return [...StorageService.getWeeklyBattles()].sort((x, y) => y.createdAt.localeCompare(x.createdAt));
}

/** Oxirgi 'hafta jamoasi'. */
export function getLatestTeamOfWeek(): WeeklyBattleMatch | null {
  const list = getWeeklyBattles();
  return list[0] || null;
}

export { weekStartISO };
