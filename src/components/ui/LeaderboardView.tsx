import { useEffect, useState } from 'react';
import {
  Award,
  Crown,
  Flame,
  Gauge,
  Layers,
  RefreshCw,
  Shield,
  Sparkles,
  Star,
  Sword,
  Swords,
  Trophy,
} from 'lucide-react';
import { CLASSES, getDiscoveredRelicCount } from '../../data/gameData';
import { useGameStore } from '../../hooks/useGameStore';
import type { GlobalLeaderboardCategory, GlobalLeaderboardRow, HeroClass } from '../../types/game';
import { PageHeader } from './RpgPrimitives';

interface LeaderboardViewProps {
  embedded?: boolean;
  onOpenAuth?: () => void;
}

export function LeaderboardView({ embedded, onOpenAuth }: LeaderboardViewProps) {
  const {
    profile,
    isGuest,
    globalLeaderboard,
    isLeaderboardLoading,
    fetchGlobalLeaderboard,
  } = useGameStore();
  const lang = profile.preferred_lang;
  const [category, setCategory] = useState<GlobalLeaderboardCategory>('wpm');
  const [classFilter, setClassFilter] = useState<HeroClass | 'ALL'>('ALL');

  useEffect(() => {
    void fetchGlobalLeaderboard(category, classFilter);
  }, [category, classFilter, fetchGlobalLeaderboard]);

  const categories: {
    id: GlobalLeaderboardCategory;
    label: string;
    icon: typeof Gauge;
  }[] = [
    { id: 'wpm', label: lang === 'fr' ? 'Record WPM' : 'Best WPM', icon: Gauge },
    { id: 'pvp', label: lang === 'fr' ? 'Duel 1v1' : '1v1 Duel', icon: Swords },
    { id: 'tower', label: lang === 'fr' ? 'Tour Infinie' : 'Endless Spire', icon: Layers },
    { id: 'prestige', label: 'Ascension', icon: Star },
    { id: 'collection', label: 'Collection', icon: Sparkles },
    { id: 'streak', label: lang === 'fr' ? 'Assiduité' : 'Streak', icon: Flame },
  ];

  const classFilters: { id: HeroClass | 'ALL'; label: string }[] = [
    { id: 'ALL', label: lang === 'fr' ? 'Toutes' : 'All' },
    { id: 'Berserker', label: CLASSES.Berserker.name[lang] },
    { id: 'Tank', label: CLASSES.Tank.name[lang] },
    { id: 'Mage', label: CLASSES.Mage.name[lang] },
  ];

  const getPrimaryMetric = (row: GlobalLeaderboardRow): { value: string; unit: string } => {
    switch (category) {
      case 'wpm':
        return { value: `${row.best_wpm}`, unit: 'WPM' };
      case 'pvp':
        return { value: `${row.pvp_rating}`, unit: 'ELO' };
      case 'tower':
        return { value: `${row.best_tower_floor}`, unit: lang === 'fr' ? 'Étage' : 'Floor' };
      case 'prestige':
        return {
          value: `★${row.ascension_level}`,
          unit: `${lang === 'fr' ? 'Niv.' : 'Lvl'} ${row.level}`,
        };
      case 'collection':
        return { value: `${row.collection_score}`, unit: 'PTS' };
      case 'streak':
        return { value: `${row.streak_days}`, unit: lang === 'fr' ? 'jours' : 'days' };
    }
  };

  const getSecondaryInfo = (row: GlobalLeaderboardRow): string => {
    switch (category) {
      case 'wpm':
        return `${lang === 'fr' ? 'Niv.' : 'Lvl'} ${row.level} · ${row.total_words_typed} ${
          lang === 'fr' ? 'mots' : 'words'
        }`;
      case 'pvp':
        return `${row.pvp_wins}${lang === 'fr' ? 'V' : 'W'} · ${row.pvp_losses}${
          lang === 'fr' ? 'D' : 'L'
        } · ${row.best_wpm} WPM`;
      case 'tower':
        return `${row.best_wpm} WPM · ${lang === 'fr' ? 'Niv.' : 'Lvl'} ${row.level}`;
      case 'prestige':
        return `${row.best_wpm} WPM · ${row.collection_score} pts`;
      case 'collection':
        return `${getDiscoveredRelicCount(row.discovered_relics)}/20 ${
          lang === 'fr' ? 'reliques' : 'relics'
        }`;
      case 'streak':
        return `${row.total_words_typed} ${lang === 'fr' ? 'mots' : 'words'} · ${row.best_wpm} WPM`;
    }
  };

  const ClassIcon = (heroClass: HeroClass) =>
    heroClass === 'Berserker' ? Sword : heroClass === 'Tank' ? Shield : Sparkles;

  const topThree = globalLeaderboard.slice(0, 3);
  const myRankIndex = globalLeaderboard.findIndex((r) => r.id === profile.id);
  const myRank = myRankIndex >= 0 ? myRankIndex + 1 : null;

  const podiumStyles = [
    {
      rank: 1,
      border: 'border-[#f0c869]/70',
      badgeBg: 'bg-[#d9a441] text-[#141008]',
      iconColor: 'text-[#f0c869]',
      order: 'md:order-2 md:-translate-y-2',
    },
    {
      rank: 2,
      border: 'border-[#c5bfb2]/45',
      badgeBg: 'bg-[#c5bfb2] text-[#141008]',
      iconColor: 'text-[#d4cfc3]',
      order: 'md:order-1',
    },
    {
      rank: 3,
      border: 'border-[#a66b3c]/55',
      badgeBg: 'bg-[#a66b3c] text-[#efe9dc]',
      iconColor: 'text-[#c98752]',
      order: 'md:order-3',
    },
  ];

  return (
    <div className={embedded ? '' : 'mx-auto max-w-6xl px-4 pt-22 pb-24 md:pb-14'}>
      <PageHeader
        compact={embedded}
        kicker={lang === 'fr' ? 'Classement Global' : 'Global Rankings'}
        title={lang === 'fr' ? 'Panthéon Mondial' : 'Global Pantheon'}
        subtitle={
          lang === 'fr'
            ? 'Comparez votre vitesse, votre ascension et votre reliquaire aux plus grands scribes.'
            : 'Compare your speed, spire climbs, and reliquary against the finest scribes.'
        }
        right={
          <button
            onClick={() => void fetchGlobalLeaderboard(category, classFilter)}
            disabled={isLeaderboardLoading}
            className="rpg-btn-ghost inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLeaderboardLoading ? 'animate-spin' : ''}`} />
            {lang === 'fr' ? 'Actualiser' : 'Refresh'}
          </button>
        }
      />

      {/* Category & Class Filters */}
      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => {
            const Icon = cat.icon;
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setCategory(cat.id)}
                className={`flex items-center gap-1.5 rounded-[4px] border px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border-[#f0c869]/60 bg-[#2f2618] text-[#f0c869]'
                    : 'border-[#ebe2d0]/10 bg-[#15131b] text-[#9d95a8] hover:border-[#d9a441]/35 hover:text-[#efe9dc]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {cat.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {classFilters.map((cf) => {
            const active = classFilter === cf.id;
            return (
              <button
                key={cf.id}
                onClick={() => setClassFilter(cf.id)}
                className={`rounded-[4px] border px-2.5 py-1 text-[11px] font-semibold transition ${
                  active
                    ? 'border-[#d9a441]/55 bg-[#2a2319] text-[#f0c869]'
                    : 'border-[#ebe2d0]/10 bg-[#121017] text-[#9d95a8] hover:text-[#efe9dc]'
                }`}
              >
                {cf.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Player Rank Banner */}
      <div className="rpg-frame mb-6 flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-[5px] border border-[#d9a441]/40 bg-[#1e1912] text-[#f0c869]">
            <Trophy className="h-4 w-4" />
          </div>
          <div>
            <div className="text-[10px] font-bold tracking-[0.18em] text-[#d9a441] uppercase">
              {lang === 'fr' ? 'Votre position' : 'Your Standing'}
            </div>
            <div className="text-sm font-bold text-[#efe9dc]">
              {isGuest
                ? lang === 'fr'
                  ? 'Mode invité — connectez-vous pour gravir le Panthéon.'
                  : 'Guest mode — sign in to appear on the Pantheon.'
                : myRank !== null
                ? lang === 'fr'
                  ? `Rang #${myRank} sur ${globalLeaderboard.length}`
                  : `Rank #${myRank} of ${globalLeaderboard.length}`
                : lang === 'fr'
                ? 'Hors Top 50 dans cette catégorie'
                : 'Outside Top 50 in this category'}
            </div>
          </div>
        </div>
        {isGuest && onOpenAuth ? (
          <button
            onClick={onOpenAuth}
            className="rpg-btn-gold px-3.5 py-1.5 text-xs font-bold"
          >
            {lang === 'fr' ? 'Connexion' : 'Sign In'}
          </button>
        ) : (
          <div className="font-mono-game text-xs font-bold text-[#f0c869]">
            {lang === 'fr' ? 'Score collection :' : 'Collection:'} {profile.collection_score} pts
          </div>
        )}
      </div>

      {isLeaderboardLoading ? (
        <div className="rpg-frame p-10 text-center text-xs tracking-widest text-[#9d95a8] uppercase">
          {lang === 'fr' ? 'Consultation des archives...' : 'Consulting the archives...'}
        </div>
      ) : globalLeaderboard.length === 0 ? (
        <div className="rpg-frame p-10 text-center text-xs text-[#9d95a8]">
          {lang === 'fr'
            ? 'Aucun champion ne correspond à ce filtre.'
            : 'No champions match this filter yet.'}
        </div>
      ) : (
        <>
          {/* Top 3 Podium */}
          <div className="mb-6 grid gap-4 md:grid-cols-3 md:items-end">
            {topThree.map((row, idx) => {
              const style = podiumStyles[idx];
              const metric = getPrimaryMetric(row);
              const Icon = ClassIcon(row.hero_class);
              const isMe = row.id === profile.id;
              return (
                <div
                  key={row.id || `pod-${idx}`}
                  className={`rpg-frame rpg-frame-ornate flex flex-col items-center p-5 text-center transition ${style.border} ${style.order} ${
                    isMe ? 'ring-1 ring-[#f0c869]/55' : ''
                  }`}
                >
                  <div className="mb-2 flex items-center gap-2">
                    <span
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-[4px] font-mono-game text-xs font-bold ${style.badgeBg}`}
                    >
                      {style.rank}
                    </span>
                    {idx === 0 ? (
                      <Crown className={`h-4 w-4 ${style.iconColor}`} />
                    ) : (
                      <Award className={`h-4 w-4 ${style.iconColor}`} />
                    )}
                  </div>
                  <div className="font-fantasy text-lg font-bold text-[#efe9dc]">
                    {row.username}
                    {row.ascension_level > 0 && (
                      <span className="ml-1 text-sm text-[#f0c869]">*{row.ascension_level}</span>
                    )}
                  </div>
                  {row.equipped_title && (
                    <div className="mt-0.5 text-[11px] text-[#d9a441] italic">
                      « {row.equipped_title} »
                    </div>
                  )}
                  <div className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-[#9d95a8]">
                    <Icon className="h-3 w-3 text-[#d9a441]" />
                    {CLASSES[row.hero_class]?.name[lang] ?? row.hero_class} ·{' '}
                    {lang === 'fr' ? 'Niv.' : 'Lvl'} {row.level}
                  </div>
                  <div className="rpg-divider my-3 w-24" />
                  <div className="font-mono-game text-2xl font-bold text-[#f0c869]">
                    {metric.value}{' '}
                    <span className="text-xs font-semibold text-[#9d95a8]">{metric.unit}</span>
                  </div>
                  <div className="mt-1 text-[11px] text-[#9d95a8]">{getSecondaryInfo(row)}</div>
                </div>
              );
            })}
          </div>

          {/* Full Ranked Table */}
          <div className="rpg-frame overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#d9a441]/20 bg-[#121017] text-[10px] font-bold tracking-[0.16em] text-[#9d95a8] uppercase">
                    <th className="px-4 py-3 w-14">#</th>
                    <th className="px-4 py-3">{lang === 'fr' ? 'Scribe' : 'Scribe'}</th>
                    <th className="hidden px-4 py-3 sm:table-cell">
                      {lang === 'fr' ? 'Discipline' : 'Class'}
                    </th>
                    <th className="hidden px-4 py-3 md:table-cell">
                      {lang === 'fr' ? 'Détails' : 'Details'}
                    </th>
                    <th className="px-4 py-3 text-right">
                      {categories.find((c) => c.id === category)?.label}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ebe2d0]/6">
                  {globalLeaderboard.map((row, idx) => {
                    const metric = getPrimaryMetric(row);
                    const Icon = ClassIcon(row.hero_class);
                    const isMe = row.id === profile.id;
                    return (
                      <tr
                        key={row.id || `row-${idx}`}
                        className={`transition ${
                          isMe
                            ? 'bg-[#2a2216]/75 ring-1 ring-inset ring-[#d9a441]/55'
                            : 'hover:bg-[#1d1a26]/65'
                        }`}
                      >
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex h-6 w-6 items-center justify-center rounded-[4px] font-mono-game text-[11px] font-bold ${
                              idx === 0
                                ? 'bg-[#d9a441] text-[#141008]'
                                : idx === 1
                                ? 'bg-[#c5bfb2] text-[#141008]'
                                : idx === 2
                                ? 'bg-[#a66b3c] text-[#efe9dc]'
                                : 'bg-[#242030] text-[#9d95a8]'
                            }`}
                          >
                            {idx + 1}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-bold text-[#efe9dc]">
                            {row.username}
                            {row.ascension_level > 0 && (
                              <span className="ml-1 text-[#f0c869]">*{row.ascension_level}</span>
                            )}
                            {isMe && (
                              <span className="ml-2 rounded-[3px] border border-[#d9a441]/45 bg-[#d9a441]/15 px-1.5 py-0.5 text-[9px] font-bold text-[#f0c869] uppercase">
                                {lang === 'fr' ? 'Vous' : 'You'}
                              </span>
                            )}
                          </div>
                          {row.equipped_title && (
                            <div className="text-[10px] text-[#d9a441] italic">
                              « {row.equipped_title} »
                            </div>
                          )}
                        </td>
                        <td className="hidden px-4 py-3 sm:table-cell">
                          <span className="inline-flex items-center gap-1.5 text-[#9d95a8]">
                            <Icon className="h-3.5 w-3.5 text-[#d9a441]" />
                            {CLASSES[row.hero_class]?.name[lang] ?? row.hero_class}
                          </span>
                        </td>
                        <td className="hidden px-4 py-3 text-[#9d95a8] md:table-cell">
                          {getSecondaryInfo(row)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono-game font-bold text-[#f0c869]">
                          {metric.value}{' '}
                          <span className="text-[10px] font-semibold text-[#9d95a8]">
                            {metric.unit}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
