import React from 'react';
import { Clock, User, ArrowRight, Sparkles, Compass, Calendar } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const BlogSection: React.FC = () => {
  const { blogPosts, navigateTo } = useApp();
  const post = blogPosts.find((item) => item.is_published !== false);
  const image = post ? (post.imageUrl || post.image_url || '/src/assets/images/cover_business_empire_1790615532791.jpg') : '';
  const readTime = post?.readTime || post?.read_time || '5 min';

  return (
    <section id="blog" className="relative overflow-hidden border-b border-neutral-800 bg-[#0b0b0b] py-8 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-7 sm:mb-9">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.08em] text-amber-500">
            <Sparkles className="h-4 w-4" /> Ressources &amp; Réflexions
          </div>
          <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Le Journal VISION BOOKS
          </h2>
          <p className="mt-3 max-w-4xl text-sm leading-7 text-neutral-400 sm:text-base">
            Analyses, méthodes d'écoute active et réflexions stratégiques pour les esprits ambitieux.
          </p>
          <button type="button" onClick={() => navigateTo('/blog')}
            className="mt-5 inline-flex min-h-12 items-center gap-3 rounded-2xl border border-neutral-800 bg-neutral-900/80 px-5 py-3 text-sm font-bold text-neutral-200 shadow-sm transition hover:border-amber-500/40 hover:text-amber-400">
            <Compass className="h-5 w-5 text-amber-500" /> Explorer tous les articles <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {post ? (
          <article role="link" tabIndex={0}
            onClick={() => navigateTo('/blog/' + (post.slug || post.id))}
            onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') navigateTo('/blog/' + (post.slug || post.id)); }}
            className="group cursor-pointer rounded-[28px] border border-neutral-800 bg-gradient-to-br from-[#111111] via-[#0c0c0c] to-[#10100e] p-3 shadow-[0_22px_65px_rgba(0,0,0,0.28)] transition hover:border-amber-500/30 sm:p-5">
            <div className="relative aspect-[1.8/1] overflow-hidden rounded-[20px] border border-neutral-800 bg-neutral-900">
              <img src={image} alt={post.title} className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.025]" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/15" />
              <span className="absolute left-4 top-4 rounded-full border border-amber-500/30 bg-black/75 px-3 py-2 text-[10px] font-extrabold uppercase tracking-wide text-amber-400 backdrop-blur-sm sm:text-xs">{post.category || 'Journal VISION BOOKS'}</span>
              <span className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/70 px-3 py-2 text-xs font-semibold text-white backdrop-blur-sm"><Clock className="h-3.5 w-3.5 text-amber-400" /> {readTime} de lecture</span>
              <span className="absolute bottom-4 right-4 hidden items-center gap-2 rounded-full border border-white/10 bg-black/70 px-3 py-2 text-xs font-semibold text-white backdrop-blur-sm sm:inline-flex"><Calendar className="h-3.5 w-3.5 text-amber-400" /> {post.date}</span>
            </div>
            <div className="px-1 pb-1 pt-5 sm:px-3 sm:pt-7">
              <div className="mb-3 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-amber-500"><span className="h-2 w-2 rounded-full bg-amber-500" /> Dossier stratégique recommandé</div>
              <h3 className="max-w-5xl font-display text-xl font-extrabold leading-snug text-white transition group-hover:text-amber-400 sm:text-2xl">{post.title}</h3>
              <p className="mt-4 max-w-5xl text-sm leading-7 text-neutral-300 sm:text-base">{post.excerpt}</p>
              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-neutral-800 pt-5">
                <div className="flex min-w-0 items-center gap-3"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-amber-500/30 bg-amber-500/10 text-amber-400"><User className="h-5 w-5" /></span><div className="min-w-0"><div className="truncate text-sm font-bold text-neutral-200">{post.author}</div><div className="text-xs text-neutral-500">Rédaction VISION BOOKS</div></div></div>
                <div className="hidden text-xs text-neutral-500 sm:block">Journal Officiel <span className="mx-1">·</span> <span className="font-bold tracking-wide text-amber-500">VISION BOOKS</span></div>
              </div>
              <div className="mt-5 flex flex-wrap gap-3">
                <button type="button" onClick={(event) => { event.stopPropagation(); navigateTo('/blog/' + (post.slug || post.id)); }} className="inline-flex min-h-12 items-center gap-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-5 py-3 text-sm font-extrabold text-neutral-950 shadow-[0_8px_24px_rgba(245,158,11,0.16)] transition hover:brightness-105">Lire l'article <ArrowRight className="h-4 w-4" /></button>
                <button type="button" onClick={(event) => { event.stopPropagation(); navigateTo('/blog'); }} className="inline-flex min-h-12 items-center gap-3 rounded-xl border border-neutral-800 bg-neutral-900 px-5 py-3 text-sm font-bold text-neutral-300 transition hover:border-amber-500/40 hover:text-amber-400"><Compass className="h-4 w-4" /> Explorer tous les articles</button>
              </div>
            </div>
          </article>
        ) : (
          <div className="rounded-[24px] border border-neutral-800 bg-gradient-to-br from-[#111111] to-[#0b0b0b] px-6 py-10 text-center shadow-xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-amber-500/30 bg-amber-500/10 text-amber-400"><Compass className="h-5 w-5" /></div>
            <p className="mt-4 font-display text-lg font-bold text-white">Les prochaines publications arrivent bientôt.</p>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-neutral-400">Retrouvez prochainement nos analyses, méthodes d'écoute active et réflexions stratégiques.</p>
          </div>
        )}
      </div>
    </section>
  );
};
