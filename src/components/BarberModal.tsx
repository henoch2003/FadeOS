'use client';

import React, { useEffect, useState } from 'react';
import { Camera, KeyRound, Loader2, Save, Trash2, Upload, User, X } from 'lucide-react';

export interface BarberFormTarget {
  id?: string;
  name: string;
  specialty: string;
  commissionPct: number;
  shift: string;
  checkIn: string;
  imageUrl?: string;
  accountEmail?: string;
}

interface BarberModalProps {
  open: boolean;
  editing: BarberFormTarget | null;
  onClose: () => void;
  onSaved: (barber: {
    id: string;
    name: string;
    initials: string;
    specialty: string;
    rating: number;
    reviews: number;
    bookingsToday: number;
    revenueToday: number;
    commissionPct: number;
    status: 'Disponible' | 'Ocupado';
    checkIn: string;
    shift: string;
    attendance: 'Presente' | 'Descanso' | 'Tarde';
    commissionPaid: boolean;
    avatarBg: string;
    imageUrl?: string;
    accountEmail?: string;
  }, isEdit: boolean) => void;
  onToast: (msg: string, type?: 'ok' | 'info') => void;
}

export default function BarberModal({ open, editing, onClose, onSaved, onToast }: BarberModalProps) {
  const [name, setName] = useState('');
  const [specialty, setSpecialty] = useState('Especialista en degradados y barba');
  const [commissionPct, setCommissionPct] = useState('45');
  const [shift, setShift] = useState('09:00 - 19:00');
  const [checkIn, setCheckIn] = useState('09:00');
  const [imageUrl, setImageUrl] = useState('');
  const [accountEmail, setAccountEmail] = useState('');
  const [accountPassword, setAccountPassword] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setAccountPassword('');
    if (editing) {
      setName(editing.name || '');
      setSpecialty(editing.specialty || 'Barbero profesional');
      setCommissionPct(String(editing.commissionPct ?? 45));
      setShift(editing.shift || '09:00 - 19:00');
      setCheckIn(editing.checkIn || '09:00');
      setImageUrl(editing.imageUrl || '');
      setAccountEmail(editing.accountEmail || '');
    } else {
      setName('');
      setSpecialty('Especialista en degradados y barba');
      setCommissionPct('45');
      setShift('09:00 - 19:00');
      setCheckIn('09:00');
      setImageUrl('');
      setAccountEmail('');
    }
  }, [open, editing]);

  if (!open) return null;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.url) {
        setError(data?.error || 'No se pudo subir la foto.');
        return;
      }
      setImageUrl(data.url);
      onToast('Foto del barbero cargada');
    } catch {
      setError('Error de conexión al subir la foto.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setError('Ingresa el nombre del barbero.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const isEdit = Boolean(editing?.id);
      const payload = {
        id: editing?.id,
        name: cleanName,
        specialty: specialty.trim() || 'Barbero profesional',
        commissionPct: Math.max(0, Math.min(100, Number(commissionPct) || 0)),
        shift: shift.trim() || '09:00 - 19:00',
        checkIn: checkIn.trim() || '09:00',
        imageUrl: imageUrl.trim(),
        accountEmail: accountEmail.trim().toLowerCase(),
        accountPassword: accountPassword,
      };

      const res = await fetch('/api/barbers', {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || 'No se pudo guardar el barbero.');
        return;
      }

      if (isEdit && editing?.id) {
        const parts = cleanName.split(/\s+/).filter(Boolean);
        const initials = data?.initials || (parts.length >= 2 ? `${parts[0][0]}${parts[1][0]}` : cleanName.slice(0, 2)).toUpperCase();
        onSaved(
          {
            id: editing.id,
            name: cleanName,
            initials,
            specialty: payload.specialty,
            rating: 5.0,
            reviews: 0,
            bookingsToday: 0,
            revenueToday: 0,
            commissionPct: payload.commissionPct,
            status: 'Disponible',
            checkIn: payload.checkIn,
            shift: payload.shift,
            attendance: 'Presente',
            commissionPaid: false,
            avatarBg: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
            imageUrl: payload.imageUrl,
            accountEmail: payload.accountEmail || editing.accountEmail || '',
          },
          true
        );
        onToast(`Barbero ${cleanName} actualizado`);
      } else if (data?.barber) {
        onSaved(data.barber, false);
        onToast(`Barbero ${cleanName} agregado al equipo`);
      }
      onClose();
    } catch {
      setError('Error de conexión al guardar.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#27272A] bg-[#18181B] p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-bold text-white">
            {editing?.id ? 'Editar Barbero' : 'Nuevo Barbero'}
          </h3>
          <button type="button" onClick={onClose} className="text-zinc-400 hover:text-white cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Foto del barbero */}
          <div className="flex items-center gap-4 rounded-xl border border-[#27272A] bg-[#121215] p-3.5">
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[#27272A] bg-zinc-900 flex items-center justify-center">
              {imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={imageUrl} alt={name || 'Barbero'} className="h-full w-full object-cover" />
              ) : (
                <User className="h-7 w-7 text-zinc-500" />
              )}
            </div>
            <div className="flex-1 space-y-2">
              <p className="text-xs font-semibold text-zinc-200">Foto del barbero</p>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#18181B] hover:border-[#EAB308]/50 px-3 py-1.5 text-xs font-semibold text-zinc-200 cursor-pointer">
                  {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                  {uploading ? 'Subiendo...' : 'Subir JPG/PNG'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoUpload}
                    disabled={uploading}
                    className="hidden"
                  />
                </label>
                {imageUrl && (
                  <button
                    type="button"
                    onClick={() => setImageUrl('')}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Quitar
                  </button>
                )}
              </div>
              <p className="text-[11px] text-zinc-500 flex items-center gap-1">
                <Camera className="h-3 w-3" /> Se muestra en Equipo y en tu perfil público de reservas.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-zinc-400">Nombre completo *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Carlos Mendoza"
                className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-zinc-400">Especialidad</label>
              <input
                type="text"
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                placeholder="Ej. Fade, barba clásica y diseño"
                className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">Comisión (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={commissionPct}
                onChange={(e) => setCommissionPct(e.target.value)}
                className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">Hora entrada</label>
              <input
                type="time"
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-zinc-400">Turno / Horario</label>
              <input
                type="text"
                value={shift}
                onChange={(e) => setShift(e.target.value)}
                placeholder="09:00 - 19:00"
                className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100"
              />
            </div>
          </div>

          {/* Acceso opcional a Mi Cola (rol barber) */}
          <div className="rounded-xl border border-[#27272A] bg-[#121215] p-3.5 space-y-2.5">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[#EAB308]" />
              <p className="text-xs font-bold text-zinc-100">Acceso a &ldquo;Mi Cola&rdquo; (Rol Barbero — opcional)</p>
            </div>
            <p className="text-[11px] text-zinc-400">
              Si le creas usuario, al iniciar sesión solo verá su cola de clientes del día (reservas y pagados en local), sin acceso a caja ni ingresos globales.
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] text-zinc-400">Correo o usuario de acceso</label>
                <input
                  type="email"
                  value={accountEmail}
                  onChange={(e) => setAccountEmail(e.target.value)}
                  placeholder="carlos@tubarberia.com"
                  className="w-full rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 text-xs text-zinc-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-zinc-400">
                  {editing?.accountEmail ? 'Nueva contraseña (dejar vacío para mantener)' : 'Contraseña (mín. 6 caract.)'}
                </label>
                <input
                  type="password"
                  value={accountPassword}
                  onChange={(e) => setAccountPassword(e.target.value)}
                  placeholder="••••••"
                  className="w-full rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 text-xs text-zinc-100"
                />
              </div>
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#27272A] px-4 py-2 text-xs font-medium text-zinc-300 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#EAB308] hover:bg-[#FACC15] disabled:opacity-50 px-4 py-2 text-xs font-bold text-zinc-950 cursor-pointer"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              {editing?.id ? 'Guardar Cambios' : 'Agregar Barbero'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
