import React from 'react';
import { User } from '../types';
import { StorageService } from '../services/storage';
import { Calendar, Clock } from 'lucide-react';

const DAYS = ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'] as const;

interface Props { currentUser: User }

export const SchedulePanel: React.FC<Props> = ({ currentUser }) => {
  const myClassIds = StorageService.getClassesForUser(currentUser.id).map(c => c.id);
  const all = StorageService.getSchedule();
  const items = all.filter(s => !s.classId || myClassIds.length === 0 || myClassIds.includes(s.classId));

  const todayName = ['Yakshanba', ...DAYS][new Date().getDay()];

  return (
    <div className="space-y-5 max-w-4xl mx-auto animate-fadeIn">
      <div className="flex items-center gap-2"><Calendar className="w-6 h-6 text-indigo-500" /><h2 className="text-2xl font-black">Dars jadvali</h2></div>
      <p className="text-sm text-slate-500">Bugun: {todayName}</p>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {DAYS.map(day => {
          const dayItems = items.filter(s => s.day === day).sort((a, b) => a.time.localeCompare(b.time));
          return (
            <div key={day} className={`game-card p-4 ${day === todayName ? 'ring-2 ring-indigo-500' : ''}`}>
              <h3 className="font-bold mb-2">{day}</h3>
              {dayItems.length === 0 ? <p className="text-xs text-slate-400">Dars yo'q</p> : (
                <ul className="space-y-2">
                  {dayItems.map(s => (
                    <li key={s.id} className="text-sm border-l-2 border-indigo-400 pl-2">
                      <div className="flex items-center gap-1 text-xs text-slate-500"><Clock className="w-3 h-3" />{s.time}</div>
                      <div className="font-semibold">{s.subject}</div>
                      <div className="text-xs text-slate-500">{s.room} · {s.teacher}</div>
                      {s.notes && <div className="text-xs text-slate-400">{s.notes}</div>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
      {items.length === 0 && <p className="text-slate-500">Jadval hali kiritilmagan.</p>}
    </div>
  );
};
