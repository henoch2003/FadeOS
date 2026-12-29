'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import jsQR from 'jsqr';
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
  AlertTriangle,
  UserCheck,
  ClipboardList,
} from 'lucide-react';
import { normalizeRewardTiers, getAvailableRewards, type LoyaltyRewardTier } from '@/lib/loyaltyRewards';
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
  rewards: LoyaltyRewardTier[];
  welcomeStamps: number;
  cooldownHours: number;
  enforceBusinessHours: boolean;
  openHour: string;
  closeHour: string;
  lunchEnabled?: boolean;
  lunchStart?: string;
  lunchEnd?: string;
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
  tokenLast4?: string;
  barberId: string;
  barberName: string;
  requirePin: boolean;
  requireServiceLink: boolean;
  cardPin: string;
  stampsAmount: number;
  active: boolean;
  usesCount: number;
  createdAt: string;
}

interface BarberOption {
  id: string;
  name: string;
  specialty?: string;
}

interface AuditEventRow {
  id: string;
  memberId: string;
  memberName: string;
  memberPhone: string;
  eventType: string;
  stampsDelta: number;
  stampNumber?: number;
  bookingId?: string;
  invoiceId?: string;
  invoiceNumber?: string;
  source: string;
  staffName: string;
  barberId: string;
  barberName: string;
  nfcCardLabel: string;
  serviceName: string;
  servicePrice: number;
  createdAt: string;
}

interface BarberAuditRow {
  barberName: string;
  stampsToday: number;
  stampsWeek: number;
  stampsMonth: number;
  nfcCount: number;
  cajaCount: number;
  lastStampAt: string;
  hasBurstAlert: boolean;
}

interface SuspiciousAlert {
  id: string;
  severity: 'high' | 'medium';
  message: string;
  barberName: string;
  timestamp: string;
}

interface CajaMemberResult {
  stampsRequired: number;
  rewardTitle: string;
  rewards?: LoyaltyRewardTier[];
  availableRewards?: LoyaltyRewardTier[];
  cooldownMinutesLeft: number;
  member: {
    claimedMilestones?: number[];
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
    barberName?: string;
    nfcCardLabel?: string;
    serviceName?: string;
    servicePrice?: number;
    createdAt: string;
  }>;
}

interface LoyaltyModuleProps {
  shopName: string;
  slug: string;
  logoUrl?: string;
  city?: string;
  onToast: (msg: string, type?: 'ok' | 'info') => void;
}

type SubTab = 'caja' | 'panel' | 'config';
type FilterKey = 'all' | 'rewardReady' | 'nearReward' | 'inactive30d' | 'birthdayMonth' | 'isNew';

export default function LoyaltyModule({ shopName, slug, logoUrl = '', city = '', onToast }: LoyaltyModuleProps) {
  const [subTab, setSubTab] = useState<SubTab>('caja');
  const [loading, setLoading] = useState(true);

  const [config, setConfig] = useState<LoyaltyConfig>({
    enabled: true,
    rewardTitle: '1 Corte Clásico Gratis',
    stampsRequired: 10,
    rewards: [{ stamps: 10, title: '1 Corte Clásico Gratis' }],
    welcomeStamps: 2,
    cooldownHours: 24,
    enforceBusinessHours: true,
    openHour: '09:00',
    closeHour: '21:00',
    lunchEnabled: false,
    lunchStart: '13:00',
    lunchEnd: '14:00',
    cardStyle: 'crema-verde',
    brandColor: '#0F3D2E',
    accentColor: '#D9AA4F',
    staffPin: '1234',
  });
  const [kpis, setKpis] = useState({ totalMembers: 0, visitsWeek: 0, visitsMonth: 0, repeatRatePct: 0 });
  const [weeklyChart, setWeeklyChart] = useState<Array<{ week: string; visitas: number; nuevos: number }>>([]);
  const [members, setMembers] = useState<LoyaltyMemberRow[]>([]);
  const [nfcCards, setNfcCards] = useState<NfcCardRow[]>([]);
  const [barbers, setBarbers] = useState<BarberOption[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditEventRow[]>([]);
  const [barberAudit, setBarberAudit] = useState<BarberAuditRow[]>([]);
  const [suspiciousAlerts, setSuspiciousAlerts] = useState<SuspiciousAlert[]>([]);

  // Caja state
  const [cajaQuery, setCajaQuery] = useState('');
  const [cajaBusy, setCajaBusy] = useState(false);
  const [cajaResult, setCajaResult] = useState<CajaMemberResult | null>(null);
  const [cajaError, setCajaError] = useState('');
  const [cajaSource, setCajaSource] = useState<'qr' | 'nfc' | 'phone'>('phone');
  const [cajaBarberId, setCajaBarberId] = useState('');

  // Camera QR scanner state
  const [cameraOpen, setCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimerRef = useRef<number | null>(null);

  // Panel filter state
  const [filter, setFilter] = useState<FilterKey>('all');
  const [panelSearch, setPanelSearch] = useState('');
  const [auditBarberFilter, setAuditBarberFilter] = useState('all');
  const [auditSearch, setAuditSearch] = useState('');
  const auditSectionRef = useRef<HTMLDivElement | null>(null);

  // Config & NFC form state
  const [savingCfg, setSavingCfg] = useState(false);
  const [newNfcLabel, setNewNfcLabel] = useState('Tarjeta NFC Caja Principal');
  const [newNfcBarberId, setNewNfcBarberId] = useState('');
  const [newNfcStamps, setNewNfcStamps] = useState<1 | 2>(1);
  const [newNfcMode, setNewNfcMode] = useState<'direct' | 'service' | 'pin'>('direct');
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
      if (data.config) {
        const norm = normalizeRewardTiers(data.config.rewards, data.config.stampsRequired, data.config.rewardTitle);
        setConfig({ ...data.config, rewards: norm, stampsRequired: norm[norm.length - 1].stamps, rewardTitle: norm[norm.length - 1].title });
      }
      if (data.kpis) setKpis(data.kpis);
      if (Array.isArray(data.weeklyChart)) setWeeklyChart(data.weeklyChart);
      if (Array.isArray(data.members)) setMembers(data.members);
      if (Array.isArray(data.nfcCards)) setNfcCards(data.nfcCards);
      if (Array.isArray(data.barbers)) setBarbers(data.barbers);
      if (Array.isArray(data.auditEvents)) setAuditEvents(data.auditEvents);
      if (Array.isArray(data.barberAudit)) setBarberAudit(data.barberAudit);
      if (Array.isArray(data.suspiciousAlerts)) setSuspiciousAlerts(data.suspiciousAlerts);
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
      setCajaError('Tu navegador no permite abrir la cámara (asegúrate de usar HTTPS). Busca al cliente por celular.');
      return;
    }

    const BarcodeDetectorCtor = (window as unknown as {
      BarcodeDetector?: new (opts: { formats: string[] }) => {
        detect: (v: HTMLVideoElement) => Promise<Array<{ rawValue: string }>>;
      };
    }).BarcodeDetector;

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }

      streamRef.current = stream;
      setCameraOpen(true);

      const attachStream = () => {
        const video = videoRef.current;
        if (!video) return;
        video.setAttribute('playsinline', 'true');
        video.muted = true;
        video.srcObject = stream;
        video.play().catch(() => {});
      };
      setTimeout(attachStream, 80);
      setTimeout(attachStream, 280);

      const nativeDetector = BarcodeDetectorCtor ? new BarcodeDetectorCtor({ formats: ['qr_code'] }) : null;
      const offscreenCanvas = document.createElement('canvas');
      const offscreenCtx = offscreenCanvas.getContext('2d', { willReadFrequently: true });

      const onDecoded = (rawValue: string) => {
        const val = String(rawValue || '').trim();
        if (!val) return;
        stopCamera();
        setCajaQuery(val);
        void lookupMember(val, 'qr');
      };

      scanTimerRef.current = window.setInterval(async () => {
        const video = videoRef.current;
        if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) return;

        // 1) Try native hardware BarcodeDetector if supported (Chrome Android/Desktop)
        if (nativeDetector) {
          try {
            const codes = await nativeDetector.detect(video);
            if (codes.length > 0 && codes[0].rawValue) {
              onDecoded(codes[0].rawValue);
              return;
            }
          } catch {
            // fall through to jsQR
          }
        }

        // 2) Universal canvas + jsQR fallback (works on iPhone Safari, iOS PWA, Firefox, etc.)
        if (offscreenCtx) {
          try {
            const maxDim = 640;
            const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
            const w = Math.max(1, Math.round(video.videoWidth * scale));
            const h = Math.max(1, Math.round(video.videoHeight * scale));
            if (offscreenCanvas.width !== w) offscreenCanvas.width = w;
            if (offscreenCanvas.height !== h) offscreenCanvas.height = h;
            offscreenCtx.drawImage(video, 0, 0, w, h);
            const imgData = offscreenCtx.getImageData(0, 0, w, h);
            const decoded = jsQR(imgData.data, w, h, { inversionAttempts: 'attemptBoth' });
            if (decoded && decoded.data) {
              onDecoded(decoded.data);
            }
          } catch {
            // ignore frame read errors
          }
        }
      }, 260);
    } catch {
      setCajaError('No se pudo acceder a la cámara. En iPhone revisa Configuración → Safari/App → Cámara (Permitir).');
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

  async function handleCajaAction(action: 'stamp' | 'redeem', amount?: 1 | 2, milestoneStamps?: number) {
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
          milestoneStamps,
          source: cajaSource,
          barberId: cajaBarberId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCajaError(data.error || 'No se pudo completar la operación.');
        return;
      }
      onToast(
        action === 'redeem'
          ? data.isFinalReward
            ? `¡Premio "${data.redeemedTitle || ''}" canjeado para ${cajaResult.member.name}! Tarjeta reiniciada.`
            : `¡Premio "${data.redeemedTitle || ''}" canjeado para ${cajaResult.member.name}! Sus sellos siguen avanzando.`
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
          barberId: newNfcBarberId,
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
      onToast(newNfcMode === 'direct' ? 'Tarjeta NFC creada (toque directo automático · sin PIN).' : newNfcMode === 'service' ? 'Tarjeta NFC creada (exige reserva/factura).' : `Tarjeta NFC creada (PIN ${data.cardPin}).`);
      setNewNfcLabel('');
      setNewNfcBarberId('');
      setNewNfcCardPin('');
      fetchAdminData();
    } finally {
      setCreatingNfc(false);
    }
  }

  async function handleUpdateNfcCard(id: string, patch: { active?: boolean; requirePin?: boolean; requireServiceLink?: boolean; regenerate?: boolean; cardPin?: string; barberId?: string }) {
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
    const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=420x420&margin=10&color=0F3D2E&bgcolor=FFFFFF&data=${encodeURIComponent(publicLoyaltyUrl)}`;
    const initials = (shopName || 'FO')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('');
    const logoHtml = logoUrl
      ? `<img src="${logoUrl}" alt="Logo ${shopName}" class="logo-img" />`
      : `<div class="logo-fallback">${initials || 'VIP'}</div>`;

    const win = window.open('', '_blank', 'width=680,height=940');
    if (!win) return;
    win.document.write(`<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>Cartel QR Fidelización - ${shopName}</title>
  <style>
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; padding: 24px 16px; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; background: #111114; color: #0F3D2E; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; }
    .toolbar { width: 100%; max-width: 500px; display: flex; justify-content: flex-end; gap: 10px; margin-bottom: 14px; }
    .btn { border: 0; border-radius: 10px; padding: 10px 18px; font-weight: 800; font-size: 13px; cursor: pointer; }
    .btn-gold { background: ${config.accentColor}; color: #0B0B0D; }
    .btn-ghost { background: #27272A; color: #F4F4F5; }
    .poster { width: 500px; background: #FAF6EE; border: 4px solid ${config.accentColor}; border-radius: 34px; overflow: hidden; text-align: center; box-shadow: 0 24px 60px rgba(0,0,0,0.45); position: relative; }
    .top { background: linear-gradient(155deg, ${config.brandColor} 0%, #091F17 100%); color: #FAF6EE; padding: 34px 28px 30px; border-bottom: 4px solid ${config.accentColor}; position: relative; }
    .logo-ring { width: 88px; height: 88px; margin: 0 auto 14px; border-radius: 24px; padding: 4px; background: linear-gradient(135deg, ${config.accentColor}, #FFF3C4, ${config.accentColor}); box-shadow: 0 10px 24px rgba(0,0,0,0.35); }
    .logo-img { width: 100%; height: 100%; border-radius: 20px; object-fit: cover; display: block; background: #0B0B0D; }
    .logo-fallback { width: 100%; height: 100%; border-radius: 20px; background: #0B0B0D; color: ${config.accentColor}; display: flex; align-items: center; justify-content: center; font-size: 30px; font-weight: 900; letter-spacing: 1px; }
    .kicker { font-size: 11px; letter-spacing: 3px; text-transform: uppercase; color: ${config.accentColor}; font-weight: 800; }
    h1 { margin: 8px 0 0; font-size: 28px; font-weight: 900; letter-spacing: -0.4px; color: #FFFFFF; }
    .city { margin: 4px 0 0; font-size: 12px; color: rgba(250,246,238,0.75); font-weight: 600; }
    .badge { display: inline-block; background: ${config.accentColor}; color: #0B1B14; font-weight: 900; padding: 9px 20px; border-radius: 999px; font-size: 14px; margin-top: 16px; box-shadow: 0 6px 16px rgba(0,0,0,0.2); }
    .body { padding: 30px 28px 26px; background: #FFFFFF; }
    .qr-frame { display: inline-block; padding: 14px; border-radius: 26px; background: #FFFFFF; border: 3px solid ${config.accentColor}; box-shadow: 0 12px 30px rgba(15,61,46,0.12); }
    .qr { width: 250px; height: 250px; display: block; border-radius: 12px; }
    .cta { margin: 20px 0 6px; font-size: 20px; font-weight: 900; color: ${config.brandColor}; }
    .sub { margin: 0; font-size: 13px; color: #4A6359; font-weight: 600; }
    .steps { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 22px; padding-top: 18px; border-top: 1.5px dashed rgba(15,61,46,0.16); }
    .step { background: #FAF6EE; border-radius: 14px; padding: 10px 8px; }
    .step-n { display: inline-flex; width: 24px; height: 24px; align-items: center; justify-content: center; border-radius: 999px; background: ${config.brandColor}; color: ${config.accentColor}; font-size: 12px; font-weight: 900; margin-bottom: 5px; }
    .step-t { font-size: 11px; font-weight: 800; color: #0F3D2E; line-height: 1.25; }
    .foot { background: #FAF6EE; padding: 12px 20px; font-size: 11px; font-weight: 700; color: #526B61; border-top: 1px solid rgba(15,61,46,0.1); }
    @media print {
      body { background: #FFFFFF; padding: 0; }
      .toolbar { display: none !important; }
      .poster { box-shadow: none; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <button class="btn btn-ghost" onclick="window.close()">Cerrar</button>
    <button class="btn btn-gold" onclick="window.print()">Imprimir / Guardar PDF</button>
  </div>
  <div class="poster">
    <div class="top">
      <div class="logo-ring">${logoHtml}</div>
      <div class="kicker">Club VIP · Tarjeta de Sellos</div>
      <h1>${shopName}</h1>
      ${city ? `<p class="city">${city}</p>` : ''}
      <div class="badge">🎁 ${config.stampsRequired} sellos = ${config.rewardTitle}</div>
    </div>
    <div class="body">
      <div class="qr-frame">
        <img class="qr" src="${qrSrc}" alt="QR Local" onerror="this.onerror=null;this.src='https://quickchart.io/qr?size=420&margin=2&dark=0F3D2E&light=FFFFFF&text=' + encodeURIComponent('${publicLoyaltyUrl}')" />
      </div>
      <h2 class="cta">${config.welcomeStamps > 0 ? `Escanea y recibe ${config.welcomeStamps} sellos de regalo` : 'Escanea y crea tu tarjeta VIP'}</h2>
      <p class="sub">Sin instalar apps · Directo en tu celular en 10 segundos</p>
      <div class="steps">
        <div class="step"><div class="step-n">1</div><div class="step-t">Escanea el código QR</div></div>
        <div class="step"><div class="step-n">2</div><div class="step-t">Acerca tu cel al NFC</div></div>
        <div class="step"><div class="step-n">3</div><div class="step-t">Canjea tu premio</div></div>
      </div>
    </div>
    <div class="foot">Tarjeta digital oficial de ${shopName} · FadeOS</div>
  </div>
  <script>
    (function() {
      var printed = false;
      function doPrint() {
        if (printed) return;
        printed = true;
        setTimeout(function() { window.print(); }, 250);
      }
      var imgs = Array.prototype.slice.call(document.images || []);
      if (imgs.length === 0) { doPrint(); return; }
      var remaining = imgs.length;
      function done() {
        remaining--;
        if (remaining <= 0) doPrint();
      }
      imgs.forEach(function(img) {
        if (img.complete && img.naturalWidth > 0) {
          done();
        } else {
          img.addEventListener('load', done, { once: true });
          img.addEventListener('error', done, { once: true });
        }
      });
      setTimeout(doPrint, 6000);
    })();
  </script>
</body>
</html>`);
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

  const filteredAuditEvents = auditEvents.filter((ev) => {
    if (auditBarberFilter !== 'all' && ev.barberName !== auditBarberFilter) return false;
    if (auditSearch.trim()) {
      const q = auditSearch.toLowerCase();
      return (
        ev.memberName.toLowerCase().includes(q) ||
        ev.memberPhone.includes(q) ||
        ev.barberName.toLowerCase().includes(q) ||
        ev.nfcCardLabel.toLowerCase().includes(q)
      );
    }
    return true;
  });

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
                  <video ref={videoRef} className="h-64 w-full object-cover" autoPlay muted playsInline />
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="h-40 w-40 rounded-2xl border-2 border-yellow-400/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
                  </div>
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

            {/* NFC Audit Info */}
            <div className="rounded-2xl border border-emerald-500/25 bg-emerald-950/20 p-4 text-xs text-emerald-200">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 font-extrabold text-emerald-300">
                  <Wifi className="h-4 w-4" /> Auditoría NFC Activa
                </span>
                <span className="rounded-lg bg-emerald-500/20 px-2.5 py-1 text-[11px] font-black text-emerald-300">
                  Espera: {config.cooldownHours}h{config.enforceBusinessHours ? ` · ${config.openHour}–${config.closeHour}` : ''}
                </span>
              </div>
              <p className="mt-1.5 text-emerald-200/80">
                Cada sello por tarjeta NFC o Caja queda registrado con <strong>fecha, hora exacta y barbero</strong>. Revisa el control anti-fraude en <strong>Panel del Dueño</strong>.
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

                {/* Barber Attribution Selector */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/70 px-3.5 py-2.5">
                  <label className="flex items-center gap-2 text-xs font-bold text-zinc-300">
                    <UserCheck className="h-4 w-4 text-yellow-400" />
                    ¿Qué barbero lo atendió?
                  </label>
                  <select
                    value={cajaBarberId}
                    onChange={(e) => setCajaBarberId(e.target.value)}
                    className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-bold text-white outline-none focus:border-yellow-500"
                  >
                    <option value="">Caja / Recepción</option>
                    {barbers.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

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

                  {(() => {
                    const tiers = normalizeRewardTiers(cajaResult.rewards, cajaResult.stampsRequired, cajaResult.rewardTitle);
                    const claimed = cajaResult.member.claimedMilestones || [];
                    const ready = getAvailableRewards(tiers, cajaResult.member.stampsCurrent, claimed);
                    if (ready.length > 0) {
                      return (
                        <div className="flex flex-col gap-2">
                          {ready.map((tier) => (
                            <button
                              key={tier.stamps}
                              disabled={cajaBusy}
                              onClick={() => handleCajaAction('redeem', undefined, tier.stamps)}
                              className="flex min-h-[60px] items-center justify-center gap-2.5 rounded-2xl border-2 border-amber-400 bg-amber-500/20 px-4 text-sm font-black text-amber-200 transition-transform hover:bg-amber-500 hover:text-black active:scale-[0.98] disabled:opacity-35"
                            >
                              <Gift className="h-5 w-5 shrink-0" />
                              <span>Canjear (Sello {tier.stamps}): {tier.title}</span>
                            </button>
                          ))}
                        </div>
                      );
                    }
                    const nextTier = tiers.find((t) => claimed.indexOf(t.stamps) === -1) || tiers[tiers.length - 1];
                    return (
                      <button
                        disabled
                        className="flex min-h-[64px] items-center justify-center gap-2.5 rounded-2xl border-2 border-amber-400/40 bg-amber-500/10 px-5 text-sm font-black text-amber-300 opacity-45"
                      >
                        <Gift className="h-5 w-5 shrink-0" />
                        <span>Próximo (Sello {nextTier.stamps}): {nextTier.title}</span>
                      </button>
                    );
                  })()}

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
                            {ev.eventType === 'redeem' ? '🎁 Canje' : ev.eventType === 'welcome' ? '✨ Bienvenida' : ev.eventType === 'adjust' ? '🛠️ Ajuste' : '✂️ Sello'}
                            {ev.serviceName ? ` (${ev.serviceName})` : ''} ·{' '}
                            <span className="font-bold text-yellow-400/90">{ev.barberName || ev.staffName}</span>{' '}
                            <span className="text-zinc-500">({ev.source.toUpperCase()})</span>
                          </span>
                          <span className="font-mono text-[11px] text-zinc-400">
                            {new Date(ev.createdAt).toLocaleString('es-PE', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' })}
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
                              onClick={() => {
                                setAuditSearch(m.name);
                                setAuditBarberFilter('all');
                                auditSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                              }}
                              title="Ver historial exacto de sellos de este cliente"
                              className="rounded-lg border border-zinc-700 bg-zinc-900 p-1.5 text-zinc-300 hover:border-yellow-400 hover:text-yellow-300"
                            >
                              <ClipboardList className="h-3.5 w-3.5" />
                            </button>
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

          {/* Anti-Fraud Audit & Exact Stamp Log */}
          <div ref={auditSectionRef} className="space-y-4 rounded-2xl border border-zinc-800 bg-[#18181B] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="flex items-center gap-2 text-base font-extrabold text-white">
                  <ShieldCheck className="h-5 w-5 text-yellow-400" />
                  Auditoría Anti-Fraude y Registro Exacto de Sellos
                </h3>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Controla quién selló cada visita con fecha y hora exacta. Detecta si un barbero sella varios amigos seguidos por NFC.
                </p>
              </div>
              {suspiciousAlerts.length === 0 ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-400">
                  <Check className="h-3.5 w-3.5" /> Sin ráfagas sospechosas (7 días)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-red-500/40 bg-red-500/15 px-3 py-1 text-xs font-extrabold text-red-400">
                  <AlertTriangle className="h-3.5 w-3.5" /> {suspiciousAlerts.length} alerta{suspiciousAlerts.length > 1 ? 's' : ''} por revisar
                </span>
              )}
            </div>

            {suspiciousAlerts.length > 0 && (
              <div className="space-y-2">
                {suspiciousAlerts.map((al) => (
                  <div
                    key={al.id}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-xs font-bold ${
                      al.severity === 'high'
                        ? 'border-red-500/40 bg-red-500/10 text-red-300'
                        : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      {al.message}
                    </span>
                    <button
                      type="button"
                      onClick={() => setAuditBarberFilter(al.barberName)}
                      className="rounded-lg bg-black/30 px-2.5 py-1 text-[11px] font-extrabold text-white hover:bg-black/50"
                    >
                      Filtrar a {al.barberName}
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Per-Barber Summary Cards */}
            {barberAudit.length > 0 && (
              <div>
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                  Sellos entregados por barbero (compara con sus cortes reales del día)
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {barberAudit.map((ba) => (
                    <button
                      key={ba.barberName}
                      type="button"
                      onClick={() => setAuditBarberFilter(auditBarberFilter === ba.barberName ? 'all' : ba.barberName)}
                      className={`rounded-xl border p-3.5 text-left transition-all ${
                        auditBarberFilter === ba.barberName
                          ? 'border-yellow-500 bg-yellow-500/10'
                          : ba.hasBurstAlert
                            ? 'border-red-500/50 bg-red-950/20 hover:border-red-400'
                            : 'border-zinc-800 bg-zinc-900/70 hover:border-zinc-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-extrabold text-white">{ba.barberName}</span>
                        {ba.hasBurstAlert && <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-red-400" />}
                      </div>
                      <div className="mt-2 flex items-baseline gap-3">
                        <div>
                          <span className="text-xl font-black text-yellow-400">{ba.stampsToday}</span>
                          <span className="ml-1 text-[10px] font-semibold text-zinc-400">hoy</span>
                        </div>
                        <div>
                          <span className="text-sm font-extrabold text-zinc-200">{ba.stampsWeek}</span>
                          <span className="ml-1 text-[10px] text-zinc-500">7d</span>
                        </div>
                        <div>
                          <span className="text-sm font-bold text-zinc-400">{ba.stampsMonth}</span>
                          <span className="ml-1 text-[10px] text-zinc-500">30d</span>
                        </div>
                      </div>
                      <p className="mt-1.5 text-[10px] text-zinc-400">
                        NFC: <strong className="text-emerald-400">{ba.nfcCount}</strong> · Caja: <strong className="text-sky-400">{ba.cajaCount}</strong>
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Audit Log Filter Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={auditBarberFilter}
                  onChange={(e) => setAuditBarberFilter(e.target.value)}
                  className="rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-bold text-white outline-none focus:border-yellow-500"
                >
                  <option value="all">Todos los barberos / staff</option>
                  {Array.from(new Set(auditEvents.map((e) => e.barberName).filter(Boolean))).map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
                {(auditBarberFilter !== 'all' || auditSearch) && (
                  <button
                    type="button"
                    onClick={() => {
                      setAuditBarberFilter('all');
                      setAuditSearch('');
                    }}
                    className="rounded-xl bg-zinc-800 px-3 py-2 text-xs font-bold text-zinc-300 hover:bg-zinc-700"
                  >
                    Limpiar filtro
                  </button>
                )}
              </div>
              <input
                type="text"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder="Buscar cliente, celular o barbero..."
                className="rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2 text-xs text-white outline-none focus:border-yellow-500"
              />
            </div>

            {/* Exact Timestamp Audit Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-400">
                    <th className="py-2.5 pr-3 font-bold">Fecha y Hora Exacta</th>
                    <th className="py-2.5 px-3 font-bold">Cliente</th>
                    <th className="py-2.5 px-3 font-bold">Atendió (Barbero)</th>
                    <th className="py-2.5 px-3 font-bold">Registro Interno (Opcional)</th>
                    <th className="py-2.5 pl-3 text-right font-bold">Sello</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {filteredAuditEvents.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-zinc-500">
                        Sin registros de sellos para este filtro.
                      </td>
                    </tr>
                  ) : (
                    filteredAuditEvents.slice(0, 60).map((ev) => (
                      <tr key={ev.id} className="hover:bg-zinc-900/50">
                        <td className="whitespace-nowrap py-2.5 pr-3 font-mono text-[11px] text-zinc-300">
                          {new Date(ev.createdAt).toLocaleString('es-PE', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                          })}
                        </td>
                        <td className="py-2.5 px-3">
                          <p className="font-bold text-white">{ev.memberName}</p>
                          {ev.memberPhone && <p className="text-[10px] text-zinc-500">{ev.memberPhone}</p>}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="inline-flex items-center gap-1 rounded-full bg-zinc-800 px-2.5 py-0.5 text-[11px] font-bold text-yellow-300">
                            {ev.barberName}
                          </span>
                          {ev.serviceName && (
                            <p className="mt-0.5 text-[10px] text-zinc-400">{ev.serviceName}</p>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-[11px] text-zinc-400">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span>
                              {ev.source === 'nfc'
                                ? `📶 NFC${ev.nfcCardLabel ? ` · ${ev.nfcCardLabel}` : ''}`
                                : ev.source === 'admin'
                                  ? '🛠️ Ajuste dueño'
                                  : ev.source === 'welcome'
                                    ? '✨ Bienvenida'
                                    : `🏪 Caja (${ev.source.toUpperCase()})`}
                            </span>
                            {ev.bookingId && (
                              <span className="rounded-md bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-bold text-sky-300">
                                📅 Reserva{ev.serviceName ? `: ${ev.serviceName}` : ''}
                              </span>
                            )}
                            {ev.invoiceNumber && (
                              <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                                🧾 {ev.invoiceNumber}{ev.servicePrice ? ` (S/ ${ev.servicePrice})` : ''}
                              </span>
                            )}
                            {!ev.bookingId && !ev.invoiceNumber && (ev.eventType === 'stamp_1' || ev.eventType === 'stamp_2') && (
                              <span className="rounded-md bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-400">
                                🚶 Visita directa
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 pl-3 text-right font-black">
                          <span
                            className={
                              ev.eventType === 'redeem'
                                ? 'text-amber-400'
                                : ev.stampsDelta > 0
                                  ? 'text-emerald-400'
                                  : 'text-red-400'
                            }
                          >
                            {ev.eventType === 'redeem'
                              ? `🎁 Canje (${ev.stampsDelta})`
                              : ev.stampsDelta > 0
                                ? (ev.stampNumber ? `Sello #${ev.stampNumber} (+${ev.stampsDelta})` : `+${ev.stampsDelta}`)
                                : ev.stampsDelta}
                          </span>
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
                    Tarjetas Físicas NFC Oficiales
                  </h3>
                  <p className="mt-1 text-xs text-zinc-400">
                    Las tarjetas físicas NFC son <strong>emitidas y grabadas exclusivamente por FadeOS</strong>. Solo <strong>Caja / Recepción</strong> está autorizada para sellar clientes con la tarjeta oficial del local.
                  </p>
                </div>
                <span className="shrink-0 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold text-emerald-400">
                  Gestionado por FadeOS
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {nfcCards.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-950/60 p-5 text-center">
                    <p className="text-xs font-semibold text-zinc-300">
                      Aún no tienes tarjetas NFC físicas registradas.
                    </p>
                    <p className="mt-1 text-[11px] text-zinc-500">
                      Solicita tus tarjetas NFC oficiales a soporte FadeOS para activar el sellado por toque directo.
                    </p>
                  </div>
                ) : (
                  nfcCards.map((card) => (
                    <div key={card.id} className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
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
                            {card.tokenLast4 && (
                              <span className="rounded-md bg-zinc-950 px-2 py-0.5 font-mono text-[10px] text-zinc-400">
                                ID ••••{card.tokenLast4}
                              </span>
                            )}
                          </div>
                          <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-zinc-400">
                            <span className="rounded-md border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-[11px] font-bold text-yellow-300">
                              🏛️ Responsable: Caja / Recepción
                            </span>
                            <span className="text-emerald-400/90">
                              ⚡ Toque directo · {card.usesCount} uso{card.usesCount === 1 ? '' : 's'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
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
                <div className="sm:col-span-2 space-y-3 rounded-xl border border-yellow-500/25 bg-zinc-950/70 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-extrabold uppercase tracking-wider text-yellow-400">
                        Premios configurables ({(config.rewards || []).length})
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        Configura 1, 2, 3 o hasta 6 premios. Los premios intermedios se canjean sin reiniciar sellos; el último reinicia la tarjeta.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={(config.rewards || []).length >= 6}
                      onClick={() => {
                        const list = config.rewards && config.rewards.length ? [...config.rewards] : [{ stamps: config.stampsRequired, title: config.rewardTitle }];
                        const maxS = list.reduce((m, r) => Math.max(m, r.stamps), 0);
                        const nextS = Math.min(30, maxS + 4);
                        const updated = [...list, { stamps: nextS, title: 'Nuevo premio' }];
                        const last = updated[updated.length - 1];
                        setConfig({ ...config, rewards: updated, stampsRequired: last.stamps, rewardTitle: last.title });
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-yellow-500/40 bg-yellow-500/15 px-3 py-1.5 text-xs font-bold text-yellow-300 hover:bg-yellow-500/25 disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" /> Agregar premio
                    </button>
                  </div>

                  {/* Quick presets */}
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const r = [{ stamps: 6, title: '1 Corte Gratis' }];
                        setConfig({ ...config, rewards: r, stampsRequired: 6, rewardTitle: r[0].title });
                      }}
                      className="rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[11px] font-semibold text-zinc-300 hover:border-yellow-500/50 cursor-pointer"
                    >
                      1 premio (Sello 6)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const r = [
                          { stamps: 6, title: '50% de descuento' },
                          { stamps: 12, title: '1 Corte Gratis' },
                        ];
                        setConfig({ ...config, rewards: r, stampsRequired: 12, rewardTitle: r[1].title });
                      }}
                      className="rounded-full border border-yellow-500/40 bg-yellow-500/10 px-2.5 py-1 text-[11px] font-bold text-yellow-300 hover:bg-yellow-500/20 cursor-pointer"
                    >
                      2 premios (6: 50% · 12: Gratis)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const r = [
                          { stamps: 4, title: 'Bebida o mascarilla gratis' },
                          { stamps: 8, title: '50% de descuento' },
                          { stamps: 12, title: '1 Servicio Gratis' },
                        ];
                        setConfig({ ...config, rewards: r, stampsRequired: 12, rewardTitle: r[2].title });
                      }}
                      className="rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[11px] font-semibold text-zinc-300 hover:border-yellow-500/50 cursor-pointer"
                    >
                      3 premios (4 · 8 · 12)
                    </button>
                  </div>

                  {/* Editable rows */}
                  <div className="space-y-2">
                    {(config.rewards && config.rewards.length ? config.rewards : [{ stamps: config.stampsRequired, title: config.rewardTitle }]).map((tier, idx, arr) => {
                      const isFinal = idx === arr.length - 1;
                      return (
                        <div key={idx} className="grid grid-cols-12 items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/70 p-2.5">
                          <div className="col-span-3 sm:col-span-2">
                            <label className="mb-0.5 block text-[10px] font-bold text-zinc-400">Sello #</label>
                            <input
                              type="number"
                              min={1}
                              max={30}
                              value={tier.stamps}
                              onChange={(e) => {
                                const val = Math.max(1, Math.min(30, Math.trunc(Number(e.target.value) || 1)));
                                const next = arr.map((it, i) => (i === idx ? { ...it, stamps: val } : it));
                                const maxS = next.reduce((m, r) => Math.max(m, r.stamps), 1);
                                const last = next.reduce((a, b) => (b.stamps >= a.stamps ? b : a), next[0]);
                                setConfig({ ...config, rewards: next, stampsRequired: maxS, rewardTitle: last.title });
                              }}
                              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs font-bold text-yellow-400"
                            />
                          </div>
                          <div className="col-span-7 sm:col-span-8">
                            <label className="mb-0.5 flex items-center gap-1.5 text-[10px] font-bold text-zinc-400">
                              <span>Premio {idx + 1}</span>
                              {isFinal && (
                                <span className="rounded bg-yellow-500/20 px-1.5 py-0.5 text-[9px] text-yellow-300">
                                  Premio final (reinicia tarjeta)
                                </span>
                              )}
                            </label>
                            <input
                              type="text"
                              value={tier.title}
                              onChange={(e) => {
                                const val = e.target.value;
                                const next = arr.map((it, i) => (i === idx ? { ...it, title: val } : it));
                                const last = next.reduce((a, b) => (b.stamps >= a.stamps ? b : a), next[0]);
                                setConfig({ ...config, rewards: next, rewardTitle: last.title });
                              }}
                              placeholder="Ej. 50% de descuento o 1 Corte Gratis"
                              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs font-semibold text-white outline-none focus:border-yellow-500"
                            />
                          </div>
                          <div className="col-span-2 flex justify-end pt-4">
                            <button
                              type="button"
                              disabled={arr.length <= 1}
                              onClick={() => {
                                const next = arr.filter((_, i) => i !== idx);
                                const last = next.reduce((a, b) => (b.stamps >= a.stamps ? b : a), next[0]);
                                setConfig({ ...config, rewards: next, stampsRequired: last.stamps, rewardTitle: last.title });
                              }}
                              className="rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-zinc-400 hover:border-rose-500/40 hover:text-rose-400 disabled:opacity-30 cursor-pointer"
                              title="Quitar premio"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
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
                    max={720}
                    value={config.cooldownHours}
                    onChange={(e) => setConfig({ ...config, cooldownHours: Number(e.target.value) })}
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm font-semibold text-white"
                  />
                </div>

                <div className="sm:col-span-2 rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-extrabold text-emerald-300">
                      <input
                        type="checkbox"
                        checked={config.enforceBusinessHours}
                        onChange={(e) => setConfig({ ...config, enforceBusinessHours: e.target.checked })}
                        className="h-4 w-4 rounded accent-emerald-500"
                      />
                      Bloquear sellos fuera de horario laboral (hora Perú)
                    </label>
                    <span className="text-[11px] text-emerald-200/75">
                      Evita que sellen tarjetas NFC después del cierre
                    </span>
                  </div>
                  {config.enforceBusinessHours && (
                    <div className="mt-3 grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block text-[11px] font-bold text-zinc-400">Hora de apertura</label>
                        <input
                          type="time"
                          value={config.openHour}
                          onChange={(e) => setConfig({ ...config, openHour: e.target.value })}
                          className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm font-bold text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-bold text-zinc-400">Hora de cierre</label>
                        <input
                          type="time"
                          value={config.closeHour}
                          onChange={(e) => setConfig({ ...config, closeHour: e.target.value })}
                          className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm font-bold text-white"
                        />
                      </div>
                      <div className="col-span-2 mt-1 border-t border-emerald-500/20 pt-3">
                        <label className="flex cursor-pointer items-center gap-2 text-xs font-extrabold text-amber-300">
                          <input
                            type="checkbox"
                            checked={Boolean(config.lunchEnabled)}
                            onChange={(e) => setConfig({ ...config, lunchEnabled: e.target.checked })}
                            className="h-4 w-4 rounded accent-amber-500"
                          />
                          Bloquear también en hora de refrigerio / almuerzo
                        </label>
                        {config.lunchEnabled && (
                          <div className="mt-2.5 grid grid-cols-2 gap-3">
                            <div>
                              <label className="mb-1 block text-[11px] font-bold text-zinc-400">Inicio refrigerio</label>
                              <input
                                type="time"
                                value={config.lunchStart || '13:00'}
                                onChange={(e) => setConfig({ ...config, lunchStart: e.target.value })}
                                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm font-bold text-white"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-[11px] font-bold text-zinc-400">Fin refrigerio</label>
                              <input
                                type="time"
                                value={config.lunchEnd || '14:00'}
                                onChange={(e) => setConfig({ ...config, lunchEnd: e.target.value })}
                                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm font-bold text-white"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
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
            <div className="rounded-3xl border-2 border-[#D9AA4F] bg-[#FAF6EE] p-6 text-center text-[#0F3D2E] shadow-xl">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={shopName}
                  className="mx-auto mb-3 h-16 w-16 rounded-2xl border-2 border-[#D9AA4F] object-cover shadow-md"
                />
              ) : null}
              <p className="text-[11px] font-black uppercase tracking-[0.2em]" style={{ color: config.accentColor }}>
                QR del Local Listo para Imprimir
              </p>
              <h3 className="mt-1 text-xl font-black">{shopName}</h3>
              <div
                className="mt-3 inline-flex items-center gap-1.5 rounded-full px-4 py-1 text-xs font-black"
                style={{ backgroundColor: config.brandColor, color: '#FAF6EE' }}
              >
                <Gift className="h-3.5 w-3.5" style={{ color: config.accentColor }} />
                {(config.rewards && config.rewards.length > 1) ? config.rewards.map((r) => `${r.stamps}: ${r.title}`).join(' · ') : `${config.stampsRequired} sellos = ${config.rewardTitle}`}
              </div>

              <div className="my-5 flex justify-center">
                <div className="inline-block rounded-3xl bg-white p-4 shadow-md">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=8&color=0F3D2E&bgcolor=FFFFFF&data=${encodeURIComponent(publicLoyaltyUrl)}`}
                    alt="QR del local"
                    className="h-48 w-48"
                  />
                </div>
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
