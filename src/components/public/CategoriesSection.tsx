import React from 'react';
import { ArrowLeft, ArrowRight, Layers } from 'lucide-react';
import { useApp } from '../../context/AppContext';

const categoryVisuals = [
  { match: /entre|business|management|lead|entrepreneur/i, image: 'https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=900&q=85' },
  { match: /finance|invest|argent|bourse|économie/i, image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=900&q=85' },
  { match: /développement|personnel|motivation|mindset|psych/i, image: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=85' },
  { match: /marketing|vente|communication|digital/i, image: 'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=900&q=85' },
  { match: /tech|innovation|ia|science/i, image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=900&q=85' },
];

const fallbackImages = [
  'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=900&q=85',
  'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=900&q=85',
];

export const CategoriesSection: React.FC = () => {
  const { categories, products, navigateTo } = useApp();
  const railRef = React.useRef<HTMLDivElement>(null);
  const activeCategories = categories.filter((c) => c.is_active);

  const getProductCount = (categorySlug: string, categoryId: string) =>
    products.filter((p) => p.is_active && (p.category === categorySlug || p.category === categoryId || p.categoryId === categoryId)).length;

  const getImage = (name: string, index: number) =>
    categoryVisuals.find((item) => item.match.test(name))?.image || fallbackImages[index % fallbackImages.length];

  if (activeCategories.length === 0) return null;

  return (
    <section id="categories" className="border-b border-neutral-800 bg-neutral-900/30 py-12 sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div className="max-w-2xl">
            <div className="text-xs font-semibold uppercase tracking-wider text-amber-500">Thématiques & Domaines</div>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">Nos livres audio par thématique</h2>
            <p className="mt-2 text-sm text-neutral-400">Explorez les idées et les domaines qui font progresser vos ambitions.</p>
          </div>
          <div className="hidden shrink-0 gap-2 sm:flex">
            <button type="button" aria-label="Thématiques précédentes" onClick={() => railRef.current?.scrollBy({ left: -340, behavior: 'smooth' })} className="rounded-full border border-neutral-700 p-2.5 text-neutral-300 transition hover:border-amber-500 hover:text-amber-400"><ArrowLeft className="h-4 w-4" /></button>
            <button type="button" aria-label="Thématiques suivantes" onClick={() => railRef.current?.scrollBy({ left: 340, behavior: 'smooth' })} className="rounded-full border border-neutral-700 p-2.5 text-neutral-300 transition hover:border-amber-500 hover:text-amber-400"><ArrowRight className="h-4 w-4" /></button>
          </div>
        </div>

        <div ref={railRef} className="mt-7 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-4 [scrollbar-width:thin] [scrollbar-color:#a16207_transparent]">
          {activeCategories.map((cat, index) => {
            const count = getProductCount(cat.slug, cat.id);
            return (
              <a key={cat.id} href={`/categorie/${cat.slug}`} onClick={(e) => { e.preventDefault(); navigateTo(`/categorie/${cat.slug}`); }}
                className="group relative h-64 w-[78vw] max-w-[300px] shrink-0 snap-start overflow-hidden rounded-2xl border border-neutral-700/70 bg-neutral-900 text-left shadow-lg transition duration-300 hover:-translate-y-1 hover:border-amber-500/60 sm:h-72 sm:w-[300px]">
                <img src={getImage(cat.name, index)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-to-t from-neutral-950 via-neutral-950/55 to-neutral-950/5" />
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
