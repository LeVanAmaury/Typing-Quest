import {
  Calendar,
  Coins,
  Compass,
  Crown,
  Flame,
  Home,
  Keyboard,
  Layers,
  ScrollText,
  Skull,
  Sparkles,
  User as UserIcon,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { UI_TEXT, getXpForNextLevel } from '../../data/gameData';
import { useGameStore } from '../../hooks/useGameStore';
import type { ViewId } from '../../types/game';

interface TopBarProps {
  activeView: ViewId;
  onNavigate: (view: ViewId) => void;
  onOpenAuth: () => void;
}

export function TopBar({ activeView, onNavigate, onOpenAuth }: TopBarProps) {
  const { profile, isGuest, campPending, setLang, toggleSound } = useGameStore();
  const lang = profile.preferred_lang;
  const t = UI_TEXT[lang];
  const xpNeeded = getXpForNextLevel(profile.level);
  const xpPercent = Math.min(100, Math.round((profile.xp / xpNeeded) * 100));

  const navItems: { id: ViewId; label: string; icon: typeof Home; badge?: boolean }[] = [
    { id: 'sanctuary', label: t.navSanctuary, icon: Home, badge: campPending.gold >= 15 },
    { id: 'daily', label: t.navDaily, icon: Calendar },
    { id: 'tower', label: t.navTower, icon: Layers },
    { id: 'world_boss', label: t.navWorldBoss, icon: Crown },
    { id: 'expeditions', label: t.navExpeditions, icon: Compass },
    { id: 'bosses', label: t.navBosses, icon: Skull },
    { id: 'quests', label: t.navQuests, icon: ScrollText },
    { id: 'training', label: t.navTraining, icon: Keyboard },
    { id: 'hero', label: t.navHero, icon: UserIcon, badge: profile.skill_points > 0 },
  ];

  return (
    <header className="fixed top-0 left-0 right-0 z-40 border-b border-slate-700/40 bg-[#090d18]/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2 sm:px-5">
        {/* Brand */}
        <button
          onClick={() => onNavigate('sanctuary')}
          className="flex items-center gap-2 text-left transition hover:opacity-90"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 shadow-lg shadow-amber-500/20">
            <Sparkles className="h-5 w-5 text-slate-950" />
          </div>
          <div className="hidden sm:block">
            <div className="font-fantasy text-sm font-bold tracking-wider text-amber-300">
              TYPING QUEST
            </div>
            <div className="text-[10px] font-medium tracking-widest text-slate-400 uppercase">
              3D Action-RPG
            </div>
          </div>
        </button>

        {/* Nav */}
        <nav className="flex items-center gap-1 overflow-x-auto py-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`relative flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/40'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden md:inline">{item.label}</span>
                {item.badge && (
                  <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-amber-400 ring-2 ring-[#090d18]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Stats + Controls */}
        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-3 rounded-lg border border-slate-700/50 bg-slate-900/80 px-2.5 py-1 text-xs lg:flex">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-amber-300">
                {t.level} {profile.level}
                {profile.ascension_level > 0 && (
                  <span className="ml-1 text-yellow-300">★{profile.ascension_level}</span>
                )}
              </span>
              <div className="h-1.5 w-14 overflow-hidden rounded-full bg-slate-700">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500 transition-all"
                  style={{ width: `${xpPercent}%` }}
                />
              </div>
            </div>
            <div className="flex items-center gap-1 text-amber-300" title={t.gold}>
              <Coins className="h-3.5 w-3.5" />
              <span className="font-mono-game font-semibold">{profile.gold}</span>
            </div>
            <div className="flex items-center gap-1 text-purple-300" title={t.ink}>
              <Sparkles className="h-3.5 w-3.5" />
              <span className="font-mono-game font-semibold">{profile.ink_shards}</span>
            </div>
            <div className="flex items-center gap-1 text-orange-400" title={t.streak}>
              <Flame className="h-3.5 w-3.5" />
              <span className="font-mono-game font-semibold">{profile.streak_days}</span>
            </div>
          </div>

          <button
            onClick={() => void toggleSound()}
            className="rounded-lg border border-slate-700/60 bg-slate-900/70 p-1.5 text-slate-300 transition hover:border-amber-400/40 hover:text-amber-300"
            title="Audio"
          >
            {profile.sound_enabled ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-500" />
            )}
          </button>

          <button
            onClick={() => void setLang(lang === 'fr' ? 'en' : 'fr')}
            className="rounded-lg border border-slate-700/60 bg-slate-900/70 px-2 py-1 text-[11px] font-bold tracking-wider text-slate-200 uppercase transition hover:border-amber-400/40 hover:text-amber-300"
          >
            {lang}
          </button>

          <button
            onClick={onOpenAuth}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
              isGuest
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 hover:brightness-110'
                : 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
            }`}
          >
            {isGuest ? t.signIn : profile.username}
          </button>
        </div>
      </div>
    </header>
  );
}
