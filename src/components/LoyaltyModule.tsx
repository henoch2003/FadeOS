'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  Award,
  QrCode,
  Wifi,
  Search,
  Sparkles,
  Gift,
  RotateCcw,
  Users,
  TrendingUp,
  Calendar,
  MessageCircle,
  Copy,
  Check,
  Printer,
  Plus,
  Trash2,
  Lock,
  Unlock,
  RefreshCw,
  Camera,
  X,
  Sliders,
  ShieldCheck,
  Clock,
  ExternalLink,
  Smartphone,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

interface LoyaltyConfig {
  enabled: boolean;
  rewardTitle: string;
  stampsRequired: number;
  welcomeStamps: number;
  cooldownHours: number;
  cardStyle: string;
  brandColor: string;
  accentColor: string;
  staffPin: string;
}

interface LoyaltyMemberRow {
  id: string;
  qrToken: string;
  name: string;
  phone: string;
  birthday: string;
  stampsCurrent: number;
  stampsLifetime: number;
  visitsCount: number;
  redemptionsCount: number;
  lastVisitAt: string;
  createdAt: string;
  flags: {
    rewardReady: boolean;
    nearReward: boolean;
    inactive30d: boolean;
    birthdayMonth: boolean;
    isNew: boolean;
  };
}

interface NfcCardRow {
  id: string;
  label: string;
  nfcToken: string;
  requirePin: boolean;
  requireServiceLink: boolean;
  cardPin: string;
  stampsAmount: number;
  active: boolean;
  usesCount: number;
  createdAt: string;
}

interface CajaMemberResult {
  stampsRequired: number;
  rewardTitle: string;
  cooldownMinutesLeft: number;
  member: {
    id: string;
    qrToken: string;
    name: string;
    phone: string;
    birthday: string;
    stampsCurrent: number;
    stampsLifetime: number;
    visitsCount: number;
    redemptionsCount: number;
    lastVisitAt: string;
  };
  events: Array<{
    id: string;
    eventType: string;
    stampsDelta: number;
    source: string;
    staffName: string;
    serviceName?: string;
    servicePrice?: number;
    createdAt: string;
  }>;
}

interface LoyaltyModuleProps {
  shopName: string;
  slug: string;
  onToast: (msg: string, type?: 'ok' | 'info') => void;
}

type SubTab = 'caja' | 'panel' | 'config';
type FilterKey = 'all' | 'rewardReady' | 'nearReward' | 'inactive30d' | 'birthdayMonth' | 'isNew';

export default function LoyaltyModule({ shopName, slug, onToast }: LoyaltyModuleProps) {
  const [subTab, setSubTab] = useState<SubTab>('caja');
  const [loading, setLoading] = useState(true);

  const [config, setConfig] = useState<LoyaltyConfig>({
    enabled: true,
    rewardTitle: '1 Corte Clásico Gratis',
    stampsRequired: 10,
    welcomeStamps: 2,
    cooldownHours: 2,
    cardStyle: 'crema-verde',
    brandColor: '#0F3D2E',
    accentColor: '#D9AA4F',
    staffPin: '1234',
  });
  const [kpis, setKpis] = useState({ totalMembers: 0, visitsWeek: 0, visitsMonth: 0, repeatRatePct: 0 });
  const [weeklyChart, setWeeklyChart] = useState<Array<{ week: string; visitas: number; nuevos: number }>>([]);
  const [members, setMembers] = useState<LoyaltyMemberRow[]>([]);
  const [nfcCards, setNfcCards] = useState<NfcCardRow[]>([]);

  // Caja state
  const [cajaQuery, setCajaQuery] = useState('');
  const [cajaBusy, setCajaBusy] = useState(false);
  const [cajaResult, setCajaResult] = useState<CajaMemberResult | null>(null);
  const [cajaError, setCajaError] = useState('');
  const [cajaSource, setCajaSource] = useState<'qr' | 'nfc' | 'phone'>('phone');

  // Camera QR scanner state
  const [cameraOpen, setCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimerRef = useRef<number | null>(null);

  // Panel filter state
  const [filter, setFilter] = useState<FilterKey>('all');
  const [panelSearch, setPanelSearch] = useState('');

  // Config & NFC form state
  const [savingCfg, setSavingCfg] = useState(false);
  const [newNfcLabel, setNewNfcLabel] = useState('Tarjeta NFC Caja Principal');
  const [newNfcStamps, setNewNfcStamps] = useState<1 | 2>(1);
  const [newNfcMode, setNewNfcMode] = useState<'service' | 'pin' | 'direct'>('service');
  const [newNfcCardPin, setNewNfcCardPin] = useState('');
  const [editingPinId, setEditingPinId] = useState('');
  const [editingPinVal, setEditingPinVal] = useState('');
  const [creatingNfc, setCreatingNfc] = useState(false);
  const [copiedId, setCopiedId] = useState('');
  const [nfcWriteBusyId, setNfcWriteBusyId] = useState('');

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const publicLoyaltyUrl = `${origin}/b/${slug}/fidelizacion`;

  const fetchAdminData = useCallback(async () => {
    try {
      const res = await fetch('/api/loyalty/admin', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error || 'No se pudo cargar fidelización', 'info');
        return;
      }
      if (data.config) setConfig(data.config);
      if (data.kpis) setKpis(data.kpis);
      if (Array.isArray(data.weeklyChart)) setWeeklyChart(data.weeklyChart);
      if (Array.isArray(data.members)) setMembers(data.members);
      if (Array.isArray(data.nfcCards)) setNfcCards(data.nfcCards);
    } catch {
      onToast('Error de red cargando fidelización', 'info');
    } finally {
      setLoading(false);
    }
  }, [onToast]);

  useEffect(() => {
    fetchAdminData();
  }, [fetchAdminData]);

  // Stop camera on unmount
  const stopCamera = useCallback(() => {
    if (scanTimerRef.current) {
      window.clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  async function lookupMember(queryVal: string, source: 'qr' | 'nfc' | 'phone' = 'phone') {
    const clean = queryVal.trim();
    if (!clean) return;
    setCajaBusy(true);
    setCajaError('');
    setCajaSource(source);
    try {
      const res = await fetch(`/api/loyalty/caja?q=${encodeURIComponent(clean)}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        setCajaResult(null);
        setCajaError(data.error || 'Cliente no encontrado.');
        return;
      }
      setCajaResult(data);
    } catch {
      setCajaError('Error de conexión buscando cliente.');
    } finally {
      setCajaBusy(false);
    }
  }

  async function startCameraScan() {
    setCajaError('');
    if (typeof window === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCajaError('Tu navegador no permite abrir la cámara. Busca al cliente por celular.');
      return;
    }
    const BarcodeDetectorCtor = (window as unknown as { BarcodeDetector?: new (opts: { formats: string[] }) => { detect: (v: HTMLVideoElement) => Promise<Array<{ rawValue: string }>> } }).BarcodeDetector;
    if (!BarcodeDetectorCtor) {
      setCajaError('Escáner nativo disponible en Chrome Android/Desktop. En iPhone usa el celular del cliente o la tarjeta NFC.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 100);

      const detector = new BarcodeDetectorCtor({ formats: ['qr_code'] });
      scanTimerRef.current = window.setInterval(async () => {
        if (!videoRef.current || videoRef.current.readyState < 2) return;
        try {
          const codes = await detector.detect(videoRef.current);
          if (codes.length > 0 && codes[0].rawValue) {
            const val = codes[0].rawValue;
            stopCamera();
            setCajaQuery(val);
            lookupMember(val, 'qr');
          }
        } catch {
          // ignore frame read errors
        }
      }, 350);
    } catch {
      setCajaError('No se pudo acceder a la cámara. Revisa los permisos del navegador.');
    }
  }

  async function startWebNfcRead() {
    setCajaError('');
    const NDEFReaderCtor = (window as unknown as { NDEFReader?: new () => { scan: () => Promise<void>; onreading: ((e: { message: { records: Array<{ recordType: string; data: DataView }> } }) => void) | null } }).NDEFReader;
    if (!NDEFReaderCtor) {
      onToast('Lectura Web NFC disponible en Chrome para Android. También puedes acercar la tarjeta NFC al celular del cliente.', 'info');
      return;
    }
    try {
      const ndef = new NDEFReaderCtor();
      await ndef.scan();
      onToast('Acerca la tarjeta NFC ahora...', 'info');
      ndef.onreading = (event) => {
        const decoder = new TextDecoder();
        for (const rec of event.message.records) {
          const text = decoder.decode(rec.data);
          if (text) {
            setCajaQuery(text);
            lookupMember(text, 'nfc');
            break;
          }
        }
      };
    } catch {
      setCajaError('No se pudo activar el lector NFC en este dispositivo.');
    }
  }

  async function handleCajaAction(action: 'stamp' | 'redeem', amount?: 1 | 2) {
    if (!cajaResult) return;
    setCajaBusy(true);
    setCajaError('');
    try {
      const res = await fetch('/api/loyalty/caja', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          memberId: cajaResult.member.id,
          action,
          amount,
          source: cajaSource,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCajaError(data.error || 'No se pudo completar la operación.');
        return;
      }
      onToast(
        action === 'redeem'
          ? `¡Premio canjeado para ${cajaResult.member.name}! Tarjeta reiniciada.`
          : `+${amount} sello${amount === 2 ? 's' : ''} sumado a ${cajaResult.member.name}`
      );
      await lookupMember(cajaResult.member.qrToken, cajaSource);
      fetchAdminData();
    } catch {
      setCajaError('Error de conexión procesando el sello.');
    } finally {
      setCajaBusy(false);
    }
  }

  async function handleAdjustMemberStamps(m: LoyaltyMemberRow, mode: 'minus1' | 'reset') {
    if (mode === 'reset' && !window.confirm(`¿Reiniciar los sellos de ${m.name} a 0?`)) return;
    const res = await fetch('/api/loyalty/admin', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'adjust_stamps', memberId: m.id, mode }),
    });
    if (res.ok) {
      onToast(mode === 'reset' ? `Sellos de ${m.name} reiniciados a 0` : `Se quitó 1 sello a ${m.name}`, 'info');
      fetchAdminData();
    } else {
      onToast('No se pudo actualizar los sellos', 'info');
    }
  }

  async function handleDeleteMember(m: LoyaltyMemberRow) {
    if (!window.confirm(`¿Eliminar definitivamente a ${m.name} (${m.phone}) de fidelización?`)) return;
    const res = await fetch(`/api/loyalty/admin?memberId=${encodeURIComponent(m.id)}`, { method: 'DELETE' });
    if (res.ok) {
      onToast(`Cliente ${m.name} eliminado de fidelización`, 'info');
      fetchAdminData();
    } else {
      onToast('No se pudo eliminar el cliente', 'info');
    }
  }

  async function handleSaveConfig(e: React.FormEvent) {
    e.preventDefault();
    setSavingCfg(true);
    try {
      const res = await fetch('/api/loyalty/admin', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });
      if (!res.ok) {
        const d = await res.json();
        onToast(d.error || 'No se pudo guardar la configuración', 'info');
        return;
      }
      onToast('Configuración de fidelización guardada en Neon');
      fetchAdminData();
    } finally {
      setSavingCfg(false);
    }
  }

  async function handleCreateNfcCard(e: React.FormEvent) {
    e.preventDefault();
    setCreatingNfc(true);
    try {
      const res = await fetch('/api/loyalty/nfc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          label: newNfcLabel.trim() || 'Tarjeta NFC Barbero',
          stampsAmount: newNfcStamps,
          requireServiceLink: newNfcMode === 'service',
          requirePin: newNfcMode === 'pin',
          cardPin: newNfcCardPin.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error || 'No se pudo crear tarjeta NFC', 'info');
        return;
      }
      onToast(newNfcMode === 'service' ? 'Tarjeta NFC creada (vinculada al servicio · sin PIN).' : `Tarjeta NFC creada (PIN ${data.cardPin}).`);
      setNewNfcLabel('');
      setNewNfcCardPin('');
      fetchAdminData();
    } finally {
      setCreatingNfc(false);
    }
  }

  async function handleUpdateNfcCard(id: string, patch: { active?: boolean; requirePin?: boolean; requireServiceLink?: boolean; regenerate?: boolean; cardPin?: string }) {
    const res = await fetch('/api/loyalty/nfc', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...patch }),
    });
    if (res.ok) {
      onToast(
        patch.regenerate
          ? 'Token NFC regenerado: el enlace anterior quedó anulado.'
          : patch.cardPin
            ? `PIN individual actualizado a ${patch.cardPin}`
            : 'Tarjeta NFC actualizada'
      );
      fetchAdminData();
    }
  }

  async function handleDeleteNfcCard(id: string) {
    const res = await fetch(`/api/loyalty/nfc?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.ok) {
      onToast('Tarjeta NFC eliminada', 'info');
      fetchAdminData();
    }
  }

  async function handleWritePhysicalNfc(card: NfcCardRow) {
    const urlToWrite = `${origin}/b/${slug}/fidelizacion?nfc=${card.nfcToken}`;
    const NDEFReaderCtor = (window as unknown as { NDEFReader?: new () => { write: (msg: { records: Array<{ recordType: string; data: string }> }) => Promise<void> } }).NDEFReader;
    if (!NDEFReaderCtor) {
      navigator.clipboard?.writeText(urlToWrite);
      onToast('Tu navegador no soporta grabación directa. URL copiada: pégala en la app gratuita "NFC Tools".', 'info');
      return;
    }
    setNfcWriteBusyId(card.id);
    try {
      const ndef = new NDEFReaderCtor();
      await ndef.write({ records: [{ recordType: 'url', data: urlToWrite }] });
      onToast(`¡Listo! Tarjeta "${card.label}" grabada físicamente por NFC.`);
    } catch {
      onToast('No se pudo grabar. Acerca la tarjeta NFC a la espalda del celular (Chrome Android) o usa NFC Tools.', 'info');
    } finally {
      setNfcWriteBusyId('');
    }
  }

  function copyText(text: string, id: string, label: string) {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    onToast(label);
    setTimeout(() => setCopiedId(''), 1800);
  }

  function printLocalQrPoster() {
    const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=360x360&margin=12&color=0F3D2E&bgcolor=FFFFFF&data=${encodeURIComponent(publicLoyaltyUrl)}`;
    const win = window.open('', '_blank', 'width=620,height=840');
    if (!win) return;
    win.document.write(`
      <!doctype html>
      <html lang="es">
      <head>
        <meta charset="utf-8" />
        <title>QR Fidelización - ${shopName}</title>
        <style>
          body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #FAF6EE; color: #0F3D2E; display: flex; align-items: center; justify-content: center; min-height: 100vh; }
          .poster { width: 460px; background: #FFFFFF; border: 4px solid ${config.brandColor}; border-radius: 32px; overflow: hidden; text-align: center; box-shadow: 0 20px 50px rgba(0,0,0,0.12); }
          .top { background: ${config.brandColor}; color: #FAF6EE; padding: 32px 24px; }
          .badge { display: inline-block; background: ${config.accentColor}; color: #0F241B; font-weight: 900; padding: 8px 18px; border-radius: 999px; font-size: 14px; margin-top: 12px; }
          .body { padding: 32px 24px; }
          .qr { border: 8px solid #FAF6EE; border-radius: 24px; width: 280px; height: 280px; }
          .foot { font-size: 14px; color: #4A6359; margin-top: 16px; font-weight: 600; }
        </style>
      </head>
      <body>
        <div class="poster">
          <div class="top">
            <div style="font-size:12px;letter-spacing:3px;text-transform:uppercase;color:${config.accentColor};font-weight:800;">Tarjeta de Sellos Digital</div>
            <h1 style="margin:8px 0 0;font-size:28px;font-weight:900;">${shopName}</h1>
            <div class="badge">${config.stampsRequired} sellos = ${config.rewardTitle}</div>
          </div>
          <div class="body">
            <img class="qr" src="${qrSrc}" alt="QR Local" />
            <h2 style="margin:18px 0 6px;font-size:20px;font-weight:900;">Escanea y recibe ${config.welcomeStamps} sellos de regalo</h2>
            <p class="foot">Sin instalar apps · Funciona directo en tu celular</p>
          </div>
        </div>
        <script>setTimeout(() => window.print(), 450);</script>
      </body>
      </html>
    `);
    win.document.close();
  }

  function buildWhatsAppUrl(m: LoyaltyMemberRow) {
    const cleanPhone = m.phone.replace(/\D/g, '');
    const phoneWithPe = cleanPhone.length === 9 ? `51${cleanPhone}` : cleanPhone;
    const first = m.name.split(' ')[0];
    const left = Math.max(0, config.stampsRequired - m.stampsCurrent);
    let msg = `¡Hola ${first}! Te saludamos de ${shopName}. Tienes ${m.stampsCurrent}/${config.stampsRequired} sellos en tu tarjeta digital.`;
    if (filter === 'rewardReady' || m.flags.rewardReady) {
      msg = `¡Hola ${first}! 🎉 Ya completaste tus ${config.stampsRequired} sellos en ${shopName}. Ven cuando quieras a canjear tu premio: ${config.rewardTitle}.`;
    } else if (filter === 'nearReward' || m.flags.nearReward) {
      msg = `¡Hola ${first}! 🔥 Te faltan solo ${left} ${left === 1 ? 'sello' : 'sellos'} en ${shopName} para llevarte ${config.rewardTitle}. ¡Te esperamos esta semana!`;
    } else if (filter === 'birthdayMonth' || m.flags.birthdayMonth) {
      msg = `¡Feliz mes de cumpleaños, ${first}! 🎂 En ${shopName} queremos celebrarlo contigo. Ven esta semana y aprovecha un detalle especial en tu corte.`;
    } else if (filter === 'inactive30d' || m.flags.inactive30d) {
      msg = `¡Hola ${first}! Hace más de 30 días que no te vemos por ${shopName} 💈. Aún guardamos tus ${m.stampsCurrent} sellos activos. ¡Vuelve pronto!`;
    } else if (filter === 'isNew' || m.flags.isNew) {
      msg = `¡Bienvenido al club VIP de ${shopName}, ${first}! ✨ Ya tienes tus ${m.stampsCurrent} sellos en tu tarjeta digital: ${publicLoyaltyUrl}`;
    }
    return `https://wa.me/${phoneWithPe}?text=${encodeURIComponent(msg)}`;
  }

  const filteredMembers = members.filter((m) => {
    if (filter !== 'all' && !m.flags[filter]) return false;
    if (panelSearch.trim()) {
      const q = panelSearch.toLowerCase();
      return m.name.toLowerCase().includes(q) || m.phone.includes(q);
    }
    return true;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-sm text-zinc-400">
        Cargando módulo de fidelización y NFC...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Sub-navigation + Quick Public Link */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-[#18181B] p-3">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSubTab('caja')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all ${
              subTab === 'caja'
                ? 'bg-yellow-500 text-black shadow-md'
                : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
            }`}
          >
            <QrCode className="h-4 w-4" /> Caja (QR / NFC)
          </button>
          <button
            onClick={() => setSubTab('panel')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all ${
              subTab === 'panel'
                ? 'bg-yellow-500 text-black shadow-md'
                : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
            }`}
          >
            <TrendingUp className="h-4 w-4" /> Panel del Dueño ({members.length})
          </button>
          <button
            onClick={() => setSubTab('config')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all ${
              subTab === 'config'
                ? 'bg-yellow-500 text-black shadow-md'
                : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
            }`}
          >
            <Wifi className="h-4 w-4" /> Tarjetas NFC & Configuración
          </button>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={`/b/${slug}/fidelizacion`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-yellow-500/40 bg-yellow-500/10 px-3.5 py-2 text-xs font-bold text-yellow-400 hover:bg-yellow-500/20"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Abrir Tarjeta Pública
          </a>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: CAJA (QR SCANNER + WEB NFC + PHONE SEARCH + BIG BUTTONS)       */}
      {/* ===================================================================== */}
      {subTab === 'caja' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-2xl border border-zinc-800 bg-[#18181B] p-5">
              <h3 className="flex items-center gap-2 text-base font-extrabold text-white">
                <ShieldCheck className="h-5 w-5 text-yellow-400" />
                Buscar o Escanear Cliente
              </h3>
              <p className="mt-1 text-xs text-zinc-400">
                Escanea el QR de la tarjeta del cliente, busca por celular o lee por NFC. Límite anti-fraude: 1 sello cada {config.cooldownHours}h.
              </p>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  lookupMember(cajaQuery, 'phone');
                }}
                className="mt-4 flex gap-2"
              >
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-zinc-500" />
                  <input
                    type="text"
                    value={cajaQuery}
                    onChange={(e) => setCajaQuery(e.target.value)}
                    placeholder="Celular (987654321) o token QR..."
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 py-3 pl-10 pr-3 text-sm font-semibold text-white outline-none focus:border-yellow-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={cajaBusy}
                  className="rounded-xl bg-yellow-500 px-5 py-3 text-sm font-extrabold text-black hover:bg-yellow-400 disabled:opacity-50"
                >
                  Buscar
                </button>
              </form>

              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={cameraOpen ? stopCamera : startCameraScan}
                  className="flex items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 py-3 text-xs font-bold text-white hover:border-yellow-500/60"
                >
                  <Camera className="h-4 w-4 text-yellow-400" />
                  {cameraOpen ? 'Cerrar Cámara' : 'Escanear QR'}
                </button>
                <button
                  type="button"
                  onClick={startWebNfcRead}
                  className="flex items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 py-3 text-xs font-bold text-white hover:border-yellow-500/60"
                >
                  <Wifi className="h-4 w-4 text-emerald-400" />
                  Leer NFC (Android)
                </button>
              </div>

              {cameraOpen && (
                <div className="relative mt-4 overflow-hidden rounded-2xl border-2 border-yellow-500 bg-black">
                  <video ref={videoRef} className="h-56 w-full object-cover" muted playsInline />
                  <button
                    onClick={stopCamera}
                    className="absolute right-2 top-2 rounded-full bg-black/70 p-1.5 text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                  <p className="bg-black/70 py-1.5 text-center text-[11px] font-semibold text-yellow-400">
                    Apunta al código QR de la tarjeta del cliente...
                  </p>
                </div>
              )}

              {cajaError && (
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs font-bold text-red-400">
                  <Clock className="h-4 w-4 shrink-0" />
                  <span>{cajaError}</span>
                </div>
              )}
            </div>

            {/* Quick PIN reminder for Physical NFC Cards */}
            <div className="rounded-2xl border border-emerald-500/25 bg-emerald-950/20 p-4 text-xs text-emerald-200">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 font-extrabold text-emerald-300">
                  <Wifi className="h-4 w-4" /> Modo Tarjeta Física NFC Activo
                </span>
                <span className="rounded-lg bg-emerald-500/20 px-2.5 py-1 font-mono text-sm font-black text-emerald-300">
                  PIN: {config.staffPin}
                </span>
              </div>
              <p className="mt-1.5 text-emerald-200/80">
                Cuando un cliente acerca su celular a tu tarjeta física NFC, te pedirá este PIN en pantalla para sellar sin riesgo de fraude.
              </p>
            </div>
          </div>

          {/* Right side: Active Customer Stamp Console */}
          <div className="lg:col-span-7">
            {!cajaResult ? (
              <div className="flex h-full min-h-[340px] flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-800 bg-[#18181B]/60 p-8 text-center">
                <Award className="mb-3 h-12 w-12 text-zinc-600" />
                <h4 className="text-base font-extrabold text-zinc-300">Listo para sellar en caja</h4>
                <p className="mt-1 max-w-sm text-xs text-zinc-500">
                  Escanea el QR del cliente o busca su celular a la izquierda para sumar 1 sello, sello doble o canjear su premio.
                </p>
              </div>
            ) : (
              <div className="space-y-4 rounded-2xl border border-yellow-500/40 bg-[#18181B] p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-yellow-500/15 px-3 py-1 text-[11px] font-extrabold text-yellow-400">
                      Cliente verificado · {cajaResult.member.phone}
                    </span>
                    <h3 className="mt-2 text-2xl font-black text-white">{cajaResult.member.name}</h3>
                    <p className="text-xs text-zinc-400">
                      Visitas: {cajaResult.member.visitsCount} · Premios canjeados: {cajaResult.member.redemptionsCount}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-zinc-900 px-4 py-2.5 text-right">
                    <p className="text-[11px] font-bold uppercase text-zinc-400">Sellos actuales</p>
                    <p className="text-2xl font-black text-yellow-400">
                      {cajaResult.member.stampsCurrent} / {cajaResult.stampsRequired}
                    </p>
                  </div>
                </div>

                {/* Mini Stamp Bar */}
                <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
                  {Array.from({ length: cajaResult.stampsRequired }).map((_, i) => {
                    const filled = i < cajaResult.member.stampsCurrent;
                    return (
                      <div
                        key={i}
                        className={`flex h-10 items-center justify-center rounded-xl border text-xs font-black ${
                          filled
                            ? 'border-yellow-400 bg-yellow-500 text-black'
                            : 'border-zinc-700 bg-zinc-900 text-zinc-500'
                        }`}
                      >
                        {filled ? <Check className="h-4 w-4 stroke-[3]" /> : i + 1}
                      </div>
                    );
                  })}
                </div>

                {cajaResult.cooldownMinutesLeft > 0 && (
                  <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs font-bold text-amber-300">
                    <Clock className="h-4 w-4 shrink-0" />
                    <span>
                      Bloqueo de seguridad activo: este cliente ya recibió sello recientemente (faltan {cajaResult.cooldownMinutesLeft} min).
                    </span>
                  </div>
                )}

                {/* 4 BIG TACTILE BUTTONS FOR CASHIER */}
                <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                  <button
                    disabled={cajaBusy || cajaResult.cooldownMinutesLeft > 0}
                    onClick={() => handleCajaAction('stamp', 1)}
                    className="flex min-h-[68px] items-center justify-center gap-2.5 rounded-2xl bg-emerald-600 px-5 text-lg font-black text-white shadow-lg transition-transform hover:bg-emerald-500 active:scale-[0.98] disabled:opacity-40"
                  >
                    <Sparkles className="h-5 w-5" /> Sumar 1 Sello
                  </button>

                  <button
                    disabled={cajaBusy || cajaResult.cooldownMinutesLeft > 0}
                    onClick={() => handleCajaAction('stamp', 2)}
                    className="flex min-h-[68px] items-center justify-center gap-2.5 rounded-2xl bg-yellow-500 px-5 text-lg font-black text-black shadow-lg transition-transform hover:bg-yellow-400 active:scale-[0.98] disabled:opacity-40"
                  >
                    <Award className="h-5 w-5" /> Sello Doble (+2)
                  </button>

                  <button
                    disabled={cajaBusy || cajaResult.member.stampsCurrent < cajaResult.stampsRequired}
                    onClick={() => handleCajaAction('redeem')}
                    className="flex min-h-[64px] items-center justify-center gap-2.5 rounded-2xl border-2 border-amber-400 bg-amber-500/15 px-5 text-base font-black text-amber-300 transition-transform hover:bg-amber-500 hover:text-black active:scale-[0.98] disabled:opacity-35"
                  >
                    <Gift className="h-5 w-5" /> Canjear: {cajaResult.rewardTitle}
                  </button>

                  <button
                    onClick={() => {
                      setCajaResult(null);
                      setCajaQuery('');
                      setCajaError('');
                    }}
                    className="flex min-h-[64px] items-center justify-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-900 px-5 text-base font-bold text-zinc-200 hover:bg-zinc-800"
                  >
                    <RotateCcw className="h-5 w-5" /> Otro Cliente
                  </button>
                </div>

                {/* Recent Audit Log */}
                {cajaResult.events.length > 0 && (
                  <div className="border-t border-zinc-800 pt-3">
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                      Últimos movimientos (auditoría)
                    </p>
                    <div className="space-y-1.5">
                      {cajaResult.events.slice(0, 4).map((ev) => (
                        <div key={ev.id} className="flex items-center justify-between text-xs text-zinc-300">
                          <span>
                            {ev.eventType === 'redeem' ? '🎁 Canje' : ev.eventType === 'welcome' ? '✨ Bienvenida' : '✂️ Sello'}
                            {ev.serviceName ? ` (${ev.serviceName})` : ''} ·{' '}
                            <span className="text-zinc-500">{ev.staffName} ({ev.source.toUpperCase()})</span>
                          </span>
                          <span className="font-mono text-[11px] text-zinc-400">
                            {new Date(ev.createdAt).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: PANEL DEL DUEÑO (KPIs + WEEKLY CHART + 5 FILTERS + WHATSAPP)   */}
      {/* ===================================================================== */}
      {subTab === 'panel' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-2xl border border-zinc-800 bg-[#18181B] p-5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-zinc-400">
                <Users className="h-4 w-4 text-yellow-400" /> Total Clientes
              </p>
              <p className="mt-2 text-3xl font-black text-white">{kpis.totalMembers}</p>
            </div>
            <div className="rounded-2xl border border-zinc-800 bg-[#18181B] p-5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-zinc-400">
                <Calendar className="h-4 w-4 text-emerald-400" /> Visitas (7 días)
              </p>
              <p className="mt-2 text-3xl font-black text-white">{kpis.visitsWeek}</p>
            </div>
            <div className="rounded-2xl border border-zinc-800 bg-[#18181B] p-5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-zinc-400">
                <TrendingUp className="h-4 w-4 text-sky-400" /> Visitas (30 días)
              </p>
              <p className="mt-2 text-3xl font-black text-white">{kpis.visitsMonth}</p>
            </div>
            <div className="rounded-2xl border border-zinc-800 bg-[#18181B] p-5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-zinc-400">
                <Award className="h-4 w-4 text-amber-400" /> Volvió 2+ veces
              </p>
              <p className="mt-2 text-3xl font-black text-yellow-400">{kpis.repeatRatePct}%</p>
            </div>
          </div>

          {/* Weekly Chart */}
          <div className="rounded-2xl border border-zinc-800 bg-[#18181B] p-5">
            <h3 className="mb-4 text-sm font-extrabold text-white">Clientes y visitas por semana (últimas 6 semanas)</h3>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272A" />
                  <XAxis dataKey="week" stroke="#A1A1AA" fontSize={12} />
                  <YAxis stroke="#A1A1AA" fontSize={12} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#18181B', borderColor: '#3F3F46', borderRadius: 12 }}
                    labelStyle={{ color: '#EAB308', fontWeight: 700 }}
                  />
                  <Bar dataKey="visitas" name="Sellos / Visitas" fill="#EAB308" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="nuevos" name="Nuevos registrados" fill="#10B981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 5 Filters + WhatsApp Table */}
          <div className="rounded-2xl border border-zinc-800 bg-[#18181B] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'all', label: `Todos (${members.length})` },
                    { id: 'rewardReady', label: `🎁 Premio listo (${members.filter((m) => m.flags.rewardReady).length})` },
                    { id: 'nearReward', label: `🔥 Cerca (1–2) (${members.filter((m) => m.flags.nearReward).length})` },
                    { id: 'inactive30d', label: `⏳ +30 días (${members.filter((m) => m.flags.inactive30d).length})` },
                    { id: 'birthdayMonth', label: `🎂 Cumpleaños (${members.filter((m) => m.flags.birthdayMonth).length})` },
                    { id: 'isNew', label: `✨ Nuevos (${members.filter((m) => m.flags.isNew).length})` },
                  ] as Array<{ id: FilterKey; label: string }>
                ).map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setFilter(f.id)}
                    className={`rounded-xl px-3 py-2 text-xs font-bold transition-all ${
                      filter === f.id
                        ? 'bg-yellow-500 text-black'
                        : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={panelSearch}
                onChange={(e) => setPanelSearch(e.target.value)}
                placeholder="Filtrar nombre o celular..."
                className="rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2 text-xs text-white outline-none focus:border-yellow-500"
              />
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-400">
                    <th className="py-3 pr-3 font-bold">Cliente</th>
                    <th className="py-3 px-3 font-bold">Sellos</th>
                    <th className="py-3 px-3 font-bold">Visitas / Canjes</th>
                    <th className="py-3 px-3 font-bold">Última visita</th>
                    <th className="py-3 pl-3 text-right font-bold">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {filteredMembers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-zinc-500">
                        No hay clientes en este grupo todavía. Comparte tu QR del local para empezar.
                      </td>
                    </tr>
                  ) : (
                    filteredMembers.map((m) => (
                      <tr key={m.id} className="hover:bg-zinc-900/50">
                        <td className="py-3 pr-3">
                          <p className="font-bold text-white">{m.name}</p>
                          <p className="text-[11px] text-zinc-400">{m.phone}</p>
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 font-extrabold ${
                              m.flags.rewardReady
                                ? 'bg-amber-500 text-black'
                                : 'bg-zinc-800 text-yellow-400'
                            }`}
                          >
                            {m.stampsCurrent} / {config.stampsRequired}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-zinc-300">
                          {m.visitsCount} visitas · {m.redemptionsCount} canjes
                        </td>
                        <td className="py-3 px-3 text-zinc-400">
                          {new Date(m.lastVisitAt).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </td>
                        <td className="py-3 pl-3 text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            <button
                              type="button"
                              disabled={m.stampsCurrent <= 0}
                              onClick={() => handleAdjustMemberStamps(m, 'minus1')}
                              title="Quitar 1 sello"
                              className="rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-[11px] font-extrabold text-zinc-200 hover:border-amber-400 hover:text-amber-300 disabled:opacity-35"
                            >
                              -1
                            </button>
                            <button
                              type="button"
                              disabled={m.stampsCurrent <= 0}
                              onClick={() => handleAdjustMemberStamps(m, 'reset')}
                              title="Reiniciar sellos a 0"
                              className="rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-[11px] font-extrabold text-zinc-200 hover:border-amber-400 hover:text-amber-300 disabled:opacity-35"
                            >
                              0
                            </button>
                            <a
                              href={buildWhatsAppUrl(m)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-500"
                            >
                              <MessageCircle className="h-3.5 w-3.5" /> WA
                            </a>
                            <button
                              type="button"
                              onClick={() => handleDeleteMember(m)}
                              title="Eliminar cliente"
                              className="rounded-lg bg-red-500/15 p-1.5 text-red-400 hover:bg-red-500/30"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: TARJETAS FÍSICAS NFC + CONFIGURACIÓN + QR IMPRIMIBLE           */}
      {/* ===================================================================== */}
      {subTab === 'config' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Left: Physical NFC Cards Manager */}
          <div className="space-y-6 xl:col-span-7">
            <div className="rounded-2xl border border-yellow-500/35 bg-[#18181B] p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="flex items-center gap-2 text-base font-extrabold text-white">
                    <Wifi className="h-5 w-5 text-yellow-400" />
                    Tarjetas Físicas NFC (Sellador Seguro)
                  </h3>
                  <p className="mt-1 text-xs text-zinc-400">
                    Graba cualquiera de estos enlaces en tus tarjetas físicas NFC (usando <strong>NFC Tools</strong> o el botón directo en Chrome Android). Con <strong>PIN de caja activado</strong>, nadie puede auto-sellarse aunque copie el enlace.
                  </p>
                </div>
              </div>

              <form onSubmit={handleCreateNfcCard} className="mt-4 grid grid-cols-1 gap-2.5 rounded-xl border border-zinc-800 bg-zinc-950 p-4 sm:grid-cols-12">
                <input
                  type="text"
                  value={newNfcLabel}
                  onChange={(e) => setNewNfcLabel(e.target.value)}
                  placeholder="Ej. Barbero Mateo"
                  className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-xs font-semibold text-white outline-none focus:border-yellow-500 sm:col-span-4"
                />
                <select
                  value={newNfcMode}
                  onChange={(e) => setNewNfcMode(e.target.value as 'service' | 'pin' | 'direct')}
                  className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-xs font-bold text-emerald-300 sm:col-span-4"
                >
                  <option value="service">✂️ Vinculado al servicio (Sin PIN)</option>
                  <option value="pin">🔒 Con PIN del barbero</option>
                  <option value="direct">⚡ Toque directo (Solo límite 2h)</option>
                </select>
                <select
                  value={newNfcStamps}
                  onChange={(e) => setNewNfcStamps(Number(e.target.value) === 2 ? 2 : 1)}
                  className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-xs font-semibold text-white sm:col-span-2"
                >
                  <option value={1}>+1 Sello</option>
                  <option value={2}>+2 Doble</option>
                </select>
                <button
                  type="submit"
                  disabled={creatingNfc}
                  className="inline-flex items-center justify-center gap-1 rounded-xl bg-yellow-500 px-3 py-2.5 text-xs font-black text-black hover:bg-yellow-400 sm:col-span-2"
                >
                  <Plus className="h-4 w-4" /> Crear
                </button>
              </form>

              <div className="mt-4 space-y-3">
                {nfcCards.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-zinc-800 p-4 text-center text-xs text-zinc-500">
                    Aún no creaste ninguna tarjeta NFC. Crea la primera arriba para obtener su URL lista para grabar.
                  </p>
                ) : (
                  nfcCards.map((card) => {
                    const nfcUrl = `${origin}/b/${slug}/fidelizacion?nfc=${card.nfcToken}`;
                    return (
                      <div key={card.id} className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-extrabold text-white">{card.label}</span>
                              <span className="rounded-full bg-yellow-500/15 px-2 py-0.5 text-[10px] font-black text-yellow-400">
                                +{card.stampsAmount} sello{card.stampsAmount > 1 ? 's' : ''}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                  card.active ? 'bg-emerald-500/15 text-emerald-400' : 'bg-red-500/15 text-red-400'
                                }`}
                              >
                                {card.active ? 'Activa' : 'Pausada'}
                              </span>
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-zinc-400">
                              <span>
                                {card.requireServiceLink ? '✂️ Vinculado a corte/factura (Sin PIN)' : card.requirePin ? '🔒 Con PIN propio' : '⚡ Toque directo'} · {card.usesCount} usos
                              </span>
                              {card.requirePin && (
                                editingPinId === card.id ? (
                                  <span className="inline-flex items-center gap-1">
                                    <input
                                      type="text"
                                      inputMode="numeric"
                                      maxLength={6}
                                      value={editingPinVal}
                                      onChange={(e) => setEditingPinVal(e.target.value.replace(/\D/g, ''))}
                                      className="w-20 rounded border border-yellow-500 bg-zinc-950 px-1.5 py-0.5 font-mono text-[11px] font-black text-yellow-300 outline-none"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (editingPinVal.length >= 4) {
                                          handleUpdateNfcCard(card.id, { cardPin: editingPinVal });
                                          setEditingPinId('');
                                        }
                                      }}
                                      className="rounded bg-yellow-500 px-1.5 py-0.5 text-[10px] font-black text-black"
                                    >
                                      OK
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingPinId('')}
                                      className="text-zinc-500 hover:text-zinc-300"
                                    >
                                      ✕
                                    </button>
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingPinId(card.id);
                                      setEditingPinVal(card.cardPin || config.staffPin);
                                    }}
                                    className="rounded-md border border-yellow-500/30 bg-yellow-500/10 px-2 py-0.5 font-mono text-[11px] font-black text-yellow-300 hover:bg-yellow-500/20"
                                    title="Clic para cambiar el PIN individual de esta tarjeta"
                                  >
                                    PIN: {card.cardPin || config.staffPin} ✎
                                  </button>
                                )
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              onClick={() => handleWritePhysicalNfc(card)}
                              disabled={nfcWriteBusyId === card.id}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-500"
                            >
                              <Smartphone className="h-3.5 w-3.5" />
                              {nfcWriteBusyId === card.id ? 'Acerca tarjeta...' : 'Grabar NFC'}
                            </button>
                            <button
                              onClick={() => copyText(nfcUrl, card.id, 'URL NFC copiada (pégala en NFC Tools)')}
                              className="inline-flex items-center gap-1 rounded-lg bg-zinc-800 px-2.5 py-1.5 text-[11px] font-bold text-zinc-200 hover:bg-zinc-700"
                            >
                              {copiedId === card.id ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                              Copiar URL
                            </button>
                            <button
                              onClick={() => handleUpdateNfcCard(card.id, { requirePin: !card.requirePin })}
                              title="Cambiar modo PIN"
                              className="rounded-lg bg-zinc-800 p-1.5 text-zinc-300 hover:bg-zinc-700"
                            >
                              {card.requirePin ? <Lock className="h-3.5 w-3.5 text-yellow-400" /> : <Unlock className="h-3.5 w-3.5 text-zinc-400" />}
                            </button>
                            <button
                              onClick={() => handleUpdateNfcCard(card.id, { regenerate: true })}
                              title="Revocar y regenerar token"
                              className="rounded-lg bg-zinc-800 p-1.5 text-zinc-300 hover:bg-zinc-700"
                            >
                              <RefreshCw className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteNfcCard(card.id)}
                              title="Eliminar tarjeta"
                              className="rounded-lg bg-red-500/15 p-1.5 text-red-400 hover:bg-red-500/30"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="mt-2 truncate rounded-lg bg-zinc-950 px-2.5 py-1.5 font-mono text-[10px] text-zinc-400">
                          {nfcUrl}
                        </p>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Program Rules & Style Form */}
            <form onSubmit={handleSaveConfig} className="space-y-4 rounded-2xl border border-zinc-800 bg-[#18181B] p-5">
              <h3 className="flex items-center gap-2 text-base font-extrabold text-white">
                <Sliders className="h-5 w-5 text-yellow-400" />
                Reglas, Seguridad y Diseño de Tarjeta
              </h3>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-zinc-400">Premio al completar la tarjeta</label>
                  <input
                    type="text"
                    value={config.rewardTitle}
                    onChange={(e) => setConfig({ ...config, rewardTitle: e.target.value })}
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm font-semibold text-white outline-none focus:border-yellow-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-zinc-400">Número de sellos para el premio</label>
                  <input
                    type="number"
                    min={3}
                    max={20}
                    value={config.stampsRequired}
                    onChange={(e) => setConfig({ ...config, stampsRequired: Number(e.target.value) })}
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm font-semibold text-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-zinc-400">Sellos de regalo (bienvenida)</label>
                  <input
                    type="number"
                    min={0}
                    max={config.stampsRequired - 1}
                    value={config.welcomeStamps}
                    onChange={(e) => setConfig({ ...config, welcomeStamps: Number(e.target.value) })}
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm font-semibold text-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-zinc-400">Espera de seguridad (horas entre sellos)</label>
                  <input
                    type="number"
                    min={0}
                    max={48}
                    value={config.cooldownHours}
                    onChange={(e) => setConfig({ ...config, cooldownHours: Number(e.target.value) })}
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm font-semibold text-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-zinc-400">PIN de caja para tarjetas NFC (4-6 dígitos)</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={config.staffPin}
                    onChange={(e) => setConfig({ ...config, staffPin: e.target.value.replace(/\D/g, '') })}
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 font-mono text-sm font-black tracking-widest text-yellow-400"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-zinc-400">Estilo visual de la tarjeta</label>
                  <select
                    value={config.cardStyle}
                    onChange={(e) => setConfig({ ...config, cardStyle: e.target.value })}
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm font-semibold text-white"
                  >
                    <option value="crema-verde">Crema + Verde Oscuro + Dorado</option>
                    <option value="corporativo">Oscuro Corporativo Barbería</option>
                  </select>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex-1">
                    <label className="mb-1 block text-xs font-bold text-zinc-400">Color marca</label>
                    <input
                      type="color"
                      value={config.brandColor}
                      onChange={(e) => setConfig({ ...config, brandColor: e.target.value })}
                      className="h-10 w-full cursor-pointer rounded-xl border border-zinc-700 bg-zinc-950 p-1"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="mb-1 block text-xs font-bold text-zinc-400">Acento dorado</label>
                    <input
                      type="color"
                      value={config.accentColor}
                      onChange={(e) => setConfig({ ...config, accentColor: e.target.value })}
                      className="h-10 w-full cursor-pointer rounded-xl border border-zinc-700 bg-zinc-950 p-1"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={savingCfg}
                className="w-full rounded-xl bg-yellow-500 py-3.5 text-sm font-black text-black hover:bg-yellow-400 disabled:opacity-50"
              >
                {savingCfg ? 'Guardando...' : 'Guardar Configuración de Fidelización'}
              </button>
            </form>
          </div>

          {/* Right: Printable Local QR Poster */}
          <div className="xl:col-span-5">
            <div className="rounded-3xl border-2 border-[#0F3D2E] bg-[#FAF6EE] p-6 text-center text-[#0F3D2E] shadow-xl">
              <p className="text-[11px] font-black uppercase tracking-[0.2em]" style={{ color: config.accentColor }}>
                QR del Local Listo para Imprimir
              </p>
              <h3 className="mt-1 text-xl font-black">{shopName}</h3>
              <div
                className="mt-3 inline-flex items-center gap-1.5 rounded-full px-4 py-1 text-xs font-black"
                style={{ backgroundColor: config.brandColor, color: '#FAF6EE' }}
              >
                <Gift className="h-3.5 w-3.5" style={{ color: config.accentColor }} />
                {config.stampsRequired} sellos = {config.rewardTitle}
              </div>

              <div className="mx-auto my-5 inline-block rounded-3xl bg-white p-4 shadow-md">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=8&color=0F3D2E&bgcolor=FFFFFF&data=${encodeURIComponent(publicLoyaltyUrl)}`}
                  alt="QR del local"
                  className="h-48 w-48"
                />
              </div>

              <p className="text-xs font-bold text-[#4A6359]">
                Pon este cartel en recepción o en cada estación. Al escanearlo, tus clientes se registran y reciben {config.welcomeStamps} sellos de regalo.
              </p>

              <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                <button
                  onClick={printLocalQrPoster}
                  className="flex flex-1 items-center justify-center gap-2 rounded-2xl py-3 text-sm font-black text-[#FAF6EE]"
                  style={{ backgroundColor: config.brandColor }}
                >
                  <Printer className="h-4 w-4" /> Imprimir Cartel QR
                </button>
                <button
                  onClick={() => copyText(publicLoyaltyUrl, 'local-qr', 'Enlace público de tarjeta copiado')}
                  className="flex items-center justify-center gap-1.5 rounded-2xl border border-[#0F3D2E]/25 bg-white px-4 py-3 text-xs font-extrabold text-[#0F3D2E]"
                >
                  {copiedId === 'local-qr' ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                  Copiar Link
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
