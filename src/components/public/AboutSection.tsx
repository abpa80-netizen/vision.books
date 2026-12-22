import React from 'react';
import { BookOpen, ArrowRight, Sparkles } from 'lucide-react';

export const AboutSection: React.FC = () => {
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

        <a
          href="/#manifeste"
          onClick={(event) => {
            event.preventDefault();
            document.getElementById('manifeste')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
          className="mt-10 flex min-h-[62px] w-full items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-5 py-4 text-center text-base font-extrabold text-neutral-950 shadow-[0_10px_30px_rgba(245,158,11,0.18)] transition hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400"
        >
          <BookOpen className="h-5 w-5 shrink-0" />
          <span>Découvrir notre manifeste</span>
          <ArrowRight className="h-5 w-5 shrink-0" />
        </a>
      </div>
    </section>
  );
};
