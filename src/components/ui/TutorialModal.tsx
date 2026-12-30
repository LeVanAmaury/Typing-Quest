import { useState } from 'react';
import {
  ArrowRight,
  Check,
  Compass,
  Feather,
  Keyboard,
  Shield,
  Sparkles,
  Sword,
  X,
  Zap,
} from 'lucide-react';
import { CLASSES } from '../../data/gameData';
import { useGameStore } from '../../hooks/useGameStore';
import type { HeroClass } from '../../types/game';

interface TutorialModalProps {
  onClose: () => void;
  onStartTutorial: () => void;
  onSkip: () => void;
}

export function TutorialModal({ onClose, onStartTutorial, onSkip }: TutorialModalProps) {
  const { profile, setHeroClass } = useGameStore();
  const lang = profile.preferred_lang;
  const [step, setStep] = useState<1 | 2>(1);

  const classList: { id: HeroClass; icon: typeof Sword }[] = [
    { id: 'Berserker', icon: Sword },
    { id: 'Tank', icon: Shield },
    { id: 'Mage', icon: Sparkles },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d0c10]/86 p-4 backdrop-blur-sm">
      <div className="rpg-frame rpg-frame-ornate animate-pop-in w-full max-w-2xl p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.22em] text-[#d9a441] uppercase">
              <Feather className="h-3.5 w-3.5" />
              {lang === 'fr'
                ? `Initiation du Scribe · Étape ${step}/2`
                : `Scribe Initiation · Step ${step}/2`}
            </div>
            <h2 className="font-fantasy mt-1 text-2xl font-bold text-[#efe9dc]">
              {step === 1
                ? lang === 'fr'
                  ? 'Choisissez votre Discipline'
                  : 'Choose Your Discipline'
                : lang === 'fr'
                ? 'Comment combattre & progresser'
                : 'How to Fight & Progress'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-[4px] p-1 text-[#9d95a8] hover:bg-[#242030] hover:text-[#efe9dc]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rpg-divider my-4" />

        {step === 1 ? (
          <>
            <p className="mb-4 text-xs leading-relaxed text-[#9d95a8]">
              {lang === 'fr'
                ? 'Dans Typing Quest, chaque mot tapé déclenche une attaque 3D. Choisissez la classe qui correspond à votre style (vous pourrez en changer plus tard dans votre Fiche de Héros).'
                : 'In Typing Quest, every word you type launches a 3D strike. Pick the class that matches your style (you can switch anytime in your Hero Sheet).'}
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              {classList.map(({ id, icon: Icon }) => {
                const c = CLASSES[id];
                const selected = profile.hero_class === id;
                return (
                  <button
                    key={id}
                    onClick={() => void setHeroClass(id)}
                    className={`rpg-card flex flex-col justify-between p-4 text-left transition ${
                      selected
                        ? 'border-[#f0c869] bg-[#2a2216]/80 shadow-[0_0_16px_rgba(240,200,105,0.16)]'
                        : 'hover:border-[#d9a441]/45'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="flex h-8 w-8 items-center justify-center rounded-[4px] border border-[#ebe2d0]/12 bg-[#121017]"
                          style={{ color: c.color }}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        {selected && (
                          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#d9a441] text-[#141008]">
                            <Check className="h-3 w-3" />
                          </span>
                        )}
                      </div>
                      <div className="font-fantasy mt-3 text-base font-bold text-[#efe9dc]">
                        {c.name[lang]}
                      </div>
                      <div
                        className="mt-0.5 text-[10px] font-bold tracking-wider uppercase"
                        style={{ color: c.color }}
                      >
                        {c.bonusLabel[lang]}
                      </div>
                      <p className="mt-2 text-[11px] leading-snug text-[#9d95a8]">
                        {c.desc[lang]}
                      </p>
                    </div>
                    <div className="mt-3 border-t border-[#ebe2d0]/8 pt-2 text-[10px]">
                      <span className="font-semibold text-[#d9a441]">{c.spellName[lang]}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <button
                onClick={onSkip}
                className="text-xs font-semibold text-[#9d95a8] underline-offset-4 hover:text-[#efe9dc] hover:underline"
              >
                {lang === 'fr' ? 'Passer l’initiation' : 'Skip tutorial'}
              </button>
              <button
                onClick={() => setStep(2)}
                className="rpg-btn-gold inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold uppercase tracking-wider"
              >
                <span>{lang === 'fr' ? 'Suivant' : 'Next'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rpg-card p-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-[4px] border border-[#d9a441]/35 bg-[#121017] text-[#f0c869]">
                  <Keyboard className="h-4.5 w-4.5" />
                </div>
                <h3 className="font-fantasy mt-3 text-sm font-bold text-[#efe9dc]">
                  {lang === 'fr' ? 'Tapez pour frapper' : 'Type to Strike'}
                </h3>
                <p className="mt-1.5 text-[11px] leading-relaxed text-[#9d95a8]">
                  {lang === 'fr'
                    ? 'Tapez les mots affichés avant la fin de leur jauge pour infliger des dégâts et enchaîner les combos.'
                    : 'Type the words on screen before their timers expire to deal damage and build combos.'}
                </p>
              </div>

              <div className="rpg-card p-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-[4px] border border-[#b197fc]/35 bg-[#121017] text-[#b197fc]">
                  <Zap className="h-4.5 w-4.5" />
                </div>
                <h3 className="font-fantasy mt-3 text-sm font-bold text-[#efe9dc]">
                  {lang === 'fr' ? 'Sorts & Soins' : 'Spells & Heals'}
                </h3>
                <p className="mt-1.5 text-[11px] leading-relaxed text-[#9d95a8]">
                  {lang === 'fr'
                    ? 'Les mots dorés chargent votre Sort de Classe (touche TAB). Les mots verts (« soin ») restaurent vos PV.'
                    : 'Golden words charge your Class Spell (press TAB). Green words ("heal") restore your HP.'}
                </p>
              </div>

              <div className="rpg-card p-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-[4px] border border-[#5bc496]/35 bg-[#121017] text-[#5bc496]">
                  <Compass className="h-4.5 w-4.5" />
                </div>
                <h3 className="font-fantasy mt-3 text-sm font-bold text-[#efe9dc]">
                  {lang === 'fr' ? 'Progression & Prestige' : 'Progression & Prestige'}
                </h3>
                <p className="mt-1.5 text-[11px] leading-relaxed text-[#9d95a8]">
                  {lang === 'fr'
                    ? 'Terminez les Expéditions pour débloquer leurs Boss, montez jusqu’au Niveau 15 puis faites le Prestige ★1 pour ouvrir la Tour Infinie !'
                    : 'Clear Expeditions to unlock their Bosses, reach Level 15, and trigger Prestige ★1 to open the Endless Spire!'}
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-[4px] border border-[#d9a441]/25 bg-[#1a1510]/70 px-3.5 py-2.5 text-[11px] text-[#efe9dc]">
              {lang === 'fr'
                ? 'Récompense d’initiation : +100 Or · +25 Encre · +120 XP et validation de l’étape 1 de la Quête Principale.'
                : 'Initiation reward: +100 Gold · +25 Ink · +120 XP and clears Main Quest Step 1.'}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setStep(1)}
                  className="rpg-btn-ghost px-4 py-2 text-xs font-semibold"
                >
                  {lang === 'fr' ? 'Retour' : 'Back'}
                </button>
                <button
                  onClick={onSkip}
                  className="text-xs font-semibold text-[#9d95a8] underline-offset-4 hover:text-[#efe9dc] hover:underline"
                >
                  {lang === 'fr' ? 'Passer l’initiation' : 'Skip tutorial'}
                </button>
              </div>
              <button
                onClick={onStartTutorial}
                className="rpg-btn-gold inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold uppercase tracking-wider"
              >
                <span>
                  {lang === 'fr' ? 'Lancer le Combat d’Initiation' : 'Start Initiation Trial'}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
