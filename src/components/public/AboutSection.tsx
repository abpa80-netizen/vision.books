import React from 'react';
import { Target, Mic2, Zap, Clock, BookOpen, ChevronDown } from 'lucide-react';

export const AboutSection: React.FC = () => {
  const [activePillar, setActivePillar] = React.useState<number | null>(null);

  const pillars = [
    {
      icon: Target,
      title: 'Une sélection exigeante',
      description: 'Nous privilégions des ouvrages choisis pour la qualité de leurs idées, leur pertinence et leur utilité dans la vie professionnelle et personnelle.',
    },
    {
      icon: Mic2,
      title: 'Une expérience audio immersive',
      description: 'Une narration pensée pour rendre les concepts agréables à suivre, clairs à comprendre et faciles à retenir, où que vous soyez.',
    },
    {
      icon: Zap,
      title: 'Des idées à mettre en pratique',
      description: 'Les enseignements et les idées clés vous aident à passer de l’inspiration à des actions concrètes dans vos projets.',
    },
    {
      icon: Clock,
      title: 'Apprendre à votre rythme',
      description: 'Profitez de vos trajets, de vos pauses ou de vos moments libres pour enrichir vos connaissances sans interrompre votre journée.',
    },
  ];

  return (
    <section id="a-propos" className="border-b border-neutral-800 bg-neutral-900/40 py-12 sm:py-14">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-amber-500">Notre vision</div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Pourquoi choisir VISION BOOKS ?
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-neutral-400 sm:text-base">
            Une bibliothèque audio conçue pour nourrir vos idées, développer vos compétences et accompagner vos ambitions.
          </p>
        </div>

        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          {pillars.map((pillar, index) => {
            const Icon = pillar.icon;
            const isOpen = activePillar === index;
            const panelId = `vision-books-pillar-${index}`;
            return (
              <div key={pillar.title} className={`overflow-hidden rounded-xl border transition-colors ${isOpen ? 'border-amber-500/60 bg-neutral-900' : 'border-neutral-800 bg-neutral-950/80 hover:border-neutral-700'}`}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setActivePillar(isOpen ? null : index)}
                  className="flex w-full items-center gap-4 p-4 text-left sm:p-5"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-400">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-white sm:text-base">{pillar.title}</span>
                    <span className="mt-1 block text-xs text-neutral-500">{isOpen ? 'Masquer les détails' : 'Découvrir notre engagement'}</span>
                  </span>
                  <ChevronDown className={`h-5 w-5 shrink-0 text-amber-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                {isOpen && (
                  <div id={panelId} className="border-t border-neutral-800 px-5 pb-5 pt-4 pl-[4.75rem]">
                    <p className="text-sm leading-relaxed text-neutral-300">{pillar.description}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-6 flex flex-col items-center justify-center gap-3 rounded-xl border border-neutral-800 bg-gradient-to-r from-neutral-900 to-amber-950/20 p-5 text-center sm:flex-row sm:text-left">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-500/10 text-amber-400">
            <BookOpen className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-white">Le savoir vous accompagne partout</h3>
            <p className="mt-1 text-xs text-neutral-400">Retrouvez votre bibliothèque audio sur smartphone, tablette et ordinateur.</p>
          </div>
        </div>
      </div>
    </section>
  );
};
