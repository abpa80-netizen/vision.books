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
    <section id="a-propos" className="relative overflow-hidden border-b border-neutral-800/80 bg-[#10100f] px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
      <div className="pointer-events-none absolute left-1/2 top-0 h-64 w-3/4 -translate-x-1/2 rounded-full bg-amber-500/[0.035] blur-3xl" />
      <div className="relative mx-auto max-w-5xl rounded-[26px] border border-neutral-800 bg-[#0a0a0a] px-5 py-9 text-center shadow-[0_24px_80px_rgba(0,0,0,0.28)] sm:px-10 sm:py-12 lg:px-12">
        <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/35 bg-amber-500/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.08em] text-amber-400">
          <Sparkles className="h-4 w-4" />
          <span>Manifeste &amp; raison d'être</span>
        </div>
        <h2 className="mx-auto mt-7 max-w-4xl font-display text-[25px] font-extrabold leading-[1.28] tracking-tight text-white sm:text-3xl lg:text-[38px]">
          Pourquoi VISION BOOKS redéfinit<br className="hidden sm:block" /> l'apprentissage audio professionnel
        </h2>
        <p className="mx-auto mt-7 max-w-4xl text-[15px] leading-8 text-neutral-400 sm:text-base">
          Dans un monde submergé par le bruit digital et l'infobésité, découvrez notre vision d'une éducation audio sans compromis pour les leaders et bâtisseurs de demain.
        </p>
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls="vision-manifesto-details"
          onClick={() => setExpanded((value) => !value)}
          className="mt-10 flex min-h-[62px] w-full items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-5 py-4 text-center text-base font-extrabold text-neutral-950 shadow-[0_10px_30px_rgba(245,158,11,0.18)] transition hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400"
        >
          <BookOpen className="h-5 w-5 shrink-0" />
          <span>{expanded ? 'Masquer notre manifeste' : 'Découvrir notre manifeste'}</span>
          <ArrowRight className={'h-5 w-5 shrink-0 transition-transform ' + (expanded ? 'rotate-90' : '')} />
        </button>
        {expanded && (
          <div id="vision-manifesto-details" className="mt-8 grid gap-4 text-left sm:grid-cols-2">
            {pillars.map(({ icon: Icon, title, description }) => (
              <article key={title} className="rounded-2xl border border-neutral-800 bg-neutral-900/70 p-5">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-400"><Icon className="h-5 w-5" /></span>
                  <h3 className="text-sm font-bold text-white">{title}</h3>
                </div>
                <p className="mt-3 text-sm leading-6 text-neutral-400">{description}</p>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
