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
} from 'lucide-react';

interface TenantRow {
  id: string;
  slug: string;
  name: string;
  city: string;
  plan: string;
  is_active: boolean;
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
  const [creating, setCreating] = useState(false);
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
        body: JSON.stringify({ shopName, city, plan, ownerName, email, password }),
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
    }
  }

  function copyCredentials() {
    if (!createdBanner) return;
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const msg = `💈 ¡Bienvenido a FadeOS!\n\nBarbería: ${createdBanner.shopName}\nPanel Admin: ${origin}\nUsuario: ${createdBanner.email}\nContraseña: ${createdBanner.password}\nTu página pública de reservas: ${createdBanner.publicUrl}`;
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
              Control central de barberías y cuentas administradoras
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
    <div className="min-h-screen bg-[#0B0B0D] text-zinc-100 p-6 md:p-10">
      <div className="mx-auto max-w-6xl space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#27272A] pb-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EAB308] text-zinc-950">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Super-Admin · Gestión de Barberías</h1>
              <p className="text-xs text-zinc-400">
                Crea cuentas administradoras para tus clientes y controla qué barberías están activas.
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
              <p className="text-xs text-zinc-400">Enlace público: {createdBanner.publicUrl}</p>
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
                <label className="mb-1 block text-xs text-zinc-400">Plan</label>
                <select
                  value={plan}
                  onChange={(e) => setPlan(e.target.value as 'BASICO' | 'PRO' | 'ENTERPRISE')}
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

            <button
              type="submit"
              disabled={creating}
              className="w-full rounded-lg bg-[#EAB308] hover:bg-[#FACC15] disabled:opacity-60 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition-colors cursor-pointer"
            >
              {creating ? 'Creando sistema...' : 'Crear Barbería y Usuario Admin'}
            </button>
          </form>

          <div className="lg:col-span-8 rounded-2xl border border-[#27272A] bg-[#18181B] p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-yellow-400" />
                <h2 className="text-base font-semibold text-white">
                  Barberías Registradas ({tenants.length})
                </h2>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#27272A] text-xs text-zinc-400">
                    <th className="pb-3 pr-4">Barbería</th>
                    <th className="pb-3 pr-4">Administrador</th>
                    <th className="pb-3 pr-4">Plan</th>
                    <th className="pb-3 pr-4">Estado</th>
                    <th className="pb-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#27272A]">
                  {tenants.map((t) => (
                    <tr key={t.id} className="hover:bg-zinc-900/50">
                      <td className="py-3.5 pr-4">
                        <p className="font-medium text-white">{t.name}</p>
                        <a
                          href={`/b/${t.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-yellow-400 hover:underline"
                        >
                          /b/{t.slug} <ExternalLink className="h-3 w-3" />
                        </a>
                      </td>
                      <td className="py-3.5 pr-4">
                        <p className="text-zinc-200">{t.owner_name || '—'}</p>
                        <p className="text-xs text-zinc-400">{t.owner_email || 'Sin usuario'}</p>
                      </td>
                      <td className="py-3.5 pr-4">
                        <span className="rounded-md bg-yellow-500/15 px-2 py-0.5 text-xs font-semibold text-yellow-400">
                          {t.plan}
                        </span>
                      </td>
                      <td className="py-3.5 pr-4">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            t.is_active
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : 'bg-red-500/15 text-red-400'
                          }`}
                        >
                          {t.is_active ? 'Activa' : 'Suspendida'}
                        </span>
                      </td>
                      <td className="py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => toggleTenantStatus(t)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#27272A] bg-[#121215] px-2.5 py-1.5 text-xs text-zinc-200 hover:border-yellow-500/50 cursor-pointer"
                        >
                          <Power className="h-3.5 w-3.5" />
                          {t.is_active ? 'Suspender' : 'Activar'}
                        </button>
                      </td>
                    </tr>
                  ))}
                  {tenants.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-zinc-500">
                        No hay barberías registradas aún.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
