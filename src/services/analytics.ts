import { StorageService } from './storage';
import { HomeworkItem, User } from '../types';

export interface SubjectStat { subject: string; total: number; correct: number; accuracy: number }
export interface ProgressSummary {
  coins: number; xp: number; level: number; badges: number; streak: number;
  duelsWon: number; duelsPlayed: number; testsCompleted: number; reviewsGiven: number;
  questsCompleted: number; boardGamesWon: number;
  homeworkDone: number; homeworkTotal: number;
  answerTotal: number; answerCorrect: number; accuracy: number;
  bySubject: SubjectStat[];
  last7Days: Array<{ date: string; count: number }>;
  classes: string[];
}

export function progressFor(user: User): ProgressSummary {
  const log = StorageService.getAnswerLog(user.id);
  const answerCorrect = log.filter(a => a.correct).length;
  const bySubjectMap = new Map<string, { total: number; correct: number }>();
  for (const a of log) {
    const s = a.subject || 'Boshqa';
    const cur = bySubjectMap.get(s) || { total: 0, correct: 0 };
    cur.total += 1; if (a.correct) cur.correct += 1;
    bySubjectMap.set(s, cur);
  }
  const bySubject: SubjectStat[] = Array.from(bySubjectMap.entries()).map(([subject, v]) => ({
    subject, total: v.total, correct: v.correct, accuracy: v.total ? Math.round((v.correct / v.total) * 100) : 0,
  })).sort((a, b) => b.total - a.total);

  // oxirgi 7 kun faollik
  const days: Array<{ date: string; count: number }> = [];
  const today = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today); d.setDate(today.getDate() - i);
    const key = d.toISOString().split('T')[0];
    days.push({ date: key, count: log.filter(a => a.at.split('T')[0] === key).length });
  }

  const hw: HomeworkItem[] = StorageService.getHomeworkForUser(user.id);
  const homeworkDone = hw.filter(h => StorageService.isHomeworkDoneBy(h, user.id)).length;

  return {
    coins: user.coins, xp: user.xp, level: user.level, badges: user.badges.length,
    streak: user.dailyBonusStreak || 0,
    duelsWon: user.stats?.duelsWon || 0, duelsPlayed: user.stats?.duelsPlayed || 0,
    testsCompleted: user.stats?.testsCompleted || 0, reviewsGiven: user.stats?.reviewsGiven || 0,
    questsCompleted: user.stats?.questsCompleted || 0, boardGamesWon: user.stats?.boardGamesWon || 0,
    homeworkDone, homeworkTotal: hw.length,
    answerTotal: log.length, answerCorrect,
    accuracy: log.length ? Math.round((answerCorrect / log.length) * 100) : 0,
    bySubject, last7Days: days,
    classes: StorageService.getClassesForUser(user.id).map(c => c.name),
  };
}

export function classProgress(classId: string) {
  const cls = StorageService.getClass(classId);
  if (!cls) return null;
  const users = StorageService.getUsers().filter(u => cls.studentIds.includes(u.id));
  const rows = users.map(u => ({ user: u, ...progressFor(u) }));
  return { cls, studentCount: users.length, rows, avgXp: users.length ? Math.round(users.reduce((s, u) => s + u.xp, 0) / users.length) : 0 };
}
