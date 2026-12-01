import React, { useState } from 'react';
import { User } from '../types';
import { teams, getTeamLeaderboard, getTeamOfWeek, getWeeklyBattlePair, TEAM_SHARE_PCT, runWeeklyBattle, getLatestTeamOfWeek } from '../services/teams';
import { StorageService } from '../services/storage';
import { Users, Plus, Copy, Check, LogOut, Trash2, KeyRound, Trophy, Swords } from 'lucide-react';

// Jamoa: o'quvchi o'zi jamoa yaratadi (admin shart emas), kod bilan taklif.
export const TeamsPanel: React.FC<{ currentUser: User }> = ({ currentUser }) => {
  const [, force] = useState(0);
  const refresh = () => force(x => x + 1);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const my = teams.getMine(currentUser.id);

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    const r = teams.createTeam(currentUser, name);
    setMsg({ ok: r.success, text: r.message });
    if (r.success) setName('');
    refresh();
  };
  const join = (e: React.FormEvent) => {
    e.preventDefault();
    const r = teams.joinTeam(currentUser.id, code);
    setMsg({ ok: r.success, text: r.message });
    if (r.success) setCode('');
    refresh();
  };
  const copy = async (t: string, id: string) => { try { await navigator.clipboard?.writeText(t); setCopied(id); setTimeout(() => setCopied(null), 1500); } catch { /* ignore */ } };

  return (
    <div className="space-y-5 max-w-3xl mx-auto animate-fadeIn pb-16">
      <div className="flex items-center gap-2"><Users className="w-6 h-6 text-indigo-500" /><h2 className="text-2xl font-black">Jamoalar</h2></div>
      <p className="text-sm text-slate-500">O'quvchi <b>o'zi</b> jamoa yaratishi mumkin (admin shart emas). Do'stlarni <b>kod</b> orqali taklif qiling.</p>

      {msg && <div className={`p-3 rounded-xl text-sm font-semibold ${msg.ok ? 'bg-emerald-500/10 text-emerald-600' : 'bg-rose-500/10 text-rose-600'}`}>{msg.text}</div>}

      <div className="grid sm:grid-cols-2 gap-3">
        {/* Yaratish */}
        <form onSubmit={create} className="game-card p-4 space-y-2">
          <h3 className="font-bold flex items-center gap-1"><Plus className="w-4 h-4" /> Yangi jamoa</h3>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="Jamoa nomi" className="w-full px-3 py-2 rounded-lg border dark:border-slate-700 bg-transparent" />
          <button className="px-4 py-2 rounded-lg bg-indigo-600 text-white font-semibold text-sm">Yaratish</button>
        </form>
        {/* Qo'shilish */}
        <form onSubmit={join} className="game-card p-4 space-y-2">
          <h3 className="font-bold flex items-center gap-1"><KeyRound className="w-4 h-4" /> Kod bilan qo'shilish</h3>
          <input value={code} onChange={e => setCode(e.target.value.toUpperCase())} placeholder="Jamoa kodi" className="w-full px-3 py-2 rounded-lg border dark:border-slate-700 bg-transparent font-mono tracking-widest" />
          <button className="px-4 py-2 rounded-lg bg-emerald-600 text-white font-semibold text-sm">Qo'shilish</button>
        </form>
      </div>

      {/* Mening jamoalarim */}
      <div className="space-y-2">
        {my.length === 0 ? <p className="text-slate-500 text-sm">Hali jamoa yo'q.</p> : my.map(t => {
          const owner = t.ownerId === currentUser.id;
          return (
            <div key={t.id} className="game-card p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-bold">{t.name} {owner && <span className="text-[11px] text-indigo-500">(egasi)</span>}</div>
                  <div className="text-xs text-slate-500">{t.memberIds.length} a'zo · {t.ownerName}</div>
                </div>
                <div className="flex items-center gap-1.5 text-xs">
                  <code className="font-mono font-bold px-2 py-1 rounded bg-slate-100 dark:bg-slate-800">{t.inviteCode}</code>
                  <button onClick={() => copy(t.inviteCode, t.id)} className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800">{copied === t.id ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}</button>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {t.memberIds.map(mid => {
                  const u = StorageService.getUsers().find(x => x.id === mid);
                  return <span key={mid} className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">{u?.fullName || mid}</span>;
                })}
              </div>
              <div className="mt-3 flex gap-2">
                <button onClick={() => { teams.leaveTeam(currentUser.id, t.id); refresh(); }} className="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 text-xs font-semibold flex items-center gap-1"><LogOut className="w-3.5 h-3.5" /> Chiqish</button>
                {owner && <button onClick={() => { teams.removeTeam(t.id, currentUser.id); refresh(); }} className="px-3 py-1.5 rounded-lg bg-rose-500/10 text-rose-600 text-xs font-semibold flex items-center gap-1"><Trash2 className="w-3.5 h-3.5" /> O'chirish</button>}
              </div>
            </div>
          );
        })}
      </div>

      {/* JAMOA REYTINGI + HAFTALIK BELLASHUV + HAFTA JAMOASI */}
      <TeamLeaderboard />
    </div>
  );
};

const TeamLeaderboard: React.FC = () => {
  const [, forceUpdate] = useState(0);
  const force = () => forceUpdate(x => x + 1);
  const [period, setPeriod] = useState<'total' | 'weekly'>('weekly');
  const rows = getTeamLeaderboard(period);
  const tow = getTeamOfWeek();
  const battle = getWeeklyBattlePair();
  return (
    <div className="game-card p-4 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h3 className="font-bold flex items-center gap-1.5"><Trophy className="w-5 h-5 text-amber-500" /> Jamoalar reytingi</h3>
        <div className="flex gap-1 text-xs p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
          <button onClick={() => setPeriod('weekly')} className={`px-2 py-1 rounded ${period === 'weekly' ? 'bg-white dark:bg-slate-900 font-bold' : ''}`}>Hafta</button>
          <button onClick={() => setPeriod('total')} className={`px-2 py-1 rounded ${period === 'total' ? 'bg-white dark:bg-slate-900 font-bold' : ''}`}>Jami</button>
        </div>
      </div>
      <p className="text-[11px] text-slate-500">A'zo o'quvchi coin yig'sa, <b>{TEAM_SHARE_PCT}%</b> jamoaga qo'shiladi.</p>

      {/* Hafta jamoasi */}
      {period === 'weekly' && tow && (
        <div className="p-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-sm font-bold flex items-center gap-1.5"><Trophy className="w-4 h-4" /> Hafta jamoasi: {tow.name} ({tow.weeklyCoins} coin)</div>
      )}

      {/* Haftalik bellashuv: reyting birinchi 2 ta jamoa + match boshlash */}
      {period === 'weekly' && battle && (
        <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-sm flex items-center gap-2 flex-wrap">
          <Swords className="w-4 h-4 text-indigo-500" /> Haftalik bellashuv: <b>{battle[0].name}</b> ({battle[0].weeklyCoins}) vs <b>{battle[1].name}</b> ({battle[1].weeklyCoins})
          <button onClick={() => { runWeeklyBattle(); force(); }} className="ml-auto px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold">Matchni boshlash</button>
        </div>
      )}

      {/* Oxirgi haftalik match natijasi + hafta jamoasi */}
      {period === 'weekly' && getLatestTeamOfWeek() && (
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs">
          <b>{getLatestTeamOfWeek()!.teamAName}</b> {getLatestTeamOfWeek()!.scoreA} : {getLatestTeamOfWeek()!.scoreB} <b>{getLatestTeamOfWeek()!.teamBName}</b>
          {' · '}<Trophy className="w-3.5 h-3.5 inline text-amber-500" /> Hafta jamoasi: <b>{getLatestTeamOfWeek()!.winnerTeamName}</b>
        </div>
      )}

      {rows.length === 0 ? <p className="text-slate-500 text-sm">Hali jamoa yo'q.</p> : (
        <ol className="space-y-1">
          {rows.map(r => (
            <li key={r.id} className="flex items-center justify-between text-sm p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50">
              <span className="flex items-center gap-2"><span className="font-mono text-slate-400 w-5">#{r.rank}</span>{r.name} <span className="text-[11px] text-slate-400">{r.members} a'zo</span></span>
              <span className="font-black text-amber-600">{period === 'weekly' ? r.weeklyCoins : r.coins} coin</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
};
