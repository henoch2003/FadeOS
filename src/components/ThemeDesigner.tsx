'use client';

import React, { useEffect, useState } from 'react';
import {
  Palette,
  Upload,
  Sparkles,
  Check,
  ExternalLink,
  Calendar,
  Scissors,
  ShoppingBag,
  Trash2,
  Sliders,
  QrCode,
  Copy,
  X,
} from 'lucide-react';
import {
  DEFAULT_THEME,
  THEME_PRESETS,
  PANEL_PALETTES,
  hexToRgba,
  getBusinessCopy,
  type TenantTheme,
  type ThemePresetId,
  type PanelPaletteId,
  type BusinessType,
} from '@/lib/theme';

const SAMPLE_BG_PHOTOS = [
  {
    label: 'Barbería Clásica',
    url: 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=1000&q=80',
  },
  {
    label: 'Herramientas & Navajas',
    url: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=1000&q=80',
  },
  {
    label: 'Sillón Vintage',
    url: 'https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=1000&q=80',
  },
];

function MiniTemplatePhone({ id }: { id: ThemePresetId }) {
  const t = THEME_PRESETS[id].theme;
  const isPro = id === 'barber-pro';
  const isKing = id === 'barber-king';
  const isMono = id === 'mono-blanco';
  const isNoir = id === 'noir-plata';
  const isLightMini = isPro || isMono;
  const accent = t.accentColor;

  return (
    <div
      data-keep-colors="true"
      className="relative mx-auto flex h-56 w-full flex-col items-center justify-between overflow-hidden rounded-2xl px-3 py-3 text-center"
      style={{
        backgroundColor: t.bgColor,
        border: isLightMini ? '1px solid rgba(15, 23, 42, 0.16)' : isNoir ? '1.5px solid rgba(255,255,255,0.4)' : `1.5px solid ${accent}`,
        boxShadow: isKing
          ? `inset 0 0 18px ${hexToRgba(accent, 0.3)}`
          : isNoir
            ? 'inset 0 0 22px rgba(255,255,255,0.08)'
            : undefined,
      }}
    >
      {/* Signature corner / side barber stripes */}
      {id === 'oro-negro' && (
        <div
          className="pointer-events-none absolute left-0 top-0 h-24 w-2.5 opacity-85"
          style={{ background: `repeating-linear-gradient(-45deg, ${accent} 0 5px, #09090b 5px 10px)` }}
        />
      )}
      {isPro && (
        <div
          className="pointer-events-none absolute -left-8 top-2 h-3.5 w-24 -rotate-45"
          style={{
            background:
              'repeating-linear-gradient(90deg, #DC2626 0 8px, #FFFFFF 8px 14px, #1E3A8A 14px 22px, #FFFFFF 22px 28px)',
          }}
        />
      )}
      {isKing && (
        <div
          className="pointer-events-none absolute right-0 top-0 h-24 w-2 opacity-85"
          style={{
            background:
              'repeating-linear-gradient(-45deg, #DC2626 0 5px, #FFFFFF 5px 9px, #0EA5E9 9px 14px, #FFFFFF 14px 18px)',
          }}
        />
      )}
      {isNoir && (
        <>
          <div
            className="pointer-events-none absolute -left-8 top-2 h-3.5 w-24 -rotate-45 opacity-90"
            style={{
              background: 'repeating-linear-gradient(90deg, #E4E4E7 0 7px, #09090B 7px 14px)',
            }}
          />
          <div
            className="pointer-events-none absolute -right-8 bottom-3 h-3 w-24 -rotate-45 opacity-80"
            style={{
              background: 'repeating-linear-gradient(90deg, #E4E4E7 0 6px, #09090B 6px 12px)',
            }}
          />
        </>
      )}

      {/* Top mini avatar + title */}
      <div className="relative z-10 flex flex-col items-center pt-1">
        <div
          className="flex h-10 w-10 items-center justify-center rounded-full"
          style={{
            border: isNoir ? '1.5px solid #FFFFFF' : `1.5px solid ${accent}`,
            backgroundColor: isLightMini ? '#FFFFFF' : '#0B0B0D',
            color: isNoir ? '#FFFFFF' : accent,
            boxShadow: isNoir ? '0 0 10px rgba(255,255,255,0.3)' : undefined,
          }}
        >
          <Scissors className="h-4 w-4" />
        </div>
        <p
          className={`mt-1.5 text-[11px] font-extrabold leading-tight ${id === 'oro-negro' || isNoir ? 'font-serif tracking-wider' : ''}`}
          style={{ color: id === 'oro-negro' ? accent : isLightMini ? '#09090B' : '#FFFFFF' }}
        >
          {id === 'oro-negro' ? 'Royal Cut' : isPro ? 'Barber Pro' : isKing ? 'Barber King' : isMono ? 'Minimalista' : 'Noir Plata'}
        </p>
        {isMono && <div className="my-0.5 h-[1.5px] w-10 bg-zinc-900" />}
        <p
          className="text-[7px] font-bold uppercase tracking-[0.18em] opacity-75"
          style={{ color: isLightMini ? '#334155' : isNoir ? '#D4D4D8' : accent }}
        >
          ESTILO · CALIDAD
        </p>
        <div className="mt-1.5 flex gap-1">
          {[1, 2, 3].map((dot) => (
            <span
              key={dot}
              className="h-3 w-3 rounded-full"
              style={
                isLightMini
                  ? { backgroundColor: accent }
                  : isNoir
                    ? { border: '1px solid #FFFFFF', backgroundColor: '#09090B', boxShadow: '0 0 6px rgba(255,255,255,0.28)' }
                    : { border: `1px solid ${accent}`, backgroundColor: hexToRgba(accent, 0.12) }
              }
            />
          ))}
        </div>
      </div>

      {/* Mini pill buttons */}
      <div className="relative z-10 w-full space-y-1.5">
        {['Reservar Cita', 'Servicios', 'Tienda'].map((label) => (
          <div
            key={label}
            className="flex h-5 w-full items-center justify-center rounded-full text-[8px] font-semibold"
            style={{
              border: isPro ? '1px solid rgba(15,23,42,0.12)' : `1px solid ${hexToRgba(accent, 0.78)}`,
              backgroundColor: isPro ? 'rgba(255,255,255,0.92)' : hexToRgba(t.bgColor, 0.75),
              color: isLightMini ? '#09090B' : '#FFFFFF',
              boxShadow: isKing ? `0 0 8px -2px ${hexToRgba(accent, 0.6)}` : undefined,
            }}
          >
            {label}
          </div>
        ))}
      </div>

      {/* Mini footer ribbon */}
      {id === 'oro-negro' && (
        <div
          className="-mx-3 -mb-3 mt-1 w-[calc(100%+1.5rem)] py-1 text-[7px] font-extrabold uppercase tracking-widest"
          style={{ backgroundColor: accent, color: '#140E02' }}
        >
          Royal Cut Barber
        </div>
      )}
      {isPro && (
        <div
          className="-mx-3 -mb-3 mt-1 h-2 w-[calc(100%+1.5rem)]"
          style={{
            background:
              'repeating-linear-gradient(-45deg, #DC2626 0 8px, #FFFFFF 8px 14px, #1E3A8A 14px 22px, #FFFFFF 22px 28px)',
          }}
        />
      )}
      {isKing && (
        <div className="mt-1 flex w-full items-center gap-1.5">
          <span className="h-px flex-1" style={{ backgroundColor: accent }} />
          <span className="text-[7px] font-bold uppercase tracking-widest text-white">BARBER KING</span>
          <span className="h-px flex-1" style={{ backgroundColor: accent }} />
        </div>
      )}
    </div>
  );
}

export default function ThemeDesigner({
  shopName,
  slug,
  onToast,
  onProfileUpdated,
}: {
  shopName: string;
  slug: string;
  onToast: (msg: string) => void;
  onProfileUpdated?: (updated: { name: string; city: string; logoUrl: string; invoiceSeries: string; panelPalette?: PanelPaletteId; businessType?: BusinessType }) => void;
}) {
  const [theme, setTheme] = useState<TenantTheme>(DEFAULT_THEME);
  const [profile, setProfile] = useState({
    name: shopName,
    city: 'Lima, Perú',
    tagline: 'Estilo, precisión y ritual de barbería',
    logoUrl: '',
    bannerUrl: '',
    whatsappPhone: '',
    invoiceSeries: 'B001',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const [showQr, setShowQr] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/theme', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d) return;
        if (d.theme) setTheme(d.theme);
        if (d.profile) {
          setProfile({
            name: d.profile.name || shopName,
            city: d.profile.city || 'Lima, Perú',
            tagline: d.profile.tagline || 'Estilo, precisión y ritual de barbería',
            logoUrl: d.profile.logoUrl || '',
            bannerUrl: d.profile.bannerUrl || '',
            whatsappPhone: d.profile.whatsappPhone || '',
            invoiceSeries: d.profile.invoiceSeries || 'B001',
          });
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  function applyTemplate(id: ThemePresetId, keepBg: boolean) {
    const presetTheme = THEME_PRESETS[id].theme;
    setTheme((prev) => ({
      ...presetTheme,
      panelPalette: prev.panelPalette || 'oro-grafito',
      bgImageUrl: keepBg ? prev.bgImageUrl : '',
      bgBlur: prev.bgBlur,
      bgOverlay: prev.bgOverlay,
    }));
    onToast(
      keepBg
        ? `Diseño "${THEME_PRESETS[id].name}" aplicado conservando tu fondo.`
        : `Plantilla completa "${THEME_PRESETS[id].name}" aplicada.`
    );
  }

  async function handleUpload(file: File, field: 'bg' | 'logo') {
    setUploading(field);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', credentials: 'include', body: fd });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error || 'No se pudo subir la imagen.');
        return;
      }
      if (field === 'bg') setTheme((t) => ({ ...t, bgImageUrl: data.url }));
      if (field === 'logo') setProfile((p) => ({ ...p, logoUrl: data.url }));
      onToast('Imagen cargada. Haz clic en Guardar Diseño.');
    } catch {
      onToast('Error de red al subir la imagen.');
    } finally {
      setUploading(null);
    }
  }

  async function handleSave() {
    setSaving(true);
    try {
      const res = await fetch('/api/theme', {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ theme, profile }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error || 'No se pudo guardar el diseño.');
        return;
      }
      onProfileUpdated?.({
        name: profile.name,
        city: profile.city,
        logoUrl: profile.logoUrl,
        invoiceSeries: profile.invoiceSeries,
        panelPalette: theme.panelPalette, businessType: theme.businessType || 'barberia',
      });
      onToast('✅ Nombre, logo y paleta empresarial guardados.');
    } catch {
      onToast('Error de conexión al guardar.');
    } finally {
      setSaving(false);
    }
  }

  function copyPublicUrl() {
    const url = `${window.location.origin}/b/${slug}`;
    navigator.clipboard.writeText(url);
    onToast('Enlace público copiado.');
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-[#27272A] bg-[#18181B] p-10 text-center text-sm text-zinc-400">
        Cargando plantillas y colores...
      </div>
    );
  }

  const accent = theme.accentColor;
  const isLight = theme.surfaceMode === 'light';
  const isPro = theme.preset === 'barber-pro';
  const isKing = theme.preset === 'barber-king';
  const publicUrl = typeof window !== 'undefined' ? `${window.location.origin}/b/${slug}` : `/b/${slug}`;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: 3 Visual Template Cards + Matte Background & Colors */}
      <div className="lg:col-span-8 space-y-6">
                {/* Curated Corporate Color Palettes: Barbería (3 Claras + 2 Oscuras) & Spa (2 Claras + 2 Oscuras) */}
        <div className="rounded-2xl border border-[#27272A] bg-[#18181B] p-5 space-y-5">
          <div className="flex items-center gap-2">
            <Palette className="h-5 w-5 text-yellow-400" />
            <div>
              <h3 className="text-base font-bold text-white">Galería de Paletas del Sistema</h3>
              <p className="text-xs text-zinc-400">
                Aplica a tu <strong>Panel Admin, Reservas, Cortes y Tienda</strong> (independiente del diseño de tu perfil público).
              </p>
            </div>
          </div>

          {([
            { key: 'barberia', title: 'Estilo Barbería (3 claras · 2 oscuras)' },
            { key: 'spa', title: 'Estilo Spa & Estética (2 claras · 2 oscuras)' },
          ] as const).map((group) => {
            const list = (Object.keys(PANEL_PALETTES) as PanelPaletteId[]).filter(
              (pid) => PANEL_PALETTES[pid].category === group.key
            );
            return (
              <div key={group.key} className="space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  {group.title}
                </p>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  {list.map((pid) => {
                    const pal = PANEL_PALETTES[pid];
                    const active = (theme.panelPalette || 'oro-grafito') === pid;
                    const isLight = pal.mode === 'light';
                    return (
                      <button
                        key={pid}
                        type="button"
                        onClick={() => {
                          setTheme((prev) => ({
                            ...prev,
                            panelPalette: pid,
                          }));
                          onProfileUpdated?.({
                            name: profile.name,
                            city: profile.city,
                            logoUrl: profile.logoUrl,
                            invoiceSeries: profile.invoiceSeries,
                            panelPalette: pid,
                          });
                          onToast(`Paleta "${pal.name}" aplicada. Pulsa Guardar para fijarla.`);
                        }}
                        data-keep-colors="true"
                        className="group relative flex flex-col rounded-xl border p-3 text-left transition-all cursor-pointer"
                        style={{
                          backgroundColor: pal.card,
                          borderColor: active ? pal.accent : pal.border,
                          boxShadow: active ? `0 0 0 1.5px ${pal.accent}` : undefined,
                        }}
                      >
                        <div
                          className="mb-2.5 flex h-14 w-full overflow-hidden rounded-lg border"
                          style={{ backgroundColor: pal.bg, borderColor: pal.border }}
                        >
                          <div
                            className="flex w-1/3 flex-col justify-between p-1.5 border-r"
                            style={{ backgroundColor: pal.sidebar, borderColor: pal.border }}
                          >
                            <span className="h-2.5 w-2.5 rounded" style={{ backgroundColor: pal.accent }} />
                            <div className="space-y-1">
                              <span className="block h-1.5 w-full rounded" style={{ backgroundColor: pal.accentSoft }} />
                              <span
                                className="block h-1.5 w-3/4 rounded"
                                style={{ backgroundColor: isLight ? 'rgba(15,23,42,0.18)' : 'rgba(161,161,170,0.4)' }}
                              />
                            </div>
                          </div>
                          <div className="flex flex-1 flex-col justify-between p-1.5">
                            <div className="flex justify-end">
                              <span className="h-2.5 w-8 rounded" style={{ backgroundColor: pal.accent }} />
                            </div>
                            <div className="grid grid-cols-2 gap-1">
                              <span className="h-4 rounded" style={{ backgroundColor: pal.card, border: `1px solid ${pal.border}` }} />
                              <span className="h-4 rounded" style={{ backgroundColor: pal.card, border: `1px solid ${pal.border}` }} />
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-1">
                          <span
                            className="text-xs font-bold leading-tight"
                            style={{ color: isLight ? '#0F172A' : '#FFFFFF' }}
                          >
                            {pal.name}
                          </span>
                          {active && (
                            <span
                              className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full"
                              style={{ backgroundColor: pal.accent, color: pal.textOnAccent }}
                            >
                              <Check className="h-2.5 w-2.5" />
                            </span>
                          )}
                        </div>
                        <p
                          className="mt-0.5 text-[10px] leading-snug"
                          style={{ color: isLight ? '#475569' : '#A1A1AA' }}
                        >
                          {pal.subtitle}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

<div className="rounded-2xl border border-[#27272A] bg-[#18181B] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Palette className="h-5 w-5 text-yellow-400" />
              <div>
                <h3 className="text-base font-bold text-white">Plantillas de Barbería</h3>
                <p className="text-xs text-zinc-400">
                  Solo cambia el diseño de tu <strong>tarjeta de perfil público (/b/tu-link)</strong> sin alterar la paleta de tu panel.
                </p>
              </div>
            </div>
            <a
              href={`/b/${slug}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-yellow-500/40 bg-yellow-500/10 px-3 py-1.5 text-xs font-medium text-yellow-300 hover:bg-yellow-500/20"
            >
              Abrir perfil <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {(Object.keys(THEME_PRESETS) as ThemePresetId[]).map((id) => {
              const item = THEME_PRESETS[id];
              const selected = theme.preset === id;
              return (
                <div
                  key={id}
                  className={`flex flex-col justify-between rounded-2xl border p-3.5 transition-all ${
                    selected
                      ? 'border-yellow-400 bg-yellow-500/10 ring-1 ring-yellow-400/40'
                      : 'border-[#27272A] bg-[#121215]'
                  }`}
                >
                  <div>
                    <div className="relative">
                      <MiniTemplatePhone id={id} />
                      {selected && (
                        <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-yellow-400 text-zinc-950 shadow">
                          <Check className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </div>
                    <h4 className="mt-3 text-sm font-bold text-white">{item.name}</h4>
                    <p className="mt-1 text-xs text-zinc-400 leading-snug">{item.subtitle}</p>
                    <span className="mt-2 inline-block rounded-full border border-[#27272A] bg-[#18181B] px-2.5 py-0.5 text-[10px] font-medium text-zinc-300">
                      Barbería
                    </span>
                  </div>

                  <div className="mt-3.5 space-y-2">
                    <button
                      type="button"
                      onClick={() => applyTemplate(id, false)}
                      className="w-full rounded-lg bg-[#EAB308] hover:bg-[#FACC15] py-2 text-xs font-bold text-zinc-950 transition-colors cursor-pointer"
                    >
                      Usar completa
                    </button>
                    <button
                      type="button"
                      onClick={() => applyTemplate(id, true)}
                      className="w-full rounded-lg border border-[#27272A] bg-[#18181B] hover:border-yellow-500/50 py-2 text-xs font-medium text-zinc-200 transition-colors cursor-pointer"
                    >
                      Solo diseño
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Matte Blurred Background + Corporate Colors */}
        <div className="rounded-2xl border border-[#27272A] bg-[#18181B] p-5 space-y-5">
          <div className="flex items-center gap-2">
            <Sliders className="h-5 w-5 text-yellow-400" />
            <h3 className="text-base font-bold text-white">Fondo Mate Borroso y Colores Corporativos</h3>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs text-zinc-300">Color Corporativo (Acento y Bordes)</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={theme.accentColor}
                  onChange={(e) => setTheme((t) => ({ ...t, accentColor: e.target.value }))}
                  className="h-10 w-12 cursor-pointer rounded-lg border border-[#27272A] bg-[#121215] p-1"
                />
                <input
                  value={theme.accentColor}
                  onChange={(e) => setTheme((t) => ({ ...t, accentColor: e.target.value }))}
                  className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 font-mono text-xs text-white focus:border-yellow-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs text-zinc-300">Color Base del Fondo Mate</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={theme.bgColor}
                  onChange={(e) => setTheme((t) => ({ ...t, bgColor: e.target.value }))}
                  className="h-10 w-12 cursor-pointer rounded-lg border border-[#27272A] bg-[#121215] p-1"
                />
                <input
                  value={theme.bgColor}
                  onChange={(e) => setTheme((t) => ({ ...t, bgColor: e.target.value }))}
                  className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 font-mono text-xs text-white focus:border-yellow-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <label className="block text-xs text-zinc-300">
              Foto de Fondo Cambiable (se aplica automáticamente con efecto mate borroso)
            </label>
            <div className="flex gap-2">
              <input
                value={theme.bgImageUrl}
                onChange={(e) => setTheme((t) => ({ ...t, bgImageUrl: e.target.value }))}
                placeholder="Pega URL de imagen o sube una foto de tu local"
                className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-xs text-white focus:border-yellow-500 focus:outline-none"
              />
              <label className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-yellow-500/40 bg-yellow-500/10 px-3 py-2 text-xs font-medium text-yellow-300 hover:bg-yellow-500/20 cursor-pointer">
                <Upload className="h-3.5 w-3.5" />
                {uploading === 'bg' ? '...' : 'Subir'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUpload(f, 'bg');
                  }}
                />
              </label>
              {theme.bgImageUrl && (
                <button
                  type="button"
                  onClick={() => setTheme((t) => ({ ...t, bgImageUrl: '' }))}
                  className="shrink-0 rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 text-red-300 hover:bg-red-500/20 cursor-pointer"
                  title="Quitar fondo"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_BG_PHOTOS.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => setTheme((t) => ({ ...t, bgImageUrl: s.url }))}
                  className="rounded-full border border-[#27272A] bg-[#121215] px-3 py-1 text-[11px] text-zinc-300 hover:border-yellow-500/50 hover:text-yellow-300 cursor-pointer"
                >
                  Fondo: {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="text-zinc-300">Nivel Borroso (Blur)</span>
                <span className="font-mono text-yellow-400">{theme.bgBlur}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={32}
                value={theme.bgBlur}
                onChange={(e) => setTheme((t) => ({ ...t, bgBlur: Number(e.target.value) }))}
                className="w-full accent-yellow-500 cursor-pointer"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="text-zinc-300">Acabado Mate (Opacidad)</span>
                <span className="font-mono text-yellow-400">{theme.bgOverlay}%</span>
              </div>
              <input
                type="range"
                min={25}
                max={92}
                value={theme.bgOverlay}
                onChange={(e) => setTheme((t) => ({ ...t, bgOverlay: Number(e.target.value) }))}
                className="w-full accent-yellow-500 cursor-pointer"
              />
            </div>
          </div>

          {/* Rubro del negocio (versión independiente por cliente) */}
          <div className="space-y-3 border-t border-[#27272A] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <label className="block text-xs font-bold text-white">Tipo de negocio (versión independiente)</label>
                <p className="text-[11px] text-zinc-400">
                  Adapta los textos de tu panel y tarjeta pública solo para este negocio sin afectar a otros clientes.
                </p>
              </div>
              <div className="inline-flex flex-wrap gap-1.5">
                {([
                  { id: 'barberia', label: 'Barbería' },
                  { id: 'spa', label: 'Spa & Estética' },
                  { id: 'salon', label: 'Salón de Belleza' },
                ] as const).map((opt) => {
                  const activeBt = (theme.businessType || 'barberia') === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        const prevCopy = getBusinessCopy(theme.businessType || 'barberia');
                        const nextCopy = getBusinessCopy(opt.id);
                        setTheme((t) => ({
                          ...t,
                          businessType: opt.id,
                          cardSubtitle:
                            !t.cardSubtitle || t.cardSubtitle === prevCopy.defaultSubtitle
                              ? nextCopy.defaultSubtitle
                              : t.cardSubtitle,
                        }));
                      }}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                        activeBt
                          ? 'border-yellow-500 bg-yellow-500/20 text-yellow-300'
                          : 'border-[#27272A] bg-[#121215] text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-zinc-300">Subtítulo debajo del nombre (tarjeta pública)</label>
                <input
                  value={theme.cardSubtitle || ''}
                  onChange={(e) => setTheme((t) => ({ ...t, cardSubtitle: e.target.value }))}
                  placeholder={getBusinessCopy(theme).defaultSubtitle}
                  className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-xs uppercase tracking-wider text-white focus:border-yellow-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-300">Descripción corta de la tarjeta pública</label>
                <input
                  value={theme.cardBio || ''}
                  onChange={(e) => setTheme((t) => ({ ...t, cardBio: e.target.value }))}
                  placeholder={getBusinessCopy(theme).defaultBio}
                  className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-xs text-white focus:border-yellow-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Profile Logo + Tagline */}
          <div className="grid gap-4 border-t border-[#27272A] pt-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs text-zinc-300">Logo / Foto de perfil</label>
              <div className="flex gap-1.5">
                <input
                  value={profile.logoUrl}
                  onChange={(e) => setProfile((p) => ({ ...p, logoUrl: e.target.value }))}
                  placeholder="URL o subir"
                  className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-2.5 py-2 text-xs text-white focus:border-yellow-500 focus:outline-none"
                />
                <label className="shrink-0 inline-flex items-center rounded-lg border border-yellow-500/40 bg-yellow-500/10 px-2.5 text-yellow-300 cursor-pointer">
                  <Upload className="h-3.5 w-3.5" />
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUpload(f, 'logo');
                    }}
                  />
                </label>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-300">Frase comercial</label>
              <div className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-300">Nombre de tu barbería / empresa</label>
                  <input
                    value={profile.name}
                    onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Ej. Royal Cut Barber Studio"
                    className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-xs font-semibold text-white focus:border-yellow-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-300">Ciudad / Dirección</label>
                  <input
                    value={profile.city}
                    onChange={(e) => setProfile((p) => ({ ...p, city: e.target.value }))}
                    placeholder="Ej. Miraflores, Lima"
                    className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-xs text-white focus:border-yellow-500 focus:outline-none"
                  />
                </div>
              </div>
              <label className="mb-1 block text-xs text-zinc-300">Eslogan / Descripción corta</label>
              <input
                value={profile.tagline}
                onChange={(e) => setProfile((p) => ({ ...p, tagline: e.target.value }))}
                className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-xs text-white focus:border-yellow-500 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-zinc-300">WhatsApp (ej. 51987654321)</label>
                <input
                  value={profile.whatsappPhone}
                  onChange={(e) => setProfile((p) => ({ ...p, whatsappPhone: e.target.value }))}
                  placeholder="51987654321"
                  className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-xs text-white focus:border-yellow-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-yellow-400">Serie de boletas de esta sede (ej. B001, B002)</label>
                <input
                  value={profile.invoiceSeries}
                  maxLength={6}
                  onChange={(e) => setProfile((p) => ({ ...p, invoiceSeries: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') }))}
                  placeholder="B001"
                  className="w-full rounded-lg border border-yellow-500/40 bg-[#121215] px-3 py-2 font-mono text-xs font-bold uppercase text-yellow-300 focus:border-yellow-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#EAB308] hover:bg-[#FACC15] disabled:opacity-60 px-5 py-3 text-sm font-bold text-zinc-950 transition-colors cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            {saving ? 'Guardando cambios...' : 'Guardar Perfil, Logo, Colores y Fondo'}
          </button>
        </div>
      </div>

      {/* Right: Sticky Live Phone Preview (Matching reference right-side panel) */}
      <div className="lg:col-span-4">
        <div className="sticky top-6 space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Vista Previa en Vivo
          </p>
          <div
            className="relative mx-auto max-w-[340px] overflow-hidden rounded-[34px] border-[6px] border-zinc-800 shadow-2xl"
            style={{ backgroundColor: theme.bgColor }}
          >
            {theme.bgImageUrl && (
              <img
                src={theme.bgImageUrl}
                alt=""
                className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                style={{
                  filter: `blur(${theme.bgBlur}px) saturate(1.04)`,
                  transform: 'scale(1.14)',
                }}
              />
            )}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background: theme.bgImageUrl
                  ? `radial-gradient(90% 42% at 50% 0, ${hexToRgba(accent, 0.2)}, transparent 72%), ${hexToRgba(theme.bgColor, theme.bgOverlay / 100)}`
                  : `radial-gradient(90% 42% at 50% 0, ${hexToRgba(accent, 0.2)}, transparent 70%), ${theme.bgColor}`,
              }}
            />

            {theme.preset === 'oro-negro' && (
              <div
                className="pointer-events-none absolute left-0 top-0 z-10 h-44 w-4 opacity-85"
                style={{ background: `repeating-linear-gradient(-45deg, ${accent} 0 8px, #09090b 8px 16px)` }}
              />
            )}
            {isPro && (
              <div
                className="pointer-events-none absolute -left-12 top-3 z-10 h-6 w-40 -rotate-45"
                style={{
                  background:
                    'repeating-linear-gradient(90deg, #DC2626 0 14px, #FFFFFF 14px 26px, #1E3A8A 26px 40px, #FFFFFF 40px 52px)',
                }}
              />
            )}
            {isKing && (
              <div
                className="pointer-events-none absolute right-0 top-0 z-10 h-44 w-3.5 opacity-85"
                style={{
                  background:
                    'repeating-linear-gradient(-45deg, #DC2626 0 8px, #FFFFFF 8px 14px, #0EA5E9 14px 22px, #FFFFFF 22px 28px)',
                }}
              />
            )}

            <div className="relative z-10 flex flex-col items-center px-5 pt-7 pb-5 text-center">
              {profile.bannerUrl ? (
                <img
                  src={profile.bannerUrl}
                  alt={profile.name || shopName}
                  className="max-h-36 w-full rounded-2xl object-cover"
                  style={{ border: `1.5px solid ${hexToRgba(accent, 0.5)}` }}
                />
              ) : profile.logoUrl ? (
                <img
                  src={profile.logoUrl}
                  alt={profile.name || shopName}
                  className="h-24 w-24 rounded-full object-cover p-1"
                  style={{ border: `2px solid ${accent}` }}
                />
              ) : (
                <div
                  className="flex h-24 w-24 items-center justify-center rounded-full"
                  style={{
                    border: `2px solid ${accent}`,
                    backgroundColor: isLight ? '#FFFFFF' : '#0B0B0D',
                    color: accent,
                  }}
                >
                  <Scissors className="h-9 w-9" />
                </div>
              )}

              <p
                className="mt-2.5 font-serif italic text-xs"
                style={{
                  color: isLight ? '#334155' : accent,
                  textShadow: isKing ? `0 0 12px ${accent}` : undefined,
                }}
              >
                {profile.tagline}
              </p>
              {isPro && <div className="mt-1 h-0.5 w-20 rounded-full bg-red-600" />}

              <h4
                className={`mt-2 text-xl font-extrabold ${theme.preset === 'oro-negro' ? 'font-serif' : ''}`}
                style={{
                  color: theme.preset === 'oro-negro' ? accent : isLight ? '#0F172A' : '#FFFFFF',
                }}
              >
                {profile.name || shopName}
              </h4>
              <p
                className="text-[9px] font-bold uppercase tracking-[0.22em]"
                style={{ color: isLight ? '#475569' : hexToRgba(accent, 0.88) }}
              >
                {theme.cardSubtitle || getBusinessCopy(theme).defaultSubtitle}
              </p>

              <div className="mt-5 w-full space-y-2.5">
                {[
                  { icon: Calendar, title: 'Reservar Cita', sub: getBusinessCopy(theme).bookSubtitle },
                  { icon: Scissors, title: 'Nuestros Servicios', sub: 'Cortes, barba y más' },
                  { icon: ShoppingBag, title: 'Tienda Online', sub: 'Pomadas y accesorios' },
                ].map((btn) => {
                  const Icon = btn.icon;
                  return (
                    <div
                      key={btn.title}
                      className="flex items-center gap-3 rounded-full px-4 py-2.5 text-left"
                      style={{
                        border: isLight ? '1px solid rgba(15, 23, 42, 0.16)' : `1.5px solid ${accent}`,
                        backgroundColor: isLight ? 'rgba(255, 255, 255, 0.94)' : hexToRgba(theme.bgColor, 0.85),
                        color: isLight ? '#0F172A' : '#FFFFFF',
                        backdropFilter: 'blur(14px)',
                        boxShadow: isKing ? `0 0 14px -4px ${hexToRgba(accent, 0.5)}` : undefined,
                      }}
                    >
                      <Icon className="h-4 w-4 shrink-0" style={{ color: accent }} />
                      <div className="min-w-0 flex-1 text-center">
                        <p className="text-xs font-bold leading-tight">{btn.title}</p>
                        <p className="text-[10px] opacity-70">{btn.sub}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Action bar at bottom of phone preview */}
              <div className="mt-5 grid w-full grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={copyPublicUrl}
                  className="flex items-center justify-center gap-1.5 rounded-xl border py-2 text-[11px] font-semibold cursor-pointer"
                  style={{
                    borderColor: hexToRgba(accent, 0.45),
                    color: isLight ? '#0F172A' : '#FFFFFF',
                    backgroundColor: isLight ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.35)',
                  }}
                >
                  <Copy className="h-3.5 w-3.5" /> Copiar link
                </button>
                <button
                  type="button"
                  onClick={() => setShowQr((v) => !v)}
                  className="flex items-center justify-center gap-1.5 rounded-xl border py-2 text-[11px] font-semibold cursor-pointer"
                  style={{
                    borderColor: hexToRgba(accent, 0.45),
                    color: isLight ? '#0F172A' : '#FFFFFF',
                    backgroundColor: isLight ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.35)',
                  }}
                >
                  <QrCode className="h-3.5 w-3.5" /> Mostrar QR
                </button>
              </div>
            </div>

            {theme.preset === 'oro-negro' && (
              <div
                className="relative z-10 w-full py-2 text-center text-[10px] font-extrabold uppercase tracking-widest"
                style={{ backgroundColor: accent, color: '#140E02' }}
              >
                {profile.name || shopName}
              </div>
            )}
            {isPro && (
              <div
                className="relative z-10 h-2.5 w-full"
                style={{
                  background:
                    'repeating-linear-gradient(-45deg, #DC2626 0 14px, #FFFFFF 14px 26px, #1E3A8A 26px 40px, #FFFFFF 40px 52px)',
                }}
              />
            )}
            {isKing && (
              <div className="relative z-10 flex items-center gap-2 px-5 pb-4">
                <span className="h-px flex-1" style={{ backgroundColor: accent }} />
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white">{profile.name || shopName}</span>
                <span className="h-px flex-1" style={{ backgroundColor: accent }} />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* QR Popup Modal */}
      {showQr && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xs rounded-2xl border border-[#27272A] bg-[#18181B] p-6 text-center space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-white">QR de {profile.name || shopName}</h4>
              <button type="button" onClick={() => setShowQr(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <img
              src={`https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(publicUrl)}`}
              alt="QR Barbería"
              className="mx-auto h-52 w-52 rounded-xl bg-white p-2"
            />
            <p className="break-all text-[11px] text-zinc-400">{publicUrl}</p>
          </div>
        </div>
      )}
    </div>
  );
}
