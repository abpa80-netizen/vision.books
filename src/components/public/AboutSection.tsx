import React from 'react';
import { Target, Mic2, Zap, Clock, BookOpen, ChevronDown } from 'lucide-react';

export const AboutSection: React.FC = () => {
  const [expanded, setExpanded] = React.useState(false);
  const pillars = [
    { icon: Target, title: 'Une sélection exigeante', description: 'Nous privilégions des ouvrages choisis pour la qualité de leurs idées, leur pertinence et leur utilité dans la vie professionnelle et personnelle.' },
    { icon: Mic2, title: 'Une expérience audio immersive', description: 'Une narration pensée pour rendre les concepts agréables à suivre, clairs à comprendre et faciles à retenir, où que vous soyez.' },
    { icon: Zap, title: 'Des idées à mettre en pratique', description: 'Les enseignements et les idées clés vous aident à passer de l’inspiration à des actions concrètes dans vos projets.' },
    { icon: Clock, title: 'Apprendre à votre rythme', description: 'Profitez de vos trajets, de vos pauses ou de vos moments libres pour enrichir vos connaissances sans interrompre votre journée.' }
  ];

  return (
    <section id="a-propos" className="relative overflow-hidden border-b border-white/[0.06] bg-[#090909] py-24 sm:py-28">
      <div className="pointer-events-none absolute -left-40 top-1/3 h-96 w-96 rounded-full bg-amber-500/[0.045] blur-3xl" />
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <div className="text-[10px] font-semibold uppercase tracking-[0.3em] text-amber-400">Notre vision</div>
          <h2 className="mt-4 font-display text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">Le savoir comme moteur de transformation.</h2>
          <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-neutral-400 sm:text-base">VISION BOOKS rassemble des idées fortes et des enseignements utiles pour nourrir votre réflexion, développer vos compétences et accompagner vos ambitions.</p>
          <button type="button" aria-expanded={expanded} aria-controls="vision-details" onClick={() => setExpanded(v => !v)} className="mt-8 inline-flex items-center gap-2 rounded-full border border-amber-500/35 px-6 py-3 text-xs font-semibold tracking-wide text-amber-300 transition hover:border-amber-400 hover:bg-amber-500/10">
            {expanded ? 'Refermer notre vision' : 'Explorer notre approche'}
            <ChevronDown className={'h-4 w-4 transition-transform ' + (expanded ? 'rotate-180' : '')} />
          </button>
        </div>
        {expanded && (
          <div id="vision-details" className="mt-12 grid gap-4 sm:grid-cols-2">
            {pillars.map(({ icon: Icon, title, description }, index) => (
              <article key={title} className="group rounded-2xl border border-white/[0.08] bg-white/[0.025] p-6 transition hover:border-amber-500/30 hover:bg-white/[0.04]">
                <div className="flex items-center gap-4">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-500/20 bg-amber-500/[0.08] text-amber-300"><Icon className="h-5 w-5" /></span>
                  <div><div className="text-[10px] uppercase tracking-[0.2em] text-neutral-600">0{index + 1}</div><h3 className="mt-1 text-sm font-semibold text-white">{title}</h3></div>
                </div>
                <p className="mt-5 text-sm leading-7 text-neutral-400">{description}</p>
              </article>
            ))}
            <div className="sm:col-span-2 flex items-center justify-center gap-4 rounded-2xl border border-amber-500/15 bg-amber-500/[0.035] p-6 text-center sm:text-left">
              <BookOpen className="h-6 w-6 shrink-0 text-amber-300" />
              <p className="text-sm leading-6 text-neutral-300">Une bibliothèque pensée pour vous accompagner sur smartphone, tablette et ordinateur.</p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};