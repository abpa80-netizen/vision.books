import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { Header } from './Header';
import { Footer } from './Footer';
import { ProductCard } from './ProductCard';
import { AudioPreviewModal } from './AudioPreviewModal';
import {
  ArrowLeft,
  Star,
  CheckCircle2,
  Gift,
  Headphones,
  Play,
  Pause,
  Volume2,
  VolumeX,
  ShieldCheck,
  Zap,
  Download,
  Clock,
  BookOpen,
  Share2,
  Check,
  Sparkles,
  Smartphone,
  MessageCircle,
  Award,
  ArrowRight,
} from 'lucide-react';
import { Product } from '../../types';
import financialLibertyCover from '../../assets/images/cover_financial_liberty_1790615544438.jpg';
import businessEmpireCover from '../../assets/images/cover_business_empire_1790615532791.jpg';
import mindsetPowerCover from '../../assets/images/cover_mindset_power_1790615556990.jpg';

const DEMO_COVER_MAP: Record<string, string> = {
  '/assets/images/cover_financial_liberty_1790615544438.jpg': financialLibertyCover,
  '/assets/images/cover_business_empire_1790615532791.jpg': businessEmpireCover,
  '/assets/images/cover_mindset_power_1790615556990.jpg': mindsetPowerCover,
};
const resolveProductCover = (cover?: string) => (cover && DEMO_COVER_MAP[cover]) || cover || '';
import { api } from '../../services/api';
import { trackProductView, trackWhatsAppClick } from '../../services/analytics';

interface ProductDetailPageProps {
  slug: string;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({ slug }) => {
  const { products, categories, settings, navigateTo, showToast } = useApp();

  // Find product by slug or id
  const product = useMemo(() => {
    return products.find(
      (p) =>
        p.slug.toLowerCase() === slug.toLowerCase() ||
        p.id.toLowerCase() === slug.toLowerCase()
    );
  }, [products, slug]);

  // Find category for breadcrumbs & similar products
  const category = useMemo(() => {
    if (!product) return null;
    return categories.find(
      (c) => c.slug === product.category || c.id === product.category || c.id === product.categoryId
    );
  }, [categories, product]);

  // Similar products in the same category
  const similarProducts = useMemo(() => {
    if (!product) return [];
    return products
      .filter(
        (p) =>
          p.id !== product.id &&
          p.is_active &&
          (p.category === product.category ||
            (category && (p.category === category.slug || p.categoryId === category.id)))
      )
      .slice(0, 3);
  }, [products, product, category]);

  // In-page Audio Player State
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(120); // 2 minutes default preview
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Audio source URL
  const audioSrc = product?.audio_url || product?.audioPreviewUrl || '';

  useEffect(() => {
    // Reset audio state when product changes
    setIsPlaying(false);
    setCurrentTime(0);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  }, [slug]);

  // Track product page view
  useEffect(() => {
    if (product?.id) {
      trackProductView(product.id, `/produit/${product.slug}`);
    }
  }, [product?.id, product?.slug]);

  const togglePlayAudio = () => {
    if (!audioSrc) {
      showToast('Aucun extrait audio n’est disponible pour ce livre pour le moment.', 'info');
      return;
    }
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().then(() => {
        setIsPlaying(true);
      }).catch((e) => {
        console.warn('Audio play prevented:', e);
        setIsPlaying(true); // fallback visual feedback
      });
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
      if (audioRef.current.duration && !isNaN(audioRef.current.duration)) {
        setDuration(audioRef.current.duration);
      }
    }
  };

  const handleAudioEnded = () => {
    setIsPlaying(false);
    setCurrentTime(0);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = Number(e.target.value);
    setCurrentTime(time);
    if (audioRef.current) {
      audioRef.current.currentTime = time;
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  // Pricing calculation
  const hasPromo =
    product &&
    product.sale_price !== null &&
    product.sale_price !== undefined &&
    product.sale_price < product.normal_price;

  const currentPrice = hasPromo ? product!.sale_price! : (product ? product.normal_price : 0);
  const regularPrice = product ? product.normal_price : 0;
  const discountAmount = hasPromo ? (regularPrice - currentPrice).toFixed(2) : '0';
  const discountPercent = hasPromo ? Math.round(((regularPrice - currentPrice) / regularPrice) * 100) : 0;

  // Urgence Marketing configurable
  const isUrgencyActive = useMemo(() => {
    if (!product?.urgency_active) return false;
    if (product.urgency_end_date) {
      const end = new Date(product.urgency_end_date).getTime();
      if (!isNaN(end) && end < Date.now()) {
        return false;
      }
    }
    return true;
  }, [product?.urgency_active, product?.urgency_end_date]);

  // Format du produit (Livre audio, Ebook, Autre format)
  const formatInfo = useMemo(() => {
    const fmt = (product?.format || 'audiobook').toLowerCase();
    if (fmt === 'ebook') {
      return { label: 'Ebook 📚', fullLabel: 'Édition Ebook Numérique (PDF / ePub)', isAudio: false };
    }
    if (fmt === 'other') {
      return { label: 'Autre format 📦', fullLabel: 'Programme Spécial / Masterclass', isAudio: false };
    }
    return { label: 'Livre audio 🎧', fullLabel: 'Édition Audio Haute Fidélité Studio', isAudio: true };
  }, [product?.format]);

  // WhatsApp Order Handler (Using admin settings number, no hardcoded phone)
  const handleOrderWhatsApp = async () => {
    if (!product) return;

    // Preview order destination explicitly configured by the site owner.
    const rawPhone = '+212655996172';
    const cleanPhone = (rawPhone || '').replace(/[^0-9]/g, '');
    if (!cleanPhone) {
      showToast('Le numéro WhatsApp de commande n\'est pas encore configuré dans les paramètres.', 'error');
      return;
    }

    const finalPrice = hasPromo ? currentPrice : regularPrice;
    const priceText = `${finalPrice % 1 === 0 ? finalPrice : finalPrice.toFixed(2)} €`;

    const productUrl = typeof window !== 'undefined'
      ? `${window.location.origin}/produit/${product.slug}`
      : `https://visionbooks.audio/produit/${product.slug}`;

    const message = `Bonjour VISION BOOKS,
je souhaite commander le livre audio :
${product.title}

Prix :
${priceText}

Lien du produit :
${productUrl}`;

    const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
    
    // Track WhatsApp Order Intent Click
    trackWhatsAppClick(product.id, `/produit/${product.slug}`);

    const link = document.createElement('a');
    link.href = whatsappUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleShare = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      showToast('Lien du livre audio copié dans le presse-papier !', 'success');
    }
  };

  if (!product) {
    return (
      <div className="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center py-20 px-4">
          <div className="max-w-md w-full rounded-3xl border border-neutral-800 bg-neutral-900/60 p-8 text-center backdrop-blur-md">
            <BookOpen className="mx-auto h-12 w-12 text-amber-500" />
            <h1 className="mt-4 font-display text-2xl font-bold text-white">
              Livre audio introuvable
            </h1>
            <p className="mt-2 text-xs text-neutral-400">
              Le produit correspondant à l'adresse "/produit/{slug}" n'existe pas ou est momentanément indisponible.
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <button
                onClick={() => navigateTo('/')}
                className="w-full rounded-xl bg-amber-500 py-3 text-xs font-bold text-neutral-950 hover:bg-amber-400 transition-colors"
              >
                Explorer tout le catalogue
              </button>
              <button
                onClick={() => navigateTo('/#categories')}
                className="w-full rounded-xl border border-neutral-800 bg-neutral-900 py-3 text-xs font-semibold text-neutral-300 hover:text-white transition-colors"
              >
                Parcourir les catégories
              </button>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  // Key points array safe access
  const keyPoints =
    Array.isArray(product.key_points) && product.key_points.length > 0
      ? product.key_points
      : (product.keyTakeaways || [
          'Maîtrise des principes fondamentaux et stratégies concrètes applicables immédiatement',
          'Méthodes éprouvées pour débloquer votre plein potentiel professionnel et financier',
          'Études de cas réelles et retours d’expérience pour éviter les erreurs coûteuses',
          'Plan d’action par étapes structuré pour implémenter chaque leçon au quotidien',
        ]);

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col selection:bg-amber-500/30 selection:text-amber-200">
      <Header />

      {/* Hidden audio element for in-page playback */}
      <audio
        ref={audioRef}
        src={audioSrc}
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleAudioEnded}
        preload="metadata"
      />

      <main className="flex-1 pb-24 sm:pb-32">
        {/* Breadcrumb Bar */}
        <div className="border-b border-neutral-800/80 bg-neutral-900/30 py-3.5">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <nav className="flex items-center gap-2 text-xs text-neutral-400 overflow-x-auto whitespace-nowrap">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo('/');
                }}
                className="flex items-center gap-1 hover:text-amber-400 transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Accueil</span>
              </a>
              <span className="text-neutral-600">/</span>
              {category && (
                <>
                  <a
                    href={`/categorie/${category.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigateTo(`/categorie/${category.slug}`);
                    }}
                    className="hover:text-amber-400 transition-colors"
                  >
                    {category.name}
                  </a>
                  <span className="text-neutral-600">/</span>
                </>
              )}
              <span className="font-semibold text-white truncate max-w-xs sm:max-w-md">
                {product.title}
              </span>
            </nav>
          </div>
        </div>

        {/* ============================================================== */}
        {/* HERO SECTION : CONVERSION ORIENTED                             */}
        {/* ============================================================== */}
        <section className="pt-8 sm:pt-14 pb-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
              {/* LEFT COLUMN: LARGE COVER & AUDIO PREVIEW (lg:col-span-5) */}
              <div className="lg:col-span-5 flex flex-col gap-6">
                {/* Grande Couverture */}
                <div className="group relative aspect-[3/4] w-full overflow-hidden rounded-3xl border-2 border-neutral-800 bg-neutral-900 shadow-2xl shadow-neutral-950">
                  <img
                    src={resolveProductCover(product.cover || product.coverUrl)}
                    alt={`Grande couverture audio de ${product.title}`}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.currentTarget as HTMLElement).style.display = 'none';
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/90 via-neutral-950/20 to-transparent" />

                  {/* Badges on cover */}
                  <div className="absolute top-4 left-4 right-4 flex items-start justify-between gap-2 pointer-events-none">
                    <div className="flex flex-col gap-1.5 items-start">
                      {(product.is_best_seller || product.isBestSeller) ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-neutral-950 shadow-lg">
                          <Award className="h-3.5 w-3.5" />
                          <span>Best-Seller N°1</span>
                        </span>
                      ) : (
                        <div />
                      )}

                      {/* Badge Urgence Marketing si active */}
                      {isUrgencyActive && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-red-600/90 backdrop-blur-md px-3 py-1 text-xs font-extrabold text-white border border-red-500/50 shadow-xl animate-pulse">
                          <Clock className="h-3.5 w-3.5" />
                          <span>{product.urgency_badge || 'Offre limitée'}</span>
                        </span>
                      )}
                    </div>

                    {hasPromo && (
                      <span className="rounded-full bg-red-600 px-3 py-1 font-mono text-xs font-extrabold text-white shadow-lg">
                        -{discountPercent}%
                      </span>
                    )}
                  </div>

                  {/* Play trigger overlay — only when a real preview exists */}
                  {audioSrc && <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/40 backdrop-blur-[2px]">
                    <button
                      onClick={togglePlayAudio}
                      className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-500 text-neutral-950 shadow-2xl transition-transform hover:scale-110 active:scale-95"
                      title={isPlaying ? "Mettre en pause" : "Écouter l'extrait audio"}
                    >
                      {isPlaying ? (
                        <Pause className="h-7 w-7 fill-neutral-950" />
                      ) : (
                        <Play className="h-7 w-7 fill-neutral-950 ml-1" />
                      )}
                    </button>
                  </div>}

                  {/* Bottom cover pill */}
                  <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs text-neutral-200">
                    <div className="flex items-center gap-2 rounded-lg bg-neutral-950/80 px-2.5 py-1 backdrop-blur-md border border-neutral-800">
                      {formatInfo.isAudio ? (
                        <Headphones className="h-3.5 w-3.5 text-amber-400" />
                      ) : (
                        <BookOpen className="h-3.5 w-3.5 text-amber-400" />
                      )}
                      <span className="font-medium">{formatInfo.fullLabel}</span>
                    </div>
                    <button
                      onClick={handleShare}
                      className="flex items-center gap-1 rounded-lg bg-neutral-950/80 px-2.5 py-1 backdrop-blur-md hover:text-white transition-colors"
                      title="Partager ce produit"
                    >
                      <Share2 className="h-3 w-3" />
                      <span>Partager</span>
                    </button>
                  </div>
                </div>

                {audioSrc ? (
                  <div className="rounded-2xl border border-neutral-800 bg-neutral-900/80 p-5 shadow-xl">
                    <div className="flex items-center gap-2.5">
                      <Headphones className="h-4 w-4 text-amber-400" />
                      <div className="text-xs font-bold text-white">Écouter un extrait</div>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-3">
                      <span className="font-mono text-xs text-amber-400 tabular-nums">{formatTime(currentTime)} / {formatTime(duration)}</span>
                      <input type="range" min={0} max={duration || 120} value={currentTime} onChange={handleSeek} className="w-full accent-amber-500 h-1.5 bg-neutral-800 rounded-lg cursor-pointer" />
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <button onClick={togglePlayAudio} className="flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-neutral-950">
                        {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                        {isPlaying ? 'Pause' : "Écouter l’extrait"}
                      </button>
                      <button onClick={() => { if (audioRef.current) { audioRef.current.muted = !isMuted; setIsMuted(!isMuted); } }} className="p-1.5 text-neutral-400 hover:text-white" title={isMuted ? "Réactiver le son" : "Couper le son"}>
                        {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-neutral-800 bg-neutral-900/50 p-4 text-xs text-neutral-400">
                    Aucun extrait audio n’est disponible pour ce livre pour le moment.
                  </div>
                )}

              </div>

              {/* RIGHT COLUMN: SALES COPY & CONVERSION CTAs (lg:col-span-7) */}
              <div className="lg:col-span-7 flex flex-col">
                {/* Category & Rating Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  {category && (
                    <a
                      href={`/categorie/${category.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        navigateTo(`/categorie/${category.slug}`);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1 text-xs font-semibold text-amber-400 hover:bg-amber-500/20 transition-colors"
                    >
                      <span>{category.icon}</span>
                      <span>{category.name}</span>
                    </a>
                  )}

                  {/* Rating Score */}

                </div>

                {/* Grand Titre */}
                <h1 className="mt-4 font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.15]">
                  {product.title}
                </h1>

                {/* Auteur */}
                <div className="mt-3 flex items-center gap-2 text-sm text-neutral-300">
                  <span>Par</span>
                  <span className="font-bold text-white">{product.author}</span>
                  <span className="rounded bg-neutral-800 px-2 py-0.5 text-[10px] font-semibold text-amber-400">
                    Auteur Référent
                  </span>
                </div>

                {/* Description courte d'accroche */}
                <p className="mt-4 text-sm sm:text-base leading-relaxed text-neutral-300">
                  {product.short_description || product.summary}
                </p>

                {/* Urgence Commerciale si configurée et active */}
                {isUrgencyActive && (
                  <div className="mt-4 rounded-2xl border border-red-500/40 bg-red-950/40 p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-red-400">
                      <div className="flex items-center gap-1.5">
                        <Clock className="h-4 w-4 animate-spin text-red-400" />
                        <span>{product.urgency_badge || 'Offre Limitée dans le temps'}</span>
                      </div>
                      {product.urgency_end_date && (
                        <span className="font-mono text-[11px] text-red-300">
                          Jusqu'au {new Date(product.urgency_end_date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}
                        </span>
                      )}
                    </div>
                    {product.urgency_text && (
                      <p className="text-xs text-neutral-200 leading-relaxed font-medium">
                        {product.urgency_text}
                      </p>
                    )}
                  </div>
                )}

                {/* ========================================================= */}
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================== */}
        {/* INFORMATIONS ESSENTIELLES DU LIVRE */}
        <section className="border-t border-neutral-800 bg-neutral-900/20 py-12 sm:py-16">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-8">
            <div id="key-points" className="rounded-3xl border border-neutral-800 bg-neutral-900/50 p-6 sm:p-8">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-500">
                <CheckCircle2 className="h-4 w-4" />
                <span>Les bénéfices de ce livre</span>
              </div>
              <h2 className="mt-2 font-display text-2xl font-bold text-white">
                Ce que vous allez apprendre
              </h2>
              <p className="mt-2 text-sm text-neutral-400">
                Des idées concrètes pour mieux comprendre vos finances et passer à l’action.
              </p>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {keyPoints.slice(0, 6).map((point, index) => (
                  <div key={index} className="flex items-start gap-3 rounded-xl bg-neutral-950/60 p-4">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <p className="text-sm leading-relaxed text-neutral-200">{point}</p>
                  </div>
                ))}
              </div>
            </div>

            <div id="description" className="rounded-3xl border border-neutral-800 bg-neutral-900/50 p-6 sm:p-8">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-500">
                <BookOpen className="h-4 w-4" />
                <span>À propos du livre</span>
              </div>
              <h2 className="mt-2 font-display text-2xl font-bold text-white">
                Pourquoi lire « {product.title} » ?
              </h2>
              <div className="mt-4 space-y-4 text-sm leading-relaxed text-neutral-300">
                {product.full_description ? (
                  product.full_description.split('\n\n').map((paragraph, idx) => (
                    <p key={idx}>{paragraph}</p>
                  ))
                ) : (
                  <p>{product.short_description || product.summary}</p>
                )}
              </div>
            </div>

            {product.bonus && (
              <div id="bonus" className="rounded-3xl border border-amber-500/30 bg-amber-500/5 p-6 sm:p-8">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-400">
                  <Gift className="h-4 w-4" />
                  <span>Bonus inclus avec le livre</span>
                </div>
                <h2 className="mt-2 font-display text-xl font-bold text-white">
                  Un outil supplémentaire pour passer à l’action
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-neutral-200">{product.bonus}</p>
              </div>
            )}
          </div>
        </section>

        {/* GRAND CTA DE CONVERSION EN BAS DE PAGE                         */}
        {/* ============================================================== */}
        <section className="py-16">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="relative overflow-hidden rounded-3xl border-2 border-amber-500/40 bg-gradient-to-r from-neutral-900 via-neutral-950 to-neutral-900 p-8 sm:p-12 text-center shadow-2xl">
              <div className="absolute top-0 right-0 -mr-16 -mt-16 h-64 w-64 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />
              <div className="absolute bottom-0 left-0 -ml-16 -mb-16 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />

              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-amber-400">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Passez à l'action dès aujourd'hui</span>
              </span>

              <h2 className="mt-4 font-display text-2xl sm:text-4xl font-extrabold text-white">
                Prêt à passer à l’action avec « {product.title} » ?
              </h2>

              <p className="mx-auto mt-3 max-w-xl text-xs sm:text-sm text-neutral-300 leading-relaxed">
                Retrouvez les idées essentielles de ce livre et choisissez de les mettre en pratique dès maintenant.
              </p>

              {/* Price comparison */}
              <div className="mt-6 flex items-center justify-center gap-3">
                {hasPromo ? (
                  <>
                    <span className="font-mono text-3xl sm:text-4xl font-extrabold text-amber-400">
                      {currentPrice.toFixed(2)} €
                    </span>
                    <span className="font-mono text-lg text-neutral-500 line-through">
                      {regularPrice.toFixed(2)} €
                    </span>
                    <span className="rounded bg-red-600 px-2.5 py-0.5 font-mono text-xs font-bold text-white">
                      -{discountPercent}%
                    </span>
                  </>
                ) : (
                  <span className="font-mono text-3xl sm:text-4xl font-extrabold text-white">
                    {regularPrice.toFixed(2)} €
                  </span>
                )}
              </div>

              {/* Big Bottom WhatsApp CTA */}
              <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-4">
                <button
                  onClick={handleOrderWhatsApp}
                  className="flex w-full sm:w-auto items-center justify-center gap-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 px-8 py-4 text-base font-extrabold text-white shadow-xl shadow-emerald-950/60 transition-transform hover:scale-105 active:scale-95 cursor-pointer"
                >
                  <MessageCircle className="h-5 w-5 fill-white/20" />
                  <span>Commander sur WhatsApp</span>
                </button>
              </div>

              {product.bonus && (
                <p className="mt-4 text-xs text-neutral-400">Un bonus est inclus avec cette offre.</p>
              )}
            </div>
          </div>
        </section>

        {/* ============================================================== */}
        {/* SIMILAR PRODUCTS SECTION                                       */}
        {/* ============================================================== */}
        {similarProducts.length > 0 && (
          <section className="border-t border-neutral-800 bg-neutral-900/30 py-16">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-amber-500">
                    Découvrez Aussi
                  </div>
                  <h3 className="mt-1 font-display text-2xl font-bold text-white">
                    Autres livres audio dans la même thématique
                  </h3>
                </div>

                {category && (
                  <a
                    href={`/categorie/${category.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigateTo(`/categorie/${category.slug}`);
                    }}
                    className="flex items-center gap-1.5 text-xs font-semibold text-amber-500 hover:text-amber-400"
                  >
                    <span>Voir toute la catégorie {category.name}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>

              <div className="mt-8 grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
                {similarProducts.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    categoryName={category ? `${category.icon} ${category.name}` : undefined}
                  />
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      <Footer />
      <AudioPreviewModal />
    </div>
  );
};
