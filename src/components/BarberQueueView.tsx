'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  History,
  KeyRound,
  Loader2,
  LogOut,
  Play,
  RefreshCw,
  Scissors,
  UserX,
  Wallet,
  X,
} from 'lucide-react';

export interface QueueBooking {
  id: string;
  clientName: string;
  barberId: string;
  barberName: string;
  serviceName: string;
  price: number;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  status: string;
  source?: string;
}

export interface QueueBarber {
  id: string;
  name: string;
  initials: string;
  specialty: string;
  commissionPct: number;
  status: 'Disponible' | 'Ocupado';
  avatarBg: string;
  imageUrl?: string;
}

interface BarberQueueViewProps {
  shopName: string;
  shopLogo?: string;
  userName: string;
  barber: QueueBarber | null;
  initialBookings: QueueBooking[];
  onLogout: () => void;
}

function formatPEN(n: number) {
  return `S/ ${Number(n || 0).toFixed(2)}`;
}

function getTodayLima(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });
}

function addDaysIso(baseIso: string, days: number): string {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + days));
  return dt.toISOString().slice(0, 10);
}

function formatDayChip(iso: string): { weekday: string; dayNum: string; month: string } {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1, 12, 0, 0));
  const weekday = new Intl.DateTimeFormat('es-PE', { weekday: 'short', timeZone: 'UTC' })
    .format(dt)
    .replace('.', '');
  const month = new Intl.DateTimeFormat('es-PE', { month: 'short', timeZone: 'UTC' })
    .format(dt)
    .replace('.', '');
  return { weekday, dayNum: String(d).padStart(2, '0'), month };
}

export default function BarberQueueView({
  shopName,
  shopLogo,
  userName,
  barber: initialBarber,
  initialBookings,
  onLogout,
}: BarberQueueViewProps) {
  const todayLima = useMemo(() => getTodayLima(), []);
  const [activeTab, setActiveTab] = useState<'hoy' | 'calendario' | 'cerrados'>('hoy');
  const [selectedDate, setSelectedDate] = useState<string>(todayLima);
  const [closedRange, setClosedRange] = useState<'hoy' | '7d' | 'mes' | 'todo'>('7d');

  const [barber, setBarber] = useState<QueueBarber | null>(initialBarber);
  const [bookings, setBookings] = useState<QueueBooking[]>(initialBookings);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [pwdModalOpen, setPwdModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdBusy, setPwdBusy] = useState(false);
  const [pwdError, setPwdError] = useState('');

  useEffect(() => {
    setBarber(initialBarber);
  }, [initialBarber]);

  useEffect(() => {
    setBookings(initialBookings);
  }, [initialBookings]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const refreshQueue = useCallback(async (silent = false) => {
    if (!silent) setRefreshing(true);
    try {
      const res = await fetch('/api/bootstrap', { credentials: 'include' });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data?.bookings)) setBookings(data.bookings);
      if (Array.isArray(data?.barbers) && data.barbers[0]) setBarber(data.barbers[0]);
    } catch {
      // silent retry on next poll
    } finally {
      if (!silent) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      void refreshQueue(true);
    }, 15_000);
    return () => clearInterval(id);
  }, [refreshQueue]);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError('');
    if (newPassword.length < 6) {
      setPwdError('La nueva contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdError('Las contraseñas nuevas no coinciden.');
      return;
    }
    setPwdBusy(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPwdError(data?.error || 'No se pudo actualizar la contraseña.');
        return;
      }
      setPwdModalOpen(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('Contraseña actualizada correctamente');
    } catch {
      setPwdError('Error de conexión al actualizar la contraseña.');
    } finally {
      setPwdBusy(false);
    }
  };

  const toggleMyStatus = async () => {
    if (!barber) return;
    const next: 'Disponible' | 'Ocupado' = barber.status === 'Disponible' ? 'Ocupado' : 'Disponible';
    setBarber({ ...barber, status: next });
    try {
      const res = await fetch('/api/barbers', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: barber.id, status: next }),
      });
      if (res.ok) showToast(`Estado actualizado: ${next}`);
    } catch {
      // ignore
    }
  };

  const updateTurnStatus = async (bookingId: string, status: 'En silla' | 'Completada' | 'No llegó') => {
    setBusyId(bookingId);
    try {
      const res = await fetch('/api/bookings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: bookingId, status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data?.error || 'No se pudo actualizar el turno');
        return;
      }
      setBookings((prev) => prev.map((b) => (b.id === bookingId ? { ...b, status } : b)));
      if (barber) {
        setBarber({ ...barber, status: status === 'En silla' ? 'Ocupado' : 'Disponible' });
      }
      if (status === 'En silla') showToast('Cliente en silla — ¡buen corte!');
      if (status === 'Completada') showToast('Corte finalizado y sumado a tu día');
      if (status === 'No llegó') showToast('Turno liberado (No llegó)');
    } finally {
      setBusyId(null);
    }
  };

  const commissionRate = Number(barber?.commissionPct ?? 45) / 100;

  // Today live queue
  const { inChair, waiting, completedToday, commissionToday } = useMemo(() => {
    const todayRows = bookings
      .filter((b) => String(b.date || '') === todayLima)
      .sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')));
    const chair = todayRows.filter((b) => b.status === 'En silla');
    const wait = todayRows.filter(
      (b) => b.status === 'En cola (Pagado)' || b.status === 'Confirmada' || b.status === 'Pendiente'
    );
    const done = todayRows.filter((b) => b.status === 'Completada');
    const comm = done.reduce((acc, b) => acc + Number(b.price || 0) * commissionRate, 0);
    return { inChair: chair, waiting: wait, completedToday: done, commissionToday: comm };
  }, [bookings, todayLima, commissionRate]);

  // 14-day calendar strip (today + next 13 days)
  const calendarDays = useMemo(() => {
    const countsByDate = new Map<string, number>();
    for (const b of bookings) {
      if (b.status === 'Cancelada' || b.status === 'No llegó') continue;
      const d = String(b.date || '');
      countsByDate.set(d, (countsByDate.get(d) || 0) + 1);
    }
    return Array.from({ length: 14 }, (_, i) => {
      const iso = addDaysIso(todayLima, i);
      return {
        iso,
        ...formatDayChip(iso),
        count: countsByDate.get(iso) || 0,
        isToday: i === 0,
      };
    });
  }, [bookings, todayLima]);

  const selectedDayBookings = useMemo(() => {
    return bookings
      .filter((b) => String(b.date || '') === selectedDate && b.status !== 'Cancelada')
      .sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')));
  }, [bookings, selectedDate]);

  // Completed / closed history
  const closedList = useMemo(() => {
    const sevenDaysAgo = addDaysIso(todayLima, -6);
    const monthPrefix = todayLima.slice(0, 7);
    return bookings
      .filter((b) => {
        if (b.status !== 'Completada') return false;
        const d = String(b.date || '');
        if (closedRange === 'hoy') return d === todayLima;
        if (closedRange === '7d') return d >= sevenDaysAgo;
        if (closedRange === 'mes') return d.startsWith(monthPrefix);
        return true;
      })
      .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
  }, [bookings, closedRange, todayLima]);

  const closedCommission = useMemo(
    () => closedList.reduce((acc, b) => acc + Number(b.price || 0) * commissionRate, 0),
    [closedList, commissionRate]
  );

  return (
    <div className="min-h-screen bg-[#0B0B0D] text-zinc-100 pb-10">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#27272A] bg-[#0B0B0D]/95 backdrop-blur px-4 py-3">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {barber?.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={barber.imageUrl}
                alt={barber.name}
                className="h-10 w-10 rounded-xl object-cover border border-[#27272A]"
              />
            ) : shopLogo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={shopLogo} alt={shopName} className="h-10 w-10 rounded-xl object-cover border border-[#27272A]" />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAB308]/15 border border-[#EAB308]/40 text-sm font-bold text-[#EAB308]">
                {barber?.initials || userName.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-white">{barber?.name || userName}</p>
              <p className="truncate text-[11px] text-zinc-400 flex items-center gap-1.5">
                <span>{shopName}</span>
                <span className="inline-flex items-center gap-1 text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" /> En vivo
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {barber && (
              <button
                type="button"
                onClick={toggleMyStatus}
                className={`rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer ${
                  barber.status === 'Disponible'
                    ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-400'
                    : 'border-amber-500/30 bg-amber-500/15 text-amber-400'
                }`}
              >
                {barber.status}
              </button>
            )}
            <button
              type="button"
              onClick={() => refreshQueue(false)}
              title="Actualizar"
              className="rounded-lg border border-[#27272A] bg-[#18181B] p-2 text-zinc-300 hover:text-white cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => {
                setPwdError('');
                setCurrentPassword('');
                setNewPassword('');
                setConfirmPassword('');
                setPwdModalOpen(true);
              }}
              title="Cambiar contraseña"
              className="rounded-lg border border-[#27272A] bg-[#18181B] p-2 text-zinc-300 hover:text-[#EAB308] cursor-pointer"
            >
              <KeyRound className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onLogout}
              title="Cerrar sesión"
              className="rounded-lg border border-[#27272A] bg-[#18181B] p-2 text-zinc-400 hover:text-rose-400 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-5 px-4 pt-4">
        {/* 3 Pestañas: Hoy / Mi Calendario / Mis Cerrados */}
        <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#27272A] bg-[#18181B] p-1">
          <button
            type="button"
            onClick={() => setActiveTab('hoy')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold cursor-pointer ${
              activeTab === 'hoy' ? 'bg-[#EAB308] text-zinc-950' : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <Clock className="h-3.5 w-3.5" /> Hoy ({waiting.length + inChair.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('calendario')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold cursor-pointer ${
              activeTab === 'calendario' ? 'bg-[#EAB308] text-zinc-950' : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" /> Calendario
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('cerrados')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold cursor-pointer ${
              activeTab === 'cerrados' ? 'bg-[#EAB308] text-zinc-950' : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <History className="h-3.5 w-3.5" /> Cerrados
          </button>
        </div>

        {/* TAB 1: HOY EN VIVO */}
        {activeTab === 'hoy' && (
          <>
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-[#27272A] bg-[#18181B] p-3.5">
                <p className="text-[11px] text-zinc-400 flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-[#EAB308]" /> En espera
                </p>
                <p className="mt-1 text-xl font-extrabold text-white">{waiting.length}</p>
              </div>
              <div className="rounded-xl border border-[#27272A] bg-[#18181B] p-3.5">
                <p className="text-[11px] text-zinc-400 flex items-center gap-1">
                  <Scissors className="h-3.5 w-3.5 text-sky-400" /> Cortes hoy
                </p>
                <p className="mt-1 text-xl font-extrabold text-white">{completedToday.length}</p>
              </div>
              <div className="rounded-xl border border-[#27272A] bg-[#18181B] p-3.5">
                <p className="text-[11px] text-zinc-400 flex items-center gap-1">
                  <Award className="h-3.5 w-3.5 text-emerald-400" /> Mi comisión
                </p>
                <p className="mt-1 text-lg font-extrabold text-emerald-400">{formatPEN(commissionToday)}</p>
              </div>
            </div>

            {inChair.length > 0 && (
              <section className="space-y-2.5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-amber-400">En silla ahora</h2>
                {inChair.map((b) => (
                  <div
                    key={b.id}
                    className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-base font-bold text-white">{b.clientName}</p>
                        <p className="text-xs text-zinc-300">{b.serviceName}</p>
                      </div>
                      <span className="rounded-full border border-amber-400/40 bg-amber-500/20 px-2.5 py-0.5 text-xs font-bold text-amber-300">
                        {b.time}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={busyId === b.id}
                      onClick={() => updateTurnStatus(b.id, 'Completada')}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 py-2.5 text-sm font-bold text-zinc-950 cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4" /> Terminar corte
                    </button>
                  </div>
                ))}
              </section>
            )}

            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  Clientes en cola ({waiting.length})
                </h2>
                <span className="text-[11px] text-zinc-500">Auto-actualiza cada 15 s</span>
              </div>

              {waiting.length === 0 ? (
                <div className="rounded-2xl border border-[#27272A] bg-[#18181B] p-8 text-center">
                  <Scissors className="mx-auto h-8 w-8 text-zinc-600" />
                  <p className="mt-2 text-sm font-semibold text-zinc-300">No tienes clientes en espera hoy</p>
                  <p className="mt-1 text-xs text-zinc-500">
                    Aquí aparecerán automáticamente tus reservas y los clientes que paguen en caja.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {waiting.map((b, idx) => {
                    const isPaidWalkIn = b.status === 'En cola (Pagado)' || b.source === 'walk-in';
                    return (
                      <div
                        key={b.id}
                        className="rounded-2xl border border-[#27272A] bg-[#18181B] p-4 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#121215] border border-[#27272A] text-xs font-extrabold text-[#EAB308]">
                              #{idx + 1}
                            </div>
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-sm font-bold text-white">{b.clientName}</p>
                                {isPaidWalkIn ? (
                                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                                    <Wallet className="h-3 w-3" /> Pagado en local
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/40 bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold text-sky-300">
                                    Reserva
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 text-xs text-zinc-400">
                                {b.serviceName} · <span className="text-zinc-200 font-semibold">{formatPEN(b.price)}</span>
                              </p>
                            </div>
                          </div>
                          <span className="rounded-lg bg-[#121215] border border-[#27272A] px-2.5 py-1 text-xs font-bold text-zinc-200">
                            {b.time}
                          </span>
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                          <button
                            type="button"
                            disabled={busyId === b.id}
                            onClick={() => updateTurnStatus(b.id, 'En silla')}
                            className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#EAB308] hover:bg-[#FACC15] disabled:opacity-50 py-2.5 text-xs font-bold text-zinc-950 cursor-pointer"
                          >
                            <Play className="h-3.5 w-3.5 fill-current" /> Pasar a silla
                          </button>
                          <button
                            type="button"
                            disabled={busyId === b.id}
                            onClick={() => updateTurnStatus(b.id, 'No llegó')}
                            className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#27272A] bg-[#121215] hover:border-rose-500/40 hover:text-rose-300 disabled:opacity-50 py-2.5 text-xs font-semibold text-zinc-400 cursor-pointer"
                          >
                            <UserX className="h-3.5 w-3.5" /> No llegó
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}

        {/* TAB 2: MI CALENDARIO */}
        {activeTab === 'calendario' && (
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Próximos 14 días</h2>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="rounded-lg border border-[#27272A] bg-[#18181B] px-2.5 py-1 text-xs text-zinc-200"
              />
            </div>

            <div className="flex gap-2 overflow-x-auto pb-2">
              {calendarDays.map((d) => {
                const active = selectedDate === d.iso;
                return (
                  <button
                    key={d.iso}
                    type="button"
                    onClick={() => setSelectedDate(d.iso)}
                    className={`flex min-w-[64px] flex-col items-center rounded-xl border px-2.5 py-2 text-center cursor-pointer transition ${
                      active
                        ? 'border-[#EAB308] bg-[#EAB308] text-zinc-950'
                        : 'border-[#27272A] bg-[#18181B] text-zinc-300 hover:border-zinc-600'
                    }`}
                  >
                    <span className={`text-[10px] uppercase font-semibold ${active ? 'text-zinc-900' : 'text-zinc-400'}`}>
                      {d.isToday ? 'Hoy' : d.weekday}
                    </span>
                    <span className="text-base font-extrabold leading-tight">{d.dayNum}</span>
                    <span className={`mt-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      d.count > 0
                        ? active
                          ? 'bg-zinc-950/20 text-zinc-950'
                          : 'bg-[#EAB308]/20 text-[#EAB308]'
                        : active
                          ? 'text-zinc-800/70'
                          : 'text-zinc-600'
                    }`}>
                      {d.count} {d.count === 1 ? 'cita' : 'citas'}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-zinc-300">
                Agenda del {selectedDate === todayLima ? 'día de hoy' : selectedDate} ({selectedDayBookings.length})
              </p>
              {selectedDayBookings.length === 0 ? (
                <div className="rounded-2xl border border-[#27272A] bg-[#18181B] p-8 text-center">
                  <Calendar className="mx-auto h-7 w-7 text-zinc-600" />
                  <p className="mt-2 text-xs text-zinc-400">Sin reservas programadas para esta fecha.</p>
                </div>
              ) : (
                selectedDayBookings.map((b) => {
                  const isPaidWalkIn = b.status === 'En cola (Pagado)' || b.source === 'walk-in';
                  return (
                    <div
                      key={b.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#27272A] bg-[#18181B] p-3.5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="rounded-lg bg-[#121215] border border-[#27272A] px-2.5 py-1.5 text-xs font-extrabold text-[#EAB308]">
                          {b.time}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="truncate text-sm font-bold text-white">{b.clientName}</p>
                            {isPaidWalkIn && (
                              <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                                Pagado
                              </span>
                            )}
                          </div>
                          <p className="truncate text-xs text-zinc-400">
                            {b.serviceName} · {formatPEN(b.price)}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                          b.status === 'Completada'
                            ? 'border-sky-500/30 bg-sky-500/15 text-sky-300'
                            : b.status === 'En silla'
                              ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                              : b.status === 'En cola (Pagado)'
                                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                                : 'border-zinc-700 bg-zinc-800 text-zinc-300'
                        }`}
                      >
                        {b.status}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        )}

        {/* TAB 3: MIS CERRADOS */}
        {activeTab === 'cerrados' && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'hoy', label: 'Hoy' },
                  { id: '7d', label: 'Últimos 7 días' },
                  { id: 'mes', label: 'Este mes' },
                  { id: 'todo', label: 'Todo' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setClosedRange(f.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    closedRange === f.id
                      ? 'border-[#EAB308] bg-[#EAB308] text-zinc-950'
                      : 'border-[#27272A] bg-[#18181B] text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[#27272A] bg-[#18181B] p-4">
                <p className="text-[11px] text-zinc-400">Clientes cerrados</p>
                <p className="mt-1 text-2xl font-extrabold text-white">{closedList.length}</p>
              </div>
              <div className="rounded-xl border border-[#27272A] bg-[#18181B] p-4">
                <p className="text-[11px] text-zinc-400">Mi comisión ({barber?.commissionPct ?? 45}%)</p>
                <p className="mt-1 text-2xl font-extrabold text-emerald-400">{formatPEN(closedCommission)}</p>
              </div>
            </div>

            {closedList.length === 0 ? (
              <div className="rounded-2xl border border-[#27272A] bg-[#18181B] p-8 text-center">
                <CheckCircle2 className="mx-auto h-7 w-7 text-zinc-600" />
                <p className="mt-2 text-xs text-zinc-400">Aún no tienes cortes completados en este período.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {closedList.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between rounded-xl border border-[#27272A] bg-[#18181B] px-3.5 py-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-zinc-100">{b.clientName}</p>
                      <p className="text-[11px] text-zinc-400">
                        {b.serviceName} · {b.date} · {b.time}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-emerald-400">
                        +{formatPEN(Number(b.price || 0) * commissionRate)}
                      </p>
                      <p className="text-[10px] text-zinc-500">Corte {formatPEN(b.price)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {pwdModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl border border-[#27272A] bg-[#18181B] p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-[#EAB308]" /> Cambiar mi contraseña
              </h3>
              <button
                type="button"
                onClick={() => setPwdModalOpen(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleChangePassword} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Contraseña actual</label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••"
                  className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Nueva contraseña (mín. 6 caracteres)</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••"
                  className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Confirmar nueva contraseña</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••"
                  className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100"
                />
              </div>
              {pwdError && (
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                  {pwdError}
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPwdModalOpen(false)}
                  className="rounded-lg border border-[#27272A] px-3.5 py-2 text-xs font-medium text-zinc-300 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={pwdBusy}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#EAB308] hover:bg-[#FACC15] disabled:opacity-50 px-4 py-2 text-xs font-bold text-zinc-950 cursor-pointer"
                >
                  {pwdBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-[#EAB308]/40 bg-[#18181B] px-4 py-2.5 text-xs font-semibold text-white shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
