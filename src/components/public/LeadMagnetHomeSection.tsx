import React from 'react';
import { Gift, BookOpen, CheckCircle, ArrowRight, ExternalLink } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { trackLeadMagnetClick } from '../../services/analytics';

export const LeadMagnetHomeSection: React.FC = () => {
  const { leadMagnets, navigateTo } = useApp();
  const activeMagnet = leadMagnets.find((lm) => lm.is_active !== false) || leadMagnets[0];

  if (!activeMagnet) return null;

  const capturePath = `/lead-magnet/${activeMagnet.slug || activeMagnet.id}`;
  const openCapturePage = () => {
    trackLeadMagnetClick(activeMagnet.slug || activeMagnet.id, '/');
    navigateTo(capturePath);
  };

  return (
    <section id="ressource-gratuite" className="relative overflow-hidden border-b border-neutral-800/80 bg-[#10100f] px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <div className="pointer-events-none absolute left-1/2 top-0 h-52 w-3/4 -translate-x-1/2 rounded-full bg-amber-500/[0.055] blur-3xl" />
      <div className="relative mx-auto max-w-5xl overflow-hidden rounded-[24px] border border-amber-500/35 bg-gradient-to-br from-[#191713] via-[#111110] to-[#0b0b0a] p-5 shadow-[0_18px_55px_rgba(0,0,0,0.32)] sm:p-7 lg:p-8">
        <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/80 to-transparent" />
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-amber-500/35 bg-amber-500/10 px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.07em] text-amber-400">
            <Gift className="h-3.5 w-3.5" />
            Cadeau offert
          </span>
          <span className="inline-flex items-center gap-2 text-xs font-semibold text-amber-400 sm:text-sm">
            <BookOpen className="h-4 w-4" />
            {((activeMagnet.format || 'ebook').toLowerCase() === 'audiobook') ? 'Livre audio 🎧' : 'Ebook PDF 📚'}
          </span>
        </div>
        <h2 className="mt-4 font-display text-xl font-extrabold tracking-tight text-white sm:text-2xl">
          {activeMagnet.title || 'Guide PDF'}
        </h2>
        <p className="mt-3 max-w-4xl text-sm leading-6 text-neutral-300 sm:text-[15px]">
          {activeMagnet.description || "Condensez les meilleures stratégies d'affaires, frameworks décisionnels et plans d'action concrets pour démultiplier vos résultats sans frais."}
        </p>
        <div className="mt-4 flex flex-wrap gap-x-7 gap-y-2.5 text-xs text-neutral-400 sm:text-sm">
          <div className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4 shrink-0 text-amber-400" />
            <span>Accès direct sans carte bancaire</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4 shrink-0 text-amber-400" />
            <span>Format condensé à haute valeur ajoutée</span>
          </div>
        </div>
        <button
          type="button"
          onClick={openCapturePage}
          className="mt-6 flex min-h-[54px] w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-5 py-3 text-[15px] font-extrabold text-neutral-950 shadow-[0_8px_24px_rgba(245,158,11,0.2)] transition hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400"
        >
          <Gift className="h-5 w-5 shrink-0" />
          <span>Recevoir mon guide gratuit</span>
          <ArrowRight className="h-5 w-5 shrink-0" />
        </button>
        <button
          type="button"
          onClick={openCapturePage}
          className="mx-auto mt-3 flex items-center justify-center gap-2 text-xs font-medium text-neutral-400 transition hover:text-amber-400 sm:text-sm"
        >
          Découvrir la page de présentation complète
          <ExternalLink className="h-3.5 w-3.5" />
        </button>
      </div>
    </section>
  );
};
