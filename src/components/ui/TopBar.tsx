import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Coins,
  Compass,
  Feather,
  Flame,
  Home,
  Keyboard,
  Shield,
  SlidersHorizontal,
  Sparkles,
  User as UserIcon,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { UI_TEXT, getXpForNextLevel } from '../../data/gameData';
import { useGameStore } from '../../hooks/useGameStore';
import type { ViewId } from '../../types/game';

const ADVENTURE_VIEWS: ViewId[] = [
  'daily',
  'pvp',
  'coop',
  'expeditions',
  'bosses',
  'tower',
  'world_boss',
  'leaderboard',
];

interface TopBarProps {
  activeView: ViewId;
  onNavigate: (view: ViewId) => void;
  onOpenAuth: () => void;
}

export function TopBar({ activeView, onNavigate, onOpenAuth }: TopBarProps) {
  const {
    profile,
    isGuest,
    campPending,
    canClaimDailyCheckin,
    canClaimWorldBossBounty,
    canClaimMainQuest,
    claimableAchievementsCount,
    forgiveAccents,
    toggleForgiveAccents,
    soundVolume,
    setSoundVolume,
    setLang,
    toggleSound,
  } = useGameStore();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!settingsOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target as Node)) {
        setSettingsOpen(false);
      }
    };
    window.addEventListener('mousedown', onOutside);
    return () => window.removeEventListener('mousedown', onOutside);
  }, [settingsOpen]);
  const lang = profile.preferred_lang;
  const t = UI_TEXT[lang];
  const xpNeeded = getXpForNextLevel(profile.level);
  const xpPercent = Math.min(100, Math.round((profile.xp / xpNeeded) * 100));

  const isPillarActive = (pillar: 'sanctuary' | 'adventure' | 'quests' | 'training' | 'hero') => {
    if (pillar === 'adventure') return ADVENTURE_VIEWS.includes(activeView);
    return activeView === pillar;
  };

  const navPillars: {
    id: 'sanctuary' | 'adventure' | 'quests' | 'training' | 'hero';
    targetView: ViewId;
    label: string;
    icon: typeof Home;
    badge?: boolean;
  }[] = [
    {
      id: 'sanctuary',
      targetView: 'sanctuary',
      label: t.navSanctuary,
      icon: Home,
      badge: campPending.gold >= 15 || canClaimDailyCheckin,
    },
    {
      id: 'adventure',
      targetView: 'expeditions',
      label: t.navAdventure,
      icon: Compass,
      badge: canClaimWorldBossBounty,
    },
    { id: 'quests', targetView: 'quests', label: t.navQuests, icon: BookOpen, badge: canClaimMainQuest },
    { id: 'training', targetView: 'training', label: t.navTraining, icon: Keyboard },
    {
      id: 'hero',
      targetView: 'hero',
      label: t.navHero,
      icon: UserIcon,
      badge: profile.skill_points > 0 || claimableAchievementsCount > 0,
    },
  ];

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-40 border-b border-[#d9a441]/20 bg-[#0d0c10]/96">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-1.5 px-2.5 sm:px-4 lg:gap-2 lg:px-5">
          {/* Brand Crest */}
          <button
            onClick={() => onNavigate('sanctuary')}
            className="flex shrink-0 items-center gap-2 text-left transition hover:opacity-90"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-[5px] border border-[#f0c869]/55 bg-gradient-to-b from-[#2b2215] to-[#171310] shadow-[inset_0_1px_0_rgba(240,200,105,0.25)] lg:h-9 lg:w-9">
              <Feather className="h-4 w-4 text-[#f0c869] lg:h-4.5 lg:w-4.5" />
            </div>
            <div className="hidden lg:block">
              <div className="font-fantasy text-sm font-bold tracking-[0.14em] text-[#efe9dc]">
                TYPING QUEST
              </div>
              <div className="text-[9px] font-semibold tracking-[0.24em] text-[#d9a441]/85 uppercase">
                Grimoire 3D
              </div>
            </div>
          </button>

          {/* Desktop 5-Pillar Fixed Navigation — ZERO scroll */}
          <nav
            aria-label="Primary navigation"
            className="hidden h-full items-center gap-0.5 md:flex lg:gap-1"
          >
            {navPillars.map((item) => {
              const Icon = item.icon;
              const active = isPillarActive(item.id);
              return (
                <button
                  key={item.id}
                  onClick={() => onNavigate(item.targetView)}
                  className={`relative flex h-full shrink-0 items-center gap-1 px-2 text-xs font-semibold tracking-wide transition lg:gap-1.5 lg:px-3.5 ${
                    active ? 'text-[#f0c869]' : 'text-[#9d95a8] hover:text-[#efe9dc]'
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 ${active ? 'text-[#f0c869]' : 'opacity-75'}`} />
                  <span className="font-fantasy text-[10.5px] tracking-[0.05em] uppercase lg:text-[12px] lg:tracking-[0.06em]">
                    {item.label}
                  </span>
                  {item.badge && (
                    <span className="h-1.5 w-1.5 rounded-full bg-[#f0c869] shadow-[0_0_6px_rgba(240,200,105,0.9)]" />
                  )}
                  {active && (
                    <span className="absolute right-1.5 bottom-0 left-1.5 h-[2px] bg-gradient-to-r from-transparent via-[#f0c869] to-transparent shadow-[0_0_10px_rgba(240,200,105,0.75)] lg:right-2 lg:left-2" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Resources + Controls */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <div className="hidden items-center gap-2.5 rounded-[5px] border border-[#ebe2d0]/10 bg-[#15131b] px-2.5 py-1.5 text-xs xl:flex">
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-[#f0c869]">
                  {t.level} {profile.level}
                  {profile.ascension_level > 0 && (
                    <span className="ml-1 text-[#d9a441]">*{profile.ascension_level}</span>
                  )}
                </span>
                <div className="h-1.5 w-10 overflow-hidden rounded-[2px] bg-[#0d0c10] ring-1 ring-[#d9a441]/25">
                  <div
                    className="h-full bg-gradient-to-r from-[#c68e2d] to-[#f0c869] transition-all"
                    style={{ width: `${xpPercent}%` }}
                  />
                </div>
              </div>
              <span className="h-3 w-px bg-[#ebe2d0]/10" />
              <div className="flex items-center gap-1 text-[#f0c869]" title={t.gold}>
                <Coins className="h-3.5 w-3.5" />
                <span className="font-mono-game font-semibold">{profile.gold}</span>
              </div>
              <div className="flex items-center gap-1 text-[#b197fc]" title={t.ink}>
                <Sparkles className="h-3.5 w-3.5" />
                <span className="font-mono-game font-semibold">{profile.ink_shards}</span>
              </div>
              <div className="flex items-center gap-1 text-[#d98441]" title={t.streak}>
                <Flame className="h-3.5 w-3.5" />
                <span className="font-mono-game font-semibold">{profile.streak_days}</span>
              </div>
            </div>

            {/* Compact mobile/tablet resource pill */}
            <div className="flex items-center gap-1.5 rounded-[5px] border border-[#ebe2d0]/10 bg-[#15131b] px-2 py-1 text-[11px] xl:hidden">
              <span className="flex items-center gap-1 font-mono-game font-semibold text-[#f0c869]">
                <Coins className="h-3 w-3" /> {profile.gold}
              </span>
              <span className="hidden items-center gap-1 font-mono-game font-semibold text-[#b197fc] sm:flex">
                <Sparkles className="h-3 w-3" /> {profile.ink_shards}
              </span>
            </div>

            <div ref={settingsRef} className="relative">
              <button
                onClick={() => setSettingsOpen((v) => !v)}
                className={`rpg-btn-ghost flex h-8 w-8 items-center justify-center ${
                  settingsOpen ? 'border-[#f0c869] text-[#f0c869]' : ''
                }`}
                title={lang === 'fr' ? 'Options & Audio' : 'Options & Audio'}
                aria-label={lang === 'fr' ? 'Options & Audio' : 'Options & Audio'}
              >
                {profile.sound_enabled ? (
                  <Volume2 className="h-3.5 w-3.5 text-[#efe9dc]" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5 text-[#9d95a8]" />
                )}
              </button>

              {settingsOpen && (
                <div className="rpg-frame animate-pop-in absolute top-10 right-0 z-50 w-64 space-y-3 p-3.5 shadow-2xl">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.18em] text-[#d9a441] uppercase">
                    <SlidersHorizontal className="h-3 w-3" />
                    {lang === 'fr' ? 'Audio & Frappe' : 'Audio & Typing'}
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <button
                        onClick={() => void toggleSound()}
                        className="inline-flex items-center gap-1.5 font-semibold text-[#efe9dc] hover:text-[#f0c869]"
                      >
                        {profile.sound_enabled ? (
                          <Volume2 className="h-3.5 w-3.5 text-[#5bc496]" />
                        ) : (
                          <VolumeX className="h-3.5 w-3.5 text-[#e06c75]" />
                        )}
                        {profile.sound_enabled
                          ? lang === 'fr'
                            ? 'Son actif'
                            : 'Sound ON'
                          : lang === 'fr'
                          ? 'Son coupé'
                          : 'Sound OFF'}
                      </button>
                      <span className="font-mono-game text-[10px] text-[#f0c869]">
                        {Math.round(soundVolume * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(soundVolume * 100)}
                      onChange={(e) => setSoundVolume(Number(e.target.value) / 100)}
                      className="h-1.5 w-full cursor-pointer accent-[#d9a441]"
                    />
                  </div>

                  <div className="rpg-divider" />

                  <label className="flex cursor-pointer items-center justify-between gap-2 text-[11px]">
                    <div>
                      <div className="font-semibold text-[#efe9dc]">
                        {lang === 'fr' ? 'Tolérer les accents' : 'Forgive accents'}
                      </div>
                      <div className="text-[10px] text-[#9d95a8]">
                        {lang === 'fr' ? 'e valide é/è/ê · oe = œ' : 'e matches é/è/ê · oe = œ'}
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={forgiveAccents}
                      onChange={toggleForgiveAccents}
                      className="h-4 w-4 cursor-pointer accent-[#d9a441]"
                    />
                  </label>
                </div>
              )}
            </div>

            <button
              onClick={() => void setLang(lang === 'fr' ? 'en' : 'fr')}
              className="rpg-btn-ghost h-8 px-2 text-[11px] font-bold tracking-wider uppercase"
            >
              {lang}
            </button>

            <button
              onClick={onOpenAuth}
              className={
                isGuest
                  ? 'rpg-btn-gold h-8 px-2.5 text-xs font-bold'
                  : 'flex h-8 items-center gap-1.5 rounded-[5px] border border-[#3fa37a]/45 bg-[#3fa37a]/12 px-2.5 text-xs font-semibold text-[#79d4ac] transition hover:bg-[#3fa37a]/20'
              }
            >
              {!isGuest && <Shield className="h-3 w-3" />}
              <span className="max-w-[78px] truncate">{isGuest ? t.signIn : profile.username}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Dock — 5 Fixed Icons, zero horizontal scroll */}
      <nav
        aria-label="Mobile navigation"
        className="fixed right-0 bottom-0 left-0 z-40 grid grid-cols-5 border-t border-[#d9a441]/25 bg-[#0d0c10]/98 md:hidden"
      >
        {navPillars.map((item) => {
          const Icon = item.icon;
          const active = isPillarActive(item.id);
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.targetView)}
              className={`relative flex flex-col items-center justify-center gap-1 py-2.5 text-[10px] font-semibold transition ${
                active ? 'text-[#f0c869]' : 'text-[#9d95a8]'
              }`}
            >
              {active && (
                <span className="absolute top-0 right-3 left-3 h-[2px] bg-[#f0c869]" />
              )}
              <Icon className="h-4 w-4" />
              <span className="truncate">{item.label}</span>
              {item.badge && (
                <span className="absolute top-1.5 right-3 h-1.5 w-1.5 rounded-full bg-[#f0c869]" />
              )}
            </button>
          );
        })}
      </nav>
    </>
  );
}
