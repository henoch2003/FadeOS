'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Star,
  ExternalLink,
  Copy,
  Check,
  Printer,
  MessageCircle,
  CheckCircle2,
  AlertCircle,
  Sliders,
  Sparkles,
  QrCode,
} from 'lucide-react';

interface ReviewConfig {
  googleReviewUrl: string;
  minStarsForGoogle: number;
  autoRedirect: boolean;
  directMode: boolean;
  headline: string;
  subheadline: string;
  quickTags: string;
}

interface ReviewRow {
  id: string;
  rating: number;
  clientName: string;
  clientPhone: string;
  comment: string;
  tags: string;
  redirectedGoogle: boolean;
  resolved: boolean;
  createdAt: string;
}

interface ReviewsModuleProps {
  shopName: string;
  slug: string;
  logoUrl?: string;
  city?: string;
  onToast: (msg: string, type?: 'ok' | 'info') => void;
}

export default function ReviewsModule({ shopName, slug, logoUrl = '', city = '', onToast }: ReviewsModuleProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [filter, setFilter] = useState<'all' | 'high' | 'low'>('all');

  const [config, setConfig] = useState<ReviewConfig>({
    googleReviewUrl: '',
    minStarsForGoogle: 4,
    autoRedirect: true,
    directMode: true,
    headline: '¿Cómo estuvo tu corte hoy?',
    subheadline: 'Tu opinión en 10 segundos nos ayuda muchísimo a mejorar.',
    quickTags: 'Excelente fade,Muy buena atención,Local súper limpio,Puntuales y pro',
  });
  const [kpis, setKpis] = useState({ total: 0, avgRating: 0, highCount: 0, googleClicks: 0, pendingPrivate: 0 });
  const [submissions, setSubmissions] = useState<ReviewRow[]>([]);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const publicUrl = `${origin}/b/${slug}/resenas`;

  const loadData = useCallback(async () => {
    try {
      const res = await fetch('/api/reviews/admin', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error || 'No se pudo cargar el módulo de reseñas', 'info');
        return;
      }
      if (data.config) setConfig(data.config);
      if (data.kpis) setKpis(data.kpis);
      if (Array.isArray(data.submissions)) setSubmissions(data.submissions);
    } catch {
      onToast('Error de red cargando reseñas', 'info');
    } finally {
      setLoading(false);
    }
  }, [onToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleSaveConfig(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/reviews/admin', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });
      if (!res.ok) {
        onToast('No se pudo guardar la configuración', 'info');
        return;
      }
      onToast('Configuración de Reseñas Google guardada');
      loadData();
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleResolved(row: ReviewRow) {
    const res = await fetch('/api/reviews/admin', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'toggle_resolved', id: row.id, resolved: !row.resolved }),
    });
    if (res.ok) {
      onToast(!row.resolved ? 'Marcado como resuelto' : 'Reabierto');
      loadData();
    }
  }

  function printQrPoster() {
    const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&margin=10&color=0B0B0D&bgcolor=FFFFFF&data=${encodeURIComponent(publicUrl)}`;
    const initials = (shopName || 'FO')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('');
    const logoHtml = logoUrl
      ? `<img src="${logoUrl}" alt="Logo ${shopName}" class="logo-img" />`
      : `<div class="logo-fallback">${initials || '★'}</div>`;

    const win = window.open('', '_blank', 'width=640,height=900');
    if (!win) return;
    win.document.write(`<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>QR Reseñas Google - ${shopName}</title>
  <style>
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; padding: 24px 16px; font-family: system-ui, -apple-system, sans-serif; background: #0B0B0D; color: #FFFFFF; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; }
    .toolbar { width: 100%; max-width: 460px; display: flex; justify-content: flex-end; gap: 10px; margin-bottom: 14px; }
    .btn { border: 0; border-radius: 10px; padding: 10px 18px; font-weight: 800; font-size: 13px; cursor: pointer; }
    .btn-gold { background: #EAB308; color: #0B0B0D; }
    .btn-ghost { background: #27272A; color: #F4F4F5; }
    .card { width: 460px; background: linear-gradient(160deg, #18181B 0%, #0E0E11 100%); border: 4px solid #EAB308; border-radius: 34px; padding: 34px 28px; text-align: center; box-shadow: 0 24px 60px rgba(0,0,0,0.6); }
    .logo-ring { width: 84px; height: 84px; margin: 0 auto 14px; border-radius: 22px; padding: 3px; background: linear-gradient(135deg, #EAB308, #FEF08A, #CA8A04); }
    .logo-img { width: 100%; height: 100%; border-radius: 19px; object-fit: cover; display: block; background: #0B0B0D; }
    .logo-fallback { width: 100%; height: 100%; border-radius: 19px; background: #0B0B0D; color: #EAB308; display: flex; align-items: center; justify-content: center; font-size: 28px; font-weight: 900; }
    .stars { font-size: 30px; letter-spacing: 6px; color: #EAB308; margin: 4px 0 8px; }
    h1 { margin: 0; font-size: 26px; font-weight: 900; }
    .city { color: #A1A1AA; font-size: 12px; margin-top: 4px; }
    .qr-wrap { display: inline-block; background: #FFFFFF; padding: 14px; border-radius: 24px; border: 3px solid #EAB308; margin: 20px auto; }
    .qr { width: 250px; height: 250px; display: block; }
    p { color: #D4D4D8; font-size: 13px; margin: 8px 0 0; }
    @media print {
      body { background: #FFFFFF; padding: 0; }
      .toolbar { display: none !important; }
      .card { box-shadow: none; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <button class="btn btn-ghost" onclick="window.close()">Cerrar</button>
    <button class="btn btn-gold" onclick="window.print()">Imprimir / Guardar PDF</button>
  </div>
  <div class="card">
    <div class="logo-ring">${logoHtml}</div>
    <div class="stars">★★★★★</div>
    <h1>${shopName}</h1>
    ${city ? `<div class="city">${city}</div>` : ''}
    <p>${config.headline}</p>
    <div class="qr-wrap">
      <img class="qr" src="${qrSrc}" alt="QR Reseñas" />
    </div>
    <h2 style="font-size:18px;color:#EAB308;margin:4px 0 6px;font-weight:900;">Escanea y déjanos tu reseña en Google</h2>
    <p style="font-size:12px;color:#A1A1AA;">Toma solo 10 segundos · ¡Gracias por tu preferencia!</p>
  </div>
  <script>
    (function() {
      var printed = false;
      function doPrint() {
        if (printed) return;
        printed = true;
        setTimeout(function() { window.print(); }, 250);
      }
      var imgs = Array.prototype.slice.call(document.images || []);
      if (imgs.length === 0) { doPrint(); return; }
      var remaining = imgs.length;
      function done() {
        remaining--;
        if (remaining <= 0) doPrint();
      }
      imgs.forEach(function(img) {
        if (img.complete && img.naturalWidth > 0) {
          done();
        } else {
          img.addEventListener('load', done, { once: true });
          img.addEventListener('error', done, { once: true });
        }
      });
      setTimeout(doPrint, 6000);
    })();
  </script>
</body>
</html>`);
    win.document.close();
  }

  function buildWaRecovery(r: ReviewRow) {
    const digits = r.clientPhone.replace(/\D/g, '');
    const phone = digits.length === 9 ? `51${digits}` : digits;
    const msg =
      r.rating >= 4
        ? `¡Hola ${r.clientName}! Muchas gracias por tus ${r.rating} estrellas en ${shopName} 💈. ¡Te esperamos pronto!`
        : `Hola ${r.clientName}, soy el dueño de ${shopName}. Vimos tu comentario y queremos disculparnos y compensarte en tu próxima visita. ¿Cómo podemos ayudarte?`;
    return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
  }

  const filtered = submissions.filter((s) => {
    if (filter === 'high') return s.rating >= config.minStarsForGoogle;
    if (filter === 'low') return s.rating < config.minStarsForGoogle;
    return true;
  });

  if (loading) {
    return <div className="py-20 text-center text-sm text-zinc-400">Cargando módulo de Reseñas Google...</div>;
  }

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-zinc-800 bg-[#18181B] p-5">
          <p className="text-xs font-semibold text-zinc-400">Calificación Promedio</p>
          <p className="mt-2 flex items-center gap-1.5 text-3xl font-black text-[#EAB308]">
            {kpis.avgRating || '—'} <Star className="h-6 w-6 fill-[#EAB308]" />
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-800 bg-[#18181B] p-5">
          <p className="text-xs font-semibold text-zinc-400">Total Recibidas</p>
          <p className="mt-2 text-3xl font-black text-white">{kpis.total}</p>
        </div>
        <div className="rounded-2xl border border-zinc-800 bg-[#18181B] p-5">
          <p className="text-xs font-semibold text-zinc-400">Enviados a Google Maps</p>
          <p className="mt-2 text-3xl font-black text-emerald-400">{kpis.googleClicks}</p>
        </div>
        <div className="rounded-2xl border border-zinc-800 bg-[#18181B] p-5">
          <p className="text-xs font-semibold text-zinc-400">Alertas Privadas (1–3★)</p>
          <p className="mt-2 text-3xl font-black text-amber-400">{kpis.pendingPrivate}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Config Form */}
        <form
          onSubmit={handleSaveConfig}
          className="space-y-4 rounded-2xl border border-zinc-800 bg-[#18181B] p-5 xl:col-span-7"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-base font-extrabold text-white">
              <Sliders className="h-5 w-5 text-[#EAB308]" />
              Configuración de Google Maps & Redirección Automática
            </h3>
            <a
              href={`/b/${slug}/resenas`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-xl border border-[#EAB308]/40 bg-[#EAB308]/10 px-3 py-1.5 text-xs font-bold text-[#EAB308]"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Probar página
            </a>
          </div>

          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <label className="block text-xs font-bold text-zinc-300">
                Enlace directo de Reseñas de Google (Google Maps)
              </label>
              <a
                href="https://productmate.com/google-review-link-generator/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#EAB308]/50 bg-[#EAB308]/15 px-2.5 py-1 text-[11px] font-extrabold text-[#EAB308] hover:bg-[#EAB308]/25 transition-colors"
              >
                <Sparkles className="h-3.5 w-3.5" /> Generar enlace de reseña <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <input
              type="url"
              value={config.googleReviewUrl}
              onChange={(e) => setConfig({ ...config, googleReviewUrl: e.target.value })}
              placeholder="https://search.google.com/local/writereview?placeid=... o https://g.page/r/.../review"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#EAB308]"
            />
            <p className="mt-1.5 text-[11px] text-zinc-400">
              ¿No tienes el link? Toca <strong>Generar enlace de reseña</strong>, busca tu barbería, copia el enlace de Google y pégalo aquí arriba.
            </p>
          </div>

          <div className="rounded-xl border border-[#EAB308]/35 bg-[#EAB308]/10 p-3.5">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={config.directMode}
                onChange={(e) => setConfig({ ...config, directMode: e.target.checked })}
                className="mt-0.5 h-4 w-4 accent-[#EAB308]"
              />
              <div>
                <span className="block text-xs font-extrabold text-[#EAB308]">
                  🚀 Modo Directo a Google Maps (Recomendado)
                </span>
                <span className="block text-[11px] text-zinc-300">
                  Al escanear el QR, tocar el NFC o pulsar &quot;Déjanos tu Reseña&quot;, salta directo al cuadro de reseñas de Google Maps sin pantalla intermedia (y cuenta el clic aquí).
                </span>
              </div>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-300">
                Redirigir a Google desde cuántas estrellas
              </label>
              <select
                value={config.minStarsForGoogle}
                onChange={(e) => setConfig({ ...config, minStarsForGoogle: Number(e.target.value) })}
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm font-semibold text-white"
              >
                <option value={4}>4 y 5 estrellas (Recomendado)</option>
                <option value={5}>Solo 5 estrellas</option>
                <option value={3}>3, 4 y 5 estrellas</option>
              </select>
            </div>

            <div className="flex items-end">
              <label className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-xs font-bold text-zinc-200">
                <input
                  type="checkbox"
                  checked={config.autoRedirect}
                  onChange={(e) => setConfig({ ...config, autoRedirect: e.target.checked })}
                  className="h-4 w-4 accent-[#EAB308]"
                />
                <span>Redirección automática en 3s al elegir 4–5★</span>
              </label>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-zinc-300">Título de la pantalla</label>
            <input
              type="text"
              value={config.headline}
              onChange={(e) => setConfig({ ...config, headline: e.target.value })}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-zinc-300">
              Etiquetas rápidas sugeridas (separadas por coma)
            </label>
            <input
              type="text"
              value={config.quickTags}
              onChange={(e) => setConfig({ ...config, quickTags: e.target.value })}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-[#EAB308] py-3 text-sm font-black text-black hover:bg-yellow-400 disabled:opacity-50"
          >
            {saving ? 'Guardando...' : 'Guardar Configuración de Reseñas'}
          </button>
        </form>

        {/* QR & NFC Stand Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#EAB308]/35 bg-[#18181B] p-6 text-center xl:col-span-5">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[0.2em] text-[#EAB308]">
              <QrCode className="h-4 w-4" /> QR / NFC para Espejo o Caja
            </p>
            <h3 className="mt-1 text-lg font-black text-white">Pide reseñas en 1 toque</h3>
            <p className="mt-1 text-xs text-zinc-400">
              Imprime este cartel QR o graba este mismo link en un sticker NFC en el espejo del barbero.
            </p>

            <div className="mx-auto my-4 inline-block rounded-2xl bg-white p-3">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=8&color=0B0B0D&bgcolor=FFFFFF&data=${encodeURIComponent(publicUrl)}`}
                alt="QR Reseñas"
                className="h-44 w-44"
              />
            </div>

            <p className="truncate rounded-xl bg-zinc-950 px-3 py-2 font-mono text-[11px] text-zinc-400">
              {publicUrl}
            </p>
          </div>

          <div className="mt-4 flex gap-2.5">
            <button
              type="button"
              onClick={printQrPoster}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#EAB308] py-3 text-xs font-black text-black hover:bg-yellow-400"
            >
              <Printer className="h-4 w-4" /> Imprimir Cartel QR
            </button>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(publicUrl);
                setCopied(true);
                onToast('Enlace de reseñas copiado (listo para NFC Tools o WhatsApp)');
                setTimeout(() => setCopied(false), 1800);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-xs font-bold text-white hover:bg-zinc-800"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
              Copiar Link
            </button>
          </div>
        </div>
      </div>

      {/* Feedback Inbox */}
      <div className="rounded-2xl border border-zinc-800 bg-[#18181B] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 text-base font-extrabold text-white">
            <Sparkles className="h-5 w-5 text-[#EAB308]" />
            Historial de Calificaciones y Feedback Privado
          </h3>
          <div className="flex gap-2">
            {(
              [
                { id: 'all', label: `Todas (${submissions.length})` },
                { id: 'high', label: `4–5 ★ (${kpis.highCount})` },
                { id: 'low', label: `1–3 ★ (${submissions.length - kpis.highCount})` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                  filter === f.id ? 'bg-[#EAB308] text-black' : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 space-y-3">
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-xs text-zinc-500">
              Aún no hay calificaciones registradas. Comparte tu link o imprime el cartel QR arriba.
            </p>
          ) : (
            filtered.map((row) => (
              <div
                key={row.id}
                className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950 p-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-0.5 text-sm font-black text-[#EAB308]">
                      {'★'.repeat(row.rating)}
                      <span className="text-zinc-700">{'★'.repeat(5 - row.rating)}</span>
                    </span>
                    <span className="text-sm font-bold text-white">{row.clientName}</span>
                    {row.clientPhone && <span className="text-xs text-zinc-400">· {row.clientPhone}</span>}
                    {row.redirectedGoogle && (
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                        Enviado a Google
                      </span>
                    )}
                    {row.rating < 4 && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          row.resolved
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {row.resolved ? <CheckCircle2 className="h-3 w-3" /> : <AlertCircle className="h-3 w-3" />}
                        {row.resolved ? 'Resuelto' : 'Por atender'}
                      </span>
                    )}
                  </div>
                  {row.comment && <p className="text-xs text-zinc-300">{row.comment}</p>}
                  <p className="text-[11px] text-zinc-500">
                    {new Date(row.createdAt).toLocaleDateString('es-PE', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {row.clientPhone && (
                    <a
                      href={buildWaRecovery(row)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                    </a>
                  )}
                  {row.rating < 4 && (
                    <button
                      type="button"
                      onClick={() => handleToggleResolved(row)}
                      className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-bold text-zinc-200 hover:bg-zinc-800"
                    >
                      {row.resolved ? 'Reabrir' : 'Marcar resuelto'}
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
