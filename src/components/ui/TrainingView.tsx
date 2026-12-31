import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Sparkles, TrendingUp } from 'lucide-react';
import { WORDLISTS } from '../../data/wordlists';
import { useGameStore } from '../../hooks/useGameStore';
import { soundEngine } from '../../lib/sound';
import {
  clearWeakChars,
  getWeakChars,
  matchesExact,
  normalizeForMatch,
  recordMissedChar,
} from '../../lib/typing';
import type { Lang, WordPool } from '../../types/game';
import { PageHeader, StatBadge } from './RpgPrimitives';

type TrainingPool = WordPool | 'weak';

function generateWords(lang: Lang, pool: TrainingPool, count = 48): string[] {
  if (pool === 'weak') {
    const weakList = getWeakChars(6).map((w) => w.char);
    const allWords = Array.from(
      new Set([...WORDLISTS[lang].simple, ...WORDLISTS[lang].long_words])
    );
    const targeted =
      weakList.length > 0
        ? allWords.filter((w) => {
            const norm = normalizeForMatch(w, true);
            return weakList.some((ch) => norm.includes(ch));
          })
        : [];
    const src = targeted.length >= 8 ? targeted : allWords;
    return Array.from({ length: count }, () => src[Math.floor(Math.random() * src.length)]);
  }
  const src = WORDLISTS[lang][pool];
  if (pool === 'quotes') {
    const out: string[] = [];
    const offset = Math.floor(Math.random() * src.length);
    for (let i = 0; i < count; i++) out.push(src[(offset + i) % src.length]);
    return out;
  }
  const out: string[] = [];
  for (let i = 0; i < count; i++) out.push(src[Math.floor(Math.random() * src.length)]);
  return out;
}

export function TrainingView() {
  const { profile, runHistory, forgiveAccents, recordRunResult, showToast } = useGameStore();
  const [practiceLang, setPracticeLang] = useState<Lang>(profile.preferred_lang);
  const [pool, setPool] = useState<TrainingPool>('simple');
  const [weakStats, setWeakStats] = useState(() => getWeakChars(6));
  const [duration, setDuration] = useState<30 | 60 | 0>(30);

  const [words, setWords] = useState<string[]>(() =>
    generateWords(profile.preferred_lang, 'simple', 55)
  );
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

  useEffect(() => {
    if (!finished || !startedAt || duration === 0) return;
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
      showToast(`+${res.xpEarned} XP · +${res.goldEarned} Or`);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);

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
        const isCorrect = matchesExact(targetWord, typed.trim(), forgiveAccents);
        setWordStatus((prev) => ({ ...prev, [currentIndex]: isCorrect ? 'correct' : 'wrong' }));
        setTotalChars((c) => c + targetWord.length + 1);
        if (isCorrect) {
          setCorrectChars((c) => c + targetWord.length + 1);
          setCompletedWords((w) => w + 1);
          soundEngine.playKeystroke(currentIndex % 15);
        } else {
          for (let i = 0; i < targetWord.length; i++) {
            const exp = normalizeForMatch(targetWord[i], forgiveAccents);
            const got = normalizeForMatch(typed[i] ?? '', forgiveAccents);
            if (exp !== got) {
              recordMissedChar(targetWord[i]);
              break;
            }
          }
          setWeakStats(getWeakChars(6));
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
  }, [words, currentIndex, typed, startedAt, finished, reset, practiceLang, pool, completedWords, forgiveAccents]);

  const elapsedMins = startedAt ? Math.max(0.02, (Date.now() - startedAt) / 60000) : 0.02;
  const liveWpm = startedAt ? Math.round(correctChars / 5 / elapsedMins) : 0;
  const liveAcc = totalChars > 0 ? Math.round((correctChars / totalChars) * 100) : 100;

  const recentChartData = useMemo(
    () =>
      [...runHistory]
        .filter((r) => r.wpm > 0)
        .slice(0, 12)
        .reverse(),
    [runHistory]
  );

  const windowStart = Math.max(0, currentIndex - 6);
  const visibleWords = words.slice(windowStart, windowStart + 34);

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 pt-22 pb-24 md:pb-14">
      <PageHeader
        compact
        kicker={lang === 'fr' ? 'Entraînement Zen' : 'Zen Practice'}
        title={lang === 'fr' ? 'Salle de Frappe' : 'Scriptorium'}
        subtitle={
          lang === 'fr'
            ? 'Tapez directement au clavier sans cliquer. Appuyez sur Tab pour recommencer.'
            : 'Just start typing without clicking. Press Tab to restart.'
        }
      />

      {/* Minimalist Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-[4px] border border-[#ebe2d0]/12 bg-[#15131b] p-0.5 text-[11px]">
            {(['fr', 'en'] as Lang[]).map((l) => (
              <button
                key={l}
                onClick={() => {
                  setPracticeLang(l);
                  reset(l, pool, duration);
                }}
                className={`rounded-[3px] px-2.5 py-1 font-bold uppercase transition ${
                  practiceLang === l
                    ? 'bg-[#d9a441] text-[#141008]'
                    : 'text-[#9d95a8] hover:text-[#efe9dc]'
                }`}
              >
                {l}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap rounded-[4px] border border-[#ebe2d0]/12 bg-[#15131b] p-0.5 text-[11px]">
            {(
              ['simple', 'punctuation', 'numbers', 'code', 'quotes', 'long_words', 'weak'] as TrainingPool[]
            ).map((p) => (
              <button
                key={p}
                onClick={() => {
                  setPool(p);
                  reset(practiceLang, p, duration);
                }}
                className={`rounded-[3px] px-2.5 py-1 font-semibold capitalize transition ${
                  pool === p
                    ? 'bg-[#2f2618] text-[#f0c869]'
                    : 'text-[#9d95a8] hover:text-[#efe9dc]'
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
                  : p === 'weak'
                  ? lang === 'fr'
                    ? 'touches faibles'
                    : 'weak keys'
                  : p}
              </button>
            ))}
          </div>

          <div className="flex rounded-[4px] border border-[#ebe2d0]/12 bg-[#15131b] p-0.5 text-[11px]">
            {([30, 60, 0] as const).map((d) => (
              <button
                key={d}
                onClick={() => {
                  setDuration(d);
                  reset(practiceLang, pool, d);
                }}
                className={`rounded-[3px] px-2.5 py-1 font-mono-game font-bold transition ${
                  duration === d
                    ? 'bg-[#2f2618] text-[#f0c869]'
                    : 'text-[#9d95a8] hover:text-[#efe9dc]'
                }`}
              >
                {d === 0 ? 'Zen' : `${d}s`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Weak Keys Tracker */}
      {weakStats.length > 0 && (
        <div className="rpg-card flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-[#f0c869]">
              {lang === 'fr' ? 'Touches les plus ratées :' : 'Most missed keys:'}
            </span>
            {weakStats.map((w) => (
              <span
                key={w.char}
                className="rounded-[3px] border border-[#c9444c]/40 bg-[#c9444c]/10 px-2 py-0.5 font-mono-game text-[11px] font-bold text-[#f0a8ad]"
              >
                {w.char.toUpperCase()} ×{w.count}
              </span>
            ))}
          </div>
          <button
            onClick={() => {
              clearWeakChars();
              setWeakStats([]);
            }}
            className="text-[10px] font-semibold text-[#9d95a8] underline-offset-4 hover:text-[#efe9dc] hover:underline"
          >
            {lang === 'fr' ? 'Effacer' : 'Clear'}
          </button>
        </div>
      )}

      {/* Metrics */}
      <div className="grid grid-cols-4 gap-3 sm:max-w-lg">
        <StatBadge label="WPM" value={liveWpm} accent="#f0c869" />
        <StatBadge
          label={lang === 'fr' ? 'Préc.' : 'Acc'}
          value={`${liveAcc}%`}
          accent="#5bc496"
        />
        <StatBadge
          label={duration === 0 ? 'Mode' : lang === 'fr' ? 'Temps' : 'Time'}
          value={duration === 0 ? '∞' : `${timeLeft}s`}
          accent="#efe9dc"
        />
        <StatBadge label="Record" value={profile.best_wpm} accent="#b197fc" />
      </div>

      {/* Word Stream */}
      <div className="rpg-frame rpg-frame-ornate p-6 sm:p-9">
        {finished ? (
          <div className="flex flex-col items-center gap-4 py-6 text-center">
            <Sparkles className="h-8 w-8 text-[#f0c869]" />
            <h2 className="font-fantasy text-2xl font-bold text-[#efe9dc]">
              {lang === 'fr' ? 'Session achevée' : 'Session complete'}
            </h2>
            <div className="flex gap-8">
              <div>
                <div className="text-[11px] text-[#9d95a8]">WPM</div>
                <div className="font-mono-game text-3xl font-bold text-[#f0c869]">{liveWpm}</div>
              </div>
              <div>
                <div className="text-[11px] text-[#9d95a8]">
                  {lang === 'fr' ? 'Précision' : 'Accuracy'}
                </div>
                <div className="font-mono-game text-3xl font-bold text-[#5bc496]">{liveAcc}%</div>
              </div>
              <div>
                <div className="text-[11px] text-[#9d95a8]">
                  {lang === 'fr' ? 'Mots' : 'Words'}
                </div>
                <div className="font-mono-game text-3xl font-bold text-[#efe9dc]">
                  {completedWords}
                </div>
              </div>
            </div>
            <button
              onClick={() => reset()}
              className="rpg-btn-gold mt-2 inline-flex items-center gap-2 px-6 py-2.5 text-xs font-bold uppercase tracking-wider"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {lang === 'fr' ? 'Nouvelle session' : 'New Session'}
            </button>
          </div>
        ) : (
          <>
            <div className="font-mono-game flex min-h-[132px] flex-wrap content-start gap-x-3.5 gap-y-3 text-xl leading-relaxed sm:text-2xl">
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
                          ? 'text-[#5b5466]'
                          : status === 'wrong'
                          ? 'text-[#c9444c] line-through'
                          : 'text-[#a69eb3]'
                      }
                    >
                      {word}
                    </span>
                  );
                }

                return (
                  <span
                    key={absIndex}
                    className="rounded-[3px] border-b-2 border-[#d9a441] bg-[#d9a441]/10 px-1"
                  >
                    {word.split('').map((ch, ci) => {
                      const typedChar = typed[ci];
                      let cls = 'text-[#efe9dc]';
                      if (typedChar !== undefined) {
                        cls = typedChar === ch ? 'text-[#5bc496]' : 'text-[#e06c75] underline';
                      }
                      return (
                        <span key={ci} className={cls}>
                          {ch}
                        </span>
                      );
                    })}
                    {typed.length > word.length && (
                      <span className="text-[#c9444c]">{typed.slice(word.length)}</span>
                    )}
                  </span>
                );
              })}
            </div>

            <div className="rpg-divider mt-6" />
            <div className="mt-4 flex items-center justify-between">
              <div className="font-mono-game text-xs text-[#9d95a8]">
                {typed || (lang === 'fr' ? 'Commencez à taper...' : 'Start typing...')}
                <span className="animate-caret ml-0.5 text-[#f0c869]">|</span>
              </div>
              <button
                onClick={() => reset()}
                className="rpg-btn-ghost inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {lang === 'fr' ? 'Réinitialiser' : 'Restart'}
              </button>
            </div>
          </>
        )}
      </div>

      {/* Progression Chart */}
      <div className="rpg-frame p-5">
        <div className="mb-3 flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-[#d9a441]" />
          <h2 className="font-fantasy text-base font-bold text-[#efe9dc]">
            {lang === 'fr' ? 'Courbe WPM récente' : 'Recent WPM Trend'}
          </h2>
        </div>
        {recentChartData.length < 2 ? (
          <div className="py-6 text-center text-xs text-[#9d95a8]">
            {lang === 'fr'
              ? 'Complétez au moins 2 sessions pour afficher votre progression.'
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
          <stop offset="0%" stopColor="#3fa37a" />
          <stop offset="100%" stopColor="#f0c869" />
        </linearGradient>
      </defs>
      <path
        d={path}
        fill="none"
        stroke="url(#wpmGrad)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r="4" fill="#15131b" stroke="#f0c869" strokeWidth="2" />
          <text
            x={p.x}
            y={p.y - 10}
            textAnchor="middle"
            fill="#efe9dc"
            fontSize="11"
            fontFamily="JetBrains Mono"
          >
            {p.val}
          </text>
        </g>
      ))}
    </svg>
  );
}
