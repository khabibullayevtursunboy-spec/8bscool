import React, { useState } from 'react';
import { User } from '../types';
import { teams } from '../services/teams';
import { StorageService } from '../services/storage';
import { Users, Plus, Copy, Check, LogOut, Trash2, KeyRound } from 'lucide-react';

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
    </div>
  );
};
