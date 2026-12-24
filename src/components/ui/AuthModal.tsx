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
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [heroClass, setHeroClass] = useState<HeroClass>('Berserker');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);

    if (mode === 'login') {
      const res = await signIn(email, password);
      if (res.error) setError(res.error);
      else onClose();
    } else {
      if (username.trim().length < 3) {
        setError(lang === 'fr' ? 'Pseudo : 3 caractères minimum.' : 'Username: at least 3 chars.');
        setSubmitting(false);
        return;
      }
      const res = await signUp(email, password, username, heroClass);
      if (res.error) setError(res.error);
      else if (res.needsConfirmation) {
        setNotice(
          lang === 'fr'
            ? 'Compte créé ! Vérifiez votre boîte mail pour confirmer votre inscription.'
            : 'Account created! Please check your email to confirm your signup.'
        );
      } else {
        onClose();
      }
    }
    setSubmitting(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="glass-panel animate-pop-in relative w-full max-w-md rounded-2xl p-6">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        {!isGuest ? (
          <div className="space-y-4">
            <h2 className="font-fantasy text-xl font-bold text-amber-300">
              {lang === 'fr' ? 'Compte synchronisé' : 'Cloud Account'}
            </h2>
            <p className="text-sm text-slate-300">
              {lang === 'fr'
                ? `Connecté en tant que ${profile.username}. Votre progression, vos items et vos scores du Donjon du Jour sont sauvegardés sur Supabase.`
                : `Signed in as ${profile.username}. Your progress, items, and Daily Run scores are synced with Supabase.`}
            </p>
            <div className="flex gap-3">
              <button
                onClick={async () => {
                  await signOut();
                  onClose();
                }}
                className="flex-1 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2.5 text-sm font-semibold text-rose-300 hover:bg-rose-500/25"
              >
                {lang === 'fr' ? 'Se déconnecter' : 'Sign Out'}
              </button>
              <button
                onClick={onClose}
                className="flex-1 rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
              >
                {lang === 'fr' ? 'Fermer' : 'Close'}
              </button>
            </div>
          </div>
        ) : (
          <div>
            <h2 className="font-fantasy text-2xl font-bold text-amber-300">
              {mode === 'login'
                ? lang === 'fr'
                  ? 'Connexion'
                  : 'Sign In'
                : lang === 'fr'
                ? 'Créer un Héros'
                : 'Create a Hero'}
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              {lang === 'fr'
                ? 'Sauvegardez votre progression et apparaissez dans le classement du Jour.'
                : 'Sync your progress across devices and join the Daily Run leaderboard.'}
            </p>

            {!isSupabaseConfigured && (
              <div className="mt-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5 text-xs text-amber-200">
                {lang === 'fr'
                  ? 'Supabase n’est pas configuré en local — le mode Invité reste 100% jouable.'
                  : 'Supabase is not configured locally — Guest mode remains fully playable.'}
              </div>
            )}

            <div className="mt-4 flex rounded-xl bg-slate-900/80 p-1">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition ${
                  mode === 'login' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                {lang === 'fr' ? 'Connexion' : 'Sign In'}
              </button>
              <button
                type="button"
                onClick={() => setMode('signup')}
                className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition ${
                  mode === 'signup' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                {lang === 'fr' ? 'Inscription' : 'Sign Up'}
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              {mode === 'signup' && (
                <>
                  <div>
                    <label className="text-xs font-medium text-slate-300">
                      {lang === 'fr' ? 'Nom du héros' : 'Hero name'}
                    </label>
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Aventurier"
                      className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-300">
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
                            className={`flex flex-col items-center gap-1 rounded-xl border p-2 text-xs font-semibold transition ${
                              active
                                ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                                : 'border-slate-700 bg-slate-900/60 text-slate-400 hover:border-slate-500'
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
                <label className="text-xs font-medium text-slate-300">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="hero@typingquest.gg"
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-300">
                  {lang === 'fr' ? 'Mot de passe' : 'Password'}
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••"
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
                />
              </div>

              {error && (
                <div className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
                  {error}
                </div>
              )}
              {notice && (
                <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs text-emerald-200">
                  {notice}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || !isSupabaseConfigured}
                className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 py-2.5 text-sm font-bold text-slate-950 transition hover:brightness-110 disabled:opacity-50"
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
              className="mt-3 w-full rounded-xl border border-slate-700 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800/70"
            >
              {lang === 'fr' ? 'Continuer en mode Invité' : 'Continue as Guest'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
