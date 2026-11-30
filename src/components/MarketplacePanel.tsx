import React, { useState } from 'react';
import { User, ClassifiedItem } from '../types';
import { classifieds } from '../services/classifieds';
import { StorageService } from '../services/storage';
import { ShoppingBag, Plus, Check, Tag, MapPin, User as UserIcon, Trash2, PackageX, HandCoins } from 'lucide-react';

const CATEGORIES = ['Ruchka', 'Qalam', 'Daftar', 'Kitob', 'Sumka', 'Ko\'zoynak', 'Soat', 'Kiyim', 'Boshqa'];

export const MarketplacePanel: React.FC<{ currentUser: User }> = ({ currentUser }) => {
  const [, force] = useState(0);
  const refresh = () => force(x => x + 1);
  const [showForm, setShowForm] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [form, setForm] = useState({ title: '', category: 'Ruchka', description: '', price: '', quantity: '1', className: currentUser.grade || '', contact: '', photoUrl: '' });
  const [filter, setFilter] = useState<'active' | 'sold' | 'mine'>('active');

  const myClassIds = StorageService.getClassesForUser(currentUser.id).map(c => c.name);

  const active = classifieds.getActive(currentUser.id);
  const sold = classifieds.getSold();
  const mine = classifieds.getMine(currentUser.id);
  const list = filter === 'active' ? active : filter === 'sold' ? sold : mine;

  const addListing = (e: React.FormEvent) => {
    e.preventDefault();
    const price = Number(form.price);
    const quantity = Number(form.quantity);
    const r = classifieds.addListing(currentUser, {
      title: form.title,
      category: form.category,
      description: form.description,
      price: isNaN(price) ? 0 : price,
      quantity: isNaN(quantity) ? 1 : quantity,
      className: form.className,
      contact: form.contact,
      photoUrl: form.photoUrl,
    });
    setMsg({ ok: r.success, text: r.message });
    if (r.success) {
      setForm({ ...form, title: '', description: '', price: '', quantity: '1', contact: '', photoUrl: '' });
      setShowForm(false);
    }
    refresh();
  };

  const claim = (item: ClassifiedItem) => {
    const r = classifieds.claim(item.id, currentUser);
    setMsg({ ok: r.success, text: r.message });
    refresh();
  };

  const remove = (id: string) => { classifieds.remove(id, currentUser.id); refresh(); };

  return (
    <div className="space-y-5 max-w-4xl mx-auto animate-fadeIn pb-16">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2"><ShoppingBag className="w-6 h-6 text-indigo-500" /><h2 className="text-2xl font-black">Savdo — O'quvchilar bozori</h2></div>
        <button onClick={() => { setShowForm(v => !v); setMsg(null); }} className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm flex items-center gap-1.5"><Plus className="w-4 h-4" /> E'lon qo'shish</button>
      </div>

      <p className="text-sm text-slate-500">Ortib qolgan ruchka, daftar, kitob va boshqa buyumlarni e'lon qiling. Boshqa o'quvchi <b>«Men olaman»</b>ni bossa, qolgan soni kamayadi; <b>1 ta</b> bo'lsa olingach savdo ro'yxatidan chiqadi.</p>

      {msg && <div className={`p-3 rounded-xl text-sm font-semibold ${msg.ok ? 'bg-emerald-500/10 text-emerald-600' : 'bg-rose-500/10 text-rose-600'}`}>{msg.text}</div>}

      {/* E'lon qo'shish formasi */}
      {showForm && (
        <form onSubmit={addListing} className="game-card p-4 space-y-2">
          <h3 className="font-bold flex items-center gap-1"><Tag className="w-4 h-4" /> Yangi e'lon</h3>
          <div className="grid sm:grid-cols-2 gap-2">
            <input required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Tovar nomi (masalan: ruchka)" className="px-3 py-2 rounded-lg border dark:border-slate-700 bg-transparent" />
            <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="px-3 py-2 rounded-lg border dark:border-slate-700 bg-transparent">
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <input required value={form.className} onChange={e => setForm({ ...form, className: e.target.value })} placeholder="Sinf (masalan 8-B)" list="my-classes" className="px-3 py-2 rounded-lg border dark:border-slate-700 bg-transparent" />
            <datalist id="my-classes">{[currentUser.grade, ...myClassIds].filter(Boolean).map(c => <option key={c} value={c!} />)}</datalist>
            <input required type="number" min="0" step="100" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} placeholder="Narx (so'm; 0=bepul)" className="px-3 py-2 rounded-lg border dark:border-slate-700 bg-transparent" />
            <input required type="number" min="1" step="1" value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} placeholder="Soni" className="px-3 py-2 rounded-lg border dark:border-slate-700 bg-transparent" />
            <input value={form.contact} onChange={e => setForm({ ...form, contact: e.target.value })} placeholder="Kontakt (telegram/telefon, ixtiyoriy)" className="px-3 py-2 rounded-lg border dark:border-slate-700 bg-transparent" />
            <input value={form.photoUrl} onChange={e => setForm({ ...form, photoUrl: e.target.value })} placeholder="Rasm havolasi (ixtiyoriy)" className="px-3 py-2 rounded-lg border dark:border-slate-700 bg-transparent" />
          </div>
          <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Izoh (holati, rangi...)" className="w-full px-3 py-2 rounded-lg border dark:border-slate-700 bg-transparent text-sm" />
          <div className="text-xs text-slate-500">Sotuvchi: <b>{currentUser.fullName}</b></div>
          <button type="submit" className="px-4 py-2 rounded-lg bg-indigo-600 text-white font-semibold">E'lonni chop etish</button>
        </form>
      )}

      {/* Filter */}
      <div className="flex gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-bold w-fit">
        <button onClick={() => setFilter('active')} className={`px-3 py-1.5 rounded-lg ${filter === 'active' ? 'bg-white dark:bg-slate-900 text-indigo-600' : 'text-slate-500'}`}>Savdoda ({active.length})</button>
        <button onClick={() => setFilter('mine')} className={`px-3 py-1.5 rounded-lg ${filter === 'mine' ? 'bg-white dark:bg-slate-900 text-indigo-600' : 'text-slate-500'}`}>Mening ({mine.length})</button>
        <button onClick={() => setFilter('sold')} className={`px-3 py-1.5 rounded-lg ${filter === 'sold' ? 'bg-white dark:bg-slate-900 text-indigo-600' : 'text-slate-500'}`}>Tugagan ({sold.length})</button>
      </div>

      {/* Ro'yxat */}
      <div className="grid sm:grid-cols-2 gap-3">
        {list.length === 0 && <p className="text-slate-500 text-sm col-span-full">Hozircha e'lon yo'q.</p>}
        {list.map(item => {
          const soldOut = item.status === 'sold' || item.quantity <= 0;
          const isMine = item.ownerId === currentUser.id;
          return (
            <div key={item.id} className={`game-card p-4 ${soldOut ? 'opacity-70' : ''}`}>
              {item.photoUrl && <img src={item.photoUrl} alt={item.title} loading="lazy" decoding="async" className="w-full h-32 object-cover rounded-lg mb-2" />}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-bold">{item.title}</div>
                  {item.category && <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-500">{item.category}</span>}
                </div>
                <div className="text-right shrink-0">
                  <div className="font-black text-indigo-600">{item.price.toLocaleString('uz-UZ')} so'm</div>
                  <div className="text-xs text-slate-500">{item.price === 0 ? 'bepul' : ''}</div>
                </div>
              </div>
              {item.description && <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{item.description}</p>}
              <div className="mt-2 text-xs text-slate-500 space-y-0.5">
                <div className="flex items-center gap-1"><UserIcon className="w-3 h-3" />{item.ownerName}</div>
                <div className="flex items-center gap-1"><MapPin className="w-3 h-3" />{item.className}</div>
                {item.contact && <div>Kontakt: {item.contact}</div>}
                <div className="font-semibold">Soni: {item.quantity} {soldOut ? '(tugagan)' : ''}</div>
              </div>

              <div className="mt-3 flex items-center gap-2">
                {soldOut ? (
                  <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-500 text-sm font-bold"><PackageX className="w-4 h-4" /> Tugagan{item.claimedByName ? ` · ${item.claimedByName}` : ''}</span>
                ) : isMine ? (
                  <span className="text-xs text-slate-400">Bu sizning e'loningiz</span>
                ) : (
                  <button onClick={() => claim(item)} className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center gap-1.5"><HandCoins className="w-4 h-4" /> Men olaman</button>
                )}
                {isMine && <button onClick={() => remove(item.id)} className="ml-auto px-2 py-1 rounded-lg bg-rose-500/10 text-rose-600 text-xs flex items-center gap-1"><Trash2 className="w-3.5 h-3.5" /> O'chirish</button>}
                {!soldOut && <Check className="w-4 h-4 text-emerald-500 ml-auto" />}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
