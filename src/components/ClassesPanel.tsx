import React, { useState } from 'react';
import { User } from '../types';
import { StorageService } from '../services/storage';
import { Users, Plus, KeyRound, Copy, UserMinus } from 'lucide-react';

interface Props { currentUser: User; isTeacher?: boolean }

export const ClassesPanel: React.FC<Props> = ({ currentUser, isTeacher }) => {
  const [classes, setClasses] = useState(StorageService.getClasses());
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState('');

  const refresh = () => setClasses(StorageService.getClasses());
  const my = classes.filter(c => c.studentIds.includes(currentUser.id) || c.teacherIds.includes(currentUser.id));

  const create = (e: React.FormEvent) => {
    e.preventDefault(); if (!name.trim()) return;
    StorageService.createClass(name, currentUser.id); setName(''); refresh();
  };
  const join = (e: React.FormEvent) => {
    e.preventDefault(); const r = StorageService.joinClassByCode(currentUser.id, code);
    setMsg(r.message); setCode(''); refresh();
  };

  return (
    <div className="space-y-5 max-w-4xl mx-auto animate-fadeIn">
      <div className="flex items-center gap-2"><Users className="w-6 h-6 text-indigo-500" /><h2 className="text-2xl font-black">Sinflar</h2></div>

      <form onSubmit={join} className="game-card p-4 flex gap-2 flex-wrap">
        <input className="px-3 py-2 rounded-lg border dark:border-slate-700 bg-transparent" placeholder="Sinf kodi (invite code)" value={code} onChange={e => setCode(e.target.value)} />
        <button className="px-4 py-2 rounded-lg bg-indigo-600 text-white font-semibold">Sinfga qo'shilish</button>
        {msg && <span className="text-sm self-center text-slate-500">{msg}</span>}
      </form>

      {isTeacher && (
        <form onSubmit={create} className="game-card p-4 flex gap-2">
          <input className="px-3 py-2 rounded-lg border dark:border-slate-700 bg-transparent flex-1" placeholder="Yangi sinf nomi (masalan 8-B)" value={name} onChange={e => setName(e.target.value)} />
          <button className="px-4 py-2 rounded-lg bg-emerald-600 text-white font-semibold flex items-center gap-1"><Plus className="w-4 h-4" /> Yaratish</button>
        </form>
      )}

      <div className="grid sm:grid-cols-2 gap-3">
        {my.length === 0 && <p className="text-slate-500">Sinflar yo'q.</p>}
        {my.map(c => (
          <div key={c.id} className="game-card p-4">
            <div className="font-bold">{c.name}</div>
            <div className="text-xs text-slate-500">{c.studentIds.length} o'quvchi · {c.teacherIds.length} ustoz</div>
            <div className="mt-2 flex items-center gap-2 text-xs">
              <KeyRound className="w-3.5 h-3.5" /> kod: <code className="font-mono font-bold">{c.inviteCode}</code>
              <button onClick={() => navigator.clipboard?.writeText(c.inviteCode)} className="p-1 rounded bg-slate-200 dark:bg-slate-800"><Copy className="w-3 h-3" /></button>
              {isTeacher && <button onClick={() => { StorageService.regenerateInviteCode(c.id); refresh(); }} className="px-2 py-1 rounded bg-slate-200 dark:bg-slate-800">Yangilash</button>}
            </div>
            {isTeacher && c.studentIds.length > 0 && (
              <div className="mt-3 text-xs space-y-1">
                {c.studentIds.map(sid => {
                  const u = StorageService.getUsers().find(x => x.id === sid);
                  return <div key={sid} className="flex items-center justify-between"><span>{u?.fullName || sid}</span><button onClick={() => { StorageService.removeStudentFromClass(c.id, sid); refresh(); }} className="text-rose-600"><UserMinus className="w-3.5 h-3.5" /></button></div>;
                })}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
