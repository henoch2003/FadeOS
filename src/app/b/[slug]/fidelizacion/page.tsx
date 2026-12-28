'use client';
import { PANEL_PALETTES, type PanelPaletteId } from '@/lib/theme';
import { normalizeRewardTiers, getAvailableRewards, getNextReward, type LoyaltyRewardTier } from '@/lib/loyaltyRewards';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Scissors,
  Sparkles,
  Gift,
  QrCode,
  ShieldCheck,
  Wifi,
  Check,
  Clock,
  ArrowLeft,
  Lock,
  History,
  UserCheck,
  X,
  LogOut,
} from 'lucide-react';

interface LoyaltyTenant {
  slug: string;
  name: string;
  city: string;
  logoUrl: string;
  panelPalette?: PanelPaletteId;
}

interface LoyaltyConfig {
  rewardTitle: string;
  stampsRequired: number;
  rewards?: LoyaltyRewardTier[];
  welcomeStamps: number;
  cooldownHours: number;
  cardStyle: string;
  brandColor: string;
  accentColor: string;
}

interface LoyaltyMember {
  id: string;
  qrToken: string;
  name: string;
  phone: string;
  birthday: string;
  stampsCurrent: number;
  stampsLifetime: number;
  visitsCount: number;
  redemptionsCount: number;
  claimedMilestones?: number[];
  lastVisitAt: string;
  createdAt: string;
}

interface LoyaltyHistoryItem {
  id: string;
  eventType: string;
  stampsDelta: number;
  stampNumber?: number;
  bookingId?: string;
  invoiceNumber?: string;
  source: string;
  staffName?: string;
  barberName?: string;
  nfcCardLabel?: string;
  serviceName?: string;
  servicePrice?: number;
  createdAt: string;
}

interface NfcCardInfo {
  valid: boolean;
  label: string;
  requirePin: boolean;
  requireServiceLink?: boolean;
  stampsAmount: number;
}

export default function PublicLoyaltyPage({ params }: { params: { slug: string } }) {
  const slug = params.slug;
  const storageKey = `fadeos_loyalty_card_${slug}`;
  const cookieKey = `fadeos_loy_${slug.replace(/[^a-z0-9]/gi, '_')}`;

  const saveToken = useCallback((token: string) => {
    if (typeof window === 'undefined') return;
    try { window.localStorage.setItem(storageKey, token); } catch {}
    document.cookie = `${cookieKey}=${encodeURIComponent(token)}; path=/; max-age=31536000; SameSite=Lax`;
  }, [storageKey, cookieKey]);

  const clearToken = useCallback(() => {
    if (typeof window === 'undefined') return;
    try { window.localStorage.removeItem(storageKey); } catch {}
    document.cookie = `${cookieKey}=; path=/; max-age=0; SameSite=Lax`;
  }, [storageKey, cookieKey]);

  const readSavedToken = useCallback(() => {
    if (typeof window === 'undefined') return '';
    try {
      const ls = window.localStorage.getItem(storageKey);
      if (ls) return ls;
    } catch {}
    const m = document.cookie.match(new RegExp(`(?:^|; )${cookieKey}=([^;]*)`));
    return m ? decodeURIComponent(m[1]) : '';
  }, [storageKey, cookieKey]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tenant, setTenant] = useState<LoyaltyTenant | null>(null);
  const [config, setConfig] = useState<LoyaltyConfig | null>(null);
  const [member, setMember] = useState<LoyaltyMember | null>(null);
  const [history, setHistory] = useState<LoyaltyHistoryItem[]>([]);

  // Registration / Quick Recovery form
  const [authMode, setAuthMode] = useState<'new' | 'recover'>('new');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [birthday, setBirthday] = useState('');
  const [consent, setConsent] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // NFC Sealer flow
  const [nfcToken, setNfcToken] = useState('');
  const [nfcCard, setNfcCard] = useState<NfcCardInfo | null>(null);
  const [nfcModalOpen, setNfcModalOpen] = useState(false);
  const [pin, setPin] = useState('');
  const [nfcBusy, setNfcBusy] = useState(false);
  const [nfcError, setNfcError] = useState('');
  const [celebrationMsg, setCelebrationMsg] = useState('');
  const [showHistory, setShowHistory] = useState(false);

  const loadData = useCallback(
    async (cardOverride?: string, nfcOverride?: string) => {
      try {
        const savedCard = cardOverride !== undefined ? cardOverride : readSavedToken();
        const paramsQs = new URLSearchParams();
        if (savedCard) paramsQs.set('card', savedCard);
        if (nfcOverride) paramsQs.set('nfc', nfcOverride);

        const res = await fetch(
          `/api/loyalty/public/${encodeURIComponent(slug)}${paramsQs.toString() ? `?${paramsQs.toString()}` : ''}`,
          { cache: 'no-store' }
        );
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'No se pudo cargar la tarjeta de fidelización.');
          return;
        }
        setTenant(data.tenant);
        setConfig(data.config);
        setMember(data.member || null);
        setHistory(Array.isArray(data.history) ? data.history : []);

        if (savedCard && !data.member) {
          clearToken();
        }
        if (data.nfcCard) {
          setNfcCard(data.nfcCard);
          if (data.nfcCard.valid && data.member) {
            setNfcModalOpen(true);
          } else if (!data.nfcCard.valid) {
            setNfcError('Esta tarjeta NFC ya no está activa.');
          }
        }
      } catch {
        setError('Error de conexión cargando tu tarjeta.');
      } finally {
        setLoading(false);
      }
    },
    [slug, readSavedToken, clearToken]
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const qs = new URLSearchParams(window.location.search);
    const urlCard = qs.get('card')?.trim() || '';
    const urlNfc = qs.get('nfc')?.trim() || '';
    if (urlCard) {
      saveToken(urlCard);
    }
    if (urlNfc) {
      setNfcToken(urlNfc);
    }
    loadData(urlCard || undefined, urlNfc || undefined);
  }, [loadData, saveToken]);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      const res = await fetch(`/api/loyalty/public/${encodeURIComponent(slug)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'register',
          name: name.trim(),
          phone: phone.trim(),
          birthday: birthday.trim(),
          consent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || 'No se pudo crear tu tarjeta.');
        return;
      }
      if (data.qrToken) {
        saveToken(data.qrToken);
      }
      if (!data.recovered && data.welcomeStamps > 0) {
        setCelebrationMsg(`¡Bienvenido! Recibiste ${data.welcomeStamps} sellos de regalo.`);
        setTimeout(() => setCelebrationMsg(''), 5000);
      }
      await loadData(data.qrToken, nfcToken || undefined);
    } catch {
      setFormError('Error de red al registrar tu tarjeta.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRecover(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      const res = await fetch(`/api/loyalty/public/${encodeURIComponent(slug)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'recover', phone: phone.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || 'No encontramos tu tarjeta.');
        return;
      }
      if (data.qrToken) saveToken(data.qrToken);
      await loadData(data.qrToken, nfcToken || undefined);
    } catch {
      setFormError('Error de red buscando tu tarjeta.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmNfc(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!member || !nfcToken) return;
    setNfcBusy(true);
    setNfcError('');
    try {
      const res = await fetch(`/api/loyalty/public/${encodeURIComponent(slug)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'nfc_tap',
          nfcToken,
          cardToken: member.qrToken,
          pin: pin.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNfcError(data.error || 'No se pudo aplicar el sello NFC.');
        return;
      }
      setNfcModalOpen(false);
      setPin('');
      setNfcToken('');
      setNfcCard(null);
      if (typeof window !== 'undefined') {
        const cleanUrl = `${window.location.pathname}`;
        window.history.replaceState({}, '', cleanUrl);
      }
      const barberSuffix = data.barberName ? ` · Atendió: ${data.barberName}` : '';
      const srvSuffix = data.linkedServiceName ? ` (${data.linkedServiceName})` : '';
      setCelebrationMsg(
        data.rewardReady
          ? `¡+${data.added} sello aplicado${barberSuffix}${srvSuffix}! 🎉 ¡Ya tienes tu premio listo!`
          : `¡+${data.added} sello${data.added > 1 ? 's' : ''} aplicado${barberSuffix}${srvSuffix}!`
      );
      setTimeout(() => setCelebrationMsg(''), 6000);
      await loadData(member.qrToken, '');
    } catch {
      setNfcError('Error de red validando la tarjeta NFC.');
    } finally {
      setNfcBusy(false);
    }
  }

  const autoSealedRef = React.useRef(false);
  useEffect(() => {
    if (
      nfcModalOpen &&
      nfcCard?.valid &&
      !nfcCard.requirePin &&
      member &&
      nfcToken &&
      !nfcBusy &&
      !autoSealedRef.current
    ) {
      autoSealedRef.current = true;
      void handleConfirmNfc();
    }
  }, [nfcModalOpen, nfcCard, member, nfcToken, nfcBusy]);

  function handleLogoutCard() {
    clearToken();
    setMember(null);
    setHistory([]);
    setName('');
    setPhone('');
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF6EE] p-6">
        <div className="flex flex-col items-center gap-3 text-[#0F3D2E]">
          <Scissors className="h-8 w-8 animate-pulse text-[#D9AA4F]" />
          <p className="text-sm font-semibold">Cargando tu tarjeta de sellos...</p>
        </div>
      </div>
    );
  }

  if (error || !tenant || !config) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF6EE] p-6">
        <div className="max-w-sm rounded-3xl border border-[#0F3D2E]/15 bg-white p-6 text-center shadow-lg">
          <Scissors className="mx-auto mb-3 h-9 w-9 text-[#D9AA4F]" />
          <h1 className="text-lg font-extrabold text-[#0F3D2E]">Tarjeta no disponible</h1>
          <p className="mt-2 text-sm text-[#0F3D2E]/70">{error || 'Local no encontrado.'}</p>
          <a
            href={`/b/${slug}`}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#0F3D2E] px-5 py-2.5 text-sm font-bold text-[#FAF6EE]"
          >
            <ArrowLeft className="h-4 w-4" /> Volver al perfil
          </a>
        </div>
      </div>
    );
  }

  const pal = PANEL_PALETTES[tenant.panelPalette || 'oro-grafito'] || PANEL_PALETTES['oro-grafito'];
  const isDarkCorp = pal.mode === 'dark';
  const accent = pal.accent;
  const brand = isDarkCorp ? pal.sidebar : pal.accent;
  const pageBg = pal.bg;
  const cardSurface = pal.card;
  const textPrimary = isDarkCorp ? '#F4F4F5' : '#0F172A';
  const textMuted = isDarkCorp ? '#A1A1AA' : '#475569';
  const accentText = isDarkCorp ? '#09090B' : '#FFFFFF';
  const inputBg = isDarkCorp ? pal.bg : pal.sidebar;

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const memberQrUrl = member ? `${origin}/b/${slug}/fidelizacion?card=${member.qrToken}` : '';
  const qrImgSrc = memberQrUrl
    ? `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=8&color=0F3D2E&bgcolor=FFFFFF&data=${encodeURIComponent(memberQrUrl)}`
    : '';

  const remaining = member ? Math.max(0, config.stampsRequired - member.stampsCurrent) : config.stampsRequired;
  const rewardReady = member ? member.stampsCurrent >= config.stampsRequired : false;

  return (
    <div
      className="min-h-screen w-full max-w-full overflow-x-clip px-4 py-6 pb-16 transition-colors"
      style={{ backgroundColor: pageBg, color: textPrimary }}
    >
      <style>{`
        @keyframes stampPop {
          0% { transform: scale(0.5) rotate(-14deg); opacity: 0; }
          70% { transform: scale(1.12) rotate(4deg); opacity: 1; }
          100% { transform: scale(1) rotate(0deg); opacity: 1; }
        }
        .stamp-pop { animation: stampPop 0.42s cubic-bezier(.22,1,.36,1) both; }
      `}</style>

      <div className="mx-auto max-w-md space-y-5">
        {/* Top bar */}
        <div className="flex items-center justify-between">
          <a
            href={`/b/${slug}`}
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-opacity hover:opacity-80"
            style={{
              backgroundColor: isDarkCorp ? '#27272A' : 'rgba(15,61,46,0.08)',
              color: textPrimary,
            }}
          >
            <ArrowLeft className="h-3.5 w-3.5" /> {tenant.name}
          </a>
          {member && (
            <button
              onClick={handleLogoutCard}
              className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold opacity-70 hover:opacity-100"
              title="Cambiar de cliente"
            >
              <LogOut className="h-3.5 w-3.5" /> Cambiar
            </button>
          )}
        </div>

        {/* Celebration Toast */}
        {celebrationMsg && (
          <div
            className="stamp-pop flex items-center gap-3 rounded-2xl p-4 text-sm font-bold shadow-lg"
            style={{ backgroundColor: brand, color: '#FAF6EE', border: `2px solid ${accent}` }}
          >
            <Sparkles className="h-5 w-5 shrink-0" style={{ color: accent }} />
            <span>{celebrationMsg}</span>
          </div>
        )}

        {/* NFC detected before registration */}
        {nfcToken && nfcCard?.valid && !member && (
          <div
            className="flex items-center gap-3 rounded-2xl p-4 text-xs font-bold shadow-sm"
            style={{ backgroundColor: `${accent}22`, border: `1.5px solid ${accent}` }}
          >
            <Wifi className="h-5 w-5 shrink-0" style={{ color: brand }} />
            <span>
              Tarjeta NFC detectada ({nfcCard.label}). Regístrate abajo en 10 segundos y aplicaremos tu sello al instante.
            </span>
          </div>
        )}

        {nfcError && !nfcModalOpen && (
          <div className="rounded-2xl border border-red-400/40 bg-red-500/10 p-3.5 text-xs font-semibold text-red-600">
            {nfcError}
          </div>
        )}

        {/* VIEW 1: REGISTRATION */}
        {!member ? (
          <div
            className="overflow-hidden rounded-3xl shadow-xl"
            style={{
              backgroundColor: cardSurface,
              border: `1.5px solid ${isDarkCorp ? '#27272A' : 'rgba(15,61,46,0.12)'}`,
            }}
          >
            <div className="p-6 text-center" style={{ backgroundColor: brand, color: "#FFFFFF", borderBottom: `2px solid ${accent}` }}>
              <div
                className="mx-auto mb-3 flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl shadow-md"
                style={{ backgroundColor: 'rgba(255,255,255,0.12)', border: `2px solid ${accent}` }}
              >
                {tenant.logoUrl ? (
                  <img src={tenant.logoUrl} alt={tenant.name} className="h-full w-full object-cover" />
                ) : (
                  <Scissors className="h-8 w-8" style={{ color: accent }} />
                )}
              </div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: accent }}>
                Club de Fidelización VIP
              </p>
              <h1 className="mt-1 text-2xl font-black tracking-tight">{tenant.name}</h1>
              <div
                className="mt-4 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-extrabold"
                style={{ backgroundColor: accent, color: '#0F241B' }}
              >
                <Gift className="h-4 w-4" />
                {config.stampsRequired} sellos = {config.rewardTitle}
              </div>
              {config.welcomeStamps > 0 && (
                <p className="mt-2.5 text-xs font-medium text-[#FAF6EE]/85">
                  🎁 ¡Recibes <strong>{config.welcomeStamps} sellos de regalo</strong> al crear tu tarjeta hoy!
                </p>
              )}
            </div>

            <div className="px-6 pt-5">
              <div className="grid grid-cols-2 gap-1.5 rounded-2xl p-1" style={{ backgroundColor: inputBg }}>
                <button
                  type="button"
                  onClick={() => { setAuthMode('new'); setFormError(''); }}
                  className="rounded-xl py-2.5 text-xs font-extrabold transition-all cursor-pointer"
                  style={{
                    backgroundColor: authMode === 'new' ? accent : 'transparent',
                    color: authMode === 'new' ? accentText : textMuted,
                  }}
                >
                  Soy nuevo
                </button>
                <button
                  type="button"
                  onClick={() => { setAuthMode('recover'); setFormError(''); }}
                  className="rounded-xl py-2.5 text-xs font-extrabold transition-all cursor-pointer"
                  style={{
                    backgroundColor: authMode === 'recover' ? accent : 'transparent',
                    color: authMode === 'recover' ? accentText : textMuted,
                  }}
                >
                  Ya tengo tarjeta
                </button>
              </div>
            </div>

            {authMode === 'recover' ? (
              <form onSubmit={handleRecover} className="space-y-4 p-6 pt-4">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: textMuted }}>
                    Ingresa tu número de celular
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="987 654 321"
                    className="w-full rounded-2xl border px-4 py-3.5 text-base font-bold outline-none"
                    style={{
                      backgroundColor: inputBg,
                      borderColor: isDarkCorp ? '#3F3F46' : 'rgba(15,61,46,0.2)',
                      color: textPrimary,
                    }}
                  />
                  <p className="mt-1.5 text-[11px]" style={{ color: textMuted }}>
                    Abrirá tus sellos acumulados y tu QR al instante sin registrarte de nuevo.
                  </p>
                </div>
                {formError && (
                  <p className="rounded-xl bg-red-500/10 p-3 text-xs font-bold text-red-600">{formError}</p>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-base font-extrabold shadow-lg transition-transform active:scale-[0.98] disabled:opacity-60"
                  style={{ backgroundColor: accent, color: accentText }}
                >
                  <QrCode className="h-5 w-5" style={{ color: accent }} />
                  {submitting ? 'Buscando...' : 'Abrir Mi Tarjeta'}
                </button>
              </form>
            ) : (
            <form onSubmit={handleRegister} className="space-y-4 p-6 pt-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: textMuted }}>
                  Tu nombre
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. Carlos Mendoza"
                  className="w-full rounded-2xl border px-4 py-3.5 text-sm font-semibold outline-none transition-all focus:ring-2"
                  style={{
                    backgroundColor: inputBg,
                    borderColor: isDarkCorp ? '#3F3F46' : 'rgba(15,61,46,0.2)',
                    color: textPrimary,
                  }}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: textMuted }}>
                  Número de celular (Perú)
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="987 654 321"
                  className="w-full rounded-2xl border px-4 py-3.5 text-sm font-semibold outline-none transition-all focus:ring-2"
                  style={{
                    backgroundColor: inputBg,
                    borderColor: isDarkCorp ? '#3F3F46' : 'rgba(15,61,46,0.2)',
                    color: textPrimary,
                  }}
                />
                <p className="mt-1 text-[11px]" style={{ color: textMuted }}>
                  Si ya tienes tarjeta, ingresa tu mismo celular para recuperarla.
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: textMuted }}>
                  Cumpleaños (opcional · regalo especial)
                </label>
                <input
                  type="date"
                  value={birthday}
                  onChange={(e) => setBirthday(e.target.value)}
                  className="w-full rounded-2xl border px-4 py-3.5 text-sm font-semibold outline-none"
                  style={{
                    backgroundColor: inputBg,
                    borderColor: isDarkCorp ? '#3F3F46' : 'rgba(15,61,46,0.2)',
                    color: textPrimary,
                  }}
                />
              </div>

              <label className="flex cursor-pointer items-start gap-3 rounded-2xl p-3 text-xs" style={{ backgroundColor: inputBg }}>
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded accent-[#0F3D2E]"
                />
                <span style={{ color: textMuted }}>
                  Acepto el uso de mis datos para acumular sellos digitales y recibir avisos de premios de {tenant.name}.
                </span>
              </label>

              {formError && (
                <p className="rounded-xl bg-red-500/10 p-3 text-xs font-bold text-red-600">{formError}</p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-base font-extrabold shadow-lg transition-transform active:scale-[0.98] disabled:opacity-60"
                style={{ backgroundColor: accent, color: accentText }}
              >
                <Sparkles className="h-5 w-5" style={{ color: accent }} />
                {submitting ? 'Creando tarjeta...' : 'Crear Mi Tarjeta'}
              </button>
            </form>
            )}
          </div>
        ) : (
          /* VIEW 2: MY STAMP CARD */
          <>
            <div
              className="overflow-hidden rounded-3xl shadow-2xl"
              style={{
                backgroundColor: brand,
                color: '#FAF6EE',
                border: `2px solid ${accent}`,
              }}
            >
              {/* Card Header */}
              <div className="flex items-center justify-between p-5 pb-3">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl"
                    style={{ backgroundColor: 'rgba(255,255,255,0.12)', border: `1.5px solid ${accent}` }}
                  >
                    {tenant.logoUrl ? (
                      <img src={tenant.logoUrl} alt={tenant.name} className="h-full w-full object-cover" />
                    ) : (
                      <Scissors className="h-6 w-6" style={{ color: accent }} />
                    )}
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-widest" style={{ color: accent }}>
                      {tenant.name}
                    </p>
                    <h1 className="text-xl font-black leading-tight">¡Hola, {member.name.split(' ')[0]}!</h1>
                  </div>
                </div>
                <div className="text-right">
                  <span
                    className="inline-block rounded-full px-3 py-1 text-xs font-black"
                    style={{ backgroundColor: accent, color: '#0F241B' }}
                  >
                    {member.stampsCurrent} / {config.stampsRequired}
                  </span>
                </div>
              </div>

              {/* Status Banner & Multi-Tier Rewards */}
              {(() => {
                const tiers = normalizeRewardTiers(config.rewards, config.stampsRequired, config.rewardTitle);
                const claimed = member.claimedMilestones || [];
                const readyList = getAvailableRewards(tiers, member.stampsCurrent, claimed);
                const nextTier = getNextReward(tiers, member.stampsCurrent, claimed);
                const hasAnyReady = readyList.length > 0;
                const nextRem = nextTier ? Math.max(0, nextTier.stamps - member.stampsCurrent) : 0;
                const milestoneMap: Record<number, LoyaltyRewardTier> = {};
                for (let i = 0; i < tiers.length; i++) milestoneMap[tiers[i].stamps] = tiers[i];
                const gridCols = config.stampsRequired > 10 ? 'grid-cols-6' : 'grid-cols-5';

                return (
                  <>
                    <div className="px-5 pb-4">
                      <div
                        className="rounded-2xl px-4 py-3 text-center text-sm font-extrabold"
                        style={{
                          backgroundColor: hasAnyReady ? accent : 'rgba(255,255,255,0.1)',
                          color: hasAnyReady ? '#0F241B' : '#FAF6EE',
                        }}
                      >
                        {hasAnyReady ? (
                          <span className="flex items-center justify-center gap-2">
                            <Gift className="h-5 w-5 shrink-0" />
                            <span>¡PREMIO LISTO! {readyList[0].title} (Sello {readyList[0].stamps}) — Muestra tu QR en caja</span>
                          </span>
                        ) : nextTier ? (
                          <span>
                            Te faltan <strong style={{ color: accent }}>{nextRem}</strong>{' '}
                            {nextRem === 1 ? 'sello' : 'sellos'} para: <strong>{nextTier.title}</strong>
                          </span>
                        ) : (
                          <span>¡Tarjeta completada! Muestra tu QR en caja</span>
                        )}
                      </div>
                    </div>

                    {/* Animated Stamp Grid */}
                    <div className="bg-black/15 p-5">
                      <div className={`grid ${gridCols} gap-2.5`}>
                        {Array.from({ length: config.stampsRequired }).map((_, idx) => {
                          const slotNum = idx + 1;
                          const filled = idx < member.stampsCurrent;
                          const tierAtSlot = milestoneMap[slotNum];
                          const isMilestone = Boolean(tierAtSlot);
                          const isClaimed = isMilestone && claimed.indexOf(slotNum) !== -1;
                          return (
                            <div
                              key={idx}
                              title={tierAtSlot ? `Sello ${slotNum}: ${tierAtSlot.title}` : `Sello ${slotNum}`}
                              style={{
                                animationDelay: filled ? `${idx * 45}ms` : undefined,
                                backgroundColor: filled ? accent : isMilestone ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.08)',
                                borderColor: filled ? '#FFF8E7' : isMilestone ? accent : 'rgba(255,255,255,0.22)',
                                color: filled ? '#0F241B' : 'rgba(255,255,255,0.55)',
                              }}
                              className={`relative flex aspect-square flex-col items-center justify-center rounded-2xl border-2 transition-all ${
                                filled ? 'stamp-pop shadow-lg' : 'border-dashed'
                              }`}
                            >
                              {filled ? (
                                isMilestone ? (
                                  <Gift className="h-5 w-5 stroke-[2.5]" />
                                ) : (
                                  <Check className="h-5 w-5 stroke-[3]" />
                                )
                              ) : isMilestone ? (
                                <Gift className="h-5 w-5" style={{ color: accent }} />
                              ) : (
                                <span className="text-xs font-extrabold">{slotNum}</span>
                              )}
                              {isMilestone && (
                                <span
                                  className="absolute -bottom-1.5 rounded-full px-1.5 text-[9px] font-black leading-tight"
                                  style={{
                                    backgroundColor: isClaimed ? '#10B981' : '#0F241B',
                                    color: isClaimed ? '#FFFFFF' : accent,
                                  }}
                                >
                                  {isClaimed ? '✓' : slotNum}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Multi-tier reward scale */}
                      {tiers.length > 1 && (
                        <div className="mt-5 space-y-1.5 rounded-2xl bg-black/20 p-3">
                          <p className="text-[10px] font-black uppercase tracking-wider text-[#FAF6EE]/70">
                            Premios de tu tarjeta
                          </p>
                          {tiers.map((tier) => {
                            const isClaimed = claimed.indexOf(tier.stamps) !== -1;
                            const isReady = !isClaimed && member.stampsCurrent >= tier.stamps;
                            const left = Math.max(0, tier.stamps - member.stampsCurrent);
                            return (
                              <div key={tier.stamps} className="flex items-center justify-between gap-2 text-xs">
                                <span className="flex items-center gap-1.5 font-bold text-[#FAF6EE]">
                                  <Gift className="h-3.5 w-3.5 shrink-0" style={{ color: accent }} />
                                  <span>Sello {tier.stamps}: {tier.title}</span>
                                </span>
                                <span
                                  className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black"
                                  style={
                                    isClaimed
                                      ? { backgroundColor: 'rgba(16,185,129,0.25)', color: '#6EE7B7' }
                                      : isReady
                                        ? { backgroundColor: accent, color: '#0F241B' }
                                        : { backgroundColor: 'rgba(255,255,255,0.1)', color: 'rgba(250,246,238,0.75)' }
                                  }
                                >
                                  {isClaimed ? 'Canjeado ✓' : isReady ? '¡Listo!' : `Faltan ${left}`}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      <div className="mt-4 flex items-center justify-between text-[11px] text-[#FAF6EE]/75">
                        <span>Visitas totales: {member.visitsCount}</span>
                        <span>Premios canjeados: {member.redemptionsCount}</span>
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>

            {/* Personal QR Card (No PII, only random token) */}
            <div
              className="rounded-3xl p-6 text-center shadow-lg"
              style={{
                backgroundColor: cardSurface,
                border: `1.5px solid ${isDarkCorp ? '#27272A' : 'rgba(15,61,46,0.12)'}`,
              }}
            >
              <div className="mb-3 flex items-center justify-center gap-2">
                <QrCode className="h-5 w-5" style={{ color: brand }} />
                <h2 className="text-base font-extrabold">Tu Código QR Personal</h2>
              </div>
              <p className="mb-4 text-xs" style={{ color: textMuted }}>
                Muéstralo en caja para sumar sellos o acerca tu celular a la <strong>tarjeta NFC</strong> del barbero.
              </p>
              <div className="mx-auto inline-block rounded-3xl border-4 border-[#FAF6EE] bg-white p-3 shadow-inner">
                {qrImgSrc && (
                  <img
                    src={qrImgSrc}
                    alt="QR personal de fidelización"
                    className="h-48 w-48 rounded-xl"
                  />
                )}
              </div>
              <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] font-semibold" style={{ color: textMuted }}>
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <span>Tu sesión queda guardada automáticamente en este celular</span>
              </div>
              {memberQrUrl && (
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`Mi tarjeta de sellos VIP de ${tenant.name}: ${memberQrUrl}`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold transition-opacity hover:opacity-85"
                  style={{ backgroundColor: `${accent}25`, color: isDarkCorp ? accent : brand }}
                >
                  Guardar acceso directo en mi WhatsApp
                </a>
              )}
            </div>

            {/* History Accordion */}
            <div
              className="rounded-3xl p-4 shadow-sm"
              style={{
                backgroundColor: cardSurface,
                border: `1px solid ${isDarkCorp ? '#27272A' : 'rgba(15,61,46,0.1)'}`,
              }}
            >
              <button
                onClick={() => setShowHistory((v) => !v)}
                className="flex w-full items-center justify-between text-sm font-extrabold"
              >
                <span className="flex items-center gap-2">
                  <History className="h-4 w-4" style={{ color: accent }} />
                  Historial de sellos y premios ({history.length})
                </span>
                <span className="text-xs opacity-60">{showHistory ? 'Ocultar' : 'Ver'}</span>
              </button>
              {showHistory && (
                <div className="mt-3 space-y-2 border-t pt-3" style={{ borderColor: isDarkCorp ? '#27272A' : '#EEE7D8' }}>
                  {history.length === 0 ? (
                    <p className="text-xs opacity-60">Aún no hay movimientos registrados.</p>
                  ) : (
                    history.map((ev) => (
                      <div key={ev.id} className="flex items-center justify-between text-xs">
                        <div>
                          <p className="font-bold">
                            {ev.eventType === 'redeem'
                              ? '🎁 Premio canjeado'
                              : ev.eventType === 'welcome'
                                ? '✨ Sellos de bienvenida'
                                : ev.eventType === 'stamp_2'
                                  ? '⚡ Sello doble'
                                  : '✂️ Sello sumado'}
                          </p>
                          {(ev.barberName || ev.staffName) && ev.eventType !== 'welcome' && (
                            <p className="text-[11px] font-semibold opacity-85">
                              Atendió: {ev.barberName || ev.staffName}
                              {ev.serviceName ? ` · ${ev.serviceName}` : ''}
                              {ev.invoiceNumber ? ` · Factura ${ev.invoiceNumber}` : ''}
                            </p>
                          )}
                          <p className="text-[11px] opacity-60">
                            {new Date(ev.createdAt).toLocaleString('es-PE', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}{' '}
                            · {ev.source.toUpperCase()}
                          </p>
                        </div>
                        <span
                          className={`font-black ${ev.stampsDelta > 0 ? 'text-emerald-600' : 'text-amber-600'}`}
                        >
                          {ev.stampsDelta > 0 ? `+${ev.stampsDelta}` : ev.stampsDelta}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* SECURE NFC SEALER MODAL */}
      {nfcModalOpen && nfcCard && nfcCard.valid && member && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm overflow-hidden rounded-3xl bg-[#FAF6EE] text-[#0F3D2E] shadow-2xl">
            <div className="flex items-center justify-between p-5" style={{ backgroundColor: accent, color: accentText }}>
              <div className="flex items-center gap-2.5">
                <Wifi className="h-5 w-5" style={{ color: accent }} />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: accent }}>
                    Sellador Físico NFC
                  </p>
                  <h3 className="text-base font-extrabold">{nfcCard.label}</h3>
                </div>
              </div>
              <button
                onClick={() => {
                  setNfcModalOpen(false);
                  setNfcError('');
                }}
                className="rounded-full bg-white/10 p-1.5 hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmNfc} className="space-y-4 p-6 text-center">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#0F3D2E]/10 px-4 py-1.5 text-xs font-extrabold text-[#0F3D2E]">
                <UserCheck className="h-4 w-4" />
                {member.name} · +{nfcCard.stampsAmount} sello{nfcCard.stampsAmount > 1 ? 's' : ''}
              </div>

              {nfcCard.requirePin ? (
                <div>
                  <p className="mb-2 flex items-center justify-center gap-1.5 text-xs font-bold text-[#4A6359]">
                    <Lock className="h-3.5 w-3.5 text-[#D9AA4F]" />
                    El barbero o cajero ingresa su PIN para sellar:
                  </p>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    autoFocus
                    required
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="••••"
                    className="w-full rounded-2xl border-2 border-[#0F3D2E]/25 bg-white py-3.5 text-center text-2xl font-black tracking-[0.5em] text-[#0F3D2E] outline-none focus:border-[#0F3D2E]"
                  />
                </div>
              ) : (
                <p className="text-xs font-medium text-[#4A6359]">
                  {nfcCard.requireServiceLink
                    ? 'Sin PIN: validaremos automáticamente tu corte Completado o factura Pagada de hoy y lo vincularemos a tu historial.'
                    : `Confirma para sumar tu sello NFC ahora. Protegido por límite de ${config.cooldownHours}h por cliente.`}
                </p>
              )}

              {nfcError && (
                <div className="flex items-center justify-center gap-2 rounded-xl bg-red-500/10 p-3 text-xs font-bold text-red-600">
                  <Clock className="h-4 w-4 shrink-0" />
                  <span>{nfcError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={nfcBusy || (nfcCard.requirePin && pin.length < 4)}
                className="w-full rounded-2xl py-4 text-base font-black text-[#FAF6EE] shadow-lg transition-transform active:scale-[0.98] disabled:opacity-50"
                style={{ backgroundColor: brand }}
              >
                {nfcBusy ? 'Validando sello...' : `Aplicar +${nfcCard.stampsAmount} Sello NFC`}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
