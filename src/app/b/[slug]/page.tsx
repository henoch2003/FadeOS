'use client';

import React, { useEffect, useState } from 'react';
import { Scissors, CalendarDays, ShoppingBag, ExternalLink, MapPin, Clock, CheckCircle2 } from 'lucide-react';

interface PublicData {
  tenant: { id: string; slug: string; name: string; city: string };
  info?: { address?: string; open_time?: string; close_time?: string; description?: string } | null;
  services: Array<{ id: string; name: string; category: string; price: number; durationMin: number; description: string }>;
  products: Array<{ id: string; name: string; category: string; price: number; stock: number; description: string }>;
  socials: Array<{ id: string; platform: string; label: string; handle: string; url: string }>;
  barbers: Array<{ id: string; name: string; specialty: string; rating: number }>;
}

export default function PublicBarbershopPage({ params }: { params: { slug: string } }) {
  const [data, setData] = useState<PublicData | null>(null);
  const [error, setError] = useState('');
  const [clientName, setClientName] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [barberId, setBarberId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState('16:00');
  const [bookedMsg, setBookedMsg] = useState('');

  useEffect(() => {
    fetch(`/api/public/${encodeURIComponent(params.slug)}`)
      .then((r) => r.json())
      .then((res) => {
        if (res.error) setError(res.error);
        else {
          setData(res);
          if (res.services?.[0]?.id) setServiceId(res.services[0].id);
          if (res.barbers?.[0]?.id) setBarberId(res.barbers[0].id);
        }
      })
      .catch(() => setError('No se pudo cargar la barbería.'));
  }, [params.slug]);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookedMsg('');
    const res = await fetch(`/api/public/${encodeURIComponent(params.slug)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clientName, serviceId, barberId, date, time }),
    });
    const out = await res.json();
    if (out.ok) {
      setBookedMsg('¡Reserva registrada! Te confirmaremos por WhatsApp en minutos.');
      setClientName('');
    }
  };

  if (error) {
    return (
      <div className="min-h-screen bg-[#0B0B0D] text-zinc-200 flex items-center justify-center p-6">
        <div className="rounded-2xl border border-[#27272A] bg-[#18181B] p-8 text-center max-w-md">
          <p className="text-lg font-bold text-white">BarberFlow</p>
          <p className="mt-2 text-sm text-zinc-400">{error}</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return <div className="min-h-screen bg-[#0B0B0D] text-zinc-400 flex items-center justify-center text-sm">Cargando barbería...</div>;
  }

  return (
    <div className="min-h-screen bg-[#0B0B0D] text-zinc-100 py-10 px-4">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="rounded-2xl border border-[#27272A] bg-[#18181B] p-6 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EAB308] text-zinc-950">
            <Scissors className="h-7 w-7" />
          </div>
          <h1 className="mt-3 text-2xl font-bold text-white">{data.tenant.name}</h1>
          <p className="mt-1 text-xs text-zinc-400 flex items-center justify-center gap-3">
            <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-yellow-400" /> {data.info?.address || data.tenant.city}</span>
            {data.info?.open_time && (
              <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-yellow-400" /> {data.info.open_time}–{data.info.close_time}</span>
            )}
          </p>
        </div>

        {/* Social Links */}
        <div className="space-y-2">
          {data.socials.map((s) => (
            <a key={s.id} href={s.url} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-xl border border-[#27272A] bg-[#18181B] px-4 py-3 text-sm hover:border-yellow-500/40">
              <span><strong className="text-white">{s.label}</strong> <span className="text-zinc-500 text-xs ml-2">{s.handle}</span></span>
              <ExternalLink className="h-4 w-4 text-yellow-400" />
            </a>
          ))}
        </div>

        {/* Public Quick Booking */}
        <div className="rounded-2xl border border-[#27272A] bg-[#18181B] p-6">
          <h2 className="text-base font-bold text-white flex items-center gap-2"><CalendarDays className="h-4 w-4 text-yellow-400" /> Reserva tu turno online</h2>
          <form onSubmit={handleBook} className="mt-4 space-y-3">
            <input type="text" required value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Tu nombre completo" className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100" />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <select value={serviceId} onChange={(e) => setServiceId(e.target.value)} className="rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100">
                {data.services.map((s) => <option key={s.id} value={s.id}>{s.name} — S/ {s.price.toFixed(2)}</option>)}
              </select>
              <select value={barberId} onChange={(e) => setBarberId(e.target.value)} className="rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100">
                {data.barbers.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100" />
              <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100" />
            </div>
            <button type="submit" className="w-full rounded-lg bg-[#EAB308] hover:bg-[#FACC15] py-2.5 text-sm font-bold text-zinc-950 cursor-pointer">
              Confirmar Reserva
            </button>
            {bookedMsg && (
              <p className="flex items-center gap-2 text-xs font-semibold text-emerald-400"><CheckCircle2 className="h-4 w-4" /> {bookedMsg}</p>
            )}
          </form>
        </div>

        {/* Storefront Products */}
        {data.products.length > 0 && (
          <div className="rounded-2xl border border-[#27272A] bg-[#18181B] p-6">
            <h2 className="text-base font-bold text-white flex items-center gap-2 mb-4"><ShoppingBag className="h-4 w-4 text-yellow-400" /> Tienda de Productos</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {data.products.map((p) => (
                <div key={p.id} className="rounded-xl border border-[#27272A] bg-[#121215] p-4">
                  <p className="text-sm font-bold text-white">{p.name}</p>
                  <p className="mt-1 text-xs text-zinc-400">{p.description}</p>
                  <p className="mt-2 text-sm font-bold text-yellow-400">S/ {p.price.toFixed(2)}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
