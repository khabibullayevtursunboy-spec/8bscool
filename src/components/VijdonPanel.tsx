import React, { useState } from 'react';
import { User, VijdonProduct } from '../types';
import { vijdon } from '../services/vijdon';
import { Coins, ShoppingBag, Sparkles } from 'lucide-react';

export const VijdonPanel: React.FC<{ currentUser: User; onUserUpdated?: (u: User) => void }> = ({ currentUser, onUserUpdated }) => {
  const [, force] = useState(0);
  const refresh = () => force(x => x + 1);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const products = vijdon.getProducts();
  const coins = currentUser.coins || 0;

  const buy = (p: VijdonProduct) => {
    const r = vijdon.buy(currentUser, p.id);
    setMsg({ ok: r.success, text: r.message });
    if (r.success && r.user) onUserUpdated?.(r.user);
    refresh();
  };

  return (
    <div className="space-y-5 max-w-4xl mx-auto animate-fadeIn pb-16">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2"><Sparkles className="w-6 h-6 text-fuchsia-500" /><h2 className="text-2xl font-black">Vijdon burchagi</h2></div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600 font-bold text-sm"><Coins className="w-4 h-4" /> {coins} coin</span>
      </div>
      <p className="text-sm text-slate-500">Vijdongizni ko'rsatish uchun mahsulotlarni <b>coin evaziga</b> sotib oling. Mahsulotlarni <b>admin</b> qo'shadi.</p>

      {msg && <div className={`p-3 rounded-xl text-sm font-semibold ${msg.ok ? 'bg-emerald-500/10 text-emerald-600' : 'bg-rose-500/10 text-rose-600'}`}>{msg.text}</div>}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {products.length === 0 && <p className="text-slate-500 text-sm col-span-full">Hozircha mahsulot yo'q. Admin qo'shishini kuting.</p>}
        {products.map(p => {
          const outOfStock = p.stock !== undefined && p.stock <= 0;
          const cantAfford = coins < p.priceCoins;
          return (
            <div key={p.id} className="game-card p-4 flex flex-col">
              {p.imageUrl && <img src={p.imageUrl} alt={p.title} loading="lazy" decoding="async" className="w-full h-32 object-cover rounded-lg mb-2" />}
              {p.category && <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-500 w-fit mb-1">{p.category}</span>}
              <div className="font-bold">{p.title}</div>
              {p.description && <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 flex-1">{p.description}</p>}
              <div className="mt-3 flex items-center justify-between">
                <span className="font-black text-amber-500 flex items-center gap-1"><Coins className="w-4 h-4" /> {p.priceCoins}</span>
                {p.stock !== undefined && <span className="text-xs text-slate-500">Qoldi: {p.stock}</span>}
              </div>
              <button onClick={() => buy(p)} disabled={outOfStock || cantAfford} className="mt-3 px-4 py-2 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-700 disabled:opacity-50 text-white font-bold text-sm flex items-center justify-center gap-1.5">
                {outOfStock ? 'Tugagan' : <><ShoppingBag className="w-4 h-4" /> Sotib olish {cantAfford ? '(coin yetmaydi)' : ''}</>}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
