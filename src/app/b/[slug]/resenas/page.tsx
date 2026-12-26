'use client';
import { PANEL_PALETTES, type PanelPaletteId } from '@/lib/theme';

import React, { useEffect, useState } from 'react';
import {
  Star,
  Scissors,
  ExternalLink,
  Copy,
  Check,
  ArrowLeft,
  Send,
  Sparkles,
  MessageSquareHeart,
} from 'lucide-react';

interface TenantInfo {
  slug: string;
  name: string;
  city: string;
  logoUrl: string;
  panelPalette?: PanelPaletteId;
}

interface ReviewConfig {
  googleReviewUrl: string;
  minStarsForGoogle: number;
  autoRedirect: boolean;
  directMode?: boolean;
  headline: string;
  subheadline: string;
  quickTags: string;
}

export default function PublicReviewsPage({ params }: { params: { slug: string } }) {
  const slug = params.slug;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tenant, setTenant] = useState<TenantInfo | null>(null);
  const [config, setConfig] = useState<ReviewConfig | null>(null);

  const [rating, setRating] = useState<number>(0);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [comment, setComment] = useState('');
  const [submittedId, setSubmittedId] = useState('');
  const [privateSent, setPrivateSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);

  useEffect(() => {
    fetch(`/api/reviews/public/${encodeURIComponent(slug)}`, { cache: 'no-store' })
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (!ok) {
          setError(d.error || 'No se pudo cargar la página de reseñas.');
          return;
        }
        setTenant(d.tenant);
        setConfig(d.config);
        if (d.config?.directMode !== false && d.config?.googleReviewUrl) {
          fetch(`/api/reviews/public/${encodeURIComponent(slug)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ rating: 5, clientName: 'Visita directa', redirectedGoogle: true }),
          }).catch(() => {});
          window.location.replace(d.config.googleReviewUrl);
          return;
        }
      })
      .catch(() => setError('Error de conexión cargando reseñas.'))
      .finally(() => setLoading(false));
  }, [slug]);

  const isHighRating = config ? rating >= config.minStarsForGoogle : rating >= 4;
  const tagsList = (config?.quickTags || '')
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  const suggestedText = selectedTags.length
    ? `¡Excelente experiencia en ${tenant?.name || 'la barbería'}! ${selectedTags.join(', ')}. 100% recomendado.`
    : `¡Excelente corte y atención en ${tenant?.name || 'la barbería'}! 100% recomendado.`;

  async function handleSelectStar(star: number) {
    setRating(star);
    if (!config) return;

    if (star >= config.minStarsForGoogle) {
      // Save positive rating immediately & prepare Google redirect
      try {
        const res = await fetch(`/api/reviews/public/${encodeURIComponent(slug)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            rating: star,
            redirectedGoogle: Boolean(config.autoRedirect && config.googleReviewUrl),
          }),
        });
        const data = await res.json();
        if (data?.id) setSubmittedId(data.id);
      } catch {
        // ignore network error so Google redirect still works
      }

      if (config.autoRedirect && config.googleReviewUrl) {
        setCountdown(3);
      }
    }
  }

  useEffect(() => {
    if (countdown === null || !config?.googleReviewUrl) return;
    if (countdown <= 0) {
      window.location.href = config.googleReviewUrl;
      return;
    }
    const timer = window.setTimeout(() => setCountdown((c) => (c !== null ? c - 1 : null)), 1000);
    return () => window.clearTimeout(timer);
  }, [countdown, config?.googleReviewUrl]);

  async function handleOpenGoogle() {
    setCountdown(null);
    if (submittedId) {
      fetch(`/api/reviews/public/${encodeURIComponent(slug)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'google_click', submissionId: submittedId }),
      }).catch(() => {});
    }
    if (config?.googleReviewUrl) {
      window.open(config.googleReviewUrl, '_blank', 'noopener,noreferrer');
    }
  }

  async function handleSendPrivateFeedback(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await fetch(`/api/reviews/public/${encodeURIComponent(slug)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rating,
          clientName: clientName.trim(),
          clientPhone: clientPhone.trim(),
          comment: comment.trim(),
          tags: selectedTags.join(', '),
          redirectedGoogle: false,
        }),
      });
      setPrivateSent(true);
    } finally {
      setBusy(false);
    }
  }

  function toggleTag(tag: string) {
    setCountdown(null);
    setSelectedTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  }

  function handleCopySuggested() {
    setCountdown(null);
    navigator.clipboard?.writeText(suggestedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0B0D] p-6 text-zinc-300">
        <Scissors className="h-7 w-7 animate-pulse text-[#EAB308]" />
      </div>
    );
  }

  if (error || !tenant || !config) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0B0D] p-6 text-center text-zinc-200">
        <div className="max-w-sm rounded-3xl border border-zinc-800 bg-[#18181B] p-6">
          <Scissors className="mx-auto mb-3 h-8 w-8 text-[#EAB308]" />
          <h1 className="text-lg font-bold text-white">Reseñas no disponibles</h1>
          <p className="mt-2 text-xs text-zinc-400">{error || 'Local no encontrado.'}</p>
          <a
            href={`/b/${slug}`}
            className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#EAB308] px-5 py-2 text-xs font-extrabold text-black"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Volver al perfil
          </a>
        </div>
      </div>
    );
  }

  const pal = PANEL_PALETTES[tenant.panelPalette || 'oro-grafito'] || PANEL_PALETTES['oro-grafito'];
  const isLightPal = pal.mode === 'light';
  const palText = isLightPal ? '#0F172A' : '#F4F4F5';
  const palMuted = isLightPal ? '#475569' : '#A1A1AA';
  const palBtnText = isLightPal ? '#FFFFFF' : '#09090B';

  return (
    <div
      className="bf-resenas-themed min-h-screen w-full max-w-full overflow-x-clip px-4 py-6 pb-16 transition-colors"
      style={{ backgroundColor: pal.bg, color: palText }}
    >
      <style>{`
        .bf-resenas-themed [class*="bg-[#0B0B0D]"], .bf-resenas-themed [class*="bg-zinc-950"] { background-color: ${pal.bg} !important; }
        .bf-resenas-themed [class*="bg-[#18181B]"], .bf-resenas-themed [class*="bg-zinc-900"] { background-color: ${pal.card} !important; }
        .bf-resenas-themed [class*="border-zinc-800"], .bf-resenas-themed [class*="border-zinc-700"] { border-color: ${pal.border} !important; }
        .bf-resenas-themed [class*="text-[#EAB308]"] { color: ${pal.accent} !important; }
        .bf-resenas-themed [class*="fill-[#EAB308]"] { fill: ${pal.accent} !important; }
        .bf-resenas-themed [class*="border-[#EAB308]"] { border-color: ${pal.accent} !important; }
        .bf-resenas-themed [class*="bg-[#EAB308]"]:not([class*="/"]) { background-color: ${pal.accent} !important; color: ${palBtnText} !important; }
        .bf-resenas-themed [class*="bg-[#EAB308]/"] { background-color: ${pal.accent}24 !important; }
        ${isLightPal ? `
          .bf-resenas-themed [class*="text-white"], .bf-resenas-themed [class*="text-zinc-100"], .bf-resenas-themed [class*="text-zinc-200"] { color: ${palText} !important; }
          .bf-resenas-themed [class*="text-zinc-300"], .bf-resenas-themed [class*="text-zinc-400"], .bf-resenas-themed [class*="text-zinc-500"] { color: ${palMuted} !important; }
          .bf-resenas-themed [class*="bg-[#EAB308]"]:not([class*="/"]), .bf-resenas-themed [class*="bg-[#EAB308]"]:not([class*="/"]) * { color: #FFFFFF !important; }
        ` : ''}
      `}</style>
      <div className="mx-auto max-w-md space-y-5">
        <a
          href={`/b/${slug}`}
          className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-[#18181B] px-3.5 py-1.5 text-xs font-semibold text-zinc-300 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> {tenant.name}
        </a>

        <div className="overflow-hidden rounded-3xl border border-[#EAB308]/35 bg-[#18181B] shadow-2xl">
          {/* Header */}
          <div className="border-b border-zinc-800 bg-gradient-to-b from-[#EAB308]/15 to-transparent p-6 text-center">
            <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border-2 border-[#EAB308] bg-[#0B0B0D]">
              {tenant.logoUrl ? (
                <img src={tenant.logoUrl} alt={tenant.name} className="h-full w-full object-cover" />
              ) : (
                <Scissors className="h-7 w-7 text-[#EAB308]" />
              )}
            </div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#EAB308]">
              Tu opinión cuenta
            </p>
            <h1 className="mt-1 text-2xl font-black text-white">{config.headline}</h1>
            <p className="mt-1.5 text-xs text-zinc-400">{config.subheadline}</p>

            {/* 5 Interactive Gold Stars */}
            <div className="mt-5 flex items-center justify-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => {
                const active = star <= (hoverRating || rating);
                return (
                  <button
                    key={star}
                    type="button"
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => handleSelectStar(star)}
                    className="rounded-xl p-1.5 transition-transform hover:scale-110 active:scale-95 cursor-pointer"
                    aria-label={`${star} estrellas`}
                  >
                    <Star
                      className={`h-10 w-10 transition-colors ${
                        active ? 'fill-[#EAB308] text-[#EAB308]' : 'text-zinc-600'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
            {rating > 0 && (
              <p className="mt-2 text-xs font-bold text-[#EAB308]">
                {rating === 5
                  ? '¡Excelente! 5 estrellas'
                  : rating === 4
                    ? '¡Muy bueno! 4 estrellas'
                    : `Calificación seleccionada: ${rating} ${rating === 1 ? 'estrella' : 'estrellas'}`}
              </p>
            )}
          </div>

          {/* Body: High Rating -> Google Maps Boost */}
          {rating > 0 && isHighRating && (
            <div className="space-y-4 p-6">
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-center">
                <p className="flex items-center justify-center gap-1.5 text-sm font-extrabold text-emerald-300">
                  <Sparkles className="h-4 w-4" /> ¡Muchas gracias por tus {rating} estrellas!
                </p>
                <p className="mt-1 text-xs text-emerald-200/80">
                  Compártelo en Google Maps para ayudar a más personas a encontrar {tenant.name}.
                </p>
              </div>

              {tagsList.length > 0 && (
                <div>
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    Toca lo que más te gustó (opcional · arma tu texto):
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {tagsList.map((tag) => {
                      const on = selectedTags.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => toggleTag(tag)}
                          className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                            on
                              ? 'border-[#EAB308] bg-[#EAB308]/20 text-[#EAB308]'
                              : 'border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-500'
                          }`}
                        >
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    Texto listo para pegar en Google
                  </span>
                  <button
                    type="button"
                    onClick={handleCopySuggested}
                    className="inline-flex items-center gap-1 rounded-lg bg-zinc-800 px-2.5 py-1 text-[11px] font-bold text-zinc-200 hover:bg-zinc-700"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'Copiado' : 'Copiar'}
                  </button>
                </div>
                <p className="mt-1.5 text-xs text-zinc-300">{suggestedText}</p>
              </div>

              {config.googleReviewUrl ? (
                <button
                  type="button"
                  onClick={handleOpenGoogle}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#EAB308] py-4 text-base font-black text-black shadow-lg transition-transform active:scale-[0.98] cursor-pointer"
                >
                  <ExternalLink className="h-5 w-5" />
                  {countdown !== null && countdown > 0
                    ? `Abriendo Google Maps en ${countdown}s...`
                    : 'Publicar Reseña en Google Maps'}
                </button>
              ) : (
                <p className="rounded-xl bg-zinc-900 p-3 text-center text-xs text-zinc-400">
                  ¡Gracias por tu calificación! (El dueño aún no configuró su enlace de Google Maps).
                </p>
              )}
            </div>
          )}

          {/* Body: Low Rating -> Private Recovery Form + Optional Google Link */}
          {rating > 0 && !isHighRating && (
            <div className="p-6">
              {privateSent ? (
                <div className="space-y-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-center">
                  <MessageSquareHeart className="mx-auto h-8 w-8 text-emerald-400" />
                  <h2 className="text-base font-extrabold text-white">¡Gracias por avisarnos!</h2>
                  <p className="text-xs text-zinc-300">
                    Tu mensaje llegó directo al dueño de {tenant.name} para solucionarlo cuanto antes.
                  </p>
                  {config.googleReviewUrl && (
                    <button
                      type="button"
                      onClick={handleOpenGoogle}
                      className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-400 underline hover:text-zinc-200"
                    >
                      También puedes dejar tu opinión en Google Maps
                    </button>
                  )}
                </div>
              ) : (
                <form onSubmit={handleSendPrivateFeedback} className="space-y-3.5">
                  <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200">
                    Lamentamos que tu experiencia no haya sido 5 estrellas. Cuéntanos qué pasó para escribirte y corregirlo hoy mismo.
                  </div>
                  <input
                    type="text"
                    required
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Tu nombre"
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-3 text-sm text-white outline-none focus:border-[#EAB308]"
                  />
                  <input
                    type="tel"
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    placeholder="Tu celular / WhatsApp (para contactarte)"
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-3 text-sm text-white outline-none focus:border-[#EAB308]"
                  />
                  <textarea
                    rows={3}
                    required
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="¿En qué podemos mejorar?"
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-3 text-sm text-white outline-none focus:border-[#EAB308]"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#EAB308] py-3.5 text-sm font-black text-black hover:bg-yellow-400 disabled:opacity-50"
                  >
                    <Send className="h-4 w-4" />
                    {busy ? 'Enviando...' : 'Enviar al Dueño'}
                  </button>
                  {config.googleReviewUrl && (
                    <div className="pt-1 text-center">
                      <button
                        type="button"
                        onClick={handleOpenGoogle}
                        className="text-[11px] text-zinc-500 underline hover:text-zinc-300"
                      >
                        Ir directo a Google Maps
                      </button>
                    </div>
                  )}
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
