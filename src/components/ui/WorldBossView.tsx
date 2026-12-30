import { useEffect, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { CheckCircle2, Coins, Crown, Gift, Play, Skull, Sparkles, Trophy } from 'lucide-react';
import { CLASSES, ENEMIES, RELICS, getWeeklyWorldBoss } from '../../data/gameData';
import { useGameStore } from '../../hooks/useGameStore';
import type { RelicEffectKey } from '../../types/game';
import { MonsterModel } from '../three/MonsterModel';
import { PageHeader, SegmentedBar } from './RpgPrimitives';

interface WorldBossViewProps {
  onStartWorldBoss: () => void;
  embedded?: boolean;
}

export function WorldBossView({ onStartWorldBoss, embedded }: WorldBossViewProps) {
  const {
    profile,
    worldBossHits,
    worldBossTotalDamage,
    myWorldBossDamage,
    isWorldBossDefeated,
    worldBossSlayerName,
    isWorldBossBountyClaimed,
    canClaimWorldBossBounty,
    refreshWorldBoss,
    claimWorldBossMilestone,
    claimWorldBossKillBounty,
    isMilestoneClaimed,
  } = useGameStore();
  const lang = profile.preferred_lang;
  const wb = getWeeklyWorldBoss();
  const bossDef = ENEMIES[wb.bossId];
  const [claimedBountyRelic, setClaimedBountyRelic] = useState<RelicEffectKey | null>(null);

  const handleClaimBounty = async () => {
    const res = await claimWorldBossKillBounty();
    if (res?.unlockedRelic) {
      setClaimedBountyRelic(res.unlockedRelic);
    }
  };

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
    <div className={embedded ? '' : 'mx-auto max-w-6xl px-4 pt-22 pb-24 md:pb-14'}>
      <PageHeader
        compact={embedded}
        kicker={wb.weekKey}
        title={bossDef.name[lang]}
        subtitle={
          lang === 'fr'
            ? 'Assaut communautaire de 60 secondes : infligez un maximum de dégâts pour débloquer vos paliers.'
            : 'Weekly 60-second community raid: deal maximum damage to unlock milestone chests.'
        }
      />

      <div className="space-y-5">
        <div className="rpg-frame rpg-frame-ornate grid overflow-hidden lg:grid-cols-5">
          <div className="relative h-72 bg-gradient-to-b from-[#1e1529] to-[#0d0c10] lg:col-span-2 lg:h-auto">
            <Canvas dpr={[1, 1.5]} camera={{ position: [0, 2.2, 6.2], fov: 44 }}>
              <ambientLight intensity={0.55} />
              <directionalLight position={[4, 6, 4]} intensity={1.5} color="#f5e1b8" />
              <directionalLight position={[-4, 3, -3]} intensity={0.8} color="#8b6fd6" />
              <MonsterModel
                enemyId={wb.bossId}
                position={[0, -1.6, 0]}
                rotationY={0.25}
                enraged={remainingHp < wb.totalHp * 0.5}
              />
              <OrbitControls enablePan={false} enableZoom={false} autoRotate autoRotateSpeed={0.9} />
            </Canvas>
            <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-[3px] border border-[#8b6fd6]/50 bg-[#15131b]/90 px-2.5 py-1 text-[10px] font-bold tracking-wider text-[#b197fc] uppercase">
              <Skull className="h-3 w-3" /> {bossDef.title?.[lang] ?? 'World Boss'}
            </div>
          </div>

          <div className="flex flex-col justify-between p-6 lg:col-span-3">
            <div>
              <div className="rpg-card p-4">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-[#e06c75]">
                    {lang === 'fr' ? 'PV Communautaires' : 'Community HP'}
                  </span>
                  <span className="font-mono-game text-[#efe9dc]">
                    {remainingHp.toLocaleString()} / {wb.totalHp.toLocaleString()}
                  </span>
                </div>
                <div className="mt-2.5">
                  <SegmentedBar
                    value={remainingHp}
                    max={wb.totalHp}
                    fillClass="bg-gradient-to-r from-[#8b6fd6] to-[#c9444c]"
                    heightClass="h-3.5"
                  />
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#9d95a8]">
                  <span>
                    {lang === 'fr' ? 'Total infligé :' : 'Total dealt:'}{' '}
                    <strong className="font-mono-game text-[#efe9dc]">
                      {worldBossTotalDamage.toLocaleString()}
                    </strong>{' '}
                    ({progressPct.toFixed(1)}%)
                  </span>
                  <span>
                    {lang === 'fr' ? 'Votre part :' : 'Your damage:'}{' '}
                    <strong className="font-mono-game text-[#f0c869]">
                      {myWorldBossDamage.toLocaleString()}
                    </strong>
                  </span>
                </div>
              </div>

              {/* Community Kill Bounty Card */}
              <div
                className={`rpg-card mt-4 p-4 ${
                  isWorldBossDefeated
                    ? 'border-[#f0c869]/60 bg-[#231c13]'
                    : 'border-[#d9a441]/30'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Crown className="h-4 w-4 text-[#f0c869]" />
                    <span className="font-fantasy text-sm font-bold text-[#efe9dc]">
                      {isWorldBossDefeated
                        ? lang === 'fr'
                          ? 'Titan Abattu — Prime pour tous les participants'
                          : 'Titan Slain — Bounty for all participants'
                        : lang === 'fr'
                        ? 'Prime de Mise à Mort Communautaire'
                        : 'Community Kill Bounty'}
                    </span>
                  </div>
                  {!isWorldBossDefeated && (
                    <span
                      className={`rounded-[3px] border px-2 py-0.5 text-[10px] font-bold uppercase ${
                        myWorldBossDamage > 0
                          ? 'border-[#3fa37a]/45 bg-[#3fa37a]/15 text-[#79d4ac]'
                          : 'border-[#d9a441]/35 bg-[#d9a441]/10 text-[#f0c869]'
                      }`}
                    >
                      {myWorldBossDamage > 0
                        ? lang === 'fr'
                          ? 'Qualifié'
                          : 'Qualified'
                        : lang === 'fr'
                        ? 'Non qualifié'
                        : 'Unqualified'}
                    </span>
                  )}
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-3 font-mono-game text-[11px] font-bold">
                  <span className="text-[#f0c869]">+{wb.killBounty.rewardGold} Or</span>
                  <span className="text-[#b197fc]">+{wb.killBounty.rewardInk} Encre</span>
                  <span className="text-[#7cb8e8]">+{wb.killBounty.rewardXp} XP</span>
                  <span className="font-sans text-[#79d4ac]">
                    {lang === 'fr' ? '+1 Relique garantie' : '+1 Guaranteed Relic'}
                  </span>
                </div>

                {isWorldBossDefeated ? (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#d9a441]/20 pt-2.5">
                    <span className="text-[11px] text-[#9d95a8]">
                      {lang === 'fr' ? 'Coup de grâce :' : 'Killing blow:'}{' '}
                      <strong className="text-[#f0c869]">
                        {worldBossSlayerName ?? '—'}
                      </strong>
                    </span>
                    {canClaimWorldBossBounty ? (
                      <button
                        onClick={() => void handleClaimBounty()}
                        className="rpg-btn-gold inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[11px] font-bold"
                      >
                        <Gift className="h-3.5 w-3.5" />
                        {lang === 'fr' ? 'Réclamer la Prime' : 'Claim Bounty'}
                      </button>
                    ) : isWorldBossBountyClaimed ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#5bc496]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {claimedBountyRelic
                          ? `${lang === 'fr' ? 'Réclamée · ' : 'Claimed · '}${RELICS[claimedBountyRelic].name[lang]}`
                          : lang === 'fr'
                          ? 'Prime réclamée'
                          : 'Bounty claimed'}
                      </span>
                    ) : (
                      <span className="text-[10px] text-[#9d95a8]">
                        {lang === 'fr'
                          ? 'Participez à un assaut cette semaine pour débloquer la prime.'
                          : 'Join a raid this week to unlock the kill bounty.'}
                      </span>
                    )}
                  </div>
                ) : (
                  <p className="mt-2 text-[11px] text-[#9d95a8]">
                    {myWorldBossDamage > 0
                      ? lang === 'fr'
                        ? 'Votre participation est enregistrée ! Dès que le Titan atteint 0 PV, vous pourrez réclamer cette prime.'
                        : 'Your participation is recorded! Claim this bounty as soon as the Titan hits 0 HP.'
                      : lang === 'fr'
                      ? 'Effectuez au moins 1 assaut (60s) pour être éligible quand la communauté abattra le Titan.'
                      : 'Complete at least 1 raid (60s) to qualify when the community slays the Titan.'}
                  </p>
                )}
              </div>
            </div>

            <button
              onClick={onStartWorldBoss}
              className="rpg-btn-crimson mt-6 flex w-full items-center justify-center gap-2 py-3.5 text-xs font-bold tracking-[0.12em] uppercase"
            >
              <Play className="h-4 w-4 fill-current" />
              {isWorldBossDefeated
                ? lang === 'fr'
                  ? 'Assaut Bonus (60s)'
                  : 'Bonus Raid (60s)'
                : lang === 'fr'
                ? 'Lancer l’Assaut (60s)'
                : 'Launch 60s Raid'}
            </button>
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-5">
          <div className="rpg-frame p-5 lg:col-span-3">
            <h2 className="font-fantasy text-lg font-bold text-[#efe9dc]">
              {lang === 'fr' ? 'Paliers personnels' : 'Personal Milestones'}
            </h2>
            <div className="rpg-divider my-3" />
            <div className="grid gap-3 sm:grid-cols-2">
              {wb.milestones.map((ms) => {
                const reached = myWorldBossDamage >= ms.damageRequired;
                const claimed = isMilestoneClaimed(ms.id);

                return (
                  <div key={ms.id} className="rpg-card p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono-game text-xs font-bold text-[#b197fc]">
                        {ms.damageRequired.toLocaleString()} DMG
                      </span>
                      {claimed && <CheckCircle2 className="h-4 w-4 text-[#5bc496]" />}
                    </div>
                    <div className="mt-2">
                      <SegmentedBar
                        value={Math.min(myWorldBossDamage, ms.damageRequired)}
                        max={ms.damageRequired}
                        fillClass="bg-gradient-to-r from-[#8b6fd6] to-[#d9a441]"
                        heightClass="h-1.5"
                      />
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center gap-2 font-mono-game text-[11px] font-bold">
                        <span className="flex items-center gap-0.5 text-[#f0c869]">
                          <Coins className="h-3 w-3" /> {ms.rewardGold}
                        </span>
                        <span className="flex items-center gap-0.5 text-[#b197fc]">
                          <Sparkles className="h-3 w-3" /> {ms.rewardInk}
                        </span>
                      </div>
                      {claimed ? (
                        <span className="text-[10px] font-bold text-[#5bc496]">
                          {lang === 'fr' ? 'Réclamé' : 'Claimed'}
                        </span>
                      ) : (
                        <button
                          onClick={() => void claimWorldBossMilestone(ms.id)}
                          disabled={!reached}
                          className="rpg-btn-gold inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold"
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

          <div className="rpg-frame p-5 lg:col-span-2">
            <div className="flex items-center gap-2">
              <Trophy className="h-4.5 w-4.5 text-[#f0c869]" />
              <h2 className="font-fantasy text-lg font-bold text-[#efe9dc]">
                {lang === 'fr' ? 'Meilleurs Chasseurs' : 'Top Hunters'}
              </h2>
            </div>
            <div className="rpg-divider my-3" />
            {contributors.length === 0 ? (
              <div className="rpg-card border-dashed border-[#d9a441]/25 p-6 text-center text-xs text-[#9d95a8]">
                {lang === 'fr'
                  ? 'Soyez le premier à frapper le Titan cette semaine.'
                  : 'Be the first to strike the Titan this week.'}
              </div>
            ) : (
              <div className="space-y-2">
                {contributors.map((c, idx) => (
                  <div
                    key={c.id}
                    className="rpg-card flex items-center justify-between px-3 py-2"
                  >
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-[4px] bg-[#242030] font-mono-game text-[11px] font-bold text-[#f0c869]">
                        {idx + 1}
                      </span>
                      <div>
                        <div className="text-xs font-bold text-[#efe9dc]">{c.username}</div>
                        <div className="text-[10px] text-[#9d95a8]">
                          {CLASSES[c.hero_class as keyof typeof CLASSES]?.name[lang] ?? c.hero_class}{' '}
                          · {c.bestWpm} WPM
                        </div>
                      </div>
                    </div>
                    <div className="font-mono-game text-xs font-bold text-[#b197fc]">
                      {c.totalDmg.toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
