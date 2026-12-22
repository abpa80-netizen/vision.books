import React from 'react';
import { ArrowRight, Flame, Headphones, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ProductCard } from './ProductCard';

export const BestSellersSection: React.FC = () => {
  const { products, categories, setActivePreviewProduct, navigateTo } = useApp();

  // Preserve the catalogue's existing order; the admin remains the source of truth.
  const bestSellers = products.filter(
    (p) => p.is_active && (p.is_best_seller || p.isBestSeller)
  );

  const getCategoryName = (catSlugOrId: string) => {
    const found = categories.find((c) => c.slug === catSlugOrId || c.id === catSlugOrId);
    return found ? `${found.icon} ${found.name}` : undefined;
  };

  if (bestSellers.length === 0) return null;

  return (
    <section id="bestsellers" className="relative isolate overflow-hidden border-b border-neutral-800/80 bg-[#0b0b0b] py-20 sm:py-24 lg:py-28">
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        <div className="absolute -top-48 right-[-8rem] h-[32rem] w-[32rem] rounded-full bg-amber-500/[0.055] blur-[110px]" />
        <div className="absolute bottom-0 left-0 h-px w-full bg-gradient-to-r from-transparent via-amber-500/20 to-transparent" />
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col gap-6 border-b border-white/[0.08] pb-8 sm:mb-12 sm:flex-row sm:items-end sm:justify-between sm:pb-10">
          <div className="max-w-2xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-500/20 bg-amber-500/[0.07] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-amber-400 sm:text-[11px]">
              <Flame className="h-3.5 w-3.5" />
              <span>La sélection VISION BOOKS</span>
            </div>
            <h2 className="font-display text-3xl font-extrabold leading-tight tracking-[-0.035em] text-white sm:text-4xl lg:text-5xl">
              Les livres qui font
              <span className="block text-amber-400">la différence.</span>
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-7 text-neutral-400 sm:text-base">
              Une sélection de ressources pour nourrir votre réflexion, développer vos compétences et passer à l'action.
            </p>
          </div>

          <a
            href="#categories"
            className="group inline-flex w-fit items-center gap-2 rounded-xl border border-white/10 bg-white/[0.035] px-4 py-3 text-xs font-semibold text-neutral-200 transition-all hover:border-amber-500/30 hover:bg-amber-500/[0.06] hover:text-amber-300 sm:text-sm"
          >
            Explorer les thématiques
            <ArrowRight className="h-4 w-4 text-amber-400 transition-transform group-hover:translate-x-1" />
          </a>
        </div>

        <div className="mb-6 flex items-center justify-between gap-3 sm:mb-8">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-500/20 bg-amber-500/[0.08] text-amber-400">
              <Headphones className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs font-bold text-white sm:text-sm">Les incontournables</p>
              <p className="mt-0.5 text-[10px] text-neutral-500 sm:text-xs">Sélectionnés pour votre progression</p>
            </div>
          </div>
          <span className="rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-[10px] font-semibold tabular-nums text-neutral-400 sm:text-xs">
            {bestSellers.length} {bestSellers.length > 1 ? 'titres' : 'titre'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-3 lg:gap-7">
          {bestSellers.slice(0, 6).map((book) => (
            <ProductCard
              key={book.id}
              product={book}
              categoryName={getCategoryName(book.category)}
              onPlayPreview={() => setActivePreviewProduct(book)}
            />
          ))}
        </div>

        {bestSellers.length > 6 && (
          <div className="mt-10 flex justify-center sm:mt-12">
            <button
              type="button"
              onClick={() => navigateTo('/best-sellers')}
              className="group inline-flex min-h-12 items-center justify-center gap-3 rounded-xl border border-amber-500/30 bg-amber-500/[0.08] px-6 py-3 text-sm font-bold text-amber-300 transition-all hover:-translate-y-0.5 hover:border-amber-400/60 hover:bg-amber-500/[0.14]"
            >
              Voir tous les Best-Sellers
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        )}

        <div className="mt-12 flex items-center justify-center gap-2 text-center text-[10px] leading-5 text-neutral-500 sm:mt-16 sm:text-xs">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-500/70" />
          <span>Une bibliothèque pensée pour apprendre à votre rythme, où que vous soyez.</span>
        </div>
      </div>
    </section>
  );
};
