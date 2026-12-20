import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, Volume2, VolumeX, X, RotateCcw, RotateCw, CheckCircle, Headphones, Gift } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const AudioPreviewModal: React.FC = () => {
  const { activePreviewProduct, setActivePreviewProduct, showToast, navigateTo } = useApp();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);

  const audioSrc = activePreviewProduct?.audio_url || activePreviewProduct?.audioPreviewUrl || '';

  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setIsMuted(false);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current.muted = false;
    }
  }, [activePreviewProduct?.id, audioSrc]);

  useEffect(() => {
    return () => {
      if (audioRef.current) audioRef.current.pause();
    };
  }, []);

  if (!activePreviewProduct) return null;

  const formatTime = (seconds: number) => {
    if (!Number.isFinite(seconds)) return '0:00';
    const safe = Math.max(0, Math.floor(seconds));
    return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`;
  };

  const hasPromo =
    activePreviewProduct.sale_price !== null &&
    activePreviewProduct.sale_price !== undefined &&
    activePreviewProduct.sale_price < activePreviewProduct.normal_price;

  const togglePlayback = async () => {
    const audio = audioRef.current;
    if (!audioSrc || !audio) {
      showToast('Aucun extrait audio public n’est disponible pour ce livre.', 'info');
      return;
    }
    if (!audio.paused) {
      audio.pause();
      setIsPlaying(false);
      return;
    }
    try {
      await audio.play();
      setIsPlaying(true);
    } catch (error) {
      console.warn('[AudioPreview] Playback failed:', error);
      setIsPlaying(false);
      showToast('Impossible de lire cet extrait. Vérifiez votre connexion ou le fichier audio.', 'error');
    }
  };

  const seek = (seconds: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(audio.duration)) return;
    audio.currentTime = Math.min(audio.duration, Math.max(0, seconds));
    setCurrentTime(audio.currentTime);
  };

  const toggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    if (audioRef.current) audioRef.current.muted = next;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
      <div className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-950 p-6 shadow-2xl">
        <audio
          ref={audioRef}
          src={audioSrc || undefined}
          preload="metadata"
          onLoadedMetadata={(event) => {
            const value = event.currentTarget.duration;
            if (Number.isFinite(value)) setDuration(value);
          }}
          onDurationChange={(event) => {
            const value = event.currentTarget.duration;
            if (Number.isFinite(value)) setDuration(value);
          }}
          onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onEnded={() => {
            setIsPlaying(false);
            setCurrentTime(0);
          }}
          onError={() => {
            setIsPlaying(false);
            showToast('Le fichier de cet extrait est momentanément inaccessible.', 'error');
          }}
        />

        <button
          onClick={() => {
            audioRef.current?.pause();
            setActivePreviewProduct(null);
          }}
          className="absolute right-4 top-4 rounded-lg p-2 text-neutral-400 transition-colors hover:bg-neutral-900 hover:text-white"
          aria-label="Fermer l’écoute"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-500">
          <Headphones className="h-4 w-4" />
          <span>Extrait audio découverte</span>
        </div>

        <div className="mt-5 flex gap-4">
          <img
            src={activePreviewProduct.cover || activePreviewProduct.coverUrl}
            alt={activePreviewProduct.title}
            className="h-28 w-20 shrink-0 rounded-lg bg-neutral-900 object-cover shadow-md"
            referrerPolicy="no-referrer"
          />
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-lg font-bold text-white">{activePreviewProduct.title}</h3>
            <p className="mt-1 text-xs text-neutral-300">
              Auteur : <span className="font-medium text-white">{activePreviewProduct.author}</span>
            </p>
            <p className="mt-0.5 line-clamp-2 text-xs text-neutral-400">
              {activePreviewProduct.short_description || activePreviewProduct.summary}
            </p>
            {activePreviewProduct.bonus && (
              <div className="mt-2 flex items-center gap-1 text-[11px] text-amber-400">
                <Gift className="h-3 w-3 shrink-0" />
                <span className="truncate">Inclus : {activePreviewProduct.bonus}</span>
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 rounded-xl bg-neutral-900/80 px-4 py-4">
          <input
            aria-label="Position dans l’extrait audio"
            type="range"
            min={0}
            max={duration || 0}
            step={0.1}
            value={Math.min(currentTime, duration || 0)}
            onChange={(event) => seek(Number(event.target.value))}
            disabled={!audioSrc || !duration}
            className="w-full accent-amber-400 disabled:opacity-40"
          />
          <div className="mt-2 flex justify-between font-mono text-xs tabular-nums text-neutral-400">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-neutral-800/80 pt-4">
          <button
            onClick={toggleMute}
            disabled={!audioSrc}
            className="rounded-lg p-2 text-neutral-400 hover:bg-neutral-900 hover:text-white disabled:opacity-40"
            title={isMuted ? 'Activer le son' : 'Couper le son'}
          >
            {isMuted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>

          <div className="flex items-center gap-3">
            <button
              onClick={() => seek(currentTime - 10)}
              disabled={!audioSrc}
              className="rounded-lg p-2 text-neutral-400 hover:bg-neutral-900 hover:text-white disabled:opacity-40"
              title="Reculer de 10 secondes"
            >
              <RotateCcw className="h-5 w-5" />
            </button>
            <button
              onClick={togglePlayback}
              disabled={!audioSrc}
              className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-500 text-neutral-950 shadow-lg transition-transform hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label={isPlaying ? 'Mettre en pause' : 'Lire l’extrait'}
            >
              {isPlaying ? <Pause className="h-5 w-5 fill-neutral-950" /> : <Play className="ml-0.5 h-5 w-5 fill-neutral-950" />}
            </button>
            <button
              onClick={() => seek(currentTime + 10)}
              disabled={!audioSrc}
              className="rounded-lg p-2 text-neutral-400 hover:bg-neutral-900 hover:text-white disabled:opacity-40"
              title="Avancer de 10 secondes"
            >
              <RotateCw className="h-5 w-5" />
            </button>
          </div>
          <div className="w-9" />
        </div>

        {!audioSrc && (
          <p className="mt-3 text-center text-xs text-amber-300">
            Aucun extrait audio n’a encore été ajouté pour ce livre.
          </p>
        )}

        <div className="mt-6 flex items-center justify-between rounded-xl bg-neutral-900/60 p-4">
          <div>
            <div className="text-[11px] text-neutral-400">Accès intégral immédiat</div>
            {hasPromo ? (
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-xl font-bold tabular-nums text-amber-400">
                  {activePreviewProduct.sale_price!.toFixed(2)} €
                </span>
                <span className="font-mono text-xs text-neutral-500 line-through tabular-nums">
                  {activePreviewProduct.normal_price.toFixed(2)} €
                </span>
              </div>
            ) : (
              <div className="font-mono text-xl font-bold tabular-nums text-white">
                {activePreviewProduct.normal_price.toFixed(2)} €
              </div>
            )}
          </div>
          <button
            onClick={() => {
              const slug = activePreviewProduct.slug;
              audioRef.current?.pause();
              setActivePreviewProduct(null);
              navigateTo(`/produit/${slug}`);
            }}
            className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2.5 text-xs font-semibold text-neutral-950 transition-transform hover:bg-amber-400 active:scale-95"
          >
            <CheckCircle className="h-4 w-4" />
            <span>Voir & Commander</span>
          </button>
        </div>
      </div>
    </div>
  );
};
