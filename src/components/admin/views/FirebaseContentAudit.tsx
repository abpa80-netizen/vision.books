import React, { useState } from 'react';
import { Database, RefreshCw, ShieldCheck, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';

type AuditResult = {
  source: 'firebase';
  checkedAt: string;
  testimonials: { count: number; ids: string[]; truncated: boolean };
  blogPosts: { count: number; ids: string[]; truncated: boolean };
};

export const FirebaseContentAudit: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AuditResult | null>(null);
  const [error, setError] = useState('');

  const runAudit = async () => {
    if (!user) {
      setError('Session administrateur absente. Reconnectez-vous.');
      return;
    }
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const token = await user.getIdToken();
      const response = await fetch('/api/firebase-content-audit', {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        cache: 'no-store',
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Impossible de lire les anciennes collections Firebase.');
      setResult(data as AuditResult);
    } catch (err: any) {
      setError(err?.message || 'Diagnostic Firebase impossible.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="rounded-xl border border-amber-500/20 bg-neutral-900/70 p-5">
      <div className="flex items-start gap-3">
        <div className="rounded-lg bg-amber-500/10 p-2 text-amber-400"><Database className="h-5 w-5" /></div>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-white">Diagnostic des anciens contenus Firebase</h3>
          <p className="mt-1 text-xs leading-relaxed text-neutral-400">
            Vérifie le nombre de témoignages et d’articles encore présents dans Firebase avant leur transfert vers Supabase.
          </p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          onClick={runAudit}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-xs font-semibold text-neutral-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          {loading ? 'Vérification en cours…' : 'Vérifier les données Firebase'}
        </button>
        <span className="inline-flex items-center gap-1.5 text-[11px] text-neutral-500">
          <ShieldCheck className="h-3.5 w-3.5" /> Lecture seule — aucune donnée modifiée
        </span>
      </div>
      {error && (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-950/20 p-3 text-xs text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> <span>{error}</span>
        </div>
      )}
      {result && (
        <div className="mt-4 rounded-lg border border-emerald-500/20 bg-emerald-950/10 p-4">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-emerald-300">
            <CheckCircle2 className="h-4 w-4" /> Diagnostic terminé
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg bg-neutral-950/70 p-3">
              <div className="text-[11px] text-neutral-500">Témoignages Firebase</div>
              <div className="mt-1 text-2xl font-semibold tabular-nums text-white">{result.testimonials.count}</div>
              {result.testimonials.truncated && <div className="mt-1 text-[10px] text-amber-300">Résultat plafonné à 10 000 documents</div>}
            </div>
            <div className="rounded-lg bg-neutral-950/70 p-3">
              <div className="text-[11px] text-neutral-500">Articles de blog Firebase</div>
              <div className="mt-1 text-2xl font-semibold tabular-nums text-white">{result.blogPosts.count}</div>
              {result.blogPosts.truncated && <div className="mt-1 text-[10px] text-amber-300">Résultat plafonné à 10 000 documents</div>}
            </div>
          </div>
          <p className="mt-3 text-[10px] text-neutral-500">
            Vérification du {new Date(result.checkedAt).toLocaleString('fr-FR')}. Les originaux Firebase sont intacts.
          </p>
        </div>
      )}
    </section>
  );
};
