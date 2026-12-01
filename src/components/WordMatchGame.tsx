import React, { useEffect, useRef, useState } from 'react';
import { User } from '../types';
import { StorageService } from '../services/storage';
import { ALL_WORDS } from '../data/enUzWords';
import { Sparkles, Clock, Coins, Check, X, Trophy, RotateCcw } from 'lucide-react';

const ROUND_SIZE = 10;      // har raund so'z soni
const TIME_PER_WORD = 3;    // sekund (juda qisqa)
const PERFECT_BONUS_COINS = 100; // hammasi to'g'ri -> +100 coin

interface Props { currentUser: User; onUserStatsUpdated?: () => void }

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Total so'z soni (1000 so'z maqsadi; joriy pool)
export const WORD_MATCH_POOL_SIZE = ALL_WORDS.length;

export const WordMatchGame: React.FC<Props> = ({ currentUser, onUserStatsUpdated }) => {
  const [round, setRound] = useState<Array<[string, string]>>([]);
  const [idx, setIdx] = useState(0);
  const [correct, setCorrect] = useState(0);
  const correctRef = useRef(0);
  const [timeLeft, setTimeLeft] = useState(TIME_PER_WORD);
  const [finished, setFinished] = useState(false);
  const [options, setOptions] = useState<string[]>([]);
  const [answered, setAnswered] = useState<null | boolean>(null);
  const [reward, setReward] = useState(0);

  const total = round.length;
  const cur = round[idx];

  const start = () => {
    const picked = shuffle(ALL_WORDS).slice(0, ROUND_SIZE);
    setRound(picked); setIdx(0); setCorrect(0); correctRef.current = 0; setFinished(false); setAnswered(null); setReward(0); setTimeLeft(TIME_PER_WORD);
    buildOptions(picked[0], picked);
  };

  const buildOptions = (pair: [string, string] | undefined, source: Array<[string, string]>) => {
    if (!pair) { setOptions([]); return; }
    const distractors = shuffle(source.filter(p => p[1] !== pair[1]).map(p => p[1])).slice(0, 3);
    const pool = shuffle(ALL_WORDS.filter(p => p[1] !== pair[1]).map(p => p[1]));
    const ds = [...distractors, ...pool].filter((v, i, a) => a.indexOf(v) === i).slice(0, 3);
    setOptions(shuffle([pair[1], ...ds]));
  };

  useEffect(() => { start(); /* eslint-disable-next-line */ }, []);

  // qisqa timer
  useEffect(() => {
    if (finished || answered !== null || !cur) return;
    if (timeLeft <= 0) { submitAnswer(null); return; }
    const t = setTimeout(() => setTimeLeft(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [timeLeft, answered, finished, cur]);

  const submitAnswer = (choice: string | null) => {
    if (answered !== null || !cur) return;
    const ok = choice !== null && choice === cur[1];
    setAnswered(ok ? true : false);
    if (ok) { setCorrect(c => c + 1); correctRef.current += 1; }
    // keyingi so'zga o'tish
    setTimeout(() => next(ok), 650);
  };

  const next = (_ok: boolean) => {
    const nIdx = idx + 1;
    if (nIdx >= total) { finish(); return; }
    setIdx(nIdx); setAnswered(null); setTimeLeft(TIME_PER_WORD);
    buildOptions(round[nIdx], round);
  };

  const finish = () => { setFinished(true); };

  // reward: hammasi to'g'ri -> +100 coin
  useEffect(() => {
    if (!finished || total === 0) return;
    if (correctRef.current >= total) {
      const r = PERFECT_BONUS_COINS;
      setReward(r);
      StorageService.addCoinsAndXp(currentUser.id, r, r, undefined, { bypassCap: true });
      onUserStatsUpdated?.();
      StorageService.addNotification({ title: '1000 so‘z', body: `Hammasi to‘g‘ri! +${r} coin`, type: 'system', userId: currentUser.id });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);

  return (
    <div className="space-y-5 max-w-2xl mx-auto animate-fadeIn pb-16">
      {/* hero */}
      <div className="relative overflow-hidden rounded-3xl p-6 sm:p-8 bg-gradient-to-br from-fuchsia-600 via-purple-600 to-indigo-700 text-white shadow-2xl">
        <div className="absolute -top-10 -right-10 w-44 h-44 bg-white/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 -left-10 w-44 h-44 bg-white/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/20 border border-white/30 grid place-items-center backdrop-blur"><Sparkles className="w-6 h-6" /></div>
            <div><h2 className="text-2xl font-black tracking-tight">1000 so'z</h2><p className="text-white/80 text-sm">Inglizcha → O'zbekcha · juda qisqa vaqt</p></div>
          </div>
          <button onClick={start} className="px-3 py-1.5 rounded-xl bg-white/20 border border-white/30 text-sm font-bold flex items-center gap-1"><RotateCcw className="w-4 h-4" /> Qayta</button>
        </div>
        <div className="relative mt-3 text-xs text-white/80">Jami so'zlar pooli: {WORD_MATCH_POOL_SIZE} · Hamma to'g'ri bo'lsa <b>+{PERFECT_BONUS_COINS} coin</b></div>
      </div>

      {!finished ? (
        <>
          {/* progress + timer */}
          <div className="flex items-center justify-between text-sm">
            <span className="font-bold">{idx + 1}/{total}</span>
            <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full font-bold ${timeLeft <= 1 ? 'bg-rose-500/20 text-rose-600' : 'bg-amber-500/10 text-amber-600'}`}><Clock className="w-4 h-4" /> {timeLeft}s</span>
            <span className="font-bold text-emerald-600">{correct} to'g'ri</span>
          </div>
          <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden"><div className="h-full bg-fuchsia-500 transition-all" style={{ width: `${total ? (idx / total) * 100 : 0}%` }} /></div>

          {/* word */}
          <div className="game-card p-8 text-center">
            <div className="text-xs uppercase tracking-widest text-slate-400 mb-2">Inglizcha</div>
            <div className="text-4xl sm:text-5xl font-black tracking-tight">{cur?.[0]}</div>
            <div className="text-sm text-slate-500 mt-2">O'zbekchasini toping</div>
          </div>

          {/* options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {options.map((opt, i) => {
              const isCorrect = cur?.[1] === opt;
              let cls = 'border-slate-200 dark:border-slate-800 hover:border-fuchsia-500';
              if (answered !== null) {
                if (isCorrect) cls = 'border-emerald-500 bg-emerald-500/10 text-emerald-600';
                else cls = 'border-rose-500/50 bg-rose-500/10 text-rose-500';
              }
              return (
                <button key={i} disabled={answered !== null} onClick={() => submitAnswer(opt)} className={`p-4 rounded-2xl border-2 text-left font-bold transition-all active:scale-95 ${cls}`}>
                  <span className="text-xs text-slate-400 mr-2">{String.fromCharCode(65 + i)}</span>{opt}
                  {answered !== null && isCorrect && <Check className="w-4 h-4 inline ml-1" />}
                </button>
              );
            })}
          </div>
        </>
      ) : (
        /* natija */
        <div className="game-card p-8 text-center space-y-3">
          <Trophy className="w-12 h-12 mx-auto text-amber-500" />
          <h3 className="text-2xl font-black">{correct}/{total} to'g'ri</h3>
          {reward > 0 ? (
            <div className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 font-black"><Coins className="w-5 h-5" /> +{reward} coin! Hammasi to'g'ri!</div>
          ) : (
            <p className="text-slate-500 flex items-center justify-center gap-1"><X className="w-4 h-4" /> Hamma to'g'ri emas — +{PERFECT_BONUS_COINS} coin uchun qayta urinib ko'ring.</p>
          )}
          <button onClick={start} className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-fuchsia-600 to-purple-600 text-white font-bold">Qayta o'ynash</button>
        </div>
      )}
    </div>
  );
};
