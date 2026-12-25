'use client';

import React, { useState } from 'react';
import {
  ShieldCheck,
  Building2,
  Plus,
  Copy,
  Check,
  Power,
  ExternalLink,
  KeyRound,
  LogOut,
  RefreshCw,
  Sliders,
  Image as ImageIcon,
  Upload,
  Globe,
  X,
  Pencil,
  Trash2,
  LogIn,
  Camera,
} from 'lucide-react';
import InstallAppButton from '@/components/InstallAppButton';
import {
  BASIC_MODULES,
  DEFAULT_MODULES,
  MODULE_ITEMS,
  type TenantModules,
} from '@/lib/modules';

interface TenantRow {
  id: string;
  slug: string;
  name: string;
  city: string;
  plan: string;
  is_active: boolean;
  modules: TenantModules;
  tagline: string;
  logo_url: string;
  og_image_url: string;
  whatsapp_phone: string;
  seo_title: string;
  seo_description: string;
  created_at: string;
  owner_name: string | null;
  owner_email: string | null;
}

interface PlatformSeo {
  siteName: string;
  seoTitle: string;
  seoDescription: string;
  logoUrl: string;
  ogImageUrl: string;
}

export default function SuperAdminPage() {
  const [adminKey, setAdminKey] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [tenants, setTenants] = useState<TenantRow[]>([]);

  // Main system (FadeOS) branding & SEO
  const [platform, setPlatform] = useState<PlatformSeo>({
    siteName: 'FadeOS',
    seoTitle: 'FadeOS — Sistema Profesional para Barberías',
    seoDescription:
      'Gestiona tu barbería con reservas online animadas, catálogo de cortes con fotos, tienda online, equipo, facturación PDF y Agente IA.',
    logoUrl: '',
    ogImageUrl: '',
  });
  const [showPlatformSeo, setShowPlatformSeo] = useState(false);
  const [savingPlatform, setSavingPlatform] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);

  // Create new tenant form
  const [shopName, setShopName] = useState('');
  const [city, setCity] = useState('Lima, Perú');
  const [plan, setPlan] = useState<'BASICO' | 'PRO' | 'ENTERPRISE'>('PRO');
  const [ownerName, setOwnerName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newModules, setNewModules] = useState<TenantModules>({ ...DEFAULT_MODULES });
  const [creating, setCreating] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [createdBanner, setCreatedBanner] = useState<{
    shopName: string;
    email: string;
    password: string;
    publicUrl: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  // Edit tenant profile & SEO modal
  const [editingTenant, setEditingTenant] = useState<TenantRow | null>(null);
  const [editForm, setEditForm] = useState({
    tagline: '',
    logoUrl: '',
    ogImageUrl: '',
    whatsappPhone: '',
    seoTitle: '',
    seoDescription: '',
  });
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingTenant, setDeletingTenant] = useState<TenantRow | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const [enteringId, setEnteringId] = useState<string | null>(null);

  async function loadAll(keyToUse: string) {
    setLoading(true);
    setError('');
    try {
      const [tRes, pRes] = await Promise.all([
        fetch('/api/superadmin/tenants', { headers: { 'x-superadmin-key': keyToUse } }),
        fetch('/api/superadmin/platform', { headers: { 'x-superadmin-key': keyToUse } }),
      ]);
      const tData = await tRes.json();
      if (!tRes.ok) {
        setError(tData.error || 'No autorizado.');
        setUnlocked(false);
        return;
      }
      setTenants(tData.tenants || []);
      if (pRes.ok) {
        const pData = await pRes.json();
        if (pData.platform) setPlatform(pData.platform);
      }
      setUnlocked(true);
    } catch {
      setError('Error de conexión con el servidor.');
    } finally {
      setLoading(false);
    }
  }

  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    if (!adminKey.trim()) return;
    await loadAll(adminKey.trim());
  }

  async function uploadImage(file: File, fieldKey: string, onDone: (url: string) => void) {
    setUploadingField(fieldKey);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'x-superadmin-key': adminKey.trim() },
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'No se pudo subir la imagen.');
        return;
      }
      onDone(data.url);
    } catch {
      setError('Error de red al subir la imagen.');
    } finally {
      setUploadingField(null);
    }
  }

  async function handleSavePlatform(e: React.FormEvent) {
    e.preventDefault();
    setSavingPlatform(true);
    setError('');
    setNotice('');
    try {
      const res = await fetch('/api/superadmin/platform', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-superadmin-key': adminKey.trim(),
        },
        body: JSON.stringify(platform),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'No se pudo guardar la configuración.');
        return;
      }
      if (data.platform) setPlatform(data.platform);
      setNotice('✅ Foto de perfil, descripción e imagen del link de tu sistema actualizadas.');
    } catch {
      setError('Error de conexión al guardar.');
    } finally {
      setSavingPlatform(false);
    }
  }

  function openEditModal(t: TenantRow) {
    setEditingTenant(t);
    setEditForm({
      tagline: t.tagline || 'Estilo, precisión y ritual de barbería',
      logoUrl: t.logo_url || '',
      ogImageUrl: t.og_image_url || '',
      whatsappPhone: t.whatsapp_phone || '',
      seoTitle: t.seo_title || `${t.name} — Reservas, Catálogo y Tienda`,
      seoDescription:
        t.seo_description ||
        `${t.tagline || 'Estilo, precisión y ritual de barbería'}${t.city ? ` · ${t.city}` : ''}. Reserva tu turno online.`,
    });
  }

  async function handleSaveTenantProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!editingTenant) return;
    setSavingEdit(true);
    setError('');
    setNotice('');
    try {
      const res = await fetch('/api/superadmin/tenants', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-superadmin-key': adminKey.trim(),
        },
        body: JSON.stringify({
          id: editingTenant.id,
          profile: editForm,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'No se pudo guardar el perfil de la barbería.');
        return;
      }
      setEditingTenant(null);
      setNotice(`✅ Foto de perfil y vista previa del link de "${editingTenant.name}" actualizadas.`);
      await loadAll(adminKey.trim());
    } catch {
      setError('Error de conexión al guardar el perfil.');
    } finally {
      setSavingEdit(false);
    }
  }

  function applyPlanPreset(nextPlan: 'BASICO' | 'PRO' | 'ENTERPRISE') {
    setPlan(nextPlan);
    setNewModules(nextPlan === 'BASICO' ? { ...BASIC_MODULES } : { ...DEFAULT_MODULES });
  }

  async function handleCreateTenant(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError('');
    setCreatedBanner(null);
    try {
      const res = await fetch('/api/superadmin/tenants', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-superadmin-key': adminKey.trim(),
        },
        body: JSON.stringify({ shopName, city, plan, ownerName, email, password, modules: newModules }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'No se pudo crear la barbería.');
        return;
      }
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      setCreatedBanner({
        shopName,
        email: data.credentials.email,
        password: data.credentials.password,
        publicUrl: `${origin}${data.credentials.publicPath}`,
      });
      setShopName('');
      setOwnerName('');
      setEmail('');
      setPassword('');
      await loadAll(adminKey.trim());
    } catch {
      setError('Error de conexión al crear la barbería.');
    } finally {
      setCreating(false);
    }
  }

  async function handleQuickLogoUpload(file: File) {
    await uploadImage(file, 'quick-logo', async (url) => {
      const updated = { ...platform, logoUrl: url };
      setPlatform(updated);
      try {
        const res = await fetch('/api/superadmin/platform', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'x-superadmin-key': adminKey.trim(),
          },
          body: JSON.stringify(updated),
        });
        if (res.ok) {
          setNotice('✅ Logo de tu SaaS actualizado en Super-Admin, Login y Panel.');
        }
      } catch {
        setError('Se subió la imagen pero no se pudo guardar.');
      }
    });
  }

  async function handleDirectAccess(t: TenantRow) {
    setEnteringId(t.id);
    setError('');
    try {
      const res = await fetch('/api/superadmin/impersonate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-superadmin-key': adminKey.trim(),
        },
        body: JSON.stringify({ tenantId: t.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'No se pudo entrar al sistema.');
        return;
      }
      window.open(data.redirectUrl || '/', '_blank', 'noopener,noreferrer');
    } catch {
      setError('Error de conexión al abrir el sistema.');
    } finally {
      setEnteringId(null);
    }
  }

  async function handleDeleteTenant() {
    if (!deletingTenant) return;
    setDeletingBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await fetch(`/api/superadmin/tenants?id=${encodeURIComponent(deletingTenant.id)}`, {
        method: 'DELETE',
        headers: { 'x-superadmin-key': adminKey.trim() },
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'No se pudo eliminar el sistema.');
        return;
      }
      const deletedName = deletingTenant.name;
      setDeletingTenant(null);
      setNotice(`🗑️ Sistema "${deletedName}" eliminado permanentemente.`);
      await loadAll(adminKey.trim());
    } catch {
      setError('Error de conexión al eliminar el sistema.');
    } finally {
      setDeletingBusy(false);
    }
  }

  async function toggleTenantStatus(t: TenantRow) {
    setSavingId(t.id);
    try {
      const res = await fetch('/api/superadmin/tenants', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-superadmin-key': adminKey.trim(),
        },
        body: JSON.stringify({ id: t.id, is_active: !t.is_active }),
      });
      if (res.ok) {
        await loadAll(adminKey.trim());
      }
    } catch {
      setError('No se pudo cambiar el estado.');
    } finally {
      setSavingId(null);
    }
  }

  async function toggleTenantModule(t: TenantRow, key: keyof TenantModules) {
    const updated: TenantModules = { ...t.modules, [key]: !t.modules[key] };
    setTenants((prev) => prev.map((row) => (row.id === t.id ? { ...row, modules: updated } : row)));
    setSavingId(t.id);
    try {
      const res = await fetch('/api/superadmin/tenants', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-superadmin-key': adminKey.trim(),
        },
        body: JSON.stringify({ id: t.id, modules: updated }),
      });
      if (!res.ok) {
        await loadAll(adminKey.trim());
      }
    } catch {
      await loadAll(adminKey.trim());
    } finally {
      setSavingId(null);
    }
  }

  function copyCredentials() {
    if (!createdBanner) return;
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const msg = `💈 ¡Bienvenido a ${platform.siteName || 'FadeOS'}!\n\nBarbería: ${createdBanner.shopName}\nPanel Admin: ${origin}\nUsuario: ${createdBanner.email}\nContraseña: ${createdBanner.password}\nTu perfil comercial y reservas: ${createdBanner.publicUrl}`;
    navigator.clipboard.writeText(msg);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  if (!unlocked) {
    return (
      <div className="min-h-screen bg-[#0B0B0D] text-zinc-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl border border-[#27272A] bg-[#18181B] p-8 shadow-2xl">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EAB308] text-zinc-950">
              <ShieldCheck className="h-7 w-7" />
            </div>
            <h1 className="mt-4 text-2xl font-bold text-white">Panel Super-Admin</h1>
            <p className="mt-1 text-sm text-zinc-400">
              Control central de barberías, perfiles, SEO de links y módulos
            </p>
          </div>

          <form onSubmit={handleUnlock} className="mt-7 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                Clave maestra (SUPERADMIN_KEY)
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-zinc-500" />
                <input
                  type="password"
                  value={adminKey}
                  onChange={(e) => setAdminKey(e.target.value)}
                  placeholder="Ingresa tu clave maestra de Vercel"
                  className="w-full rounded-lg border border-[#27272A] bg-[#121215] pl-10 pr-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 focus:border-yellow-500 focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-[#EAB308] hover:bg-[#FACC15] disabled:opacity-60 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition-colors cursor-pointer"
            >
              {loading ? 'Verificando...' : 'Entrar al Panel Maestro'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const originHost = typeof window !== 'undefined' ? window.location.host : 'fadeos.vercel.app';

  return (
    <div className="min-h-screen bg-[#0B0B0D] text-zinc-100 p-5 md:p-10">
      <div className="mx-auto max-w-7xl space-y-7">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#27272A] pb-6">
          <div className="flex items-center gap-3">
            <label
              title="Haz clic para cambiar el logo de tu SaaS"
              className="group relative flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-yellow-500/50 bg-[#EAB308] text-zinc-950"
            >
              {platform.logoUrl ? (
                <img
                  src={platform.logoUrl}
                  alt={platform.siteName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <ShieldCheck className="h-6 w-6" />
              )}
              <span className="absolute inset-0 flex items-center justify-center bg-black/65 opacity-0 transition-opacity group-hover:opacity-100 text-yellow-300">
                <Camera className="h-4 w-4" />
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleQuickLogoUpload(f);
                }}
              />
            </label>
            <div>
              <h1 className="text-xl font-bold text-white">
                Super-Admin · {platform.siteName || 'FadeOS'}
              </h1>
              <p className="text-xs text-zinc-400">
                Controla barberías, módulos, foto de perfil y vista previa de cada link en WhatsApp/SEO.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <InstallAppButton appName={platform.siteName || 'FadeOS'} />
            <button
              type="button"
              onClick={() => setShowPlatformSeo((v) => !v)}
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer transition-colors ${
                showPlatformSeo
                  ? 'border-yellow-500 bg-yellow-500/15 text-yellow-300'
                  : 'border-[#27272A] bg-[#18181B] text-zinc-200 hover:border-yellow-500/50'
              }`}
            >
              <Globe className="h-3.5 w-3.5 text-yellow-400" />
              Foto y SEO de Mi Sistema
            </button>
            <button
              type="button"
              onClick={() => loadAll(adminKey)}
              className="flex items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 text-xs text-zinc-200 hover:bg-zinc-800 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Actualizar
            </button>
            <button
              type="button"
              onClick={() => {
                setUnlocked(false);
                setAdminKey('');
              }}
              className="flex items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 text-xs text-zinc-300 hover:text-red-400 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" /> Salir
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        )}
        {notice && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
            {notice}
          </div>
        )}

        {/* Main Platform Branding & Link Preview SEO */}
        {showPlatformSeo && (
          <form
            onSubmit={handleSavePlatform}
            className="rounded-2xl border border-yellow-500/30 bg-[#18181B] p-6 space-y-5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Globe className="h-5 w-5 text-yellow-400" />
                <div>
                  <h2 className="text-base font-semibold text-white">
                    Identidad y Vista Previa del Link — Mi Sistema Principal ({originHost})
                  </h2>
                  <p className="text-xs text-zinc-400">
                    Define la foto de perfil, título, descripción e imagen que aparece cuando compartes tu link principal por WhatsApp o redes.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPlatformSeo(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              <div className="lg:col-span-7 space-y-4">
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs text-zinc-400">Nombre de tu sistema</label>
                    <input
                      value={platform.siteName}
                      onChange={(e) => setPlatform({ ...platform, siteName: e.target.value })}
                      placeholder="FadeOS"
                      className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-white focus:border-yellow-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-zinc-400">Título del link (SEO / WhatsApp)</label>
                    <input
                      value={platform.seoTitle}
                      onChange={(e) => setPlatform({ ...platform, seoTitle: e.target.value })}
                      placeholder="FadeOS — Sistema Profesional para Barberías"
                      className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-white focus:border-yellow-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs text-zinc-400">Descripción del link (SEO / WhatsApp)</label>
                  <textarea
                    rows={2}
                    value={platform.seoDescription}
                    onChange={(e) => setPlatform({ ...platform, seoDescription: e.target.value })}
                    className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-white focus:border-yellow-500 focus:outline-none"
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs text-zinc-400">Foto de perfil / Favicon (cuadrada)</label>
                    <div className="flex gap-2">
                      <input
                        value={platform.logoUrl}
                        onChange={(e) => setPlatform({ ...platform, logoUrl: e.target.value })}
                        placeholder="https://... o sube archivo"
                        className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-xs text-white focus:border-yellow-500 focus:outline-none"
                      />
                      <label className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-yellow-500/40 bg-yellow-500/10 px-3 py-2 text-xs font-medium text-yellow-300 hover:bg-yellow-500/20 cursor-pointer">
                        <Upload className="h-3.5 w-3.5" />
                        {uploadingField === 'plat-logo' ? '...' : 'Subir'}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) uploadImage(f, 'plat-logo', (url) => setPlatform((p) => ({ ...p, logoUrl: url })));
                          }}
                        />
                      </label>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs text-zinc-400">Imagen del link (WhatsApp / OG 1200×630)</label>
                    <div className="flex gap-2">
                      <input
                        value={platform.ogImageUrl}
                        onChange={(e) => setPlatform({ ...platform, ogImageUrl: e.target.value })}
                        placeholder="https://... o sube archivo"
                        className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-xs text-white focus:border-yellow-500 focus:outline-none"
                      />
                      <label className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-yellow-500/40 bg-yellow-500/10 px-3 py-2 text-xs font-medium text-yellow-300 hover:bg-yellow-500/20 cursor-pointer">
                        <Upload className="h-3.5 w-3.5" />
                        {uploadingField === 'plat-og' ? '...' : 'Subir'}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) uploadImage(f, 'plat-og', (url) => setPlatform((p) => ({ ...p, ogImageUrl: url })));
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={savingPlatform}
                  className="rounded-lg bg-[#EAB308] hover:bg-[#FACC15] disabled:opacity-60 px-5 py-2.5 text-xs font-semibold text-zinc-950 cursor-pointer"
                >
                  {savingPlatform ? 'Guardando...' : 'Guardar Identidad y SEO de Mi Sistema'}
                </button>
              </div>

              {/* Live WhatsApp Link Preview */}
              <div className="lg:col-span-5">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Vista previa al compartir en WhatsApp
                </p>
                <div className="rounded-xl border border-emerald-500/25 bg-[#0e1b16] p-3">
                  <div className="overflow-hidden rounded-lg border border-[#27272A] bg-[#121215]">
                    {platform.ogImageUrl || platform.logoUrl ? (
                      <img
                        src={platform.ogImageUrl || platform.logoUrl}
                        alt="Vista previa"
                        className="h-36 w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-36 w-full items-center justify-center bg-gradient-to-br from-zinc-900 to-zinc-950 text-xs text-yellow-400/80">
                        Tarjeta automática Negro &amp; Oro ({platform.siteName || 'FadeOS'})
                      </div>
                    )}
                    <div className="p-3 space-y-1">
                      <p className="text-[11px] text-zinc-400">{originHost}</p>
                      <p className="text-sm font-semibold text-white line-clamp-1">
                        {platform.seoTitle || 'FadeOS — Sistema Profesional para Barberías'}
                      </p>
                      <p className="text-xs text-zinc-400 line-clamp-2">{platform.seoDescription}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </form>
        )}

        {createdBanner && (
          <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 text-sm">
              <p className="font-semibold text-emerald-300">
                ✅ Barbería &quot;{createdBanner.shopName}&quot; creada con éxito
              </p>
              <p className="text-zinc-200">
                Usuario: <span className="font-mono text-yellow-300">{createdBanner.email}</span> · Contraseña:{' '}
                <span className="font-mono text-yellow-300">{createdBanner.password}</span>
              </p>
              <p className="text-xs text-zinc-400">Perfil comercial y reservas: {createdBanner.publicUrl}</p>
            </div>
            <button
              type="button"
              onClick={copyCredentials}
              className="flex items-center gap-2 rounded-lg bg-[#EAB308] hover:bg-[#FACC15] px-4 py-2 text-xs font-semibold text-zinc-950 cursor-pointer"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copiado para WhatsApp' : 'Copiar accesos para WhatsApp'}
            </button>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Create Tenant Form */}
          <form
            onSubmit={handleCreateTenant}
            className="lg:col-span-4 rounded-2xl border border-[#27272A] bg-[#18181B] p-6 space-y-4 h-fit"
          >
            <div className="flex items-center gap-2">
              <Plus className="h-5 w-5 text-yellow-400" />
              <h2 className="text-base font-semibold text-white">Nueva Barbería + Admin</h2>
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">Nombre de la barbería</label>
              <input
                required
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder="Ej. King Fade Barbería"
                className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-white focus:border-yellow-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Ciudad</label>
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-white focus:border-yellow-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Plan (preselección)</label>
                <select
                  value={plan}
                  onChange={(e) => applyPlanPreset(e.target.value as 'BASICO' | 'PRO' | 'ENTERPRISE')}
                  className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-white focus:border-yellow-500 focus:outline-none"
                >
                  <option value="BASICO">Básico</option>
                  <option value="PRO">PRO</option>
                  <option value="ENTERPRISE">Enterprise</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">Nombre del administrador</label>
              <input
                required
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="Ej. Luis García"
                className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-white focus:border-yellow-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">Correo de acceso</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="dueno@barberia.pe"
                className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-white focus:border-yellow-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">Contraseña asignada</label>
              <input
                required
                type="text"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-white focus:border-yellow-500 focus:outline-none"
              />
            </div>

            <div className="rounded-xl border border-[#27272A] bg-[#121215] p-3.5 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-yellow-400">
                <Sliders className="h-3.5 w-3.5" /> Módulos habilitados para este cliente
              </div>
              <div className="grid grid-cols-2 gap-2">
                {MODULE_ITEMS.map((m) => {
                  const active = newModules[m.key];
                  return (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => setNewModules((prev) => ({ ...prev, [m.key]: !prev[m.key] }))}
                      className={`rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                        active
                          ? 'border-yellow-500/60 bg-yellow-500/15 text-yellow-200 font-medium'
                          : 'border-[#27272A] bg-[#18181B] text-zinc-500'
                      }`}
                    >
                      {active ? '✓ ' : '✕ '}
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={creating}
              className="w-full rounded-lg bg-[#EAB308] hover:bg-[#FACC15] disabled:opacity-60 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition-colors cursor-pointer"
            >
              {creating ? 'Creando sistema...' : 'Crear Barbería y Usuario Admin'}
            </button>
          </form>

          {/* Registered Tenants */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-yellow-400" />
                <h2 className="text-base font-semibold text-white">
                  Barberías Registradas ({tenants.length})
                </h2>
              </div>
              <span className="text-xs text-zinc-400">
                Edita foto/SEO del link o activa y desactiva módulos al instante
              </span>
            </div>

            {tenants.map((t) => (
              <div
                key={t.id}
                className="rounded-2xl border border-[#27272A] bg-[#18181B] p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3.5">
                    {t.logo_url ? (
                      <img
                        src={t.logo_url}
                        alt={t.name}
                        className="h-12 w-12 shrink-0 rounded-full object-cover border-2 border-yellow-500/50"
                      />
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-yellow-500/40 bg-yellow-500/10 text-sm font-bold text-yellow-300">
                        {t.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <h3 className="text-base font-bold text-white">{t.name}</h3>
                        <span className="rounded-md bg-yellow-500/15 px-2 py-0.5 text-[11px] font-semibold text-yellow-400">
                          {t.plan}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            t.is_active
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : 'bg-red-500/15 text-red-400'
                          }`}
                        >
                          {t.is_active ? 'Activa' : 'Suspendida'}
                        </span>
                        {savingId === t.id && (
                          <span className="text-[11px] text-zinc-400">Guardando...</span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-zinc-400">
                        Admin: <span className="text-zinc-200">{t.owner_name || '—'}</span> ({t.owner_email || 'Sin usuario'}) · {t.city}
                      </p>
                      <a
                        href={`/b/${t.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-yellow-400 hover:underline"
                      >
                        Abrir link público: /b/{t.slug} <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      disabled={enteringId === t.id}
                      onClick={() => handleDirectAccess(t)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#EAB308] hover:bg-[#FACC15] disabled:opacity-60 px-3 py-1.5 text-xs font-semibold text-zinc-950 cursor-pointer"
                    >
                      <LogIn className="h-3.5 w-3.5" />
                      {enteringId === t.id ? 'Entrando...' : 'Entrar al Sistema'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(t)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-yellow-500/40 bg-yellow-500/10 px-3 py-1.5 text-xs font-medium text-yellow-300 hover:bg-yellow-500/20 cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Foto y SEO
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleTenantStatus(t)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                        t.is_active
                          ? 'border-amber-500/35 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
                          : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                      }`}
                    >
                      <Power className="h-3.5 w-3.5" />
                      {t.is_active ? 'Suspender' : 'Reactivar'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingTenant(t)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-300 hover:bg-red-500/25 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Eliminar
                    </button>
                  </div>
                </div>

                <div className="border-t border-[#27272A] pt-3">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    Acceso a módulos
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {MODULE_ITEMS.map((m) => {
                      const on = t.modules?.[m.key] !== false;
                      return (
                        <button
                          key={m.key}
                          type="button"
                          onClick={() => toggleTenantModule(t, m.key)}
                          className={`rounded-full border px-3 py-1 text-xs transition-all cursor-pointer ${
                            on
                              ? 'border-yellow-500/60 bg-yellow-500/15 text-yellow-200 font-medium'
                              : 'border-[#27272A] bg-[#121215] text-zinc-500 line-through'
                          }`}
                        >
                          {on ? '● ' : '○ '}
                          {m.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ))}

            {tenants.length === 0 && (
              <div className="rounded-2xl border border-[#27272A] bg-[#18181B] py-12 text-center text-sm text-zinc-500">
                No hay barberías registradas aún.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal: Confirm Permanent Delete */}
      {deletingTenant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-red-500/40 bg-[#18181B] p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/15 text-red-400">
                <Trash2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Eliminar sistema permanentemente</h3>
                <p className="text-xs text-zinc-400">{deletingTenant.name} (/b/{deletingTenant.slug})</p>
              </div>
            </div>
            <p className="text-sm text-zinc-300">
              Se eliminarán la barbería, sus usuarios, reservas, cortes, productos y facturas de Neon. Esta acción no se puede deshacer.
            </p>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDeletingTenant(null)}
                className="rounded-lg border border-[#27272A] bg-[#121215] px-4 py-2 text-xs text-zinc-300 hover:text-white cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={deletingBusy}
                onClick={handleDeleteTenant}
                className="rounded-lg bg-red-600 hover:bg-red-500 disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                {deletingBusy ? 'Eliminando...' : 'Sí, eliminar sistema'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Edit Tenant Profile Photo & SEO Link Preview */}
      {editingTenant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveTenantProfile}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#27272A] bg-[#18181B] p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#27272A] pb-3">
              <div className="flex items-center gap-2">
                <ImageIcon className="h-5 w-5 text-yellow-400" />
                <div>
                  <h3 className="text-base font-bold text-white">
                    Foto de Perfil y SEO del Link — {editingTenant.name}
                  </h3>
                  <p className="text-xs text-zinc-400">/b/{editingTenant.slug}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingTenant(null)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs text-zinc-300">Foto de perfil / Logo de la barbería</label>
                <div className="flex gap-2">
                  <input
                    value={editForm.logoUrl}
                    onChange={(e) => setEditForm({ ...editForm, logoUrl: e.target.value })}
                    placeholder="https://... o sube foto"
                    className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-xs text-white focus:border-yellow-500 focus:outline-none"
                  />
                  <label className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-yellow-500/40 bg-yellow-500/10 px-3 py-2 text-xs font-medium text-yellow-300 hover:bg-yellow-500/20 cursor-pointer">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingField === 't-logo' ? '...' : 'Subir'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) uploadImage(f, 't-logo', (url) => setEditForm((prev) => ({ ...prev, logoUrl: url })));
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs text-zinc-300">Imagen del link (WhatsApp / Portada)</label>
                <div className="flex gap-2">
                  <input
                    value={editForm.ogImageUrl}
                    onChange={(e) => setEditForm({ ...editForm, ogImageUrl: e.target.value })}
                    placeholder="https://... o sube foto"
                    className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-xs text-white focus:border-yellow-500 focus:outline-none"
                  />
                  <label className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-yellow-500/40 bg-yellow-500/10 px-3 py-2 text-xs font-medium text-yellow-300 hover:bg-yellow-500/20 cursor-pointer">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingField === 't-og' ? '...' : 'Subir'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) uploadImage(f, 't-og', (url) => setEditForm((prev) => ({ ...prev, ogImageUrl: url })));
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="mb-1 block text-xs text-zinc-300">Frase en el perfil comercial</label>
                <input
                  value={editForm.tagline}
                  onChange={(e) => setEditForm({ ...editForm, tagline: e.target.value })}
                  placeholder="Estilo, precisión y ritual de barbería"
                  className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-white focus:border-yellow-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-300">WhatsApp de reservas (con código país)</label>
                <input
                  value={editForm.whatsappPhone}
                  onChange={(e) => setEditForm({ ...editForm, whatsappPhone: e.target.value })}
                  placeholder="51987654321"
                  className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-white focus:border-yellow-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-300">Título del link (SEO / WhatsApp)</label>
              <input
                value={editForm.seoTitle}
                onChange={(e) => setEditForm({ ...editForm, seoTitle: e.target.value })}
                placeholder={`${editingTenant.name} — Reservas, Catálogo y Tienda`}
                className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-white focus:border-yellow-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-300">Descripción que acompaña el link</label>
              <textarea
                rows={2}
                value={editForm.seoDescription}
                onChange={(e) => setEditForm({ ...editForm, seoDescription: e.target.value })}
                placeholder="Reserva tu corte degradado, perfilado de barba y productos premium online."
                className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-white focus:border-yellow-500 focus:outline-none"
              />
            </div>

            {/* Live WhatsApp Preview */}
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Vista previa al enviar /b/{editingTenant.slug} por WhatsApp
              </p>
              <div className="rounded-xl border border-emerald-500/25 bg-[#0e1b16] p-3">
                <div className="overflow-hidden rounded-lg border border-[#27272A] bg-[#121215]">
                  {editForm.ogImageUrl || editForm.logoUrl ? (
                    <img
                      src={editForm.ogImageUrl || editForm.logoUrl}
                      alt="Vista previa link"
                      className="h-36 w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-36 w-full items-center justify-center bg-gradient-to-br from-zinc-900 to-zinc-950 text-xs text-yellow-400/80">
                      Tarjeta automática Negro &amp; Oro ({editingTenant.name})
                    </div>
                  )}
                  <div className="p-3 space-y-1">
                    <p className="text-[11px] text-zinc-400">
                      {originHost}/b/{editingTenant.slug}
                    </p>
                    <p className="text-sm font-semibold text-white line-clamp-1">
                      {editForm.seoTitle || editingTenant.name}
                    </p>
                    <p className="text-xs text-zinc-400 line-clamp-2">{editForm.seoDescription}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingTenant(null)}
                className="rounded-lg border border-[#27272A] bg-[#121215] px-4 py-2 text-xs text-zinc-300 hover:text-white cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="rounded-lg bg-[#EAB308] hover:bg-[#FACC15] disabled:opacity-60 px-5 py-2 text-xs font-semibold text-zinc-950 cursor-pointer"
              >
                {savingEdit ? 'Guardando...' : 'Guardar Cambios'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
