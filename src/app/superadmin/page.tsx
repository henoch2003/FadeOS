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
} from 'lucide-react';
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
  created_at: string;
  owner_name: string | null;
  owner_email: string | null;
}

export default function SuperAdminPage() {
  const [adminKey, setAdminKey] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [tenants, setTenants] = useState<TenantRow[]>([]);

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

  async function loadTenants(keyToUse: string) {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/superadmin/tenants', {
        headers: { 'x-superadmin-key': keyToUse },
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'No autorizado.');
        setUnlocked(false);
        return;
      }
      setTenants(data.tenants || []);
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
    await loadTenants(adminKey.trim());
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
      await loadTenants(adminKey.trim());
    } catch {
      setError('Error de conexión al crear la barbería.');
    } finally {
      setCreating(false);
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
        await loadTenants(adminKey.trim());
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
        await loadTenants(adminKey.trim());
      }
    } catch {
      await loadTenants(adminKey.trim());
    } finally {
      setSavingId(null);
    }
  }

  function copyCredentials() {
    if (!createdBanner) return;
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const msg = `💈 ¡Bienvenido a FadeOS!\n\nBarbería: ${createdBanner.shopName}\nPanel Admin: ${origin}\nUsuario: ${createdBanner.email}\nContraseña: ${createdBanner.password}\nTu perfil comercial y reservas: ${createdBanner.publicUrl}`;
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
              Control central de barberías, accesos y módulos habilitados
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

  return (
    <div className="min-h-screen bg-[#0B0B0D] text-zinc-100 p-5 md:p-10">
      <div className="mx-auto max-w-7xl space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#27272A] pb-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EAB308] text-zinc-950">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Super-Admin · Control de Barberías y Módulos</h1>
              <p className="text-xs text-zinc-400">
                Crea cuentas administradoras y elige exactamente qué módulos tiene activos cada cliente.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => loadTenants(adminKey)}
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

          <div className="lg:col-span-8 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-yellow-400" />
                <h2 className="text-base font-semibold text-white">
                  Barberías Registradas ({tenants.length})
                </h2>
              </div>
              <span className="text-xs text-zinc-400">Haz clic en cualquier módulo para activarlo o desactivarlo al instante</span>
            </div>

            {tenants.map((t) => (
              <div
                key={t.id}
                className="rounded-2xl border border-[#27272A] bg-[#18181B] p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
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
                      Abrir perfil comercial y reservas: /b/{t.slug} <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleTenantStatus(t)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                      t.is_active
                        ? 'border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20'
                        : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                    }`}
                  >
                    <Power className="h-3.5 w-3.5" />
                    {t.is_active ? 'Suspender cuenta' : 'Reactivar cuenta'}
                  </button>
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
    </div>
  );
}
