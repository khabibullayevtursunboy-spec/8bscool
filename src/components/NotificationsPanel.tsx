import React, { useState } from 'react';
import { User } from '../types';
import { StorageService } from '../services/storage';
import { Bell, CheckCheck } from 'lucide-react';

interface Props { currentUser: User }

export const NotificationsPanel: React.FC<Props> = ({ currentUser }) => {
  const [, force] = useState(0);
  const items = StorageService.getNotifications(currentUser.id);

  return (
    <div className="space-y-4 max-w-3xl mx-auto animate-fadeIn">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2"><Bell className="w-6 h-6 text-indigo-500" /><h2 className="text-2xl font-black">Bildirishnomalar</h2></div>
        <button onClick={() => { StorageService.markAllNotificationsRead(currentUser.id); force(x => x + 1); }} className="text-sm px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 flex items-center gap-1"><CheckCheck className="w-4 h-4" /> Hammasini o'qildi</button>
      </div>
      {items.length === 0 ? <p className="text-slate-500">Bildirishnoma yo'q.</p> : (
        <ul className="space-y-2">
          {items.map(n => (
            <li key={n.id} onClick={() => { StorageService.markNotificationRead(n.id); force(x => x + 1); }} className={`game-card p-3 cursor-pointer ${n.read ? 'opacity-60' : ''}`}>
              <div className="font-semibold text-sm">{n.title} {!n.read && <span className="inline-block w-2 h-2 rounded-full bg-indigo-500" />}</div>
              <div className="text-sm text-slate-600 dark:text-slate-300">{n.body}</div>
              <div className="text-[11px] text-slate-400">{new Date(n.createdAt).toLocaleString('uz-UZ')}</div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
