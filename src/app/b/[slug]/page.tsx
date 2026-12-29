'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Scissors,
  Calendar,
  ShoppingBag,
  Award,
  Sparkles,
  Instagram,
  Facebook,
  Youtube,
  MapPin,
  MessageCircle,
  Globe,
  Clock,
  Star,
  ChevronLeft,
  ChevronRight,
  Search,
  Plus,
  Minus,
  ShoppingCart,
  Check,
  X,
  ArrowRight,
  Share2,
} from 'lucide-react';
import type { TenantModules } from '@/lib/modules';
import { DEFAULT_THEME, PANEL_PALETTES, getBusinessCopy, hexToRgba, type TenantTheme } from '@/lib/theme';
import InstallAppButton from '@/components/InstallAppButton';
import { renderSocialBrandIcon } from '@/lib/socialIcons';
import { buildTimeSlots } from '@/lib/schedule';

interface PublicData {
  tenant: {
    id: string;
    slug: string;
    name: string;
    city: string;
    plan: string;
    tagline: string;
    logoUrl: string;
    bannerUrl: string;
    whatsappPhone: string;
    modules: TenantModules;
    theme?: TenantTheme;
  };
  info: {
    address: string;
    open_time: string;
    close_time: string;
    lunch_enabled?: boolean;
    lunch_start?: string;
    lunch_end?: string;
    description: string;
  } | null;
  services: Array<{
    id: string;
    name: string;
    category: string;
    price: number;
    durationMin: number;
    description: string;
    popular: boolean;
    imageUrl: string;
  }>;
  products: Array<{
    id: string;
    name: string;
    category: string;
    price: number;
    stock: number;
    description: string;
    tag: string;
    imageUrl: string;
  }>;
  socials: Array<{
    id: string;
    platform: string;
    label: string;
    handle: string;
    url: string;
  }>;
  barbers: Array<{
    id: string;
    name: string;
    initials: string;
    specialty: string;
    rating: number;
    reviews: number;
    imageUrl: string;
    status: string;
  }>;
  takenSlots: Array<{
    barberId: string;
    date: string;
    time: string;
  }>;
}

type ViewMode = 'perfil' | 'reservas' | 'catalogo' | 'tienda';

const FALLBACK_BARBER_PHOTOS = [
  'https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=900&q=80',
];


const FALLBACK_PRODUCT_PHOTOS = [
  'https://images.unsplash.com/photo-1626285861696-9f0bf5a49c6d?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1585386959984-a4155224a1ad?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=900&q=80',
];

const TIME_SLOTS = [
  '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
  '12:00', '12:30', '14:00', '14:30', '15:00', '15:30',
  '16:00', '16:30', '17:00', '17:30', '18:00', '18:30', '19:00',
];

function getNext14Days() {
  const days: Array<{ iso: string; dayShort: string; dayNum: string; label: string }> = [];
  const names = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const base = new Date();
  for (let i = 0; i < 14; i++) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    days.push({
      iso,
      dayShort: i === 0 ? 'Hoy' : names[d.getDay()],
      dayNum: String(d.getDate()).padStart(2, '0'),
      label: `${names[d.getDay()]} ${d.getDate()} ${months[d.getMonth()]}`,
    });
  }
  return days;
}

function socialIcon(platform: string) {
  return renderSocialBrandIcon(platform, 'h-5 w-5');
}

export default function PublicBarbershopPage({ params }: { params: { slug: string } }) {
  const [data, setData] = useState<PublicData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [view, setView] = useState<ViewMode>('perfil');

  // Booking wizard state (4 steps preserving reservas.css animations)
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [barberIdx, setBarberIdx] = useState(0);
  const [swapKey, setSwapKey] = useState(0);
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const days = useMemo(() => getNext14Days(), []);
  const availableTimeSlots = useMemo(
    () =>
      buildTimeSlots(
        data?.info?.open_time || '09:00',
        data?.info?.close_time || '20:00',
        data?.info ? data.info.lunch_enabled !== false : true,
        data?.info?.lunch_start || '13:00',
        data?.info?.lunch_end || '14:00',
        30
      ),
    [data?.info?.open_time, data?.info?.close_time, data?.info?.lunch_enabled, data?.info?.lunch_start, data?.info?.lunch_end]
  );
  const [selectedDate, setSelectedDate] = useState(days[0]?.iso || '');
  const [selectedTime, setSelectedTime] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [bookingBusy, setBookingBusy] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [conflictBooking, setConflictBooking] = useState<{
    id: string;
    date: string;
    time: string;
    serviceName: string;
    barberName: string;
  } | null>(null);
  const [cancellingId, setCancellingId] = useState('');
  const [manageOpen, setManageOpen] = useState(false);
  const [lookupPhone, setLookupPhone] = useState('');
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupMsg, setLookupMsg] = useState('');
  const [myBookings, setMyBookings] = useState<
    Array<{ id: string; clientName: string; barberId: string; barberName: string; serviceName: string; price: number; date: string; time: string; status: string }>
  >([]);

  // Catalog & Store state
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState('Todos');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [buyerName, setBuyerName] = useState('');
  const [orderBusy, setOrderBusy] = useState(false);
  const [orderDone, setOrderDone] = useState<{ orderNumber: string; total: number } | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(`/api/public/${encodeURIComponent(params.slug)}`, { cache: 'no-store' });
        const json = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(json.error || 'No se pudo cargar esta barbería.');
          return;
        }
        setData(json);
        const mods: TenantModules = json.tenant.modules;
        if (!mods.perfilComercial) {
          if (mods.reservas) setView('reservas');
          else if (mods.catalogo) setView('catalogo');
          else if (mods.tienda) setView('tienda');
        }
        if (json.services?.[0]?.id) setSelectedServiceId(json.services[0].id);
      } catch {
        if (active) setError('Error de conexión cargando la barbería.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [params.slug]);

  // Sync internal view/step/cart with browser History API so mobile Back button navigates inside the app
  const isPoppingRef = React.useRef(false);
  const historyInitRef = React.useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !data) return;
    if (!historyInitRef.current) {
      historyInitRef.current = true;
      window.history.replaceState(
        { fadeosInternal: true, view, step, cartOpen },
        '',
        window.location.pathname + window.location.search
      );
      return;
    }
    if (isPoppingRef.current) {
      isPoppingRef.current = false;
      return;
    }
    const cur = window.history.state;
    if (
      !cur ||
      !cur.fadeosInternal ||
      cur.view !== view ||
      cur.step !== step ||
      Boolean(cur.cartOpen) !== cartOpen
    ) {
      window.history.pushState(
        { fadeosInternal: true, view, step, cartOpen },
        '',
        window.location.pathname + window.location.search
      );
    }
  }, [data, view, step, cartOpen]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = (ev: PopStateEvent) => {
      const st = ev.state;
      if (st && st.fadeosInternal) {
        isPoppingRef.current = true;
        setView(st.view || 'perfil');
        setStep(st.step || 1);
        setCartOpen(Boolean(st.cartOpen));
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const currentBarber = data?.barbers?.[barberIdx] || null;
  const currentService = data?.services?.find((s) => s.id === selectedServiceId) || data?.services?.[0] || null;

  const takenSet = useMemo(() => {
    const s = new Set<string>();
    (data?.takenSlots || []).forEach((slot) => {
      if (!currentBarber || !slot.barberId || slot.barberId === currentBarber.id) {
        s.add(`${slot.date}|${slot.time}`);
      }
    });
    return s;
  }, [data?.takenSlots, currentBarber]);

  const waDigits = useMemo(() => {
    const raw =
      data?.tenant.whatsappPhone ||
      data?.socials.find((s) => s.platform.toLowerCase().includes('whats'))?.url ||
      data?.socials.find((s) => s.platform.toLowerCase().includes('whats'))?.handle ||
      '';
    return raw.replace(/\D/g, '');
  }, [data]);

  const cartItems = useMemo(() => {
    if (!data) return [];
    return Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => {
        const prod = data.products.find((p) => p.id === id);
        return prod ? { prod, qty } : null;
      })
      .filter((x): x is { prod: PublicData['products'][number]; qty: number } => Boolean(x));
  }, [cart, data]);

  const cartCount = cartItems.reduce((a, b) => a + b.qty, 0);
  const cartTotal = cartItems.reduce((a, b) => a + b.prod.price * b.qty, 0);

  function selectBarber(idx: number) {
    if (idx === barberIdx) return;
    setBarberIdx(idx);
    setSwapKey((k) => k + 1);
    setSelectedTime('');
  }

  async function submitBooking(e: React.FormEvent) {
    e.preventDefault();
    if (!data || !currentService || !selectedDate || !selectedTime || !clientName.trim()) return;
    setBookingBusy(true);
    setBookingError('');
    setConflictBooking(null);
    try {
      const res = await fetch(`/api/public/${encodeURIComponent(data.tenant.slug)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientName: clientName.trim(),
          clientPhone: clientPhone.trim(),
          serviceId: currentService.id,
          barberId: currentBarber?.id || '',
          date: selectedDate,
          time: selectedTime,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setBookingError(json.error || 'No se pudo completar la reserva.');
        if (json.existingBooking) setConflictBooking(json.existingBooking);
        return;
      }
      setData((prev) =>
        prev
          ? {
              ...prev,
              takenSlots: [
                ...prev.takenSlots,
                { barberId: currentBarber?.id || '', date: selectedDate, time: selectedTime },
              ],
            }
          : prev
      );
      try {
        window.localStorage.setItem('fadeos_booking_ping', String(Date.now()));
      } catch {}
      setStep(5);
    } catch {
      setBookingError('Error de conexión al guardar tu reserva.');
    } finally {
      setBookingBusy(false);
    }
  }

  async function lookupMyBookings(e: React.FormEvent) {
    e.preventDefault();
    if (!data || !lookupPhone.trim()) return;
    setLookupBusy(true);
    setLookupMsg('');
    try {
      const res = await fetch(`/api/public/${encodeURIComponent(data.tenant.slug)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'lookup_booking', clientPhone: lookupPhone.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        setLookupMsg(json.error || 'No se pudo buscar tus reservas.');
        setMyBookings([]);
        return;
      }
      const list = json.bookings || [];
      setMyBookings(list);
      if (list.length === 0) {
        setLookupMsg('No encontramos reservas activas con ese número de WhatsApp.');
      }
    } catch {
      setLookupMsg('Error de conexión al consultar tus reservas.');
    } finally {
      setLookupBusy(false);
    }
  }

  async function cancelClientBooking(bookingId: string, phoneToUse: string) {
    if (!data) return;
    setCancellingId(bookingId);
    setLookupMsg('');
    try {
      const res = await fetch(`/api/public/${encodeURIComponent(data.tenant.slug)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'cancel_booking', bookingId, clientPhone: phoneToUse }),
      });
      const json = await res.json();
      if (!res.ok) {
        setLookupMsg(json.error || 'No se pudo anular la reserva.');
        setBookingError(json.error || 'No se pudo anular la reserva.');
        return;
      }
      const c = json.cancelled;
      if (c) {
        setData((prev) =>
          prev
            ? {
                ...prev,
                takenSlots: prev.takenSlots.filter(
                  (s) => !(s.date === c.date && s.time === c.time && (!c.barberId || s.barberId === c.barberId))
                ),
              }
            : prev
        );
      }
      setMyBookings((prev) => prev.filter((b) => b.id !== bookingId));
      setConflictBooking(null);
      setBookingError('');
      setLookupMsg('✅ Reserva anulada correctamente. Ya puedes elegir otro turno.');
    } catch {
      setLookupMsg('Error de conexión al anular la reserva.');
    } finally {
      setCancellingId('');
    }
  }

  async function submitStoreOrder() {
    if (!data || !cartItems.length) return;
    setOrderBusy(true);
    try {
      const res = await fetch(`/api/public/${encodeURIComponent(data.tenant.slug)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'order',
          clientName: buyerName.trim() || 'Cliente Tienda Web',
          items: cartItems.map((c) => ({ productId: c.prod.id, qty: c.qty })),
        }),
      });
      const json = await res.json();
      if (res.ok) {
        setOrderDone({ orderNumber: json.orderNumber, total: json.total });
        if (waDigits) {
          const lines = cartItems.map((c) => `• ${c.qty}x ${c.prod.name} (S/ ${(c.prod.price * c.qty).toFixed(2)})`).join('\n');
          const text = `💈 Hola *${data.tenant.name}*, acabo de hacer el pedido *#${json.orderNumber}*:\n${lines}\n\n*Total: S/ ${Number(json.total).toFixed(2)}*\nCliente: ${buyerName.trim() || 'Cliente web'}`;
          window.open(`https://wa.me/${waDigits}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
        }
        setCart({});
      }
    } finally {
      setOrderBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050505] text-[#ecdcb2] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-12 w-12 rounded-full border-2 border-[#d9aa4f] border-t-transparent animate-spin" />
          <p className="text-xs uppercase tracking-[0.2em] text-[#d9aa4f]">Cargando barbería...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-[#050505] text-zinc-200 flex items-center justify-center p-6 text-center">
        <div className="max-w-sm rounded-2xl border border-zinc-800 bg-zinc-950 p-8">
          <Scissors className="mx-auto h-10 w-10 text-[#d9aa4f]" />
          <h1 className="mt-4 text-xl font-bold text-white">Barbería no disponible</h1>
          <p className="mt-2 text-sm text-zinc-400">{error || 'Verifica el enlace e intenta nuevamente.'}</p>
        </div>
      </div>
    );
  }

  const { tenant, info, services, products, socials, barbers } = data;
  const mods = tenant.modules;
  const theme: TenantTheme = tenant.theme || DEFAULT_THEME;
  const activePal = PANEL_PALETTES[theme.panelPalette || 'oro-grafito'] || PANEL_PALETTES['oro-grafito'];
  const palIsLight = activePal.mode === 'light';
  const bizCopy = getBusinessCopy(theme);
  const accent = theme.accentColor || '#D9AA4F';
  const isLight = theme.surfaceMode === 'light';
  const isPro = theme.preset === 'barber-pro';
  const isKing = theme.preset === 'barber-king';
  const isMono = theme.preset === 'mono-blanco';
  const isNoir = theme.preset === 'noir-plata';

  const cutCategories = ['Todos', ...Array.from(new Set(services.map((s) => s.category)))];
  const prodCategories = ['Todos', ...Array.from(new Set(products.map((p) => p.category)))];

  const filteredServices = services.filter((s) => {
    const matchCat = activeCategory === 'Todos' || s.category === activeCategory;
    const matchQ = !searchTerm.trim() || s.name.toLowerCase().includes(searchTerm.toLowerCase());
    return matchCat && matchQ;
  });

  const filteredProducts = products.filter((p) => {
    const matchCat = activeCategory === 'Todos' || p.category === activeCategory;
    const matchQ = !searchTerm.trim() || p.name.toLowerCase().includes(searchTerm.toLowerCase());
    return matchCat && matchQ;
  });

  const waBookingUrl = (() => {
    if (!waDigits || !currentService) return '';
    const msg = `💈 Hola *${tenant.name}*, acabo de reservar mi cita:\n• Servicio: ${currentService.name} (S/ ${currentService.price})\n• Especialista: ${currentBarber?.name || 'Cualquier especialista'}\n• Fecha: ${selectedDate}\n• Hora: ${selectedTime}\n• Nombre: ${clientName}`;
    return `https://wa.me/${waDigits}?text=${encodeURIComponent(msg)}`;
  })();

  return (
    <div className={`${view !== 'perfil' ? 'bf-public-themed' : ''} min-h-screen w-full max-w-full overflow-x-clip bg-[#050505] text-zinc-100`}>
      <style>{`
        @keyframes bfRise { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes bfSwapImg { from { opacity: 0; transform: scale(1.07); } to { opacity: 1; transform: scale(1); } }
        @keyframes bfSlideN { from { opacity: 0; transform: translateX(-18px); } to { opacity: 1; transform: translateX(0); } }
        @keyframes bfPop { 0% { transform: scale(.3); opacity: 0; } 70% { transform: scale(1.12); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }
        .bf-rise { animation: bfRise .55s cubic-bezier(.2,.7,.2,1) both; }
        .bf-swap-img { animation: bfSwapImg .55s ease both; }
        .bf-slide-n { animation: bfSlideN .45s ease both; }
        .bf-pop { animation: bfPop .6s cubic-bezier(.3,1.5,.5,1) both; }
        .bf-vname { writing-mode: vertical-rl; transform: rotate(180deg); font-style: italic; font-weight: 900; text-transform: uppercase; letter-spacing: -0.02em; }
        .bf-no-scroll::-webkit-scrollbar { display: none; }
        .bf-no-scroll { scrollbar-width: none; }
        .bf-public-themed {
          background-color: ${activePal.bg} !important;
          color: ${palIsLight ? '#0F172A' : '#F4F4F5'} !important;
        }
        .bf-public-themed [class*="bg-[#050505]"]:not([data-keep-colors]):not([data-keep-colors] *) {
          background-color: ${activePal.bg} !important;
        }
        .bf-public-themed header[class*="bg-[#050505]"] {
          background-color: ${palIsLight ? activePal.card : activePal.sidebar} !important;
          border-color: ${activePal.border} !important;
        }
        .bf-public-themed [class*="bg-[#141418]"]:not([data-keep-colors]):not([data-keep-colors] *),
        .bf-public-themed [class*="bg-[#18181B]"]:not([data-keep-colors]):not([data-keep-colors] *),
        .bf-public-themed [class*="from-[#18181B]"]:not([data-keep-colors]):not([data-keep-colors] *) {
          background-color: ${activePal.card} !important;
          background-image: none !important;
          ${palIsLight ? 'box-shadow: 0 2px 10px rgba(15, 23, 42, 0.06);' : ''}
        }
        .bf-public-themed [class*="bg-[#d9aa4f]"]:not([class*="bg-[#d9aa4f]/"]):not([data-keep-colors]),
        .bf-public-themed [class*="from-[#f3d48b]"]:not([data-keep-colors]),
        .bf-public-themed [class*="from-[#d9aa4f]"]:not([data-keep-colors]) {
          background-color: ${activePal.accent} !important;
          background-image: linear-gradient(135deg, ${activePal.accent}, ${activePal.accentHover}) !important;
          color: ${activePal.textOnAccent} !important;
          box-shadow: 0 8px 24px -8px ${hexToRgba(activePal.accent, 0.45)} !important;
        }
        .bf-public-themed [class*="bg-[#d9aa4f]"]:not([class*="bg-[#d9aa4f]/"]) *,
        .bf-public-themed [class*="from-[#f3d48b]"] *,
        .bf-public-themed [class*="from-[#d9aa4f]"] * {
          color: ${activePal.textOnAccent} !important;
        }
        .bf-public-themed [class*="bg-[#d9aa4f]/10"] {
          background-color: ${activePal.accentSoft} !important;
        }
        .bf-public-themed [class*="text-[#d9aa4f]"],
        .bf-public-themed [class*="text-[#ecdcb2]"] {
          color: ${activePal.accentText} !important;
        }
        .bf-public-themed [class*="border-[#d9aa4f]"] {
          border-color: ${activePal.accentBorder} !important;
        }
        ${palIsLight ? `
          .bf-public-themed [class*="text-white"]:not([data-keep-colors]):not([data-keep-colors] *):not([class*="bg-[#d9aa4f]"]):not([class*="from-[#f3d48b]"]):not([class*="from-[#d9aa4f]"]):not([class*="bg-[#25D366]"]):not([class*="bg-emerald-"]):not([class*="bg-black"]) {
            color: #0F172A !important;
          }
          .bf-public-themed [class*="text-zinc-100"]:not([data-keep-colors]):not([data-keep-colors] *):not([class*="bg-black"]),
          .bf-public-themed [class*="text-zinc-200"]:not([data-keep-colors]):not([data-keep-colors] *):not([class*="bg-black"]) {
            color: #1E293B !important;
          }
          .bf-public-themed [class*="text-zinc-300"]:not([data-keep-colors]):not([data-keep-colors] *):not([class*="bg-black"]) {
            color: #334155 !important;
          }
          .bf-public-themed [class*="bg-black/"][class*="text-zinc-100"]:not([data-keep-colors]),
          .bf-public-themed [class*="bg-black/"][class*="text-zinc-200"]:not([data-keep-colors]),
          .bf-public-themed [class*="bg-black/"][class*="text-white"]:not([data-keep-colors]) {
            color: #FFFFFF !important;
          }
          .bf-public-themed [class*="text-sky-200"]:not([data-keep-colors]),
          .bf-public-themed [class*="text-sky-300"]:not([data-keep-colors]),
          .bf-public-themed [class*="text-sky-400"]:not([data-keep-colors]) {
            color: #0369A1 !important;
          }
          .bf-public-themed [class*="text-emerald-200"]:not([data-keep-colors]),
          .bf-public-themed [class*="text-emerald-300"]:not([data-keep-colors]),
          .bf-public-themed [class*="text-emerald-400"]:not([data-keep-colors]) {
            color: #047857 !important;
          }
          .bf-public-themed [class*="text-amber-200"]:not([data-keep-colors]),
          .bf-public-themed [class*="text-amber-300"]:not([data-keep-colors]),
          .bf-public-themed [class*="text-amber-400"]:not([data-keep-colors]) {
            color: #B45309 !important;
          }
          .bf-public-themed [class*="text-rose-200"]:not([data-keep-colors]),
          .bf-public-themed [class*="text-rose-300"]:not([data-keep-colors]),
          .bf-public-themed [class*="text-rose-400"]:not([data-keep-colors]),
          .bf-public-themed [class*="text-red-200"]:not([data-keep-colors]),
          .bf-public-themed [class*="text-red-300"]:not([data-keep-colors]),
          .bf-public-themed [class*="text-red-400"]:not([data-keep-colors]) {
            color: #BE123C !important;
          }
          .bf-public-themed [class*="text-zinc-400"]:not([data-keep-colors]):not([data-keep-colors] *) {
            color: #475569 !important;
          }
          .bf-public-themed [class*="text-zinc-500"]:not([data-keep-colors]):not([data-keep-colors] *) {
            color: #64748B !important;
          }
          .bf-public-themed [class*="bg-white/5"]:not([data-keep-colors]):not([data-keep-colors] *),
          .bf-public-themed [class*="bg-white/10"]:not([data-keep-colors]):not([data-keep-colors] *),
          .bf-public-themed [class*="bg-white/15"]:not([data-keep-colors]):not([data-keep-colors] *),
          .bf-public-themed [class*="bg-black/35"]:not([data-keep-colors]):not([data-keep-colors] *),
          .bf-public-themed [class*="bg-black/40"]:not([data-keep-colors]):not([data-keep-colors] *),
          .bf-public-themed [class*="bg-zinc-900"]:not([data-keep-colors]):not([data-keep-colors] *) {
            background-color: ${activePal.sidebar} !important;
          }
          .bf-public-themed [class*="border-white/10"]:not([data-keep-colors]),
          .bf-public-themed [class*="border-white/15"]:not([data-keep-colors]),
          .bf-public-themed [class*="border-zinc-800"]:not([data-keep-colors]) {
            border-color: ${activePal.border} !important;
          }
          .bf-public-themed input, .bf-public-themed select, .bf-public-themed textarea {
            background-color: #FFFFFF !important;
            color: #0F172A !important;
            border-color: ${activePal.border} !important;
          }
          .bf-public-themed input::placeholder, .bf-public-themed textarea::placeholder {
            color: #94A3B8 !important;
          }
        ` : ''}
      `}</style>

      {/* Top floating bar when not on Perfil */}
      {view !== 'perfil' && (
        <header className="sticky top-0 z-30 w-full max-w-full overflow-x-clip border-b border-[#d9aa4f]/20 bg-[#050505]/95 backdrop-blur-md">
          <div className="mx-auto flex w-full max-w-5xl flex-col gap-2 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-4 sm:py-3">
            <div className="flex min-w-0 items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setView(mods.perfilComercial ? 'perfil' : view);
                  setActiveCategory('Todos');
                  setSearchTerm('');
                }}
                className="flex min-w-0 items-center gap-2.5 text-left cursor-pointer"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#f3d48b] to-[#c99636] text-black font-black shadow-lg shadow-[#d9aa4f]/25 sm:h-9 sm:w-9">
                  {tenant.logoUrl ? (
                    <img src={tenant.logoUrl} alt={tenant.name} className="h-8 w-8 rounded-xl object-cover sm:h-9 sm:w-9" />
                  ) : (
                    <Scissors className="h-4 w-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-white leading-tight">{tenant.name}</p>
                  <p className="truncate text-[11px] text-[#d9aa4f]">{tenant.city}</p>
                </div>
              </button>
              {mods.perfilComercial && (
                <button
                  type="button"
                  onClick={() => setView('perfil')}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-zinc-200 hover:bg-white/10 sm:hidden"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Volver
                </button>
              )}
            </div>

            <nav className="bf-no-scroll flex w-full items-center justify-between gap-1 overflow-x-auto rounded-full border border-white/10 bg-white/5 p-1 sm:w-auto sm:justify-start">
              {mods.perfilComercial && (
                <button
                  type="button"
                  onClick={() => setView('perfil')}
                  className="rounded-full px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:text-white cursor-pointer"
                >
                  Inicio
                </button>
              )}
              {mods.reservas && (
                <button
                  type="button"
                  onClick={() => {
                    setView('reservas');
                    if (step === 5) setStep(1);
                  }}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    view === 'reservas' ? 'bg-[#d9aa4f] text-black' : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  Reservar
                </button>
              )}
              {mods.catalogo && (
                <button
                  type="button"
                  onClick={() => {
                    setView('catalogo');
                    setActiveCategory('Todos');
                  }}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    view === 'catalogo' ? 'bg-[#d9aa4f] text-black' : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  Servicios
                </button>
              )}
              {mods.tienda && (
                <button
                  type="button"
                  onClick={() => {
                    setView('tienda');
                    setActiveCategory('Todos');
                  }}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    view === 'tienda' ? 'bg-[#d9aa4f] text-black' : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  Tienda
                </button>
              )}
            </nav>
          </div>
        </header>
      )}

      {/* ===================================================================== */}
      {/* 1. PERFIL COMERCIAL (3 Plantillas Fieles + Fondo Mate Borroso)         */}
      {/* ===================================================================== */}
      {view === 'perfil' && (
        <main
          className="relative min-h-screen w-full max-w-full overflow-x-clip px-3 py-6 md:py-12"
          style={{
            backgroundColor: theme.bgColor,
            color: isLight ? '#0F172A' : '#F8FAFC',
          }}
        >
          {/* Changeable Matte Blurred Background Layer */}
          {theme.bgImageUrl && (
            <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
              <img
                src={theme.bgImageUrl}
                alt=""
                className="h-full w-full object-cover"
                style={{
                  filter: `blur(${theme.bgBlur}px) saturate(1.04)`,
                  transform: 'scale(1.14)',
                }}
              />
            </div>
          )}
          <div
            className="pointer-events-none fixed inset-0 z-0"
            style={{
              background: theme.bgImageUrl
                ? `radial-gradient(90% 42% at 50% 0, ${hexToRgba(accent, isLight ? 0.14 : 0.2)}, transparent 72%), ${hexToRgba(theme.bgColor, theme.bgOverlay / 100)}`
                : `radial-gradient(90% 42% at 50% 0, ${hexToRgba(accent, isLight ? 0.14 : 0.22)}, transparent 70%), ${theme.bgColor}`,
              backdropFilter: theme.bgImageUrl ? 'blur(4px)' : undefined,
            }}
          />

          {/* Main Template Card */}
          <div
            className="relative z-10 mx-auto flex max-w-[440px] flex-col items-center overflow-hidden rounded-[30px] text-center"
            style={{
              border: isPro || isMono
                ? '1.5px solid rgba(15, 23, 42, 0.12)'
                : isNoir
                  ? '1.5px solid rgba(255, 255, 255, 0.28)'
                  : `2px solid ${hexToRgba(accent, isKing ? 0.8 : 0.72)}`,
              backgroundColor: isMono
                ? hexToRgba('#FFFFFF', theme.bgImageUrl ? 0.85 : 0.98)
                : isLight
                  ? hexToRgba(theme.bgColor, theme.bgImageUrl ? 0.72 : 0.92)
                  : isNoir
                    ? hexToRgba('#060608', theme.bgImageUrl ? 0.65 : 0.94)
                    : hexToRgba(theme.bgColor, theme.bgImageUrl ? 0.58 : 0.84),
              backdropFilter: 'blur(20px)',
              boxShadow: isKing
                ? `0 0 42px -6px ${hexToRgba(accent, 0.45)}, inset 0 0 28px -12px ${hexToRgba(accent, 0.28)}`
                : isNoir
                  ? '0 24px 60px -15px rgba(0, 0, 0, 0.85), inset 0 0 36px -16px rgba(255, 255, 255, 0.14)'
                  : isPro || isMono
                    ? '0 24px 55px -20px rgba(15, 23, 42, 0.22)'
                    : `0 24px 55px -18px ${hexToRgba(accent, 0.28)}`,
            }}
          >
            {/* TEMPLATE 5 (Noir Plata): Diagonal metallic silver/white corner stripes */}
            {isNoir && (
              <>
                <div
                  className="pointer-events-none absolute -left-14 top-4 h-8 w-52 -rotate-45 opacity-90"
                  style={{
                    background: 'repeating-linear-gradient(90deg, #F4F4F5 0 14px, #09090B 14px 28px)',
                  }}
                />
                <div
                  className="pointer-events-none absolute -right-14 bottom-5 h-7 w-52 -rotate-45 opacity-80"
                  style={{
                    background: 'repeating-linear-gradient(90deg, #E4E4E7 0 12px, #09090B 12px 24px)',
                  }}
                />
              </>
            )}
            {/* TEMPLATE 1 (Oro Negro): Top-left vertical gold-black barber stripe */}
            {theme.preset === 'oro-negro' && (
              <div
                className="pointer-events-none absolute left-0 top-0 h-56 w-5 opacity-85"
                style={{
                  background: `repeating-linear-gradient(-45deg, ${accent} 0 10px, #09090b 10px 20px)`,
                  borderRight: `1px solid ${hexToRgba(accent, 0.5)}`,
                }}
              />
            )}

            {/* TEMPLATE 2 (Barber Pro): Top-left diagonal tricolor barber-pole corner */}
            {isPro && (
              <div
                className="pointer-events-none absolute -left-14 top-4 h-7 w-48 -rotate-45 shadow-sm"
                style={{
                  background:
                    'repeating-linear-gradient(90deg, #DC2626 0 18px, #FFFFFF 18px 34px, #1E3A8A 34px 52px, #FFFFFF 52px 68px)',
                }}
              />
            )}

            {/* TEMPLATE 3 (Barber King): Top-right subtle neon barber-pole strip */}
            {isKing && (
              <div
                className="pointer-events-none absolute right-0 top-0 h-52 w-4 opacity-80"
                style={{
                  background:
                    'repeating-linear-gradient(-45deg, #DC2626 0 10px, #FFFFFF 10px 18px, #0EA5E9 18px 28px, #FFFFFF 28px 36px)',
                  boxShadow: `0 0 16px ${hexToRgba(accent, 0.5)}`,
                }}
              />
            )}

            <div className="relative z-10 flex w-full flex-col items-center px-6 pt-8 pb-6">
              {/* Hero Circular Emblem (matches template design even when bannerUrl is set) */}
              {(() => {
                const heroImage = tenant.logoUrl || tenant.bannerUrl;
                return (
                  <div className="relative">
                    {heroImage ? (
                      <div
                        className="h-32 w-32 overflow-hidden rounded-full"
                        style={{
                          border: `2.5px solid ${accent}`,
                          backgroundColor: isLight ? '#FFFFFF' : '#070709',
                          boxShadow: isKing
                            ? `0 0 28px ${hexToRgba(accent, 0.55)}`
                            : `0 14px 32px -10px ${hexToRgba(accent, 0.45)}`,
                        }}
                      >
                        <img
                          src={heroImage}
                          alt={tenant.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-center"
                        />
                      </div>
                    ) : (
                      <div
                        className="flex h-32 w-32 items-center justify-center rounded-full"
                        style={{
                          border: `2.5px solid ${accent}`,
                          backgroundColor: isLight ? '#FFFFFF' : '#0B0B0D',
                          color: accent,
                          boxShadow: isKing
                            ? `0 0 28px ${hexToRgba(accent, 0.55)}`
                            : `0 14px 32px -10px ${hexToRgba(accent, 0.45)}`,
                        }}
                      >
                        <Scissors className="h-12 w-12" />
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Template-specific script tagline accent */}
              <p
                className="mt-3 font-serif italic text-base bf-rise"
                style={{
                  color: isLight ? '#334155' : accent,
                  textShadow: isKing ? `0 0 14px ${hexToRgba(accent, 0.85)}` : undefined,
                }}
              >
                {tenant.tagline}
              </p>
              {isPro && (
                <div className="mt-1 h-1 w-28 rounded-full bg-red-600/90" />
              )}
              {isMono && (
                <div className="mt-2 h-[2px] w-28 rounded-full bg-zinc-950" />
              )}

              {/* Shop Title */}
              <h1
                className={`mt-3 text-3xl font-extrabold bf-rise ${
                  theme.preset === 'oro-negro'
                    ? 'font-serif tracking-tight'
                    : isNoir
                      ? 'font-serif uppercase tracking-[0.2em]'
                      : isMono
                        ? 'font-sans uppercase tracking-[0.06em]'
                        : 'font-sans tracking-tight'
                }`}
                style={{
                  color: theme.preset === 'oro-negro' ? accent : isLight ? '#09090B' : '#FFFFFF',
                }}
              >
                {tenant.name}
              </h1>

              {/* Spaced subtitle */}
              <p
                className="mt-1 text-[11px] font-bold uppercase tracking-[0.26em] bf-rise"
                style={{
                  color: isLight ? '#334155' : hexToRgba(accent, 0.88),
                }}
              >
                {theme.cardSubtitle || bizCopy.defaultSubtitle}
              </p>

              {/* Description */}
              <p
                className="mt-2.5 max-w-xs text-xs leading-relaxed bf-rise"
                style={{
                  color: isLight ? '#334155' : 'rgba(241, 245, 249, 0.84)',
                }}
              >
                {theme.cardBio
                  ? theme.cardBio
                  : info?.description && !(bizCopy.type !== 'barberia' && /barber[ií]a/i.test(info.description))
                    ? info.description
                    : bizCopy.type !== 'barberia'
                      ? bizCopy.defaultBio
                      : `${tenant.city}${info?.open_time ? ` · ${info.open_time} - ${info.close_time}` : ''}`}
              </p>

              {/* Social Circles Row */}
              {socials.length > 0 && (
                <div className="mt-5 flex flex-wrap justify-center gap-3 bf-rise">
                  {socials.map((s) => (
                    <a
                      key={s.id}
                      href={s.url}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={s.label}
                      className="flex h-10 w-10 items-center justify-center rounded-full transition-all hover:-translate-y-0.5"
                      style={
                        isPro || isMono
                          ? {
                              backgroundColor: isMono ? '#09090B' : accent,
                              color: '#FFFFFF',
                              boxShadow: '0 6px 14px -5px rgba(15, 23, 42, 0.4)',
                            }
                          : isNoir
                            ? {
                                border: '1.5px solid rgba(255, 255, 255, 0.9)',
                                backgroundColor: 'rgba(9, 9, 11, 0.85)',
                                color: '#FFFFFF',
                                boxShadow: '0 0 14px rgba(255, 255, 255, 0.25)',
                              }
                            : {
                                border: `1.5px solid ${hexToRgba(accent, isKing ? 0.85 : 0.72)}`,
                                backgroundColor: hexToRgba(theme.bgColor, 0.55),
                                color: isKing ? '#FFFFFF' : accent,
                                boxShadow: isKing ? `0 0 14px ${hexToRgba(accent, 0.45)}` : undefined,
                              }
                      }
                    >
                      {socialIcon(s.platform)}
                    </a>
                  ))}
                </div>
              )}

              {/* Pill Buttons (Exact 3 Template Styles + Matte Glass) */}
              <div className="mt-6 flex w-full flex-col gap-3">
                {mods.reservas && (
                  <button
                    type="button"
                    onClick={() => {
                      setView('reservas');
                      setStep(1);
                    }}
                    style={{
                      animationDelay: '60ms',
                      border: isLight ? '1.5px solid rgba(15, 23, 42, 0.14)' : `1.5px solid ${hexToRgba(accent, 0.75)}`,
                      backgroundColor: isLight ? 'rgba(255, 255, 255, 0.94)' : hexToRgba(theme.bgColor, 0.78),
                      color: isLight ? '#0F172A' : '#FFFFFF',
                      backdropFilter: 'blur(14px)',
                      boxShadow: isKing
                        ? `0 0 18px -4px ${hexToRgba(accent, 0.55)}`
                        : isPro
                          ? '0 8px 20px -10px rgba(15, 23, 42, 0.25)'
                          : `0 8px 20px -10px ${hexToRgba(accent, 0.35)}`,
                    }}
                    className="bf-rise flex min-h-[60px] w-full items-center rounded-full px-5 transition-all hover:scale-[1.01] active:scale-[0.985] cursor-pointer"
                  >
                    <span className="flex h-9 w-9 items-center justify-center" style={{ color: accent }}>
                      <Calendar className="h-5 w-5" />
                    </span>
                    <span className="flex-1 text-center">
                      <span className="block text-sm font-bold tracking-wide">Reservar Cita</span>
                      <span className="block text-[11px] opacity-70">{bizCopy.bookSubtitle}</span>
                    </span>
                    <ChevronRight className="h-4 w-4 opacity-70" />
                  </button>
                )}

                {mods.catalogo && (
                  <button
                    type="button"
                    onClick={() => {
                      setView('catalogo');
                      setActiveCategory('Todos');
                    }}
                    style={{
                      animationDelay: '120ms',
                      border: isLight ? '1.5px solid rgba(15, 23, 42, 0.14)' : `1.5px solid ${hexToRgba(accent, 0.75)}`,
                      backgroundColor: isLight ? 'rgba(255, 255, 255, 0.94)' : hexToRgba(theme.bgColor, 0.78),
                      color: isLight ? '#0F172A' : '#FFFFFF',
                      backdropFilter: 'blur(14px)',
                      boxShadow: isKing
                        ? `0 0 16px -5px ${hexToRgba(accent, 0.45)}`
                        : isPro
                          ? '0 8px 18px -10px rgba(15, 23, 42, 0.2)'
                          : undefined,
                    }}
                    className="bf-rise flex min-h-[60px] w-full items-center rounded-full px-5 transition-all hover:scale-[1.01] active:scale-[0.985] cursor-pointer"
                  >
                    <span className="flex h-9 w-9 items-center justify-center" style={{ color: accent }}>
                      <Scissors className="h-5 w-5" />
                    </span>
                    <span className="flex-1 text-center">
                      <span className="block text-sm font-bold tracking-wide">Nuestros Servicios</span>
                      <span className="block text-[11px] opacity-70">{services.length} servicios disponibles</span>
                    </span>
                    <ChevronRight className="h-4 w-4 opacity-70" />
                  </button>
                )}

                {mods.tienda && (
                  <button
                    type="button"
                    onClick={() => {
                      setView('tienda');
                      setActiveCategory('Todos');
                    }}
                    style={{
                      animationDelay: '180ms',
                      border: isLight ? '1.5px solid rgba(15, 23, 42, 0.14)' : `1.5px solid ${hexToRgba(accent, 0.75)}`,
                      backgroundColor: isLight ? 'rgba(255, 255, 255, 0.94)' : hexToRgba(theme.bgColor, 0.78),
                      color: isLight ? '#0F172A' : '#FFFFFF',
                      backdropFilter: 'blur(14px)',
                      boxShadow: isKing
                        ? `0 0 16px -5px ${hexToRgba(accent, 0.45)}`
                        : isPro
                          ? '0 8px 18px -10px rgba(15, 23, 42, 0.2)'
                          : undefined,
                    }}
                    className="bf-rise flex min-h-[60px] w-full items-center rounded-full px-5 transition-all hover:scale-[1.01] active:scale-[0.985] cursor-pointer"
                  >
                    <span className="flex h-9 w-9 items-center justify-center" style={{ color: accent }}>
                      <ShoppingBag className="h-5 w-5" />
                    </span>
                    <span className="flex-1 text-center">
                      <span className="block text-sm font-bold tracking-wide">Tienda Online</span>
                      <span className="block text-[11px] opacity-70">{bizCopy.storeSubtitle} ({products.length})</span>
                    </span>
                    <ChevronRight className="h-4 w-4 opacity-70" />
                  </button>
                )}

                {mods.fidelizacion && (
                  <a
                    href={`/b/${tenant.slug}/fidelizacion`}
                    style={{
                      animationDelay: '215ms',
                      border: isLight ? '1.5px solid rgba(15, 23, 42, 0.14)' : `1.5px solid ${hexToRgba(accent, 0.75)}`,
                      backgroundColor: isLight ? 'rgba(255, 255, 255, 0.94)' : hexToRgba(theme.bgColor, 0.78),
                      color: isLight ? '#0F172A' : '#FFFFFF',
                      backdropFilter: 'blur(14px)',
                      boxShadow: isKing
                        ? `0 0 16px -5px ${hexToRgba(accent, 0.45)}`
                        : isPro
                          ? '0 8px 18px -10px rgba(15, 23, 42, 0.2)'
                          : undefined,
                    }}
                    className="bf-rise flex min-h-[60px] w-full items-center rounded-full px-5 transition-all hover:scale-[1.01] active:scale-[0.985]"
                  >
                    <span className="flex h-9 w-9 items-center justify-center" style={{ color: accent }}>
                      <Award className="h-5 w-5" />
                    </span>
                    <span className="flex-1 text-center">
                      <span className="block text-sm font-bold tracking-wide">Tarjeta de Sellos VIP</span>
                      <span className="block text-[11px] opacity-70">Acumula sellos y gana servicios gratis</span>
                    </span>
                    <ChevronRight className="h-4 w-4 opacity-70" />
                  </a>
                )}

                {mods.resenas && (
                  <a
                    href={`/b/${tenant.slug}/resenas`}
                    style={{
                      animationDelay: '225ms',
                      border: isLight ? '1.5px solid rgba(15, 23, 42, 0.14)' : `1.5px solid ${hexToRgba(accent, 0.75)}`,
                      backgroundColor: isLight ? 'rgba(255, 255, 255, 0.94)' : hexToRgba(theme.bgColor, 0.78),
                      color: isLight ? '#0F172A' : '#FFFFFF',
                      backdropFilter: 'blur(14px)',
                      boxShadow: isKing
                        ? `0 0 16px -5px ${hexToRgba(accent, 0.45)}`
                        : isPro
                          ? '0 8px 18px -10px rgba(15, 23, 42, 0.2)'
                          : undefined,
                    }}
                    className="bf-rise flex min-h-[60px] w-full items-center rounded-full px-5 transition-all hover:scale-[1.01] active:scale-[0.985]"
                  >
                    <span className="flex h-9 w-9 items-center justify-center" style={{ color: accent }}>
                      <Star className="h-5 w-5" />
                    </span>
                    <span className="flex-1 text-center">
                      <span className="block text-sm font-bold tracking-wide">Déjanos tu Reseña</span>
                      <span className="block text-[11px] opacity-70">Califica tu experiencia en 10 segundos</span>
                    </span>
                    <ChevronRight className="h-4 w-4 opacity-70" />
                  </a>
                )}

                {socials.map((s, idx) => (
                  <a
                    key={s.id}
                    href={s.url}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      animationDelay: `${230 + idx * 55}ms`,
                      border: isLight ? '1.5px solid rgba(15, 23, 42, 0.14)' : `1.5px solid ${hexToRgba(accent, 0.75)}`,
                      backgroundColor: isLight ? 'rgba(255, 255, 255, 0.94)' : hexToRgba(theme.bgColor, 0.78),
                      color: isLight ? '#0F172A' : '#F8FAFC',
                      backdropFilter: 'blur(14px)',
                      boxShadow: isKing
                        ? `0 0 14px -6px ${hexToRgba(accent, 0.4)}`
                        : isPro
                          ? '0 6px 14px -10px rgba(15, 23, 42, 0.18)'
                          : undefined,
                    }}
                    className="bf-rise flex min-h-[56px] w-full items-center rounded-full px-5 transition-all hover:scale-[1.01] active:scale-[0.985]"
                  >
                    <span className="flex h-9 w-9 items-center justify-center" style={{ color: accent }}>
                      {socialIcon(s.platform)}
                    </span>
                    <span className="flex-1 text-center">
                      <span className="block text-sm font-semibold">{s.label}</span>
                      {s.handle && <span className="block text-[11px] opacity-65">{s.handle}</span>}
                    </span>
                    <ChevronRight className="h-4 w-4 opacity-60" />
                  </a>
                ))}
              </div>

              <div className="mt-5 flex justify-center">
                <InstallAppButton appName={tenant.name} logoUrl={tenant.logoUrl} accentColor={accent} variant="pill" />
              </div>

              {info?.address && (
                <p className="mt-5 flex items-center gap-1.5 text-[11px] opacity-75">
                  <MapPin className="h-3.5 w-3.5" style={{ color: accent }} /> {info.address}
                </p>
              )}
            </div>

            {/* Signature Bottom Bars (Exact 3 Templates) */}
            {theme.preset === 'oro-negro' && (
              <div
                className="relative flex w-full items-center justify-center py-3 text-xs font-extrabold uppercase tracking-[0.2em]"
                style={{
                  background: `linear-gradient(90deg, ${hexToRgba(accent, 0.85)}, ${accent}, ${hexToRgba(accent, 0.85)})`,
                  color: '#140E02',
                }}
              >
                <span className="mr-3 h-px w-8 bg-black/40" />
                {tenant.name}
                <span className="ml-3 h-px w-8 bg-black/40" />
              </div>
            )}

            {isPro && (
              <div className="w-full space-y-2 pt-1">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-slate-700">
                  — ESTILO EN CADA DETALLE —
                </p>
                <div
                  className="h-3 w-full"
                  style={{
                    background:
                      'repeating-linear-gradient(-45deg, #DC2626 0 18px, #FFFFFF 18px 34px, #1E3A8A 34px 52px, #FFFFFF 52px 68px)',
                  }}
                />
              </div>
            )}

            {isKing && (
              <div className="flex w-full items-center gap-3 px-6 pb-6 pt-1">
                <div
                  className="h-px flex-1"
                  style={{
                    backgroundColor: accent,
                    boxShadow: `0 0 10px ${accent}`,
                  }}
                />
                <span
                  className="text-xs font-extrabold uppercase tracking-[0.22em]"
                  style={{ color: '#FFFFFF', textShadow: `0 0 12px ${accent}` }}
                >
                  {tenant.name}
                </span>
                <div
                  className="h-px flex-1"
                  style={{
                    backgroundColor: accent,
                    boxShadow: `0 0 10px ${accent}`,
                  }}
                />
              </div>
            )}

            {isNoir && (
              <div className="w-full space-y-1.5 px-6 pb-6 pt-1">
                <div className="flex items-center gap-3">
                  <div className="h-px flex-1 bg-white/60" />
                  <Scissors className="h-4 w-4 text-white" />
                  <div className="h-px flex-1 bg-white/60" />
                </div>
                <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-white">
                  {tenant.name}
                </p>
                <p className="text-[9px] font-semibold uppercase tracking-[0.26em] text-zinc-400">
                  ESTILO · CALIDAD · CONFIANZA
                </p>
              </div>
            )}
          </div>
        </main>
      )}

      {/* ===================================================================== */}
      {/* 2. SISTEMA DE RESERVAS ANIMADO (Diseño fiel a reservas.css en dorado)  */}
      {/* ===================================================================== */}
      {view === 'reservas' && mods.reservas && (
        <main
          className="min-h-[calc(100vh-61px)] w-full max-w-full overflow-x-clip px-3 pb-14 pt-4 sm:px-4"
          style={{
            background: palIsLight
              ? `linear-gradient(180deg, ${hexToRgba(activePal.accent, 0.14)} 0%, ${activePal.bg} 220px)`
              : `linear-gradient(180deg, ${hexToRgba(activePal.accent, 0.22)} 0%, ${activePal.bg} 320px)`,
          }}
        >
          <div className="mx-auto max-w-4xl">
            {/* Client self-cancel bar */}
            {step <= 4 && (
              <div className="mb-4">
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setManageOpen((v) => !v);
                      if (!lookupPhone && clientPhone) setLookupPhone(clientPhone);
                    }}
                    className="rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-[11px] font-semibold text-zinc-300 hover:border-[#d9aa4f]/50 hover:text-white cursor-pointer transition-colors"
                  >
                    {manageOpen ? 'Cerrar gestión de mi turno' : '¿Ya tienes turno? Ver o anular mi reserva'}
                  </button>
                </div>
                {manageOpen && (
                  <div className="mt-2.5 rounded-2xl border border-white/15 bg-[#18181B]/95 p-4 space-y-3">
                    <p className="text-xs text-zinc-300">
                      Solo se permite <strong>1 reserva activa por día</strong>. Si deseas cambiar de horario, anula tu turno actual aquí:
                    </p>
                    <form onSubmit={lookupMyBookings} className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="tel"
                        value={lookupPhone}
                        onChange={(e) => setLookupPhone(e.target.value)}
                        placeholder="Ingresa tu WhatsApp (Ej. 999 888 777)"
                        className="flex-1 rounded-xl border border-white/15 bg-black/40 px-3.5 py-2 text-xs text-white focus:border-[#d9aa4f] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={lookupBusy}
                        className="rounded-xl bg-[#d9aa4f] px-4 py-2 text-xs font-bold text-black hover:opacity-90 disabled:opacity-50 cursor-pointer"
                      >
                        {lookupBusy ? 'Buscando...' : 'Buscar mi cita'}
                      </button>
                    </form>
                    {lookupMsg && <p className="text-xs text-amber-300">{lookupMsg}</p>}
                    {myBookings.length > 0 && (
                      <div className="space-y-2">
                        {myBookings.map((mb) => (
                          <div key={mb.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/35 px-3.5 py-2.5">
                            <div className="text-xs">
                              <p className="font-bold text-white">
                                {mb.date} · {mb.time} — {mb.serviceName}
                              </p>
                              <p className="text-[11px] text-zinc-400">Especialista: {mb.barberName} · {mb.status}</p>
                            </div>
                            <button
                              type="button"
                              disabled={cancellingId === mb.id}
                              onClick={() => cancelClientBooking(mb.id, lookupPhone)}
                              className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-300 hover:bg-rose-500/25 disabled:opacity-50 cursor-pointer"
                            >
                              {cancellingId === mb.id ? 'Anulando...' : 'Anular reserva'}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* 4-step progress bar */}
            {step <= 4 && (
              <div className="mb-5 flex items-center gap-2">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                      n <= step ? 'bg-[#d9aa4f] shadow-[0_0_10px_rgba(217,170,79,0.5)]' : 'bg-white/15'
                    }`}
                  />
                ))}
              </div>
            )}

            {/* STEP 1: BARBER HERO + VERTICAL NAME + ANIMATED CIRCULAR PICKER */}
            {step === 1 && (
              <div className="grid items-center gap-8 md:grid-cols-12 bf-rise">
                <div className="md:col-span-7">
                  <div
                    key={swapKey}
                    data-keep-colors="true"
                    className="relative h-[430px] md:h-[520px] overflow-hidden rounded-[28px] shadow-xl border border-[#d9aa4f]/30"
                    style={{
                      background: `linear-gradient(145deg, ${hexToRgba(activePal.accent, 0.35)} 0%, #141418 55%, #09090B 100%)`,
                    }}
                  >
                    {currentBarber?.imageUrl ? (
                      <img
                        src={currentBarber.imageUrl}
                        alt={currentBarber.name}
                        referrerPolicy="no-referrer"
                        className="bf-swap-img absolute inset-0 h-full w-full object-cover object-top"
                      />
                    ) : (
                      <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center">
                        {tenant.logoUrl ? (
                          <img
                            src={tenant.logoUrl}
                            alt={tenant.name}
                            referrerPolicy="no-referrer"
                            className="h-28 w-28 rounded-3xl object-cover shadow-2xl border-2"
                            style={{ borderColor: activePal.accent }}
                          />
                        ) : (
                          <div
                            className="flex h-28 w-28 items-center justify-center rounded-3xl text-4xl font-black shadow-2xl"
                            style={{ backgroundColor: activePal.accent, color: activePal.textOnAccent }}
                          >
                            {(currentBarber?.initials || tenant.name.slice(0, 2)).toUpperCase()}
                          </div>
                        )}
                      </div>
                    )}
                    <div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(90deg, rgba(0,0,0,0.55), transparent 52%), linear-gradient(transparent 48%, rgba(0,0,0,0.88))',
                      }}
                    />
                    <div data-keep-colors="true" className="bf-vname bf-slide-n pointer-events-none absolute left-3 top-4 max-h-[calc(100%-115px)] overflow-hidden text-4xl md:text-5xl text-white/90 drop-shadow-[0_2px_20px_rgba(0,0,0,0.6)]">
                      {(currentBarber?.name || 'EQUIPO').split(' ')[0]}
                    </div>
                    <div data-keep-colors="true" className="bf-slide-n absolute bottom-5 left-5 right-24">
                      <p className="text-xl md:text-2xl font-black italic uppercase tracking-tight text-white">
                        {currentBarber?.name || 'Especialista disponible'}
                      </p>
                      <p className="text-xs md:text-sm text-[#f3d48b]">{currentBarber?.specialty || 'Especialista'}</p>
                    </div>
                    <div data-keep-colors="true" className="absolute bottom-5 right-4 rounded-full bg-black/65 px-3 py-1 text-xs font-bold text-[#f3d48b] backdrop-blur-md border border-[#d9aa4f]/40">
                      ★ {currentBarber?.rating?.toFixed(1) || '4.9'}
                    </div>
                  </div>
                </div>

                <div className="md:col-span-5 space-y-5">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#d9aa4f]">Paso 1 de 4</p>
                    <h2 className="mt-1 text-2xl md:text-3xl font-black italic uppercase text-white">
                      Elige tu especialista
                    </h2>
                    <p className="mt-1 text-sm text-zinc-400">
                      Toca una foto para cambiar de especialista antes de ver sus horarios libres.
                    </p>
                  </div>

                  {/* Animated circular picker */}
                  <div className="bf-no-scroll flex items-center gap-3 overflow-x-auto py-3 px-1">
                    {barbers.map((b, i) => {
                      const active = i === barberIdx;
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => selectBarber(i)}
                          className={`flex flex-none flex-col items-center gap-2 transition-opacity cursor-pointer ${
                            active ? 'opacity-100' : 'opacity-60 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={b.imageUrl || FALLBACK_BARBER_PHOTOS[i % FALLBACK_BARBER_PHOTOS.length]}
                            alt={b.name}
                            className={`h-16 w-16 rounded-full object-cover object-top transition-all duration-300 ${
                              active
                                ? 'scale-110 border-[3px] border-[#d9aa4f] shadow-[0_8px_22px_-4px_rgba(217,170,79,0.75)]'
                                : 'border-2 border-white/15'
                            }`}
                          />
                          <span className="max-w-[74px] truncate text-xs font-semibold text-zinc-200">
                            {b.name.split(' ')[0]}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="group flex min-h-[56px] w-full items-center justify-between rounded-2xl bg-gradient-to-r from-[#d9aa4f] to-[#f3d48b] px-6 text-base font-black italic uppercase text-black shadow-[0_12px_26px_-10px_rgba(217,170,79,0.8)] transition-all hover:brightness-105 active:scale-[0.98] cursor-pointer"
                  >
                    <span>Elegir servicio</span>
                    <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: SERVICE CARDS WITH EXPANDABLE CUT PHOTO */}
            {step === 2 && (
              <div className="mx-auto max-w-2xl space-y-5 bf-rise">
                {/* Selected barber pill */}
                <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.05] p-3">
                  <img
                    src={currentBarber?.imageUrl || FALLBACK_BARBER_PHOTOS[barberIdx % FALLBACK_BARBER_PHOTOS.length]}
                    alt={currentBarber?.name || bizCopy.staffSingular}
                    className="h-12 w-12 rounded-xl object-cover object-top"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] uppercase tracking-wider text-zinc-400">{bizCopy.chosenStaff}</p>
                    <p className="truncate font-black italic uppercase text-white">{currentBarber?.name}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="text-xs font-bold text-[#d9aa4f] hover:underline cursor-pointer"
                  >
                    Cambiar
                  </button>
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#d9aa4f]">Paso 2 de 4</p>
                  <h2 className="mt-1 text-2xl font-black italic uppercase text-white">¿Qué te hacemos hoy?</h2>
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                  {services.map((s, idx) => {
                    const active = s.id === (currentService?.id || '');
                    const hasPhoto = Boolean(s.imageUrl && s.imageUrl.trim());
                    const hasDesc = Boolean(s.description && s.description.trim());
                    const priceLabel = Number(s.price) > 0 ? `S/ ${s.price}` : 'A consultar';
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setSelectedServiceId(s.id)}
                        className={`overflow-hidden rounded-2xl border text-left transition-all cursor-pointer ${
                          active
                            ? 'border-[#d9aa4f] bg-[#d9aa4f]/10 shadow-[0_10px_26px_-14px_rgba(217,170,79,0.9)]'
                            : 'border-white/10 bg-white/[0.04] hover:border-[#d9aa4f]/50'
                        }`}
                      >
                        <div className="flex items-center gap-3 p-4">
                          <span
                            className={`h-5 w-5 flex-none rounded-full border-2 ${
                              active ? 'border-[#d9aa4f] bg-[#d9aa4f] shadow-[inset_0_0_0_3px_#0B0B0D]' : 'border-[#d9aa4f]/60'
                            }`}
                          />
                          <div className="flex-1 min-w-0">
                            <p className="font-black italic uppercase text-sm text-white">{s.name}</p>
                            <p className="text-xs text-zinc-400">{s.durationMin} min · {s.category}</p>
                          </div>
                          <span className="text-base font-black text-[#d9aa4f] whitespace-nowrap">{priceLabel}</span>
                        </div>
                        {active && hasPhoto && (
                          <div className="relative h-40 w-full bf-rise">
                            <img src={s.imageUrl} alt={s.name} className="h-full w-full object-cover" />
                            {hasDesc && (
                              <div data-keep-colors="true" className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-3">
                                <p className="text-xs text-zinc-200 line-clamp-2">{s.description}</p>
                              </div>
                            )}
                          </div>
                        )}
                        {active && !hasPhoto && hasDesc && (
                          <div className="px-4 pb-3.5 text-xs text-zinc-300">{s.description}</div>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="rounded-2xl border border-white/15 px-5 py-3.5 text-sm font-semibold text-zinc-300 hover:text-white cursor-pointer"
                  >
                    Atrás
                  </button>
                  <button
                    type="button"
                    disabled={!currentService}
                    onClick={() => setStep(3)}
                    className="group flex flex-1 items-center justify-between rounded-2xl bg-gradient-to-r from-[#d9aa4f] to-[#f3d48b] px-6 py-3.5 text-base font-black italic uppercase text-black shadow-[0_12px_26px_-10px_rgba(217,170,79,0.8)] cursor-pointer"
                  >
                    <span>Elegir día y hora</span>
                    <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: DAY STRIP + AVAILABLE TIME SLOTS */}
            {step === 3 && (
              <div className="mx-auto max-w-2xl space-y-5 bf-rise">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#d9aa4f]">Paso 3 de 4</p>
                  <h2 className="mt-1 text-2xl font-black italic uppercase text-white">Elige fecha y hora</h2>
                </div>

                <div>
                  <p className="mb-2 border-l-4 border-[#d9aa4f] pl-2.5 text-xs font-extrabold italic uppercase text-zinc-300">
                    Día
                  </p>
                  <div className="bf-no-scroll flex gap-2.5 overflow-x-auto pb-2">
                    {days.map((d) => {
                      const on = d.iso === selectedDate;
                      return (
                        <button
                          key={d.iso}
                          type="button"
                          onClick={() => {
                            setSelectedDate(d.iso);
                            setSelectedTime('');
                          }}
                          className={`flex w-16 flex-none flex-col items-center rounded-2xl border py-2.5 transition-all active:scale-95 cursor-pointer ${
                            on
                              ? 'border-[#d9aa4f] bg-[#d9aa4f] text-black shadow-lg shadow-[#d9aa4f]/30'
                              : 'border-white/10 bg-white/[0.05] text-zinc-200 hover:border-[#d9aa4f]/50'
                          }`}
                        >
                          <span className="text-[10px] font-bold uppercase">{d.dayShort}</span>
                          <span className="text-xl font-black italic">{d.dayNum}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <p className="border-l-4 border-[#d9aa4f] pl-2.5 text-xs font-extrabold italic uppercase text-zinc-300">
                      Horarios disponibles
                    </p>
                    {info?.lunch_enabled !== false && (
                      <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-400">
                        Almuerzo: {info?.lunch_start || '13:00'} – {info?.lunch_end || '14:00'}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                    {availableTimeSlots.map((t) => {
                      const busy = takenSet.has(`${selectedDate}|${t}`);
                      const on = selectedTime === t;
                      return (
                        <button
                          key={t}
                          type="button"
                          disabled={busy}
                          onClick={() => setSelectedTime(t)}
                          className={`min-h-[48px] rounded-xl border text-sm font-black italic transition-all ${
                            busy
                              ? 'border-white/5 bg-white/[0.02] text-zinc-600 line-through opacity-40 cursor-not-allowed'
                              : on
                                ? 'border-[#d9aa4f] bg-[#d9aa4f] text-black shadow-lg shadow-[#d9aa4f]/30 cursor-pointer'
                                : 'border-white/10 bg-white/[0.05] text-white hover:border-[#d9aa4f] active:scale-95 cursor-pointer'
                          }`}
                        >
                          {t}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="rounded-2xl border border-white/15 px-5 py-3.5 text-sm font-semibold text-zinc-300 hover:text-white cursor-pointer"
                  >
                    Atrás
                  </button>
                  <button
                    type="button"
                    disabled={!selectedTime}
                    onClick={() => setStep(4)}
                    className="group flex flex-1 items-center justify-between rounded-2xl bg-gradient-to-r from-[#d9aa4f] to-[#f3d48b] disabled:opacity-40 px-6 py-3.5 text-base font-black italic uppercase text-black cursor-pointer"
                  >
                    <span>Ver mi ticket</span>
                    <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4: VIP TICKET + CLIENT FORM */}
            {step === 4 && (
              <div className="mx-auto grid max-w-3xl gap-6 md:grid-cols-2 items-start bf-rise">
                {/* VIP Ticket */}
                <div className="overflow-hidden rounded-[22px] border border-[#d9aa4f]/35 bg-[#141418] shadow-2xl">
                  <div
                    className="relative h-56 p-5 text-white"
                    style={{
                      background: 'linear-gradient(155deg, #d9aa4f 0%, #5c4314 55%, #121215 100%)',
                    }}
                  >
                    <div className="relative z-10">
                      <p className="text-[11px] font-bold uppercase tracking-widest text-black/80">{tenant.name}</p>
                      <p className="mt-1 text-2xl font-black italic uppercase text-white drop-shadow">
                        {currentBarber?.name || bizCopy.staffSingular}
                      </p>
                    </div>
                    <img
                      src={currentBarber?.imageUrl || FALLBACK_BARBER_PHOTOS[barberIdx % FALLBACK_BARBER_PHOTOS.length]}
                      alt={currentBarber?.name || bizCopy.staffSingular}
                      className="absolute bottom-0 right-0 h-44 w-40 object-cover object-top"
                      style={{ maskImage: 'linear-gradient(#000 72%, transparent)' }}
                    />
                    <div className="absolute bottom-3 left-5 text-4xl font-black italic text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
                      {selectedTime}
                    </div>
                  </div>
                  <div className="divide-y divide-white/10 text-sm">
                    <div className="flex justify-between px-5 py-3">
                      <span className="text-zinc-400">Servicio</span>
                      <span className="font-semibold text-white">{currentService?.name}</span>
                    </div>
                    <div className="flex justify-between px-5 py-3">
                      <span className="text-zinc-400">Fecha</span>
                      <span className="font-semibold text-white">{selectedDate}</span>
                    </div>
                    <div className="flex justify-between px-5 py-3">
                      <span className="text-zinc-400">Total estimado</span>
                      <span className="font-black text-[#d9aa4f]">S/ {currentService?.price}</span>
                    </div>
                  </div>
                </div>

                {/* Form */}
                <form onSubmit={submitBooking} className="rounded-[22px] border border-white/10 bg-[#141418] p-6 space-y-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#d9aa4f]">Paso 4 de 4</p>
                    <h2 className="mt-1 text-xl font-black italic uppercase text-white">Tus datos</h2>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-zinc-300">Tu nombre completo</label>
                    <input
                      required
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="Ej. Carlos Mendoza"
                      className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-sm text-white focus:border-[#d9aa4f] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-zinc-300">Tu WhatsApp</label>
                    <input
                      required
                      value={clientPhone}
                      onChange={(e) => setClientPhone(e.target.value)}
                      placeholder="+51 999 888 777"
                      className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-sm text-white focus:border-[#d9aa4f] focus:outline-none"
                    />
                  </div>

                  {bookingError && (
                    <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300 space-y-2">
                      <p>{bookingError}</p>
                      {conflictBooking && (
                        <button
                          type="button"
                          disabled={cancellingId === conflictBooking.id}
                          onClick={() => cancelClientBooking(conflictBooking.id, clientPhone)}
                          className="w-full rounded-lg border border-amber-400/40 bg-amber-500/20 px-3 py-2 text-xs font-bold text-amber-200 hover:bg-amber-500/30 disabled:opacity-50 cursor-pointer"
                        >
                          {cancellingId === conflictBooking.id
                            ? 'Anulando reserva anterior...'
                            : `Anular mi reserva del ${conflictBooking.date} (${conflictBooking.time}) y liberar turno`}
                        </button>
                      )}
                    </div>
                  )}

                  <div className="flex gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="rounded-xl border border-white/15 px-4 py-3 text-xs font-semibold text-zinc-300 cursor-pointer"
                    >
                      Atrás
                    </button>
                    <button
                      type="submit"
                      disabled={bookingBusy}
                      className="flex-1 rounded-xl bg-gradient-to-r from-[#d9aa4f] to-[#f3d48b] py-3 text-sm font-black italic uppercase text-black shadow-lg shadow-[#d9aa4f]/30 disabled:opacity-60 cursor-pointer"
                    >
                      {bookingBusy ? 'Reservando...' : 'Confirmar Reserva'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* STEP 5: ANIMATED SUCCESS SCREEN */}
            {step === 5 && (
              <div className="mx-auto max-w-md py-10 text-center bf-rise">
                <div className="bf-pop mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-[#f3d48b] to-[#d9aa4f] text-black shadow-[0_0_30px_rgba(217,170,79,0.5)]">
                  <Check className="h-10 w-10 stroke-[3]" />
                </div>
                <h2 className="mt-6 text-3xl font-black italic uppercase text-white">¡Reserva Registrada!</h2>
                <p className="mt-2 text-sm text-zinc-300">
                  Tu turno del <strong className="text-[#d9aa4f]">{selectedDate}</strong> a las{' '}
                  <strong className="text-[#d9aa4f]">{selectedTime}</strong> con{' '}
                  <strong className="text-white">{currentBarber?.name}</strong> está <strong className="text-amber-300">pendiente de confirmación</strong>. Envía tu comprobante de adelanto por WhatsApp para apartarlo.
                </p>

                <div className="mt-7 flex flex-col gap-3">
                  {waBookingUrl && (
                    <a
                      href={waBookingUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-[#25D366] px-5 text-sm font-extrabold text-black shadow-lg"
                    >
                      <MessageCircle className="h-5 w-5" /> Enviar comprobante por WhatsApp
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setStep(1);
                      setSelectedTime('');
                      setView(mods.perfilComercial ? 'perfil' : 'reservas');
                    }}
                    className="rounded-2xl border border-white/15 py-3 text-sm font-semibold text-zinc-300 hover:text-white cursor-pointer"
                  >
                    Volver al perfil de {tenant.name}
                  </button>
                </div>
              </div>
            )}
          </div>
        </main>
      )}

      {/* ===================================================================== */}
      {/* 3. CATÁLOGO DE CORTES CON IMÁGENES (Estilo Barbería)                  */}
      {/* ===================================================================== */}
      {view === 'catalogo' && mods.catalogo && (
        <main className="mx-auto max-w-5xl px-4 pb-20 pt-6 bf-rise">
          <div className="rounded-3xl border border-[#d9aa4f]/30 bg-gradient-to-br from-[#18181B] via-[#121215] to-[#0B0B0D] p-6 md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#d9aa4f]">Nuestros Servicios</p>
                <h1 className="mt-1 text-2xl md:text-3xl font-black italic uppercase text-white">
                  Catálogo de Servicios
                </h1>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-zinc-500" />
                <input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar servicio o sección..."
                  className="w-full rounded-2xl border border-white/10 bg-black/50 pl-10 pr-4 py-2.5 text-sm text-white focus:border-[#d9aa4f] focus:outline-none"
                />
              </div>
            </div>

            <div className="bf-no-scroll mt-5 flex gap-2 overflow-x-auto">
              {cutCategories.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setActiveCategory(c)}
                  className={`flex-none rounded-full border px-4 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                    activeCategory === c
                      ? 'border-[#d9aa4f] bg-[#d9aa4f] text-black'
                      : 'border-white/10 bg-white/5 text-zinc-300 hover:border-[#d9aa4f]/50'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {(() => {
            const sectionOrder = Array.from(new Set(filteredServices.map((x) => x.category || 'Servicios')));
            const showSectionHeaders = activeCategory === 'Todos' && sectionOrder.length > 1;
            let globalIdx = 0;
            return (
              <div className="mt-6 space-y-8">
                {sectionOrder.map((secName) => {
                  const secItems = filteredServices.filter((x) => (x.category || 'Servicios') === secName);
                  return (
                    <section key={secName} className="space-y-4">
                      {showSectionHeaders && (
                        <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-2.5">
                          <div className="flex items-center gap-2.5">
                            <span className="h-5 w-1.5 rounded-full bg-[#d9aa4f]" />
                            <h2 className="text-base md:text-lg font-black uppercase tracking-wide text-white">
                              {secName}
                            </h2>
                          </div>
                          <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] font-bold text-zinc-300">
                            {secItems.length} {secItems.length === 1 ? 'servicio' : 'servicios'}
                          </span>
                        </div>
                      )}
                      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {secItems.map((s) => {
                          globalIdx++;
                          const hasPhoto = Boolean(s.imageUrl && s.imageUrl.trim());
                          const hasDesc = Boolean(s.description && s.description.trim());
                          const priceLabel = Number(s.price) > 0 ? `S/ ${s.price}` : 'A consultar';
                          return (
                            <article
                              key={s.id}
                              className="group flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#141418] transition-all duration-300 hover:-translate-y-1 hover:border-[#d9aa4f]/50 hover:shadow-2xl hover:shadow-[#d9aa4f]/10"
                            >
                              {hasPhoto ? (
                                <div className="relative aspect-[4/3] overflow-hidden bg-zinc-900">
                                  <img
                                    src={s.imageUrl}
                                    alt={s.name}
                                    referrerPolicy="no-referrer"
                                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                  />
                                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/80 to-transparent" />
                                  <div className="absolute left-3 top-3 flex gap-1.5">
                                    {s.popular && (
                                      <span className="rounded-full bg-gradient-to-r from-[#d9aa4f] to-[#f3d48b] px-3 py-1 text-[11px] font-extrabold text-black">
                                        ★ Más pedido
                                      </span>
                                    )}
                                    <span data-keep-colors="true" className="rounded-full bg-black/75 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
                                      {s.category}
                                    </span>
                                  </div>
                                  <span data-keep-colors="true" className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-black/75 px-2.5 py-1 text-[11px] font-bold text-[#ecdcb2]">
                                    <Clock className="h-3 w-3 text-[#d9aa4f]" /> {s.durationMin} min
                                  </span>
                                </div>
                              ) : (
                                <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-white/[0.03] px-5 py-3">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    {s.popular && (
                                      <span className="rounded-full bg-gradient-to-r from-[#d9aa4f] to-[#f3d48b] px-2.5 py-0.5 text-[10px] font-extrabold text-black">
                                        ★ Más pedido
                                      </span>
                                    )}
                                    <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-300">
                                      {s.category}
                                    </span>
                                  </div>
                                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#d9aa4f]">
                                    <Clock className="h-3 w-3" /> {s.durationMin} min
                                  </span>
                                </div>
                              )}

                              <div className="flex flex-1 flex-col p-5">
                                <div className="flex items-start justify-between gap-2">
                                  <h3 className="text-base font-extrabold text-white">{s.name}</h3>
                                  <span className="text-lg font-black text-[#d9aa4f] whitespace-nowrap">{priceLabel}</span>
                                </div>
                                {hasDesc && (
                                  <p className="mt-2 flex-1 text-xs leading-relaxed text-zinc-400">{s.description}</p>
                                )}

                                {mods.reservas && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedServiceId(s.id);
                                      setStep(1);
                                      setView('reservas');
                                    }}
                                    className="mt-4 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#d9aa4f] to-[#f3d48b] text-xs font-black italic uppercase text-black transition-all hover:brightness-105 active:scale-[0.98] cursor-pointer"
                                  >
                                    <Calendar className="h-4 w-4" /> Reservar servicio
                                  </button>
                                )}
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </div>
            );
          })()}
        </main>
      )}

      {/* ===================================================================== */}
      {/* 4. TIENDA ONLINE DE BARBERÍA CON IMÁGENES Y CARRITO                   */}
      {/* ===================================================================== */}
      {view === 'tienda' && mods.tienda && (
        <main className="mx-auto max-w-5xl px-4 pb-28 pt-6 bf-rise">
          <div className="rounded-3xl border border-[#d9aa4f]/30 bg-gradient-to-br from-[#18181B] via-[#121215] to-[#0B0B0D] p-6 md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#d9aa4f]">Barber Shop Store</p>
                <h1 className="mt-1 text-2xl md:text-3xl font-black italic uppercase text-white">
                  Tienda Online de Productos
                </h1>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-zinc-500" />
                <input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar pomada, aceite..."
                  className="w-full rounded-2xl border border-white/10 bg-black/50 pl-10 pr-4 py-2.5 text-sm text-white focus:border-[#d9aa4f] focus:outline-none"
                />
              </div>
            </div>

            <div className="bf-no-scroll mt-5 flex gap-2 overflow-x-auto">
              {prodCategories.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setActiveCategory(c)}
                  className={`flex-none rounded-full border px-4 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                    activeCategory === c
                      ? 'border-[#d9aa4f] bg-[#d9aa4f] text-black'
                      : 'border-white/10 bg-white/5 text-zinc-300 hover:border-[#d9aa4f]/50'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 grid gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProducts.map((p, idx) => {
              const photo = p.imageUrl || FALLBACK_PRODUCT_PHOTOS[idx % FALLBACK_PRODUCT_PHOTOS.length];
              const qty = cart[p.id] || 0;
              const soldOut = p.stock <= 0;
              return (
                <article
                  key={p.id}
                  className={`group flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#141418] transition-all duration-300 ${
                    soldOut ? 'opacity-65' : 'hover:-translate-y-1 hover:border-[#d9aa4f]/50'
                  }`}
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-zinc-900">
                    <img
                      src={photo}
                      alt={p.name}
                      className={`h-full w-full object-cover transition-transform duration-500 ${
                        soldOut ? 'grayscale' : 'group-hover:scale-105'
                      }`}
                    />
                    <div className="absolute left-3 top-3 flex gap-1.5">
                      {p.tag && (
                        <span className="rounded-full bg-gradient-to-r from-[#d9aa4f] to-[#f3d48b] px-3 py-1 text-[11px] font-extrabold text-black">
                          {p.tag}
                        </span>
                      )}
                      {soldOut && (
                        <span className="rounded-full bg-red-600 px-3 py-1 text-[11px] font-bold text-white">
                          Agotado
                        </span>
                      )}
                    </div>
                    <span data-keep-colors="true" className="absolute bottom-3 left-3 rounded-full bg-black/75 px-2.5 py-1 text-[11px] font-semibold text-zinc-200">
                      Stock: {p.stock}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="text-base font-extrabold text-white">{p.name}</h2>
                      <span className="text-lg font-black text-[#d9aa4f] whitespace-nowrap">S/ {p.price}</span>
                    </div>
                    <p className="mt-2 flex-1 text-xs leading-relaxed text-zinc-400">{p.description}</p>

                    <div className="mt-4">
                      {soldOut ? (
                        <button
                          disabled
                          className="w-full rounded-2xl bg-zinc-800 py-3 text-xs font-bold text-zinc-500 cursor-not-allowed"
                        >
                          Sin stock
                        </button>
                      ) : qty === 0 ? (
                        <button
                          type="button"
                          onClick={() => setCart((prev) => ({ ...prev, [p.id]: 1 }))}
                          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#d9aa4f] to-[#f3d48b] text-xs font-black italic uppercase text-black cursor-pointer"
                        >
                          <Plus className="h-4 w-4" /> Agregar al carrito
                        </button>
                      ) : (
                        <div className="flex min-h-[44px] items-center justify-between rounded-2xl border border-[#d9aa4f]/50 bg-[#d9aa4f]/10 p-1">
                          <button
                            type="button"
                            onClick={() => setCart((prev) => ({ ...prev, [p.id]: Math.max(0, (prev[p.id] || 0) - 1) }))}
                            className="flex h-9 w-10 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20 cursor-pointer"
                          >
                            <Minus className="h-4 w-4" />
                          </button>
                          <span className="text-sm font-black text-[#d9aa4f]">{qty} en carrito</span>
                          <button
                            type="button"
                            onClick={() =>
                              setCart((prev) => ({ ...prev, [p.id]: Math.min(p.stock, (prev[p.id] || 0) + 1) }))
                            }
                            className="flex h-9 w-10 items-center justify-center rounded-xl bg-[#d9aa4f] text-black cursor-pointer"
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Floating Cart Bar */}
          {cartCount > 0 && (
            <div className="fixed inset-x-0 bottom-4 z-40 px-4">
              <button
                type="button"
                onClick={() => {
                  setOrderDone(null);
                  setCartOpen(true);
                }}
                className="mx-auto flex max-w-xl w-full items-center gap-3 rounded-2xl bg-gradient-to-r from-[#d9aa4f] to-[#f3d48b] px-4 py-3.5 text-black shadow-2xl shadow-[#d9aa4f]/40 cursor-pointer"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-black text-sm font-black text-[#d9aa4f]">
                  {cartCount}
                </span>
                <span className="flex-1 text-left text-sm font-black italic uppercase">Ver mi pedido</span>
                <span className="text-base font-black">S/ {cartTotal.toFixed(2)}</span>
                <ShoppingCart className="h-5 w-5" />
              </button>
            </div>
          )}

          {/* Cart Checkout Sheet */}
          {cartOpen && (
            <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4 backdrop-blur-sm">
              <div className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl border border-[#d9aa4f]/30 bg-[#141418] p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-black italic uppercase text-white">Tu pedido</h3>
                  <button
                    type="button"
                    onClick={() => setCartOpen(false)}
                    className="rounded-full bg-white/10 p-2 text-zinc-300 hover:text-white cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {orderDone ? (
                  <div className="py-6 text-center space-y-3">
                    <div className="bf-pop mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#d9aa4f] text-black">
                      <Check className="h-8 w-8 stroke-[3]" />
                    </div>
                    <p className="text-xl font-black italic uppercase text-white">Pedido #{orderDone.orderNumber}</p>
                    <p className="text-sm text-zinc-300">
                      Registrado por <strong className="text-[#d9aa4f]">S/ {Number(orderDone.total).toFixed(2)}</strong>.
                    </p>
                    <button
                      type="button"
                      onClick={() => setCartOpen(false)}
                      className="mt-2 w-full rounded-xl bg-[#d9aa4f] py-3 text-sm font-black text-black cursor-pointer"
                    >
                      Seguir viendo la tienda
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="max-h-60 space-y-2 overflow-y-auto">
                      {cartItems.map(({ prod, qty }) => (
                        <div key={prod.id} className="flex items-center justify-between rounded-xl bg-black/40 px-3.5 py-2.5 text-sm">
                          <div>
                            <p className="font-semibold text-white">{prod.name}</p>
                            <p className="text-xs text-zinc-400">
                              {qty} × S/ {prod.price}
                            </p>
                          </div>
                          <span className="font-bold text-[#d9aa4f]">S/ {(prod.price * qty).toFixed(2)}</span>
                        </div>
                      ))}
                    </div>

                    <div>
                      <label className="mb-1 block text-xs text-zinc-400">Tu nombre para el pedido</label>
                      <input
                        value={buyerName}
                        onChange={(e) => setBuyerName(e.target.value)}
                        placeholder="Ej. Andrés Salazar"
                        className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white focus:border-[#d9aa4f] focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center justify-between border-t border-white/10 pt-3">
                      <span className="text-sm text-zinc-400">Total a pagar</span>
                      <span className="text-xl font-black text-[#d9aa4f]">S/ {cartTotal.toFixed(2)}</span>
                    </div>

                    <button
                      type="button"
                      disabled={orderBusy}
                      onClick={submitStoreOrder}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#d9aa4f] to-[#f3d48b] py-3.5 text-sm font-black italic uppercase text-black cursor-pointer"
                    >
                      <Sparkles className="h-4 w-4" />
                      {orderBusy ? 'Registrando pedido...' : waDigits ? 'Confirmar y enviar a WhatsApp' : 'Confirmar pedido'}
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </main>
      )}
    </div>
  );
}
