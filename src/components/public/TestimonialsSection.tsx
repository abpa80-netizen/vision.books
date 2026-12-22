import React from 'react';
import { Star, Quote, CheckCircle, ShieldCheck, ChevronLeft, ChevronRight, MessageSquarePlus, Pause, Play, Send, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const TestimonialsSection: React.FC = () => {
  const { testimonials, addTestimonial, showToast } = useApp();
  const items = testimonials.filter((t) => t.is_active === true);
  const [index, setIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [formOpen, setFormOpen] = React.useState(false);
  const [name, setName] = React.useState('');
  const [role, setRole] = React.useState('');
  const [content, setContent] = React.useState('');
  const [rating, setRating] = React.useState(5);
  const [sending, setSending] = React.useState(false);

  React.useEffect(() => {
    if (paused || items.length < 2) return;
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % items.length), 5000);
    return () => window.clearInterval(timer);
  }, [paused, items.length]);

  React.useEffect(() => {
    setIndex((current) => items.length ? current % items.length : 0);
  }, [items.length]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim() || content.trim().length < 12) {
      showToast('Indiquez votre nom et un commentaire d’au moins 12 caractères.', 'error');
      return;
    }
    setSending(true);
    try {
      await addTestimonial({ name: name.trim(), role: role.trim(), content: content.trim(), rating, is_active: false });
      setName('');
      setRole('');
      setContent('');
      setRating(5);
      setFormOpen(false);
      showToast('Merci ! Votre avis sera publié après validation.');
    } catch {
      showToast('Envoi impossible pour le moment. Réessayez plus tard.', 'error');
    } finally {
      setSending(false);
    }
  };

  const move = (direction: number) => setIndex((current) => (current + direction + items.length) % items.length);

  return (
    <section id="temoignages" className="relative overflow-hidden border-b border-neutral-800 bg-[#10100f] py-10 sm:py-12">
      <div className="pointer-events-none absolute -left-24 top-24 h-72 w-72 rounded-full bg-amber-500/[0.045] blur-3xl" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/[0.08] px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-amber-400">
            <ShieldCheck className="h-4 w-4" /> Retours d'expérience vérifiés
          </div>
          <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">Ce Que Disent Nos Auditeurs</h2>
          <p className="mt-3 max-w-4xl text-sm leading-7 text-neutral-400 sm:text-base">
            Entrepreneurs, investisseurs et cadres dirigeants partagent l'impact concret des condensés VISION BOOKS dans leurs décisions.
          </p>
        </div>

        {items.length > 0 ? (
          <>
            <div className="mt-8 flex items-center gap-3">
              <button type="button" aria-label={paused ? 'Reprendre le défilement automatique' : 'Mettre en pause le défilement automatique'} onClick={() => setPaused((value) => !value)} className="flex h-14 w-14 items-center justify-center rounded-2xl border border-neutral-800 bg-neutral-900 text-neutral-300 transition hover:border-amber-500/50 hover:text-amber-400">
                {paused ? <Play className="h-5 w-5 fill-current" /> : <Pause className="h-5 w-5" />}
              </button>
              <button type="button" aria-label="Témoignage précédent" onClick={() => move(-1)} disabled={items.length < 2} className="flex h-14 w-14 items-center justify-center rounded-2xl border border-neutral-800 bg-neutral-900 text-neutral-300 transition hover:border-amber-500/50 hover:text-amber-400 disabled:opacity-40">
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button type="button" aria-label="Témoignage suivant" onClick={() => move(1)} disabled={items.length < 2} className="flex h-14 w-14 items-center justify-center rounded-2xl border border-neutral-800 bg-neutral-900 text-neutral-300 transition hover:border-amber-500/50 hover:text-amber-400 disabled:opacity-40">
                <ChevronRight className="h-6 w-6" />
              </button>
              <span className="ml-2 text-xs font-medium tracking-wide text-neutral-500">{String(index + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}</span>
            </div>

            <div className="mt-8 overflow-hidden">
              <div className="flex items-stretch gap-5 transition-transform duration-700 ease-in-out" style={{ transform: `translateX(calc(-${index} * (min(82vw, 540px) + 20px)))` }}>
                {items.map((item) => (
                  <article key={item.id} className="flex w-[min(82vw,540px)] shrink-0 flex-col rounded-[24px] border border-neutral-800 bg-gradient-to-br from-[#0c0c0c] via-[#090909] to-[#10100e] p-6 shadow-[0_18px_50px_rgba(0,0,0,0.25)] sm:p-8">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5" aria-label={`Note ${item.rating || 5} sur 5`}>
                        {[1, 2, 3, 4, 5].map((star) => <Star key={star} className={`h-5 w-5 ${star <= (item.rating || 5) ? 'fill-amber-400 text-amber-400' : 'text-neutral-700'}`} />)}
                        <span className="ml-2 text-sm font-extrabold text-amber-400">{item.rating || 5}/5</span>
                      </div>
                      <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-neutral-800 bg-neutral-900 text-neutral-600"><Quote className="h-5 w-5" /></span>
                    </div>
                    <p className="mt-6 min-h-28 text-base leading-8 text-neutral-200 italic">« {item.content} »</p>
                    {item.audiobook_title && (
                      <div className="mt-6 flex items-center gap-3 rounded-2xl border border-neutral-800 bg-neutral-900/80 px-4 py-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-400"><BookIcon /></span>
                        <div className="min-w-0"><p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-500">Livre écouté</p><p className="truncate text-sm font-semibold text-white">{item.audiobook_title}</p></div>
                      </div>
                    )}
                    <div className="mt-7 flex items-center gap-3 border-t border-neutral-800 pt-6">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-amber-500/30 bg-gradient-to-br from-amber-500/20 to-neutral-900 text-sm font-extrabold text-amber-400">{(item.name || 'VB').split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</div>
                      <div className="min-w-0"><div className="flex items-center gap-1.5 text-sm font-extrabold text-white"><span className="truncate">{item.name}</span><CheckCircle className="h-4 w-4 shrink-0 text-amber-500" /></div><p className="truncate text-xs leading-5 text-neutral-500">{[item.role, item.company].filter(Boolean).join(' · ')}</p></div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
            <div className="mt-7 flex items-center justify-center gap-2">
              {items.map((item, itemIndex) => <button key={item.id} type="button" aria-label={`Afficher le témoignage ${itemIndex + 1}`} onClick={() => setIndex(itemIndex)} className={`h-2 rounded-full transition-all ${itemIndex === index ? 'w-10 bg-amber-400' : 'w-2 bg-neutral-700 hover:bg-neutral-500'}`} />)}
            </div>
          </>
        ) : <p className="mt-8 rounded-2xl border border-neutral-800 bg-neutral-950 p-6 text-sm text-neutral-500">Les témoignages validés apparaîtront ici.</p>}

        <div className="mt-10 flex flex-col items-center justify-center gap-3 border-t border-neutral-800/80 pt-8 text-center">
          <p className="text-sm font-semibold text-neutral-300">Vous avez écouté un livre audio VISION BOOKS ?</p>
          <p className="max-w-xl text-xs leading-6 text-neutral-500">Partagez votre expérience et attribuez une note. Votre avis sera vérifié avant sa publication.</p>
          <button type="button" onClick={() => setFormOpen((value) => !value)} className="mt-1 inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/[0.07] px-6 py-3 text-sm font-extrabold text-amber-400 shadow-[0_8px_24px_rgba(245,158,11,0.07)] transition hover:border-amber-400 hover:bg-amber-500/15">
            {formOpen ? <X className="h-4 w-4" /> : <MessageSquarePlus className="h-4 w-4" />}
            {formOpen ? 'Fermer le formulaire' : 'Noter mon expérience'}
          </button>
        </div>

        {formOpen && (
          <form onSubmit={submit} className="mx-auto mt-6 max-w-xl rounded-3xl border border-amber-500/20 bg-gradient-to-br from-[#171511] to-[#090909] p-5 text-left shadow-2xl sm:p-7">
            <h3 className="text-lg font-extrabold text-white">Votre expérience compte</h3>
            <p className="mt-1 text-xs leading-5 text-neutral-400">Votre commentaire sera soumis à validation avant publication.</p>
            <label className="mt-5 block text-xs font-bold text-neutral-300">Nom ou prénom *</label>
            <input required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} className="mt-2 w-full rounded-xl border border-neutral-700 bg-neutral-950 px-4 py-3 text-sm text-white outline-none focus:border-amber-500" />
            <label className="mt-4 block text-xs font-bold text-neutral-300">Profession (facultatif)</label>
            <input maxLength={100} value={role} onChange={(event) => setRole(event.target.value)} className="mt-2 w-full rounded-xl border border-neutral-700 bg-neutral-950 px-4 py-3 text-sm text-white outline-none focus:border-amber-500" />
            <label className="mt-5 block text-xs font-bold text-neutral-300">Votre note</label>
            <div className="mt-2 flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => <button key={star} type="button" aria-label={`${star} étoiles`} aria-pressed={rating === star} onClick={() => setRating(star)} className="rounded-lg p-1 transition hover:scale-110"><Star className={`h-8 w-8 ${star <= rating ? 'fill-amber-400 text-amber-400' : 'text-neutral-700'}`} /></button>)}
              <span className="ml-2 text-sm font-bold text-amber-400">{rating}/5</span>
            </div>
            <label className="mt-4 block text-xs font-bold text-neutral-300">Votre commentaire *</label>
            <textarea required minLength={12} maxLength={1000} rows={4} value={content} onChange={(event) => setContent(event.target.value)} className="mt-2 w-full resize-y rounded-xl border border-neutral-700 bg-neutral-950 px-4 py-3 text-sm text-white outline-none focus:border-amber-500" placeholder="Partagez ce que VISION BOOKS vous a apporté..." />
            <button disabled={sending} type="submit" className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-4 py-3.5 text-sm font-extrabold text-neutral-950 transition hover:brightness-105 disabled:opacity-50">
              <Send className="h-4 w-4" /> {sending ? 'Envoi en cours…' : 'Envoyer mon avis'}
            </button>
          </form>
        )}
      </div>
    </section>
  );
};

const BookIcon: React.FC = () => <span className="text-lg" aria-hidden="true">▣</span>;
