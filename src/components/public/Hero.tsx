import React from 'react';
import { Play, Volume2, Shield, ArrowRight, Headphones, BookOpen, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const Hero: React.FC = () => {
  const { products, setActivePreviewProduct } = useApp();
  const featuredProduct =
    products.find((p) => p.is_active && (p.is_best_seller || p.isBestSeller)) ||
    products.find((p) => p.is_active) ||
    products[0];
  const featuredCover = featuredProduct?.cover || featuredProduct?.coverUrl;

  return (
    <section className="relative isolate overflow-hidden border-b border-neutral-800/80 bg-[#090909] py-16 sm:py-20 lg:py-28">
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        <div className="absolute -top-48 left-1/2 h-[34rem] w-[54rem] -translate-x-1/2 rounded-full bg-amber-500/[0.09] blur-[110px]" />
        <div className="absolute -bottom-64 -right-32 h-[28rem] w-[28rem] rounded-full bg-orange-700/[0.07] blur-[100px]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_20%,rgba(0,0,0,0.38)_100%)]" />
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-14">
          <div className="relative z-10 lg:col-span-7">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-amber-500/20 bg-amber-500/[0.07] px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-amber-400 sm:text-xs">
              <Sparkles className="h-3.5 w-3.5" />
              <span>La bibliothèque des esprits ambitieux</span>
            </div>

            <h1 className="max-w-3xl font-display text-[2.65rem] font-extrabold leading-[1.06] tracking-[-0.045em] text-white sm:text-6xl lg:text-[4.35rem]">
              Faites de chaque moment un
              <span className="block bg-gradient-to-r from-amber-200 via-amber-400 to-orange-500 bg-clip-text pb-1 text-transparent">
                investissement en vous.
              </span>
            </h1>

            <p className="mt-6 max-w-2xl text-base leading-8 text-neutral-300 sm:text-lg">
              <strong className="font-semibold text-white">VISION BOOKS</strong> vous accompagne avec une sélection de livres audio et de ressources dédiés au business, à la finance, au mindset et à l'investissement. Écoutez, apprenez et faites évoluer vos idées à votre rythme.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
              <a
                href="#bestsellers"
                className="group inline-flex min-h-14 items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 px-7 py-4 text-sm font-extrabold text-neutral-950 shadow-[0_10px_35px_rgba(245,158,11,0.16)] transition-all duration-300 hover:-translate-y-0.5 hover:from-amber-300 hover:to-amber-400 hover:shadow-[0_14px_42px_rgba(245,158,11,0.24)]"
              >
                Explorer la bibliothèque
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </a>

              {featuredProduct && (
                <button
                  type="button"
                  onClick={() => setActivePreviewProduct(featuredProduct)}
                  className="inline-flex min-h-14 items-center justify-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-6 py-4 text-sm font-semibold text-white transition-all duration-300 hover:border-amber-500/40 hover:bg-white/[0.07]"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-amber-500/15 text-amber-400">
                    <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                  </span>
                  Écouter un extrait
                </button>
              )}
            </div>

            <div className="mt-9 grid max-w-xl grid-cols-3 gap-3 border-t border-white/10 pt-6 sm:gap-6">
              <div className="flex flex-col gap-2">
                <Headphones className="h-4 w-4 text-amber-400" />
                <span className="text-[11px] font-semibold leading-4 text-neutral-300 sm:text-xs">Écoute à votre rythme</span>
              </div>
              <div className="flex flex-col gap-2">
                <BookOpen className="h-4 w-4 text-amber-400" />
                <span className="text-[11px] font-semibold leading-4 text-neutral-300 sm:text-xs">Savoirs sélectionnés</span>
              </div>
              <div className="flex flex-col gap-2">
                <Shield className="h-4 w-4 text-amber-400" />
                <span className="text-[11px] font-semibold leading-4 text-neutral-300 sm:text-xs">Commande accompagnée</span>
              </div>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[27rem] lg:col-span-5 lg:max-w-none">
            <div className="absolute -inset-5 rounded-[2rem] bg-gradient-to-br from-amber-500/15 via-transparent to-orange-700/10 blur-2xl" />
            <div className="relative rounded-[1.65rem] border border-white/10 bg-gradient-to-br from-white/[0.10] to-white/[0.025] p-2 shadow-[0_30px_100px_rgba(0,0,0,0.55)] backdrop-blur-xl sm:p-3">
              <div className="relative min-h-[25rem] overflow-hidden rounded-[1.2rem] bg-[#111] sm:min-h-[31rem]">
                {featuredCover ? (
                  <img
                    src={featuredCover}
                    alt={featuredProduct ? `Couverture de ${featuredProduct.title}` : 'Livre audio à la une'}
                    className="absolute inset-0 h-full w-full object-cover opacity-65 blur-[1px]"
                    loading="eager"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                ) : null}
                <div className="absolute inset-0 bg-gradient-to-br from-amber-950/35 via-neutral-950/45 to-neutral-950" />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_28%,rgba(245,158,11,0.22),transparent_48%)]" />

                <div className="absolute inset-x-0 top-0 flex items-center justify-between p-5 sm:p-7">
                  <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-amber-300">VISION BOOKS</span>
                  <span className="rounded-full border border-white/10 bg-black/30 px-3 py-1.5 text-[9px] font-semibold uppercase tracking-wider text-neutral-300">Sélection audio</span>
                </div>

                <div className="absolute inset-0 flex flex-col items-center justify-center px-7 pb-16 pt-12 text-center">
                  <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-300/25 bg-amber-400/10 text-amber-300 shadow-[0_0_55px_rgba(245,158,11,0.12)]">
                    <Volume2 className="h-7 w-7" />
                  </div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-amber-300/90">Apprendre autrement</p>
                  <h2 className="mt-4 max-w-sm font-display text-3xl font-bold leading-tight text-white sm:text-4xl">
                    La connaissance
                    <span className="block text-amber-300">en mouvement.</span>
                  </h2>
                  <p className="mt-4 max-w-xs text-sm leading-6 text-neutral-300">
                    Des idées à écouter. Des perspectives à mettre en action.
                  </p>
                </div>

                {featuredProduct && (
                  <button
                    type="button"
                    onClick={() => setActivePreviewProduct(featuredProduct)}
                    className="absolute bottom-5 left-5 right-5 flex items-center gap-3 rounded-xl border border-white/10 bg-neutral-950/85 p-3.5 text-left shadow-2xl backdrop-blur-xl transition-colors hover:border-amber-500/40 sm:bottom-6 sm:left-6 sm:right-6"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-amber-500 text-neutral-950">
                      <Play className="ml-0.5 h-4 w-4 fill-current" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-bold text-white">{featuredProduct.title}</span>
                      <span className="mt-1 block truncate text-[11px] text-neutral-400">{featuredProduct.author ? `Par ${featuredProduct.author}` : 'Extrait audio disponible'}</span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-amber-400" />
                  </button>
                )}
              </div>
            </div>
            <div className="pointer-events-none absolute -bottom-5 -left-5 -z-10 h-24 w-24 rounded-full border border-amber-500/20" />
          </div>
        </div>
      </div>
    </section>
  );
};
