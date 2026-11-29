import React, { useState } from 'react';
import { HomeworkItem, User } from '../types';
import { StorageService } from '../services/storage';
import { ClipboardList, Plus, Check, Send, Award, Trash2 } from 'lucide-react';

interface Props { currentUser: User; isTeacher?: boolean; onChanged?: () => void }

export const HomeworkPanel: React.FC<Props> = ({ currentUser, isTeacher, onChanged }) => {
  const [items, setItems] = useState<HomeworkItem[]>(StorageService.getHomeworkForUser(currentUser.id));
  const [answer, setAnswer] = useState<Record<string, string>>({});
  const [submitMsg, setSubmitMsg] = useState<Record<string, string>>({});

  // Ustoz formasi
  const [form, setForm] = useState({ subject: 'Texnologiya', task: '', dueDate: '', classId: '', maxScore: 100 });

  const refresh = () => { setItems(StorageService.getHomeworkForUser(currentUser.id)); onChanged?.(); };

  const addHw = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.task.trim()) return;
    StorageService.addHomework({
      subject: form.subject, task: form.task.trim(), dueDate: form.dueDate || 'Belgilanmagan',
      classId: form.classId || undefined, teacherId: currentUser.id, createdBy: currentUser.id, maxScore: form.maxScore,
    });
    StorageService.addNotification({ title: 'Yangi vazifa', body: form.task.trim().slice(0, 60), type: 'homework', link: 'homework' });
    setForm({ ...form, task: '', dueDate: '' });
    refresh();
  };

  const submit = (id: string) => {
    StorageService.submitHomework(id, currentUser.id, { content: answer[id], userName: currentUser.fullName });
    setSubmitMsg(m => ({ ...m, [id]: 'Topshirildi!' }));
    refresh();
  };

  const toggleDone = (id: string) => { StorageService.toggleHomework(id, currentUser.id); refresh(); };
  const remove = (id: string) => { StorageService.deleteHomework(id); refresh(); };

  const classes = StorageService.getClassesForUser(currentUser.id);

  return (
    <div className="space-y-5 max-w-4xl mx-auto animate-fadeIn">
      <div className="flex items-center gap-2"><ClipboardList className="w-6 h-6 text-indigo-500" />
        <h2 className="text-2xl font-black">Uy vazifalari</h2></div>

      {isTeacher && (
        <form onSubmit={addHw} className="game-card p-4 space-y-2">
          <h3 className="font-bold flex items-center gap-1"><Plus className="w-4 h-4" /> Yangi vazifa berish</h3>
          <input className="w-full px-3 py-2 rounded-lg border dark:border-slate-700 bg-transparent" placeholder="Fan" value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} />
          <textarea className="w-full px-3 py-2 rounded-lg border dark:border-slate-700 bg-transparent" placeholder="Vazifa matni" value={form.task} onChange={e => setForm({ ...form, task: e.target.value })} />
          <div className="flex gap-2 flex-wrap">
            <input className="px-3 py-2 rounded-lg border dark:border-slate-700 bg-transparent" placeholder="Muddat (masalan: Ertaga 08:30)" value={form.dueDate} onChange={e => setForm({ ...form, dueDate: e.target.value })} />
            <input type="number" className="w-24 px-3 py-2 rounded-lg border dark:border-slate-700 bg-transparent" placeholder="Max ball" value={form.maxScore} onChange={e => setForm({ ...form, maxScore: Number(e.target.value) || 100 })} />
            <select className="px-3 py-2 rounded-lg border dark:border-slate-700 bg-transparent" value={form.classId} onChange={e => setForm({ ...form, classId: e.target.value })}>
              <option value="">Barcha sinflar</option>
              {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <button className="px-4 py-2 rounded-lg bg-indigo-600 text-white font-semibold">Berish</button>
        </form>
      )}

      <div className="space-y-3">
        {items.length === 0 && <p className="text-slate-500">Hozircha vazifa yo'q.</p>}
        {items.map(h => {
          const done = StorageService.isHomeworkDoneBy(h, currentUser.id);
          const mySub = (h.submissions || []).find(s => s.userId === currentUser.id);
          const stats = StorageService.homeworkStats(h);
          return (
            <div key={h.id} className="game-card p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-bold">{h.task}</div>
                  <div className="text-xs text-slate-500">{h.subject} · muddat: {h.dueDate} · {h.maxScore ?? 100} ball</div>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button onClick={() => toggleDone(h.id)} className={`px-3 py-1 rounded-lg text-sm ${done ? 'bg-emerald-500/20 text-emerald-600' : 'bg-slate-200 dark:bg-slate-800'}`}>
                    {done ? <Check className="w-4 h-4" /> : 'Bajarildi'}
                  </button>
                  {isTeacher && <button onClick={() => remove(h.id)} className="px-2 py-1 rounded-lg bg-rose-500/10 text-rose-600"><Trash2 className="w-4 h-4" /></button>}
                </div>
              </div>

              {h.description && <p className="text-sm mt-1 text-slate-600 dark:text-slate-300">{h.description}</p>}
              {h.attachmentUrl && <a href={h.attachmentUrl} target="_blank" rel="noreferrer" className="text-sm text-indigo-500 underline">Material</a>}

              {!isTeacher && (
                <div className="mt-3 space-y-2">
                  <textarea className="w-full px-3 py-2 rounded-lg border dark:border-slate-700 bg-transparent text-sm" placeholder="Javobingiz / izoh..." value={answer[h.id] ?? mySub?.content ?? ''} onChange={e => setAnswer(a => ({ ...a, [h.id]: e.target.value }))} />
                  <button onClick={() => submit(h.id)} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-sm flex items-center gap-1"><Send className="w-3.5 h-3.5" /> Topshirish</button>
                  {submitMsg[h.id] && <span className="text-emerald-600 text-sm ml-2">{submitMsg[h.id]}</span>}
                  {mySub?.status === 'graded' && (
                    <div className="text-sm mt-1 p-2 rounded-lg bg-emerald-500/10">
                      <Award className="w-4 h-4 inline" /> Baho: {mySub.score}/{h.maxScore ?? 100}{mySub.feedback ? ` · ${mySub.feedback}` : ''}
                    </div>
                  )}
                </div>
              )}

              {isTeacher && <div className="text-xs text-slate-500 mt-2">Topshirdi: {stats.submitted} · Baholandi: {stats.graded}</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
};
