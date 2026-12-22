import React from 'react';
import { Headphones, ShieldCheck, Mail, ArrowUpRight, BookOpen, Compass } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const Footer: React.FC = () => {
  const { categories, navigateTo, currentPath } = useApp();

  const handleHashLink = (e: React.MouseEvent, hash: string) => {
    e.preventDefault();
    if (currentPath === '/') {
      document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' });
    } else {
      navigateTo('/' + hash);
    }
  };

  const linkClass = "text-xs text-neutral-400 transition-colors hover:text-amber-400";

  return (
    <footer className="border-t border-neutral-800 bg-[#080808] text-neutral-400">
      <div className="mx-auto max-w-7xl px-5 pb-5 pt-8 sm:px-6 sm:pt-9 lg:px-8">
        <div className="grid gap-7 sm:grid-cols-[1.35fr_1fr_1fr] sm:gap-8">
          <div>
            <button type="button" onClick={() => navigateTo('/')} className="flex items-center gap-3 text-left">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-300 to-orange-500 text-neutral-950 shadow-[0_5px_18px_rgba(245,158,11,0.16)]">
                <Headphones className="h-5 w-5 stroke-[2.2]" />
              </span>
              <span>
                <span className="block font-display text-lg font-extrabold tracking-tight text-white">VISION BOOKS</span>
                <span className="mt-0.5 block text-[9px] font-semibold uppercase tracking-[0.19em] text-neutral-500">Édition audio premium</span>
              </span>
            </button>
            <p className="mt-3 max-w-xs text-xs leading-5 text-neutral-500">
              Des idées fortes et des connaissances utiles pour celles et ceux qui construisent leur avenir.
            </p>
            <a href="mailto:contact@visionbooks.audio" className="mt-3 inline-flex items-center gap-2 text-xs text-neutral-400 transition hover:text-amber-400">
              <Mail className="h-3.5 w-3.5 text-amber-500" /> contact@visionbooks.audio
            </a>
          </div>

          <div>
            <h4 className="mb-3 flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-amber-500">
              <BookOpen className="h-3.5 w-3.5" /> Explorer
            </h4>
            <ul className="space-y-2">
              <li><a href="/produits" onClick={(e) => { e.preventDefault(); navigateTo('/produits'); }} className={linkClass}>Tous les livres audio</a></li>
              <li><a href="/blog" onClick={(e) => { e.preventDefault(); navigateTo('/blog'); }} className={linkClass}>Le Journal</a></li>
              <li><a href="#bestsellers" onClick={(e) => handleHashLink(e, '#bestsellers')} className={linkClass}>Best-sellers</a></li>
              <li><a href="#ressource-gratuite" onClick={(e) => handleHashLink(e, '#ressource-gratuite')} className={linkClass}>Guide offert</a></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-amber-500">
              <Compass className="h-3.5 w-3.5" /> Thématiques
            </h4>
            <ul className="space-y-2">
              {categories.slice(0, 4).map((cat) => (
                <li key={cat.id}>
                  <a href={`/categorie/${cat.slug}`} onClick={(e) => { e.preventDefault(); navigateTo(`/categorie/${cat.slug}`); }} className={linkClass}>
                    {cat.name}
                  </a>
                </li>
              ))}
              {categories.length === 0 && <li className="text-xs text-neutral-600">Entrepreneuriat · Finance · Leadership</li>}
            </ul>
          </div>
        </div>

        <div className="mt-7 flex flex-col gap-3 border-t border-neutral-800/80 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[10px] text-neutral-600">© 2026 VISION BOOKS. Tous droits réservés.</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="text-[10px] text-neutral-600">Conditions générales</span>
            <span className="text-[10px] text-neutral-600">Confidentialité</span>
            <span className="text-[10px] text-neutral-600">Mentions légales</span>
            <button type="button" onClick={() => navigateTo('/admin')} className="ml-auto inline-flex items-center gap-1.5 text-[10px] font-semibold text-neutral-500 transition hover:text-amber-400">
              <ShieldCheck className="h-3 w-3" /> Administration <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
