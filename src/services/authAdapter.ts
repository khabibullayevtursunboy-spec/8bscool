import { User, UserStats } from '../types';
import { apiClient } from './apiClient';
import { StorageService, genStudentNumber } from './storage';

interface DjangoUser {
  id: number | string; username: string; first_name?: string; last_name?: string; full_name?: string;
  school_class?: string; role?: string; coins?: number; xp?: number; level?: number;
  bonus_streak?: number; badges?: Array<{ code: string; title?: string; icon?: string } | string>;
}

function emptyStats(): UserStats {
  return { duelsWon: 0, duelsPlayed: 0, testsCompleted: 0, reviewsGiven: 0, mathHighStreak: 0, questsCompleted: 0 };
}

export function mapDjangoUser(d: DjangoUser, existing?: User): User {
  const fullName = d.full_name || [d.first_name, d.last_name].filter(Boolean).join(' ').trim() || d.username;
  const badgeCodes = (d.badges || []).map(b => (typeof b === 'string' ? b : b.code));
  return {
    id: String(d.id),
    studentNumber: existing?.studentNumber ?? genStudentNumber(),
    username: d.username,
    fullName,
    grade: d.school_class || existing?.grade || '8-B',
    bio: existing?.bio ?? '',
    favoriteTeacher: existing?.favoriteTeacher ?? '',
    bestFriend: existing?.bestFriend ?? '',
    avatar: existing?.avatar ?? '',
    coins: d.coins ?? existing?.coins ?? 0,
    xp: d.xp ?? existing?.xp ?? 0,
    level: d.level ?? existing?.level ?? 1,
    badges: badgeCodes.length ? badgeCodes : (existing?.badges ?? []),
    inventory: existing?.inventory ?? [],
    stats: existing?.stats ?? emptyStats(),
    claimedPromos: existing?.claimedPromos ?? [],
    lastDailyBonusDate: existing?.lastDailyBonusDate,
    dailyBonusStreak: d.bonus_streak ?? existing?.dailyBonusStreak,
    createdAt: existing?.createdAt ?? new Date().toISOString().split('T')[0],
  };
}

export async function backendLogin(username: string, password: string): Promise<User | null> {
  try {
    await apiClient.login(username, password);
    const me = (await apiClient.me()) as DjangoUser;
    const existing = StorageService.getUsers().find(u => u.username.toLowerCase() === username.trim().toLowerCase());
    const user = mapDjangoUser(me, existing);
    StorageService.updateUser(user);
    StorageService.setCurrentUserId(user.id);
    return user;
  } catch {
    return null;
  }
}

export async function backendRegister(payload: { username: string; password: string; fullName: string; schoolClass: string }): Promise<User | null> {
  try {
    const parts = payload.fullName.trim().split(/\s+/);
    const first_name = parts.shift() || payload.username;
    const last_name = parts.join(' ');
    const res = await apiClient.register({
      username: payload.username, password: payload.password,
      first_name, last_name, school_class: payload.schoolClass,
    });
    const me = (res.user as DjangoUser) || ((await apiClient.me()) as DjangoUser);
    const user = mapDjangoUser(me);
    StorageService.updateUser(user);
    StorageService.setCurrentUserId(user.id);
    return user;
  } catch {
    return null;
  }
}
