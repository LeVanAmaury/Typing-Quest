import { useState, type FormEvent } from 'react';
import { Shield, Sparkles, Sword, X } from 'lucide-react';
import { CLASSES } from '../../data/gameData';
import { useGameStore } from '../../hooks/useGameStore';
import { isSupabaseConfigured } from '../../lib/supabase';
import type { HeroClass } from '../../types/game';

interface AuthModalProps {
  onClose: () => void;
}

export function AuthModal({ onClose }: AuthModalProps) {
  const { profile, isGuest, signIn, signUp, signOut } = useGameStore();
  const lang = profile.preferred_lang;
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [heroClass, setHeroClass] = useState<HeroClass>('Berserker');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    if (mode === 'login') {
      const res = await signIn(identifier, password);
      if (res.error) setError(res.error);
      else onClose();
    } else {
      if (username.trim().length < 3) {
        setError(lang === 'fr' ? 'Pseudo : 3 caractères minimum.' : 'Username: at least 3 chars.');
        setSubmitting(false);
        return;
      }
      const res = await signUp(username, password, heroClass);
      if (res.error) setError(res.error);
      else onClose();
    }
    setSubmitting(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d0c10]/80 p-4 backdrop-blur-sm">
      <div className="rpg-frame rpg-frame-ornate animate-pop-in relative w-full max-w-md p-6">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 rounded-[4px] p-1 text-[#9d95a8] hover:bg-[#242030] hover:text-[#efe9dc]"
          aria-label="Close"
        >
          <X className="h-4.5 w-4.5" />
        </button>

        {!isGuest ? (
          <div className="space-y-4">
            <div className="text-[10px] font-bold tracking-[0.2em] text-[#3fa37a] uppercase">
              {lang === 'fr' ? 'Compte synchronisé' : 'Cloud Account'}
            </div>
            <h2 className="font-fantasy text-2xl font-bold text-[#efe9dc]">
              {profile.username}
            </h2>
            <p className="text-xs leading-relaxed text-[#9d95a8]">
              {lang === 'fr'
                ? 'Votre progression, vos objets et vos classements sont synchronisés avec Supabase.'
                : 'Your progress, items, and leaderboards are synced with Supabase.'}
            </p>
            <div className="rpg-divider" />
            <div className="flex gap-3">
              <button
                onClick={async () => {
                  await signOut();
                  onClose();
                }}
                className="rpg-btn-crimson flex-1 py-2.5 text-xs font-bold uppercase tracking-wider"
              >
                {lang === 'fr' ? 'Se déconnecter' : 'Sign Out'}
              </button>
              <button
                onClick={onClose}
                className="rpg-btn-ghost flex-1 py-2.5 text-xs font-semibold"
              >
                {lang === 'fr' ? 'Fermer' : 'Close'}
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div className="text-[10px] font-bold tracking-[0.2em] text-[#d9a441] uppercase">
              Typing Quest 3D
            </div>
            <h2 className="font-fantasy mt-1 text-2xl font-bold text-[#efe9dc]">
              {mode === 'login'
                ? lang === 'fr'
                  ? 'Connexion'
                  : 'Sign In'
                : lang === 'fr'
                ? 'Créer un Héros'
                : 'Create a Hero'}
            </h2>
            <p className="mt-1 text-xs text-[#9d95a8]">
              {lang === 'fr'
                ? 'Sauvegardez votre progression et inscrivez votre nom dans les classements.'
                : 'Sync your progress and engrave your name on the leaderboards.'}
            </p>

            {!isSupabaseConfigured && (
              <div className="mt-3 rounded-[4px] border border-[#d9a441]/40 bg-[#d9a441]/10 p-2.5 text-xs text-[#f0c869]">
                {lang === 'fr'
                  ? 'Supabase non configuré en local — le mode Invité reste jouable.'
                  : 'Supabase not configured locally — Guest mode remains playable.'}
              </div>
            )}

            <div className="mt-4 flex rounded-[4px] border border-[#ebe2d0]/12 bg-[#100e15] p-0.5">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`flex-1 rounded-[3px] py-1.5 text-xs font-bold transition ${
                  mode === 'login'
                    ? 'bg-[#2f2618] text-[#f0c869]'
                    : 'text-[#9d95a8] hover:text-[#efe9dc]'
                }`}
              >
                {lang === 'fr' ? 'Connexion' : 'Sign In'}
              </button>
              <button
                type="button"
                onClick={() => setMode('signup')}
                className={`flex-1 rounded-[3px] py-1.5 text-xs font-bold transition ${
                  mode === 'signup'
                    ? 'bg-[#2f2618] text-[#f0c869]'
                    : 'text-[#9d95a8] hover:text-[#efe9dc]'
                }`}
              >
                {lang === 'fr' ? 'Inscription' : 'Sign Up'}
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              {mode === 'login' ? (
                <div>
                  <label className="text-[11px] font-semibold text-[#9d95a8]">
                    {lang === 'fr' ? 'Pseudo ou email' : 'Username or email'}
                  </label>
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Aventurier"
                    autoComplete="username"
                    className="mt-1 w-full rounded-[4px] border border-[#ebe2d0]/15 bg-[#100e15] px-3 py-2 text-sm text-[#efe9dc] outline-none focus:border-[#d9a441]"
                  />
                </div>
              ) : (
                <>
                  <div>
                    <label className="text-[11px] font-semibold text-[#9d95a8]">
                      {lang === 'fr' ? 'Nom du héros (pseudo)' : 'Hero name (username)'}
                    </label>
                    <input
                      type="text"
                      required
                      minLength={3}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Aventurier"
                      autoComplete="username"
                      className="mt-1 w-full rounded-[4px] border border-[#ebe2d0]/15 bg-[#100e15] px-3 py-2 text-sm text-[#efe9dc] outline-none focus:border-[#d9a441]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-[#9d95a8]">
                      {lang === 'fr' ? 'Classe de départ' : 'Starting Class'}
                    </label>
                    <div className="mt-1.5 grid grid-cols-3 gap-2">
                      {(['Berserker', 'Tank', 'Mage'] as HeroClass[]).map((c) => {
                        const Icon = c === 'Berserker' ? Sword : c === 'Tank' ? Shield : Sparkles;
                        const active = heroClass === c;
                        return (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setHeroClass(c)}
                            className={`flex flex-col items-center gap-1 rounded-[4px] border p-2 text-xs font-bold transition ${
                              active
                                ? 'border-[#f0c869] bg-[#2f2618] text-[#f0c869]'
                                : 'border-[#ebe2d0]/12 bg-[#121017] text-[#9d95a8] hover:border-[#d9a441]/40'
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                            <span>{CLASSES[c].name[lang]}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="text-[11px] font-semibold text-[#9d95a8]">
                  {lang === 'fr' ? 'Mot de passe' : 'Password'}
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  className="mt-1 w-full rounded-[4px] border border-[#ebe2d0]/15 bg-[#100e15] px-3 py-2 text-sm text-[#efe9dc] outline-none focus:border-[#d9a441]"
                />
              </div>

              {mode === 'signup' && (
                <p className="text-[11px] text-[#9d95a8]">
                  {lang === 'fr'
                    ? 'Aucun email requis — choisissez simplement un pseudo et un mot de passe.'
                    : 'No email needed — just pick a username and password.'}
                </p>
              )}

              {error && (
                <div className="rounded-[4px] border border-[#c9444c]/50 bg-[#c9444c]/15 px-3 py-2 text-xs text-[#f0a8ad]">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || !isSupabaseConfigured}
                className="rpg-btn-gold w-full py-2.5 text-xs font-bold uppercase tracking-wider"
              >
                {submitting
                  ? '...'
                  : mode === 'login'
                  ? lang === 'fr'
                    ? 'Entrer dans le Sanctuaire'
                    : 'Enter Sanctuary'
                  : lang === 'fr'
                  ? 'Créer mon compte'
                  : 'Create Account'}
              </button>
            </form>

            <button
              type="button"
              onClick={onClose}
              className="rpg-btn-ghost mt-3 w-full py-2 text-xs font-medium"
            >
              {lang === 'fr' ? 'Continuer en mode Invité' : 'Continue as Guest'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
