import React from 'react';
import { User } from '../types';
import { progressFor } from '../services/analytics';
import { Trophy, Flame, Target, BookOpen, Swords, Star } from 'lucide-react';

interface Props { currentUser: User }

export const ProgressDashboard: React.FC<Props> = ({ currentUser }) => {
  const p = progressFor(currentUser);
  const cards = [
    { label: 'XP', value: p.xp, icon: Star }, { label: 'Daraja', value: p.level, icon: Trophy },
    { label: 'Coin', value: p.coins, icon: Trophy }, { label: 'Streak', value: p.streak, icon: Flame },
    { label: 'Aniqlik', value: `${p.accuracy}%`, icon: Target }, { label: 'Duel', value: `${p.duelsWon}/${p.duelsPlayed}`, icon: Swords },
    { label: 'Vazifa', value: `${p.homeworkDone}/${p.homeworkTotal}`, icon: BookOpen }, { label: 'Nishon', value: p.badges, icon: Star },
  ];
  const maxDay = Math.max(1, ...p.last7Days.map(d => d.count));

  return (
    <div className="space-y-5 max-w-4xl mx-auto animate-fadeIn">
      <h2 className="text-2xl font-black">Mening progressim</h2>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {cards.map(c => { const Icon = c.icon; return (
          <div key={c.label} className="game-card p-4 text-center">
            <Icon className="w-5 h-5 mx-auto mb-1 text-indigo-500" />
            <div className="text-xl font-black">{c.value}</div><div className="text-xs text-slate-500">{c.label}</div>
          </div>); })}
      </div>

      <div className="game-card p-4">
        <h3 className="font-bold mb-2">Oxirgi 7 kun faollik</h3>
        <div className="flex items-end gap-2 h-24">
          {p.last7Days.map(d => <div key={d.date} className="flex-1 flex flex-col items-center gap-1">
            <div className="w-full bg-indigo-500 rounded" style={{ height: `${(d.count / maxDay) * 100}%`, minHeight: d.count ? 4 : 0 }} />
            <span className="text-[9px] text-slate-400">{d.date.slice(5)}</span></div>)}
        </div>
      </div>

      {p.bySubject.length > 0 && (
        <div className="game-card p-4">
          <h3 className="font-bold mb-2">Fan bo'yicha aniqlik</h3>
          <div className="space-y-2">
            {p.bySubject.map(s => <div key={s.subject}>
              <div className="flex justify-between text-sm"><span>{s.subject}</span><span>{s.accuracy}% ({s.correct}/{s.total})</span></div>
              <div className="h-2 bg-slate-200 dark:bg-slate-800 rounded"><div className="h-2 bg-emerald-500 rounded" style={{ width: `${s.accuracy}%` }} /></div>
            </div>)}
          </div>
        </div>
      )}

      {p.classes.length > 0 && <div className="text-sm text-slate-500">Sinflaringiz: {p.classes.join(', ')}</div>}
    </div>
  );
};
