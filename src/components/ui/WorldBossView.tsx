import { useEffect, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { CheckCircle2, Coins, Gift, Play, Skull, Sparkles, Trophy } from 'lucide-react';
import { CLASSES, ENEMIES, getWeeklyWorldBoss } from '../../data/gameData';
import { useGameStore } from '../../hooks/useGameStore';
import { MonsterModel } from '../three/MonsterModel';

interface WorldBossViewProps {
  onStartWorldBoss: () => void;
}

export function WorldBossView({ onStartWorldBoss }: WorldBossViewProps) {
  const {
    profile,
    worldBossHits,
    worldBossTotalDamage,
    myWorldBossDamage,
    refreshWorldBoss,
    claimWorldBossMilestone,
    isMilestoneClaimed,
  } = useGameStore();
  const lang = profile.preferred_lang;
  const wb = getWeeklyWorldBoss();
  const bossDef = ENEMIES[wb.bossId];

  useEffect(() => {
    void refreshWorldBoss();
  }, [refreshWorldBoss]);

  const remainingHp = Math.max(0, wb.totalHp - worldBossTotalDamage);
  const progressPct = Math.min(100, (worldBossTotalDamage / wb.totalHp) * 100);

  const contributors = useMemo(() => {
    const map = new Map<
      string,
      { username: string; hero_class: string; totalDmg: number; bestWpm: number }
    >();
    worldBossHits.forEach((h) => {
      const existing = map.get(h.user_id);
      if (existing) {
        existing.totalDmg += h.damage;
        existing.bestWpm = Math.max(existing.bestWpm, h.wpm);
      } else {
        map.set(h.user_id, {
          username: h.username,
          hero_class: h.hero_class,
          totalDmg: h.damage,
          bestWpm: h.wpm,
        });
      }
    });
    return Array.from(map.entries())
      .map(([id, data]) => ({ id, ...data }))
      .sort((a, b) => b.totalDmg - a.totalDmg)
      .slice(0, 10);
  }, [worldBossHits]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 pt-20 pb-12">
      {/* Main Hero Card */}
      <div className="glass-panel grid overflow-hidden rounded-2xl border border-fuchsia-500/30 lg:grid-cols-5">
        {/* Live 3D Boss Preview */}
        <div className="relative h-72 bg-gradient-to-b from-[#1a0b2e] to-[#090b12] lg:col-span-2 lg:h-auto">
          <Canvas camera={{ position: [0, 2.2, 6.2], fov: 44 }}>
            <ambientLight intensity={0.55} />
            <directionalLight position={[4, 6, 4]} intensity={1.5} />
            <directionalLight position={[-4, 3, -3]} intensity={0.8} color="#f472b6" />
            <MonsterModel
              enemyId={wb.bossId}
              position={[0, -1.6, 0]}
              rotationY={0.25}
              enraged={remainingHp < wb.totalHp * 0.5}
            />
            <OrbitControls enablePan={false} enableZoom={false} autoRotate autoRotateSpeed={0.9} />
          </Canvas>
          <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-fuchsia-500/20 px-3 py-1 text-[10px] font-bold text-fuchsia-300 ring-1 ring-fuchsia-400/40">
            <Skull className="h-3 w-3" /> {wb.weekKey}
          </div>
        </div>

        {/* Info + Community Bar */}
        <div className="flex flex-col justify-between p-6 lg:col-span-3">
          <div>
            <div className="text-xs font-bold tracking-widest text-fuchsia-400 uppercase">
              {bossDef.title?.[lang] ?? 'World Boss'}
            </div>
            <h1 className="font-fantasy mt-1 text-3xl font-bold text-white">
              {bossDef.name[lang]}
            </h1>
            <p className="mt-2 text-xs text-slate-300">
              {lang === 'fr'
                ? 'Assaut communautaire hebdomadaire : vous avez 60 secondes pour infliger un maximum de dégâts et débloquer vos paliers personnels !'
                : 'Weekly community raid: you have 60 seconds to deal maximum damage and unlock personal reward milestones!'}
            </p>

            {/* Community HP */}
            <div className="mt-5 rounded-xl border border-slate-700/60 bg-slate-900/75 p-4">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-fuchsia-300">
                  {lang === 'fr' ? 'PV Communautaires' : 'Community HP'}
                </span>
                <span className="font-mono-game text-white">
                  {remainingHp.toLocaleString()} / {wb.totalHp.toLocaleString()}
                </span>
              </div>
              <div className="mt-2 h-3.5 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-fuchsia-500 via-rose-500 to-amber-400 transition-all"
                  style={{ width: `${Math.max(0, 100 - progressPct)}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                <span>
                  {lang === 'fr' ? 'Dégâts infligés :' : 'Total dealt:'}{' '}
                  <strong className="text-white">{worldBossTotalDamage.toLocaleString()}</strong> (
                  {progressPct.toFixed(1)}%)
                </span>
                <span>
                  {lang === 'fr' ? 'Votre contribution :' : 'Your contribution:'}{' '}
                  <strong className="text-amber-300">{myWorldBossDamage.toLocaleString()}</strong>
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={onStartWorldBoss}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-fuchsia-500 to-rose-500 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-fuchsia-500/20 transition hover:brightness-110"
          >
            <Play className="h-4.5 w-4.5 fill-current" />
            {lang === 'fr' ? 'Lancer l’Assaut (60s)' : 'Launch 60s Raid'}
          </button>
        </div>
      </div>

      {/* Milestones & Contributors */}
      <div className="grid gap-6 lg:grid-cols-5">
        {/* Personal Milestones */}
        <div className="glass-panel rounded-2xl p-5 lg:col-span-3">
          <h2 className="font-fantasy mb-4 text-xl font-bold text-white">
            {lang === 'fr' ? 'Paliers de dégâts personnels' : 'Personal Damage Milestones'}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {wb.milestones.map((ms) => {
              const pct = Math.min(100, Math.round((myWorldBossDamage / ms.damageRequired) * 100));
              const reached = myWorldBossDamage >= ms.damageRequired;
              const claimed = isMilestoneClaimed(ms.id);

              return (
                <div
                  key={ms.id}
                  className="rounded-xl border border-slate-700/50 bg-slate-900/70 p-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-game text-sm font-bold text-fuchsia-300">
                      {ms.damageRequired.toLocaleString()} DMG
                    </span>
                    {claimed && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-fuchsia-500 to-amber-400"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-[11px] font-bold">
                      <span className="flex items-center gap-0.5 text-amber-300">
                        <Coins className="h-3 w-3" /> {ms.rewardGold}
                      </span>
                      <span className="flex items-center gap-0.5 text-purple-300">
                        <Sparkles className="h-3 w-3" /> {ms.rewardInk}
                      </span>
                    </div>
                    {claimed ? (
                      <span className="text-[10px] font-bold text-emerald-400">
                        {lang === 'fr' ? 'Réclamé' : 'Claimed'}
                      </span>
                    ) : (
                      <button
                        onClick={() => void claimWorldBossMilestone(ms.id)}
                        disabled={!reached}
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1 text-[10px] font-bold text-slate-950 transition hover:bg-amber-400 disabled:opacity-35"
                      >
                        <Gift className="h-3 w-3" />
                        {lang === 'fr' ? 'Réclamer' : 'Claim'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top Contributors */}
        <div className="glass-panel rounded-2xl p-5 lg:col-span-2">
          <div className="mb-4 flex items-center gap-2">
            <Trophy className="h-5 w-5 text-amber-400" />
            <h2 className="font-fantasy text-lg font-bold text-white">
              {lang === 'fr' ? 'Meilleurs Chasseurs' : 'Top Hunters'}
            </h2>
          </div>
          {contributors.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-700 p-6 text-center text-xs text-slate-400">
              {lang === 'fr'
                ? 'Soyez le premier à frapper le Titan cette semaine !'
                : 'Be the first to strike the Titan this week!'}
            </div>
          ) : (
            <div className="space-y-2">
              {contributors.map((c, idx) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-xl border border-slate-700/50 bg-slate-900/70 px-3 py-2"
                >
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-800 text-[11px] font-bold text-amber-300">
                      {idx + 1}
                    </span>
                    <div>
                      <div className="text-xs font-bold text-white">{c.username}</div>
                      <div className="text-[10px] text-slate-400">
                        {CLASSES[c.hero_class as keyof typeof CLASSES]?.name[lang] ?? c.hero_class} •{' '}
                        {c.bestWpm} WPM
                      </div>
                    </div>
                  </div>
                  <div className="font-mono-game text-xs font-bold text-fuchsia-300">
                    {c.totalDmg.toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
