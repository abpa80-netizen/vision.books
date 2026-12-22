import React from 'react';
import { ArrowLeft, ArrowRight, Layers } from 'lucide-react';
import { useApp } from '../../context/AppContext';

const categoryVisuals = [
  // Les correspondances les plus précises sont placées avant les plus générales.
  { match: /amour|relation|couple|romance|mariage|séduction/i, image: 'https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=900&q=85' },
  { match: /investissement|trading|bourse|marché financier|crypto|immobilier/i, image: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=900&q=85' },
  { match: /liberté financière|finance|argent|patrimoine|épargne|richesse|succès/i, image: 'https://images.unsplash.com/photo-1579621970563-ebec7560ff3e?auto=format&fit=crop&w=900&q=85' },
  { match: /business en ligne|marketing|vente|communication|e-commerce|digital|publicité/i, image: 'https://images.unsplash.com/photo-1557838923-2985c318be48?auto=format&fit=crop&w=900&q=85' },
  { match: /business|entrepreneuriat|entrepreneur|management|leadership|entreprise/i, image: 'https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=900&q=85' },
  { match: /spiritualité|bien-être|méditation|sérénité|conscience|zen/i, image: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=900&q=85' },
  { match: /développement personnel|croissance personnelle|psychologie|habitudes|confiance en soi/i, image: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=85' },
  { match: /mindset|motivation|discipline|résilience|inspiration|mental/i, image: 'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=900&q=85' },
  { match: /autres|biographie|livre|lecture|culture|histoire/i, image: 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=900&q=85' },
];

const fallbackImage = 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=900&q=85';

export const CategoriesSection: React.FC = () => {
  const { categories, products, navigateTo } = useApp();
  const railRef = React.useRef<HTMLDivElement>(null);
  const [isPaused, setIsPaused] = React.useState(false);

  // Priorité éditoriale : besoins financiers et professionnels avant les thèmes complémentaires.
  const categoryPriority = [
    'liberte-financiere-succes',
    'business-entrepreneuriat',
    'investissement-trading',
    'business-en-ligne-marketing',
    'developpement-personnel',
    'mindset-motivation',
    'amour-relation',
    'spiritualite-bien-etre',
    'autres',
  ];

  const activeCategories = categories
    .filter((c) => c.is_active)
    .sort((a, b) => {
      const aIndex = categoryPriority.indexOf(a.slug);
      const bIndex = categoryPriority.indexOf(b.slug);
      return (aIndex === -1 ? categoryPriority.length : aIndex)
        - (bIndex === -1 ? categoryPriority.length : bIndex);
    });

  const getProductCount = (categorySlug: string, categoryId: string) =>
    products.filter((p) => p.is_active && (p.category === categorySlug || p.category === categoryId || p.categoryId === categoryId)).length;

  const getImage = (name: string, description: string) =>
    categoryVisuals.find((item) => item.match.test(name) || item.match.test(description))?.image || fallbackImage;

  React.useEffect(() => {
    if (isPaused || activeCategories.length < 2) return;

    const timer = window.setInterval(() => {
      const rail = railRef.current;
      if (!rail) return;

      const atEnd = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 8;
      if (atEnd) {
        rail.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        rail.scrollBy({ left: 316, behavior: 'smooth' });
      }
    }, 4200);

    return () => window.clearInterval(timer);
  }, [isPaused, activeCategories.length]);

  if (activeCategories.length === 0) return null;

  return (
    <section id="categories" className="relative overflow-hidden border-b border-white/[0.06] bg-[#0b0b0b] py-24 sm:py-28">
      <div className="pointer-events-none absolute -top-32 right-0 h-80 w-80 rounded-full bg-amber-500/[0.06] blur-3xl" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div className="max-w-2xl">
            <div className="text-[10px] font-semibold uppercase tracking-[0.28em] text-amber-400">Thématiques & Domaines</div>
            <h2 className="mt-4 font-display text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl lg:text-[2.7rem]">Nos livres audio par thématique</h2>
            <p className="mt-3 max-w-xl text-sm leading-7 text-neutral-400">Explorez les idées et les domaines qui font progresser vos ambitions.</p>
          </div>
          <div className="hidden shrink-0 gap-2 sm:flex">
            <button type="button" aria-label="Thématiques précédentes" onClick={() => railRef.current?.scrollBy({ left: -340, behavior: 'smooth' })} className="rounded-full border border-neutral-700 p-2.5 text-neutral-300 transition hover:border-amber-500 hover:text-amber-400"><ArrowLeft className="h-4 w-4" /></button>
            <button type="button" aria-label="Thématiques suivantes" onClick={() => railRef.current?.scrollBy({ left: 340, behavior: 'smooth' })} className="rounded-full border border-neutral-700 p-2.5 text-neutral-300 transition hover:border-amber-500 hover:text-amber-400"><ArrowRight className="h-4 w-4" /></button>
          </div>
        </div>

        <div
          ref={railRef}
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onFocusCapture={() => setIsPaused(true)}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsPaused(false);
          }}
          onTouchStart={() => setIsPaused(true)}
          onTouchEnd={() => setIsPaused(false)}
          onTouchCancel={() => setIsPaused(false)}
          className="mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth pb-6 [scrollbar-width:thin] [scrollbar-color:#a16207_transparent]"
        >
          {activeCategories.map((cat, index) => {
            const count = getProductCount(cat.slug, cat.id);
            return (
              <a key={cat.id} href={`/categorie/${cat.slug}`} onClick={(e) => { e.preventDefault(); navigateTo(`/categorie/${cat.slug}`); }}
                className="group relative h-64 w-[78vw] max-w-[300px] shrink-0 snap-start overflow-hidden rounded-[1.35rem] border border-white/10 bg-neutral-900 text-left shadow-[0_24px_70px_-30px_rgba(0,0,0,0.9)] transition duration-300 hover:-translate-y-1 hover:border-amber-500/60 sm:h-72 sm:w-[300px]">
                <img src={getImage(cat.name, cat.description || '')} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#080808] via-[#080808]/65 to-black/10" />
                <div className="absolute inset-x-0 bottom-0 p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/20 bg-black/30 text-2xl backdrop-blur-sm" role="img" aria-label={cat.name}>{cat.icon}</span>
                    <span className="rounded-full border border-white/15 bg-black/35 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">{count} {count > 1 ? 'livres' : 'livre'}</span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-white group-hover:text-amber-300">{cat.name}</h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-neutral-200">{cat.description || 'Découvrez notre sélection audio dans cette thématique.'}</p>
                  <div className="mt-4 flex items-center gap-2 text-xs font-bold text-amber-400">Explorer la thématique <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" /></div>
                </div>
              </a>
            );
          })}
        </div>
        <div className="mt-1 flex items-center justify-center gap-2 text-xs text-neutral-500 sm:hidden"><Layers className="h-3.5 w-3.5 text-amber-500" /><span>Faites glisser pour explorer les thématiques</span></div>
      </div>
    </section>
  );
};
