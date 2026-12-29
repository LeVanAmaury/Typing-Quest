import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Sparkles, TrendingUp } from 'lucide-react';
import { WORDLISTS } from '../../data/wordlists';
import { useGameStore } from '../../hooks/useGameStore';
import { soundEngine } from '../../lib/sound';
import type { Lang, WordPool } from '../../types/game';

function generateWords(lang: Lang, pool: WordPool, count = 48): string[] {
  const src = WORDLISTS[lang][pool];
  if (pool === 'quotes') {
    const out: string[] = [];
    const offset = Math.floor(Math.random() * src.length);
    for (let i = 0; i < count; i++) {
      out.push(src[(offset + i) % src.length]);
    }
    return out;
  }
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    out.push(src[Math.floor(Math.random() * src.length)]);
  }
  return out;
}

export function TrainingView() {
  const { profile, runHistory, recordRunResult, showToast } = useGameStore();
  const [practiceLang, setPracticeLang] = useState<Lang>(profile.preferred_lang);
  const [pool, setPool] = useState<WordPool>('simple');
  const [duration, setDuration] = useState<30 | 60 | 0>(30);

  const [words, setWords] = useState<string[]>(() => generateWords(profile.preferred_lang, 'simple', 55));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [typed, setTyped] = useState('');
  const [correctChars, setCorrectChars] = useState(0);
  const [totalChars, setTotalChars] = useState(0);
  const [completedWords, setCompletedWords] = useState(0);
  const [wordStatus, setWordStatus] = useState<Record<number, 'correct' | 'wrong'>>({});
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(30);
  const [finished, setFinished] = useState(false);

  const finishedRef = useRef(false);
  const lang = profile.preferred_lang;

  const reset = useCallback(
    (nextLang = practiceLang, nextPool = pool, nextDur = duration) => {
      setWords(generateWords(nextLang, nextPool, 60));
      setCurrentIndex(0);
      setTyped('');
      setCorrectChars(0);
      setTotalChars(0);
      setCompletedWords(0);
      setWordStatus({});
      setStartedAt(null);
      setTimeLeft(nextDur);
      setFinished(false);
      finishedRef.current = false;
    },
    [practiceLang, pool, duration]
  );

  // Timer tick (skipped in Zen / duration=0 mode)
  useEffect(() => {
    if (!startedAt || finished || duration === 0) return;
    const id = window.setInterval(() => {
      const elapsed = (Date.now() - startedAt) / 1000;
      const rem = Math.max(0, duration - elapsed);
      setTimeLeft(Math.ceil(rem));
      if (rem <= 0 && !finishedRef.current) {
        finishedRef.current = true;
        setFinished(true);
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [startedAt, finished, duration]);

  // Save result when finished
  useEffect(() => {
    if (!finished || !startedAt) return;
    const mins = duration / 60;
    const wpm = Math.round(correctChars / 5 / mins);
    const acc = totalChars > 0 ? Math.min(100, (correctChars / totalChars) * 100) : 100;
    const xpEarned = Math.max(10, Math.round(wpm * 0.8 + completedWords * 1.5));
    const goldEarned = Math.max(5, Math.round(completedWords * 0.9));

    void recordRunResult({
      mode: 'training',
      biomeOrTarget: `${practiceLang}:${pool}`,
      wpm,
      accuracy: acc,
      score: Math.round(wpm * (acc / 100) * 10),
      maxCombo: completedWords,
      wordsTyped: completedWords,
      victory: true,
      xpEarned,
      goldEarned,
      inkEarned: Math.max(2, Math.floor(completedWords / 6)),
    }).then((res) => {
      showToast(`+${res.xpEarned} XP • +${res.goldEarned} Or`);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);

  // Global keyboard handler (Monkeytype feel)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (finished) {
        if (e.key === 'Tab' || e.key === 'Enter') {
          e.preventDefault();
          reset();
        }
        return;
      }

      if (e.key === 'Tab') {
        e.preventDefault();
        reset();
        return;
      }

      if (e.key === 'Backspace') {
        e.preventDefault();
        setTyped((prev) => prev.slice(0, -1));
        return;
      }

      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (!typed.trim()) return;
        const targetWord = words[currentIndex];
        const isCorrect = typed.trim() === targetWord;
        setWordStatus((prev) => ({ ...prev, [currentIndex]: isCorrect ? 'correct' : 'wrong' }));
        setTotalChars((c) => c + targetWord.length + 1);
        if (isCorrect) {
          setCorrectChars((c) => c + targetWord.length + 1);
          setCompletedWords((w) => w + 1);
          soundEngine.playKeystroke(currentIndex % 15);
        } else {
          soundEngine.playError();
        }
        setCurrentIndex((i) => i + 1);
        setTyped('');
        if (currentIndex > words.length - 16) {
          setWords((prev) => [...prev, ...generateWords(practiceLang, pool, 30)]);
        }
        return;
      }

      if (e.key.length === 1) {
        e.preventDefault();
        if (!startedAt) setStartedAt(Date.now());
        soundEngine.playKeystroke(completedWords % 12);
        setTyped((prev) => prev + e.key);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [words, currentIndex, typed, startedAt, finished, reset, practiceLang, pool, completedWords]);

  const elapsedMins = startedAt ? Math.max(0.02, (Date.now() - startedAt) / 60000) : 0.02;
  const liveWpm = startedAt ? Math.round(correctChars / 5 / elapsedMins) : 0;
  const liveAcc = totalChars > 0 ? Math.round((correctChars / totalChars) * 100) : 100;

  const recentChartData = useMemo(() => {
    return [...runHistory]
      .filter((r) => r.wpm > 0)
      .slice(0, 12)
      .reverse();
  }, [runHistory]);

  const windowStart = Math.max(0, currentIndex - 6);
  const visibleWords = words.slice(windowStart, windowStart + 34);

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 pt-20 pb-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-fantasy text-3xl font-bold text-white">
            {lang === 'fr' ? 'Mode Entraînement' : 'Training Mode'}
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            {lang === 'fr'
              ? 'Tapez directement au clavier (aucun clic requis). Tab pour recommencer.'
              : 'Just start typing (no click required). Press Tab to restart.'}
          </p>
        </div>

        {/* Options */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl bg-slate-900/90 p-1 text-xs">
            {(['fr', 'en'] as Lang[]).map((l) => (
              <button
                key={l}
                onClick={() => {
                  setPracticeLang(l);
                  reset(l, pool, duration);
                }}
                className={`rounded-lg px-2.5 py-1 font-bold uppercase ${
                  practiceLang === l ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                {l}
              </button>
            ))}
          </div>

          <div className="flex rounded-xl bg-slate-900/90 p-1 text-xs">
            {(['simple', 'punctuation', 'numbers', 'code', 'quotes', 'long_words'] as WordPool[]).map((p) => (
              <button
                key={p}
                onClick={() => {
                  setPool(p);
                  reset(practiceLang, p, duration);
                }}
                className={`rounded-lg px-2.5 py-1 font-semibold capitalize ${
                  pool === p ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                {p === 'quotes'
                  ? lang === 'fr'
                    ? 'phrases'
                    : 'quotes'
                  : p === 'long_words'
                  ? lang === 'fr'
                    ? 'longs'
                    : 'long'
                  : p}
              </button>
            ))}
          </div>

          <div className="flex rounded-xl bg-slate-900/90 p-1 text-xs">
            {([30, 60, 0] as const).map((d) => (
              <button
                key={d}
                onClick={() => {
                  setDuration(d);
                  reset(practiceLang, pool, d);
                }}
                className={`rounded-lg px-2.5 py-1 font-mono-game font-bold ${
                  duration === d ? 'bg-purple-500 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {d === 0 ? 'Zen' : `${d}s`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Live Metrics */}
      <div className="grid grid-cols-4 gap-3 sm:max-w-lg">
        <div className="glass-card rounded-xl p-3 text-center">
          <div className="text-[10px] font-semibold text-slate-400 uppercase">WPM</div>
          <div className="font-mono-game text-2xl font-bold text-amber-300">{liveWpm}</div>
        </div>
        <div className="glass-card rounded-xl p-3 text-center">
          <div className="text-[10px] font-semibold text-slate-400 uppercase">
            {lang === 'fr' ? 'Précision' : 'Accuracy'}
          </div>
          <div className="font-mono-game text-2xl font-bold text-emerald-300">{liveAcc}%</div>
        </div>
        <div className="glass-card rounded-xl p-3 text-center">
          <div className="text-[10px] font-semibold text-slate-400 uppercase">
            {duration === 0 ? 'Mode' : lang === 'fr' ? 'Temps' : 'Time'}
          </div>
          <div className="font-mono-game text-2xl font-bold text-cyan-300">
            {duration === 0 ? '∞' : `${timeLeft}s`}
          </div>
        </div>
        <div className="glass-card rounded-xl p-3 text-center">
          <div className="text-[10px] font-semibold text-slate-400 uppercase">Record</div>
          <div className="font-mono-game text-2xl font-bold text-purple-300">
            {profile.best_wpm}
          </div>
        </div>
      </div>

      {/* Word Stream */}
      <div className="glass-panel rounded-2xl p-6 sm:p-8">
        {finished ? (
          <div className="flex flex-col items-center gap-4 py-6 text-center">
            <Sparkles className="h-9 w-9 text-amber-400" />
            <h2 className="font-fantasy text-2xl font-bold text-white">
              {lang === 'fr' ? 'Session terminée !' : 'Session complete!'}
            </h2>
            <div className="flex gap-8">
              <div>
                <div className="text-xs text-slate-400">WPM</div>
                <div className="font-mono-game text-3xl font-bold text-amber-300">{liveWpm}</div>
              </div>
              <div>
                <div className="text-xs text-slate-400">
                  {lang === 'fr' ? 'Précision' : 'Accuracy'}
                </div>
                <div className="font-mono-game text-3xl font-bold text-emerald-300">{liveAcc}%</div>
              </div>
              <div>
                <div className="text-xs text-slate-400">
                  {lang === 'fr' ? 'Mots' : 'Words'}
                </div>
                <div className="font-mono-game text-3xl font-bold text-cyan-300">
                  {completedWords}
                </div>
              </div>
            </div>
            <button
              onClick={() => reset()}
              className="mt-2 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-6 py-2.5 text-sm font-bold text-slate-950 transition hover:brightness-110"
            >
              <RotateCcw className="h-4 w-4" />
              {lang === 'fr' ? 'Nouvelle session' : 'New Session'}
            </button>
          </div>
        ) : (
          <>
            <div className="font-mono-game flex min-h-[120px] flex-wrap content-start gap-x-3 gap-y-2.5 text-xl leading-relaxed sm:text-2xl">
              {visibleWords.map((word, idx) => {
                const absIndex = windowStart + idx;
                const isActive = absIndex === currentIndex;
                const status = wordStatus[absIndex];

                if (!isActive) {
                  return (
                    <span
                      key={absIndex}
                      className={
                        status === 'correct'
                          ? 'text-slate-500'
                          : status === 'wrong'
                          ? 'text-rose-400 line-through'
                          : 'text-slate-300/80'
                      }
                    >
                      {word}
                    </span>
                  );
                }

                return (
                  <span
                    key={absIndex}
                    className="rounded-md bg-amber-500/15 px-1.5 ring-1 ring-amber-400/35"
                  >
                    {word.split('').map((ch, ci) => {
                      const typedChar = typed[ci];
                      let cls = 'text-slate-200';
                      if (typedChar !== undefined) {
                        cls = typedChar === ch ? 'text-emerald-400' : 'text-rose-400 underline';
                      }
                      return (
                        <span key={ci} className={cls}>
                          {ch}
                        </span>
                      );
                    })}
                    {typed.length > word.length && (
                      <span className="text-rose-500">{typed.slice(word.length)}</span>
                    )}
                  </span>
                );
              })}
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-slate-700/40 pt-4">
              <div className="font-mono-game text-xs text-slate-400">
                {typed || (lang === 'fr' ? 'Commencez à taper...' : 'Start typing...')}
              </div>
              <button
                onClick={() => reset()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:border-amber-400/40 hover:text-amber-300"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {lang === 'fr' ? 'Réinitialiser' : 'Restart'}
              </button>
            </div>
          </>
        )}
      </div>

      {/* Progression Chart */}
      <div className="glass-panel rounded-2xl p-5">
        <div className="mb-3 flex items-center gap-2">
          <TrendingUp className="h-4.5 w-4.5 text-emerald-400" />
          <h2 className="font-fantasy text-base font-bold text-white">
            {lang === 'fr' ? 'Progression WPM récente' : 'Recent WPM Progression'}
          </h2>
        </div>
        {recentChartData.length < 2 ? (
          <div className="py-6 text-center text-xs text-slate-400">
            {lang === 'fr'
              ? 'Complétez au moins 2 sessions pour afficher votre courbe de progression.'
              : 'Finish at least 2 sessions to unlock your WPM trend chart.'}
          </div>
        ) : (
          <WpmSparkline data={recentChartData.map((r) => r.wpm)} />
        )}
      </div>
    </div>
  );
}

function WpmSparkline({ data }: { data: number[] }) {
  const max = Math.max(...data, 40);
  const min = Math.max(0, Math.min(...data) - 5);
  const width = 640;
  const height = 140;
  const pad = 20;

  const points = data.map((val, i) => {
    const x = pad + (i / (data.length - 1)) * (width - pad * 2);
    const y = height - pad - ((val - min) / Math.max(1, max - min)) * (height - pad * 2);
    return { x, y, val };
  });

  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-36 w-full overflow-visible">
      <defs>
        <linearGradient id="wpmGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#34d399" />
          <stop offset="100%" stopColor="#fbbf24" />
        </linearGradient>
      </defs>
      <path d={path} fill="none" stroke="url(#wpmGrad)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r="4.5" fill="#fbbf24" />
          <text x={p.x} y={p.y - 10} textAnchor="middle" fill="#cbd5e1" fontSize="11" fontFamily="JetBrains Mono">
            {p.val}
          </text>
        </g>
      ))}
    </svg>
  );
}
