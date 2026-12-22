import React from 'react';
import { BookOpen, ArrowRight, Sparkles, Target, Mic2, Zap, Clock } from 'lucide-react';

export const AboutSection: React.FC = () => {
  const [expanded, setExpanded] = React.useState(false);
  const pillars = [
    { icon: Target, title: 'Une sélection exigeante', description: 'Nous privilégions des ouvrages choisis pour la qualité de leurs idées, leur pertinence et leur utilité dans la vie professionnelle et personnelle.' },
    { icon: Mic2, title: 'Une expérience audio immersive', description: 'Une narration pensée pour rendre les concepts agréables à suivre, clairs à comprendre et faciles à retenir, où que vous soyez.' },
    { icon: Zap, title: 'Des idées à mettre en pratique', description: 'Les enseignements et les idées clés vous aident à passer de l’inspiration à des actions concrètes dans vos projets.' },
    { icon: Clock, title: 'Apprendre à votre rythme', description: 'Profitez de vos trajets, de vos pauses ou de vos moments libres pour enrichir vos connaissances sans interrompre votre journée.' },
  ];

  return (
    <section id="a-propos" className="relative overflow-hidden border-b border-neutral-800/80 bg-[#10100f] px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <div className="pointer-events-none absolute left-1/2 top-0 h-48 w-3/4 -translate-x-1/2 rounded-full bg-amber-500/[0.055] blur-3xl" />
      <div className="relative mx-auto max-w-5xl overflow-hidden rounded-[24px] border border-neutral-800 bg-gradient-to-br from-[#10100f] via-[#090909] to-[#0d0c0a] px-5 py-7 text-center shadow-[0_18px_55px_rgba(0,0,0,0.3)] sm:px-9 sm:py-8 lg:px-11">
        <div className="pointer-events-none absolute inset-x-1/4 top-0 h-px bg-gradient-to-r from-transparent via-amber-500/70 to-transparent" />
        <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/35 bg-amber-500/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-amber-400">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Manifeste &amp; raison d'être</span>
        </div>
        <h2 className="mx-auto mt-4 max-w-4xl font-display text-[24px] font-extrabold leading-[1.25] tracking-tight text-white sm:text-3xl lg:text-[36px]">
          Pourquoi VISION BOOKS redéfinit<br className="hidden sm:block" /> l'apprentissage audio professionnel
        </h2>
        <p className="mx-auto mt-4 max-w-4xl text-sm leading-7 text-neutral-400 sm:text-[15px]">
          Dans un monde submergé par le bruit digital et l'infobésité, découvrez notre vision d'une éducation audio sans compromis pour les leaders et bâtisseurs de demain.
        </p>
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls="vision-manifesto-details"
          onClick={() => setExpanded((value) => !value)}
          className="mt-6 flex min-h-[54px] w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-5 py-3 text-center text-[15px] font-extrabold text-neutral-950 shadow-[0_8px_24px_rgba(245,158,11,0.2)] transition hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400"
        >
          <BookOpen className="h-5 w-5 shrink-0" />
          <span>{expanded ? 'Masquer notre manifeste' : 'Découvrir notre manifeste'}</span>
          <ArrowRight className={'h-5 w-5 shrink-0 transition-transform ' + (expanded ? 'rotate-90' : '')} />
        </button>
        {expanded && (
          <div id="vision-manifesto-details" className="mt-6 grid gap-3 text-left sm:grid-cols-2">
            {pillars.map(({ icon: Icon, title, description }) => (
              <article key={title} className="rounded-xl border border-neutral-800 bg-neutral-900/70 p-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400"><Icon className="h-4 w-4" /></span>
                  <h3 className="text-sm font-bold text-white">{title}</h3>
                </div>
                <p className="mt-2 text-sm leading-6 text-neutral-400">{description}</p>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
