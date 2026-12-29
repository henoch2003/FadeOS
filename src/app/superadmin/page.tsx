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
  Receipt,
  CalendarClock,
  Printer,
  Wifi,
  Smartphone,
  MessageSquare,
} from 'lucide-react';
import InstallAppButton from '@/components/InstallAppButton';
import {
  BASIC_MODULES,
  DEFAULT_MODULES,
  MODULE_ITEMS,
  type TenantModules,
} from '@/lib/modules';

interface SuperNfcCardRow {
  id: string;
  tenantId: string;
  tenantName: string;
  tenantSlug: string;
  tenantCity: string;
  label: string;
  nfcToken: string;
  barberId: string;
  barberName: string;
  stampsAmount: number;
  active: boolean;
  usesCount: number;
  createdAt?: string;
}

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
  owner_group_id?: string;
  invoice_series?: string;
  max_branches?: number;
  subscription_ends_at?: string;
  monthly_fee?: number;
  created_at: string;
  owner_name: string | null;
  owner_email: string | null;
}

interface SaasInvoiceRow {
  id: string;
  number: string;
  tenantId: string;
  tenantName: string;
  concept: string;
  amount: number;
  paymentMethod: string;
  periodFrom: string;
  periodTo: string;
  issuedDate: string;
  status: string;
  notes: string;
}

interface PlatformSeo {
  siteName: string;
  seoTitle: string;
  seoDescription: string;
  logoUrl: string;
  ogImageUrl: string;
  supportWhatsapp?: string;
}

function getLimaTodayYmd(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const y = parts.find((x) => x.type === 'year')?.value || '2026';
  const m = parts.find((x) => x.type === 'month')?.value || '01';
  const d = parts.find((x) => x.type === 'day')?.value || '01';
  return `${y}-${m}-${d}`;
}

function formatYmdPe(ymd?: string): string {
  if (!ymd || !/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return ymd || '—';
  const [y, m, d] = ymd.split('-');
  return `${d}/${m}/${y}`;
}

function getSubInfo(endsAt?: string): { status: 'unlimited' | 'active' | 'expiring' | 'expired'; daysLeft: number | null } {
  const clean = String(endsAt || '').trim();
  if (!clean || !/^\d{4}-\d{2}-\d{2}$/.test(clean)) return { status: 'unlimited', daysLeft: null };
  const [ty, tm, td] = getLimaTodayYmd().split('-').map(Number);
  const [ey, em, ed] = clean.split('-').map(Number);
  const daysLeft = Math.floor((Date.UTC(ey, em - 1, ed) - Date.UTC(ty, tm - 1, td)) / 86400000);
  if (daysLeft < 0) return { status: 'expired', daysLeft };
  if (daysLeft <= 5) return { status: 'expiring', daysLeft };
  return { status: 'active', daysLeft };
}

function escHtml(v: string): string {
  return String(v || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function printSaasInvoice(inv: SaasInvoiceRow, plat: PlatformSeo) {
  const win = window.open('', '_blank', 'width=820,height=920');
  if (!win) return;
  const isFactura = inv.number.startsWith('F');
  const subtotal = inv.amount / 1.18;
  const igv = inv.amount - subtotal;
  const brand = plat.siteName || 'FadeOS';
  const periodLine =
    inv.periodFrom && inv.periodTo && inv.periodFrom !== inv.periodTo
      ? `${formatYmdPe(inv.periodFrom)} al ${formatYmdPe(inv.periodTo)}`
      : formatYmdPe(inv.issuedDate);

  win.document.write(`<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<title>${escHtml(inv.number)} - ${escHtml(inv.tenantName)}</title>
<style>
  @page { size: A4; margin: 16mm; }
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #111827; margin: 0; background: #fff; }
  .wrap { max-width: 720px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 14px; padding: 32px; }
  .head { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #111827; padding-bottom: 18px; margin-bottom: 22px; }
  .brand { display: flex; align-items: center; gap: 14px; }
  .logo { width: 54px; height: 54px; border-radius: 12px; object-fit: cover; border: 2px solid #eab308; }
  .logo-fb { width: 54px; height: 54px; border-radius: 12px; background: #111827; color: #eab308; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 20px; }
  .doc-box { text-align: right; border: 2px solid #111827; border-radius: 10px; padding: 10px 16px; }
  .doc-type { font-size: 11px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: #6b7280; }
  .doc-num { font-size: 18px; font-weight: 800; font-family: monospace; margin-top: 2px; }
  .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 10px; padding: 14px 16px; margin-bottom: 22px; font-size: 13px; }
  .meta label { display: block; font-size: 10px; text-transform: uppercase; letter-spacing: 0.6px; color: #6b7280; font-weight: 700; }
  .meta strong { display: block; margin-top: 2px; font-size: 14px; color: #111827; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 13px; }
  th { text-align: left; padding: 10px 12px; background: #111827; color: #fff; font-size: 11px; text-transform: uppercase; letter-spacing: 0.6px; }
  td { padding: 12px; border-bottom: 1px solid #e5e7eb; }
  .num { text-align: right; font-family: monospace; }
  .totals { margin-left: auto; width: 260px; font-size: 13px; }
  .totals .row { display: flex; justify-content: space-between; padding: 5px 0; color: #374151; }
  .totals .grand { border-top: 2px solid #111827; margin-top: 6px; padding-top: 8px; font-size: 17px; font-weight: 800; color: #111827; }
  .stamp { display: inline-block; margin-top: 14px; padding: 6px 14px; border: 2px solid #059669; color: #059669; border-radius: 8px; font-weight: 800; font-size: 12px; letter-spacing: 1px; text-transform: uppercase; }
  .foot { margin-top: 28px; padding-top: 14px; border-top: 1px dashed #d1d5db; font-size: 11px; color: #6b7280; text-align: center; }
  .no-print { text-align: center; margin-top: 18px; }
  .btn { background: #111827; color: #fff; border: 0; padding: 10px 20px; border-radius: 8px; font-weight: 700; cursor: pointer; font-size: 13px; }
  @media print { .no-print { display: none; } .wrap { border: 0; padding: 0; } }
</style>
</head>
<body>
  <div class="wrap">
    <div class="head">
      <div class="brand">
        ${plat.logoUrl ? `<img class="logo" src="${escHtml(plat.logoUrl)}" alt="" />` : `<div class="logo-fb">${escHtml(brand.slice(0, 2).toUpperCase())}</div>`}
        <div>
          <div style="font-size:20px;font-weight:800;">${escHtml(brand)}</div>
          <div style="font-size:12px;color:#6b7280;">Plataforma SaaS de Gestión para Barberías</div>
          ${plat.supportWhatsapp ? `<div style="font-size:11px;color:#6b7280;margin-top:2px;">WhatsApp: +${escHtml(plat.supportWhatsapp.replace(/[^0-9]/g, ''))}</div>` : ''}
        </div>
      </div>
      <div class="doc-box">
        <div class="doc-type">${isFactura ? 'Factura de Servicio' : 'Recibo de Membresía'}</div>
        <div class="doc-num">${escHtml(inv.number)}</div>
      </div>
    </div>

    <div class="meta">
      <div>
        <label>Cliente / Barbería</label>
        <strong>${escHtml(inv.tenantName)}</strong>
      </div>
      <div>
        <label>Fecha de emisión</label>
        <strong>${escHtml(formatYmdPe(inv.issuedDate))}</strong>
      </div>
      <div>
        <label>Período cubierto</label>
        <strong>${escHtml(periodLine)}</strong>
      </div>
      <div>
        <label>Método de pago</label>
        <strong>${escHtml(inv.paymentMethod)}</strong>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Descripción</th>
          <th class="num">Cant.</th>
          <th class="num">Importe</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>
            <strong>${escHtml(inv.concept)}</strong>
            ${inv.notes ? `<div style="font-size:11px;color:#6b7280;margin-top:3px;">${escHtml(inv.notes)}</div>` : ''}
          </td>
          <td class="num">1</td>
          <td class="num">S/ ${inv.amount.toFixed(2)}</td>
        </tr>
      </tbody>
    </table>

    <div class="totals">
      <div class="row"><span>Op. Gravada (Subtotal)</span><span>S/ ${subtotal.toFixed(2)}</span></div>
      <div class="row"><span>IGV (18%)</span><span>S/ ${igv.toFixed(2)}</span></div>
      <div class="row grand"><span>TOTAL PAGADO</span><span>S/ ${inv.amount.toFixed(2)}</span></div>
    </div>

    <div><span class="stamp">✓ Pagado · ${escHtml(inv.paymentMethod)}</span></div>

    <div class="foot">
      Gracias por confiar en ${escHtml(brand)}. Documento emitido electrónicamente desde el panel administrativo.
    </div>
  </div>
  <div class="no-print">
    <button class="btn" onclick="window.print()">Imprimir / Guardar PDF</button>
  </div>
</body>
</html>`);
  win.document.close();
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
    supportWhatsapp: '',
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
  const [parentTenantId, setParentTenantId] = useState('');
  const [invoiceSeries, setInvoiceSeries] = useState('B001');
  const [maxBranches, setMaxBranches] = useState<number>(1);
  const [monthlyFee, setMonthlyFee] = useState<string>('');
  const [subscriptionEndsAt, setSubscriptionEndsAt] = useState<string>('');
  const [rightTab, setRightTab] = useState<'tenants' | 'invoices' | 'nfc'>('tenants');
  const [nfcCards, setNfcCards] = useState<SuperNfcCardRow[]>([]);
  const [barbersByTenant, setBarbersByTenant] = useState<Record<string, Array<{ id: string; name: string }>>>({});
  const [nfcFilterTenantId, setNfcFilterTenantId] = useState<string>('');
  const [nfcForm, setNfcForm] = useState({
    tenantId: '',
    barberId: '',
    label: 'Tarjeta NFC Caja Principal',
    stampsAmount: 1 as 1 | 2,
  });
  const [creatingNfc, setCreatingNfc] = useState(false);
  const [nfcWriteBusyId, setNfcWriteBusyId] = useState('');
  const [copiedNfcId, setCopiedNfcId] = useState('');
  const [subFilter, setSubFilter] = useState<'all' | 'expiring' | 'expired'>('all');
  const [saasInvoices, setSaasInvoices] = useState<SaasInvoiceRow[]>([]);
  const [subDrafts, setSubDrafts] = useState<Record<string, { endsAt: string; fee: string }>>({});
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [invForm, setInvForm] = useState({
    tenantId: '',
    docType: 'RECIBO' as 'RECIBO' | 'FACTURA',
    concept: 'Renovación mensual FadeOS (1 mes)',
    amount: '',
    paymentMethod: 'Yape',
    extendMonths: 1,
    notes: '',
  });
  const [savingInv, setSavingInv] = useState(false);
  const [lastIssuedInv, setLastIssuedInv] = useState<SaasInvoiceRow | null>(null);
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
  const [resetTenant, setResetTenant] = useState<TenantRow | null>(null);
  const [resetCustomPwd, setResetCustomPwd] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
  const [resetResult, setResetResult] = useState<{
    tenantName: string;
    ownerName: string;
    ownerEmail: string;
    tempPassword: string;
  } | null>(null);
  const [resetCopied, setResetCopied] = useState(false);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const [enteringId, setEnteringId] = useState<string | null>(null);

  async function loadAll(keyToUse: string) {
    setLoading(true);
    setError('');
    try {
      const [tRes, pRes, iRes, nRes] = await Promise.all([
        fetch('/api/superadmin/tenants', { headers: { 'x-superadmin-key': keyToUse } }),
        fetch('/api/superadmin/platform', { headers: { 'x-superadmin-key': keyToUse } }),
        fetch('/api/superadmin/invoices', { headers: { 'x-superadmin-key': keyToUse } }),
        fetch('/api/superadmin/nfc', { headers: { 'x-superadmin-key': keyToUse } }),
      ]);
      const tData = await tRes.json();
      if (!tRes.ok) {
        setError(tData.error || 'No autorizado.');
        setUnlocked(false);
        return;
      }
      const loadedTenants: TenantRow[] = tData.tenants || [];
      setTenants(loadedTenants);
      const drafts: Record<string, { endsAt: string; fee: string }> = {};
      for (const row of loadedTenants) {
        drafts[row.id] = {
          endsAt: row.subscription_ends_at || '',
          fee: row.monthly_fee ? String(row.monthly_fee) : '',
        };
      }
      setSubDrafts(drafts);
      if (pRes.ok) {
        const pData = await pRes.json();
        if (pData.platform) setPlatform(pData.platform);
      }
      if (iRes.ok) {
        const iData = await iRes.json();
        setSaasInvoices(iData.invoices || []);
      }
      if (nRes.ok) {
        const nData = await nRes.json();
        setNfcCards(nData.cards || []);
        setBarbersByTenant(nData.barbersByTenant || {});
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
        body: JSON.stringify({
          shopName,
          city,
          plan,
          ownerName,
          email,
          password,
          modules: newModules,
          parentTenantId,
          invoiceSeries,
          maxBranches,
          monthlyFee: Number(monthlyFee || 0),
          subscriptionEndsAt,
        }),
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
      setParentTenantId('');
      setInvoiceSeries('B001');
      setMaxBranches(1);
      setMonthlyFee('');
      setSubscriptionEndsAt('');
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

  function openResetPasswordModal(t: TenantRow) {
    const defaultPwd = String(t.owner_name || '').trim() || String(t.owner_email || '').split('@')[0] || 'fadeos123';
    setResetTenant(t);
    setResetCustomPwd(defaultPwd);
    setResetResult(null);
    setResetCopied(false);
    setError('');
  }

  async function handleConfirmResetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!resetTenant) return;
    setResetBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await fetch('/api/superadmin/reset-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-superadmin-key': adminKey.trim(),
        },
        body: JSON.stringify({
          tenantId: resetTenant.id,
          customPassword: resetCustomPwd.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'No se pudo resetear la contraseña.');
        return;
      }
      setResetResult({
        tenantName: data.tenantName || resetTenant.name,
        ownerName: data.ownerName || resetTenant.owner_name || '',
        ownerEmail: data.ownerEmail || resetTenant.owner_email || '',
        tempPassword: data.tempPassword,
      });
      setNotice(`🔑 Contraseña de "${resetTenant.name}" restablecida. Al ingresar le pedirá crear una nueva clave.`);
    } catch {
      setError('Error de conexión al resetear la contraseña.');
    } finally {
      setResetBusy(false);
    }
  }

  async function handleCopyResetCredentials() {
    if (!resetResult) return;
    const text = `Acceso a ${resetResult.tenantName}\nCorreo: ${resetResult.ownerEmail}\nContraseña temporal: ${resetResult.tempPassword}\n(Al ingresar te pedirá crear tu nueva contraseña personal)`;
    try {
      await navigator.clipboard.writeText(text);
      setResetCopied(true);
      setTimeout(() => setResetCopied(false), 2000);
    } catch {
      setError('No se pudo copiar al portapapeles.');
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

  function getGroupStats(t: TenantRow) {
    const grp = (t.owner_group_id || '').trim();
    const siblings = grp ? tenants.filter((row) => (row.owner_group_id || '').trim() === grp) : [t];
    const usedActive = siblings.filter((row) => row.is_active).length;
    const maxB = Math.max(1, Number(t.max_branches || 1));
    const nextIdx = siblings.length + 1;
    const nextSeries = `B${String(nextIdx).padStart(3, '0')}`;
    return { usedActive, totalInGroup: siblings.length, maxBranches: maxB, nextSeries };
  }

  async function updateBranchQuota(t: TenantRow, nextMax: number) {
    const clamped = Math.min(20, Math.max(1, nextMax));
    setSavingId(t.id);
    setError('');
    setNotice('');
    try {
      const res = await fetch('/api/superadmin/tenants', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-superadmin-key': adminKey.trim(),
        },
        body: JSON.stringify({ id: t.id, max_branches: clamped }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'No se pudo actualizar el cupo de sedes.');
        return;
      }
      setNotice(
        clamped > 1
          ? `✅ Multi-Sede habilitado para "${t.name}": cupo actualizado a ${clamped} sedes.`
          : `✅ "${t.name}" configurado a 1 sola sede (Multi-Sede desactivado).`
      );
      await loadAll(adminKey.trim());
    } catch {
      setError('Error de conexión al actualizar el cupo de sedes.');
    } finally {
      setSavingId(null);
    }
  }

  function startAddingBranchFor(t: TenantRow) {
    const stats = getGroupStats(t);
    setParentTenantId(t.id);
    setInvoiceSeries(stats.nextSeries);
    setCity(t.city || 'Lima, Perú');
    setShopName('');
    setNotice(`Listo para crear la sede #${stats.usedActive + 1} de "${t.name}" con serie ${stats.nextSeries}.`);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  async function saveSubscription(t: TenantRow) {
    const draft = subDrafts[t.id] || { endsAt: t.subscription_ends_at || '', fee: String(t.monthly_fee || '') };
    setSavingId(t.id);
    setError('');
    setNotice('');
    try {
      const res = await fetch('/api/superadmin/tenants', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-superadmin-key': adminKey.trim() },
        body: JSON.stringify({
          id: t.id,
          subscription_ends_at: draft.endsAt,
          monthly_fee: Number(draft.fee || 0),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'No se pudo guardar la membresía.');
        return;
      }
      setNotice(`✅ Membresía de "${t.name}" actualizada (${draft.endsAt ? `vence ${formatYmdPe(draft.endsAt)}` : 'sin vencimiento'}).`);
      await loadAll(adminKey.trim());
    } catch {
      setError('Error de conexión al guardar la membresía.');
    } finally {
      setSavingId(null);
    }
  }

  function openInvoiceModalFor(t?: TenantRow) {
    const target = t || tenants[0];
    setInvForm({
      tenantId: target?.id || '',
      docType: 'RECIBO',
      concept: `Membresía mensual ${platform.siteName || 'FadeOS'} — Plan ${target?.plan || 'PRO'} (1 mes)`,
      amount: target?.monthly_fee ? String(target.monthly_fee) : '',
      paymentMethod: 'Yape',
      extendMonths: 1,
      notes: '',
    });
    setInvoiceModalOpen(true);
  }

  async function handleEmitSaasInvoice(e: React.FormEvent) {
    e.preventDefault();
    setSavingInv(true);
    setError('');
    setNotice('');
    try {
      const res = await fetch('/api/superadmin/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-superadmin-key': adminKey.trim() },
        body: JSON.stringify({
          tenantId: invForm.tenantId,
          docType: invForm.docType,
          concept: invForm.concept,
          amount: Number(invForm.amount || 0),
          paymentMethod: invForm.paymentMethod,
          extendMonths: invForm.extendMonths,
          notes: invForm.notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'No se pudo emitir el comprobante.');
        return;
      }
      setInvoiceModalOpen(false);
      if (data.invoice) setLastIssuedInv(data.invoice);
      setNotice(
        `✅ Comprobante ${data.invoice?.number || ''} emitido${
          invForm.extendMonths > 0 && data.newSubscriptionEndsAt
            ? ` y membresía renovada hasta ${formatYmdPe(data.newSubscriptionEndsAt)}`
            : ''
        }.`
      );
      await loadAll(adminKey.trim());
    } catch {
      setError('Error de conexión al emitir el comprobante.');
    } finally {
      setSavingInv(false);
    }
  }

  async function handleDeleteSaasInvoice(id: string) {
    setError('');
    try {
      const res = await fetch(`/api/superadmin/invoices?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { 'x-superadmin-key': adminKey.trim() },
      });
      if (res.ok) {
        setNotice('🗑️ Comprobante eliminado.');
        await loadAll(adminKey.trim());
      }
    } catch {
      setError('No se pudo eliminar el comprobante.');
    }
  }

  function sendSaasInvoiceWhatsApp(inv: SaasInvoiceRow) {
    const matched = tenants.find((t) => t.id === inv.tenantId);
    const digits = String(matched?.whatsapp_phone || '').replace(/\D/g, '');
    const phone = digits.length === 9 ? `51${digits}` : digits;
    const brand = platform.siteName || 'FadeOS';
    const docLabel = inv.number.startsWith('F') ? 'FACTURA' : 'RECIBO';
    const lines = [
      `*${docLabel} ${inv.number} - ${brand}*`,
      `--------------------`,
      `*Cliente / Local:* ${inv.tenantName}`,
      `*Fecha de emisión:* ${inv.issuedDate}`,
      `*Concepto:* ${inv.concept}`,
      inv.periodFrom && inv.periodTo ? `*Periodo:* ${inv.periodFrom} al ${inv.periodTo}` : '',
      `*Método de pago:* ${inv.paymentMethod}`,
      `*MONTO PAGADO:* S/ ${Number(inv.amount || 0).toFixed(2)}`,
      inv.notes ? `*Nota:* ${inv.notes}` : '',
      `--------------------`,
      `¡Gracias por renovar con ${brand}! Tu membresía está activa.`,
    ].filter(Boolean);
    const text = encodeURIComponent(lines.join('\n'));
    const url = phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  function openNfcForTenant(tenantId: string) {
    setNfcFilterTenantId(tenantId);
    setNfcForm((prev) => ({ ...prev, tenantId, barberId: '' }));
    setRightTab('nfc');
  }

  async function handleCreateNfcCard(e: React.FormEvent) {
    e.preventDefault();
    const targetTenantId = nfcForm.tenantId || nfcFilterTenantId || tenants[0]?.id || '';
    if (!targetTenantId) {
      setError('Selecciona una barbería para emitir la tarjeta NFC.');
      return;
    }
    setCreatingNfc(true);
    setError('');
    setNotice('');
    try {
      const res = await fetch('/api/superadmin/nfc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-superadmin-key': adminKey.trim() },
        body: JSON.stringify({
          tenantId: targetTenantId,
          barberId: nfcForm.barberId,
          label: nfcForm.label.trim() || 'Tarjeta NFC Oficial',
          stampsAmount: nfcForm.stampsAmount,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'No se pudo emitir la tarjeta NFC.');
        return;
      }
      setNotice(`✅ Tarjeta NFC "${data.card?.label || 'Oficial'}" emitida y lista para grabar.`);
      setNfcForm((prev) => ({ ...prev, barberId: '', label: 'Tarjeta NFC Caja Principal' }));
      await loadAll(adminKey.trim());
    } catch {
      setError('Error de conexión al emitir tarjeta NFC.');
    } finally {
      setCreatingNfc(false);
    }
  }

  async function handleUpdateNfcCard(
    id: string,
    patch: { active?: boolean; barberId?: string; regenerate?: boolean; stampsAmount?: 1 | 2 }
  ) {
    setError('');
    setNotice('');
    try {
      const res = await fetch('/api/superadmin/nfc', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-superadmin-key': adminKey.trim() },
        body: JSON.stringify({ id, ...patch }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'No se pudo actualizar la tarjeta NFC.');
        return;
      }
      setNotice(
        patch.regenerate
          ? '🔄 Token NFC rotado: la tarjeta física anterior quedó anulada.'
          : typeof patch.active === 'boolean'
            ? patch.active
              ? '✅ Tarjeta NFC reactivada.'
              : '⏸️ Tarjeta NFC pausada.'
            : '✅ Tarjeta NFC actualizada.'
      );
      await loadAll(adminKey.trim());
    } catch {
      setError('Error de conexión al actualizar tarjeta NFC.');
    }
  }

  async function handleDeleteNfcCard(id: string) {
    if (!window.confirm('¿Eliminar definitivamente esta tarjeta NFC? El chip grabado dejará de funcionar.')) return;
    setError('');
    setNotice('');
    try {
      const res = await fetch(`/api/superadmin/nfc?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { 'x-superadmin-key': adminKey.trim() },
      });
      if (res.ok) {
        setNotice('🗑️ Tarjeta NFC eliminada.');
        await loadAll(adminKey.trim());
      }
    } catch {
      setError('Error al eliminar la tarjeta NFC.');
    }
  }

  function getNfcUrl(card: SuperNfcCardRow): string {
    const base = typeof window !== 'undefined' ? window.location.origin : '';
    return `${base}/b/${card.tenantSlug}/fidelizacion?nfc=${card.nfcToken}`;
  }

  function copyNfcUrl(card: SuperNfcCardRow) {
    const url = getNfcUrl(card);
    navigator.clipboard?.writeText(url);
    setCopiedNfcId(card.id);
    setNotice('📋 URL NFC copiada (pégala en NFC Tools o grábala directo).');
    setTimeout(() => setCopiedNfcId(''), 1800);
  }

  async function handleWritePhysicalNfc(card: SuperNfcCardRow) {
    const urlToWrite = getNfcUrl(card);
    const NDEFReaderCtor = (
      window as unknown as {
        NDEFReader?: new () => {
          write: (msg: { records: Array<{ recordType: string; data: string }> }) => Promise<void>;
        };
      }
    ).NDEFReader;
    if (!NDEFReaderCtor) {
      navigator.clipboard?.writeText(urlToWrite);
      setNotice('Tu navegador no soporta grabación directa. URL copiada: pégala en la app gratuita "NFC Tools".');
      return;
    }
    setNfcWriteBusyId(card.id);
    try {
      const ndef = new NDEFReaderCtor();
      await ndef.write({ records: [{ recordType: 'url', data: urlToWrite }] });
      setNotice(`✅ ¡Listo! Tarjeta "${card.label}" (${card.tenantName}) grabada físicamente por NFC.`);
    } catch {
      setError('No se pudo grabar. Acerca la tarjeta NFC a la espalda del celular (Chrome Android) o usa NFC Tools.');
    } finally {
      setNfcWriteBusyId('');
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

            {lastIssuedInv && (
          <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm">
              <p className="font-semibold text-emerald-300">
                🧾 Comprobante {lastIssuedInv.number} emitido para {lastIssuedInv.tenantName}
              </p>
              <p className="text-xs text-zinc-300">
                {lastIssuedInv.concept} · S/ {lastIssuedInv.amount.toFixed(2)} ({lastIssuedInv.paymentMethod})
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => printSaasInvoice(lastIssuedInv, platform)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#EAB308] hover:bg-[#FACC15] px-3.5 py-2 text-xs font-bold text-zinc-950 cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                Imprimir / Descargar PDF
              </button>
              <button
                type="button"
                onClick={() => setLastIssuedInv(null)}
                className="rounded-lg border border-[#27272A] px-2.5 py-2 text-xs text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* KPI Membership & Revenue Strip */}
        {(() => {
          const activeSub = tenants.filter((t) => {
            const s = getSubInfo(t.subscription_ends_at).status;
            return s === 'active' || s === 'unlimited';
          }).length;
          const expiringSub = tenants.filter((t) => getSubInfo(t.subscription_ends_at).status === 'expiring').length;
          const expiredSub = tenants.filter((t) => getSubInfo(t.subscription_ends_at).status === 'expired').length;
          const totalCollected = saasInvoices.reduce((acc, inv) => acc + Number(inv.amount || 0), 0);
          return (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <button
                type="button"
                onClick={() => { setRightTab('tenants'); setSubFilter('all'); }}
                className="rounded-2xl border border-[#27272A] bg-[#18181B] p-4 text-left hover:border-emerald-500/40 cursor-pointer"
              >
                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Al día</p>
                <p className="mt-1 text-2xl font-bold text-emerald-400">{activeSub}</p>
                <p className="text-[11px] text-zinc-500">Membresías activas</p>
              </button>
              <button
                type="button"
                onClick={() => { setRightTab('tenants'); setSubFilter('expiring'); }}
                className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 text-left hover:border-amber-500/60 cursor-pointer"
              >
                <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">Por vencer (≤ 5d)</p>
                <p className="mt-1 text-2xl font-bold text-amber-400">{expiringSub}</p>
                <p className="text-[11px] text-zinc-400">Clic para ver a quién cobrar</p>
              </button>
              <button
                type="button"
                onClick={() => { setRightTab('tenants'); setSubFilter('expired'); }}
                className="rounded-2xl border border-red-500/30 bg-red-500/5 p-4 text-left hover:border-red-500/60 cursor-pointer"
              >
                <p className="text-[11px] font-semibold uppercase tracking-wider text-red-300">Vencidas (Bloqueadas)</p>
                <p className="mt-1 text-2xl font-bold text-red-400">{expiredSub}</p>
                <p className="text-[11px] text-zinc-400">Ven aviso de pago al entrar</p>
              </button>
              <button
                type="button"
                onClick={() => setRightTab('invoices')}
                className="rounded-2xl border border-yellow-500/30 bg-yellow-500/5 p-4 text-left hover:border-yellow-500/60 cursor-pointer"
              >
                <p className="text-[11px] font-semibold uppercase tracking-wider text-yellow-300">Facturas / Recibos SaaS</p>
                <p className="mt-1 text-2xl font-bold text-yellow-400">S/ {totalCollected.toFixed(2)}</p>
                <p className="text-[11px] text-zinc-400">{saasInvoices.length} comprobante(s) emitidos</p>
              </button>
            </div>
          );
        })()}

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

                <div>
                  <label className="mb-1 block text-xs text-yellow-400 font-medium">
                    Tu WhatsApp de cobranza / soporte (sale en el aviso de membresía vencida)
                  </label>
                  <input
                    value={platform.supportWhatsapp || ''}
                    onChange={(e) => setPlatform({ ...platform, supportWhatsapp: e.target.value })}
                    placeholder="Ej. 51987654321"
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
              <label className="mb-1 block text-xs text-yellow-400 font-semibold">¿Nueva empresa o sede adicional?</label>
              <select
                value={parentTenantId}
                onChange={(e) => {
                  const val = e.target.value;
                  setParentTenantId(val);
                  if (val) {
                    const parent = tenants.find((x) => x.id === val);
                    if (parent) {
                      const stats = getGroupStats(parent);
                      setInvoiceSeries(stats.nextSeries);
                      setCity(parent.city || 'Lima, Perú');
                    } else {
                      setInvoiceSeries('B002');
                    }
                  } else {
                    setInvoiceSeries('B001');
                  }
                }}
                className="w-full rounded-xl border border-[#27272A] bg-[#121215] px-3 py-2 text-xs text-white"
              >
                <option value="">Nueva empresa independiente (crea admin nuevo)</option>
                {tenants.map((t) => {
                  const st = getGroupStats(t);
                  const hasSlot = st.usedActive < st.maxBranches;
                  return (
                    <option key={t.id} value={t.id} disabled={!hasSlot}>
                      + Sede de {t.name} ({st.usedActive}/{st.maxBranches} sedes{hasSlot ? '' : ' · Límite lleno'})
                    </option>
                  );
                })}
              </select>
            </div>

            {parentTenantId && (
              <div className="rounded-xl border border-yellow-500/40 bg-yellow-500/10 px-3 py-2 text-[11px] text-yellow-200 flex items-center justify-between gap-2">
                <span>
                  Vinculando nueva sede a <strong>{tenants.find((x) => x.id === parentTenantId)?.name}</strong> (usará el mismo login del dueño).
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setParentTenantId('');
                    setInvoiceSeries('B001');
                  }}
                  className="shrink-0 rounded bg-zinc-900 px-2 py-0.5 text-[10px] text-zinc-300 hover:text-white cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs text-zinc-400">Nombre de la barbería / sede</label>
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

            <div className={`grid gap-3 ${!parentTenantId ? 'grid-cols-2' : 'grid-cols-1'}`}>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Serie de boletas</label>
                <input
                  value={invoiceSeries}
                  maxLength={6}
                  onChange={(e) => setInvoiceSeries(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                  placeholder="B001"
                  className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 font-mono text-xs font-bold uppercase text-yellow-300 focus:border-yellow-500 focus:outline-none"
                />
              </div>
              {!parentTenantId && (
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">Cupo de sedes</label>
                  <select
                    value={maxBranches}
                    onChange={(e) => setMaxBranches(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-xs text-white focus:border-yellow-500 focus:outline-none"
                  >
                    <option value={1}>1 sede</option>
                    <option value={2}>2 sedes</option>
                    <option value={3}>3 sedes</option>
                    <option value={4}>4 sedes</option>
                    <option value={5}>5 sedes</option>
                  </select>
                </div>
              )}
            </div>

            {!parentTenantId && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">Mensualidad (S/)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={monthlyFee}
                    onChange={(e) => setMonthlyFee(e.target.value)}
                    placeholder="Ej. 150"
                    className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-xs text-white focus:border-yellow-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">Vence membresía</label>
                  <input
                    type="date"
                    value={subscriptionEndsAt}
                    onChange={(e) => setSubscriptionEndsAt(e.target.value)}
                    className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-xs text-white focus:border-yellow-500 focus:outline-none"
                  />
                </div>
              </div>
            )}

            {!parentTenantId && (
              <>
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
              </>
            )}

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
              {creating ? 'Guardando...' : parentTenantId ? 'Agregar Sede Vinculada' : 'Crear Barbería y Usuario Admin'}
            </button>
          </form>

          {/* Registered Tenants & SaaS Invoices */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#27272A] pb-3">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setRightTab('tenants')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                    rightTab === 'tenants'
                      ? 'bg-[#EAB308] text-zinc-950'
                      : 'border border-[#27272A] bg-[#18181B] text-zinc-300 hover:text-white'
                  }`}
                >
                  <Building2 className="h-3.5 w-3.5" />
                  Barberías y Membresías ({tenants.length})
                </button>
                <button
                  type="button"
                  onClick={() => setRightTab('invoices')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                    rightTab === 'invoices'
                      ? 'bg-[#EAB308] text-zinc-950'
                      : 'border border-[#27272A] bg-[#18181B] text-zinc-300 hover:text-white'
                  }`}
                >
                  <Receipt className="h-3.5 w-3.5" />
                  Facturas y Recibos ({saasInvoices.length})
                </button>
                <button
                  type="button"
                  onClick={() => setRightTab('nfc')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                    rightTab === 'nfc'
                      ? 'bg-[#EAB308] text-zinc-950'
                      : 'border border-[#27272A] bg-[#18181B] text-zinc-300 hover:text-white'
                  }`}
                >
                  <Wifi className="h-3.5 w-3.5" />
                  Tarjetas NFC ({nfcCards.length})
                </button>
              </div>
              <button
                type="button"
                onClick={() => openInvoiceModalFor()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 px-3 py-1.5 text-xs font-semibold text-emerald-300 cursor-pointer"
              >
                <Receipt className="h-3.5 w-3.5" />
                + Emitir Factura / Recibo
              </button>
            </div>

            {rightTab === 'tenants' && (
              <div className="flex items-center gap-2 flex-wrap">
                {(['all', 'expiring', 'expired'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setSubFilter(f)}
                    className={`rounded-full px-3 py-1 text-xs font-medium cursor-pointer border ${
                      subFilter === f
                        ? 'border-yellow-500 bg-yellow-500/15 text-yellow-300'
                        : 'border-[#27272A] bg-[#18181B] text-zinc-400 hover:text-white'
                    }`}
                  >
                    {f === 'all' ? 'Todas' : f === 'expiring' ? 'Por vencer (≤ 5d)' : 'Vencidas'}
                  </button>
                ))}
              </div>
            )}

            {rightTab === 'invoices' ? (
              <div className="rounded-2xl border border-[#27272A] bg-[#18181B] overflow-hidden">
                {saasInvoices.length === 0 ? (
                  <div className="py-12 text-center text-sm text-zinc-500">
                    Aún no has emitido facturas o recibos a tus clientes. Pulsa &quot;+ Emitir Factura / Recibo&quot; para crear el primero.
                  </div>
                ) : (
                  <div className="divide-y divide-[#27272A]">
                    {saasInvoices.map((inv) => (
                      <div key={inv.id} className="p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-[#121215]/50">
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="rounded bg-yellow-500/15 px-2 py-0.5 font-mono text-xs font-bold text-yellow-300">
                              {inv.number}
                            </span>
                            <span className="text-sm font-bold text-white">{inv.tenantName}</span>
                            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                              {inv.paymentMethod}
                            </span>
                          </div>
                          <p className="text-xs text-zinc-400">{inv.concept}</p>
                          <p className="text-[11px] text-zinc-500">
                            Emitido: {formatYmdPe(inv.issuedDate)}
                            {inv.periodTo && inv.periodTo !== inv.periodFrom
                              ? ` · Vigencia: ${formatYmdPe(inv.periodFrom)} → ${formatYmdPe(inv.periodTo)}`
                              : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-bold text-emerald-400">
                            S/ {inv.amount.toFixed(2)}
                          </span>
                          <button
                            type="button"
                            onClick={() => sendSaasInvoiceWhatsApp(inv)}
                            title="Enviar comprobante por WhatsApp"
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 cursor-pointer"
                          >
                            <MessageSquare className="h-3.5 w-3.5" /> WhatsApp
                          </button>
                          <button
                            type="button"
                            onClick={() => printSaasInvoice(inv, platform)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#EAB308] hover:bg-[#FACC15] px-2.5 py-1.5 text-xs font-semibold text-zinc-950 cursor-pointer"
                          >
                            <Printer className="h-3.5 w-3.5" /> PDF
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSaasInvoice(inv.id)}
                            className="rounded-lg border border-red-500/30 bg-red-500/10 p-1.5 text-red-400 hover:bg-red-500/20 cursor-pointer"
                            title="Eliminar comprobante"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : rightTab === 'nfc' ? (
              <div className="space-y-4">
                <div className="rounded-2xl border border-emerald-500/35 bg-[#18181B] p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="flex items-center gap-2 text-base font-bold text-white">
                        <Wifi className="h-5 w-5 text-emerald-400" />
                        Control Central de Tarjetas Físicas NFC
                      </h3>
                      <p className="mt-1 text-xs text-zinc-400">
                        Solo tú (SuperAdmin) puedes emitir, grabar, pausar o revocar tarjetas NFC físicas. Cada tarjeta queda asignada exclusivamente a <strong>Caja / Recepción</strong> para evitar abuso de sellos.
                      </p>
                    </div>
                  </div>

                  <form
                    onSubmit={handleCreateNfcCard}
                    className="grid grid-cols-1 gap-2.5 rounded-xl border border-[#27272A] bg-[#121215] p-4 sm:grid-cols-12"
                  >
                    <select
                      value={nfcForm.tenantId || nfcFilterTenantId || tenants[0]?.id || ''}
                      onChange={(e) => {
                        const tid = e.target.value;
                        setNfcForm((prev) => ({ ...prev, tenantId: tid, barberId: '' }));
                      }}
                      className="rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 text-xs font-semibold text-white sm:col-span-4"
                    >
                      {tenants.map((t) => (
                        <option key={t.id} value={t.id}>
                          💈 {t.name} ({t.invoice_series || 'B001'})
                        </option>
                      ))}
                    </select>

                    <input
                      type="text"
                      value={nfcForm.label}
                      onChange={(e) => setNfcForm((prev) => ({ ...prev, label: e.target.value }))}
                      placeholder="Nombre (Ej. Tarjeta NFC Caja / Recepción)"
                      className="rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 text-xs font-medium text-white outline-none focus:border-emerald-500 sm:col-span-5"
                    />

                    <select
                      value={nfcForm.stampsAmount}
                      onChange={(e) => setNfcForm((prev) => ({ ...prev, stampsAmount: Number(e.target.value) === 2 ? 2 : 1 }))}
                      className="rounded-lg border border-[#27272A] bg-[#18181B] px-2.5 py-2 text-xs font-semibold text-white sm:col-span-1"
                    >
                      <option value={1}>+1</option>
                      <option value={2}>+2</option>
                    </select>

                    <button
                      type="submit"
                      disabled={creatingNfc || tenants.length === 0}
                      className="inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 px-3 py-2 text-xs font-bold text-zinc-950 cursor-pointer sm:col-span-2"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {creatingNfc ? 'Creando...' : 'Emitir NFC'}
                    </button>
                  </form>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-zinc-400">Filtrar por barbería:</span>
                      <select
                        value={nfcFilterTenantId}
                        onChange={(e) => setNfcFilterTenantId(e.target.value)}
                        className="rounded-lg border border-[#27272A] bg-[#121215] px-3 py-1.5 text-xs font-medium text-zinc-200"
                      >
                        <option value="">Todas las barberías ({nfcCards.length})</option>
                        {tenants.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name} ({nfcCards.filter((c) => c.tenantId === t.id).length})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {nfcCards.filter((c) => !nfcFilterTenantId || c.tenantId === nfcFilterTenantId).length === 0 ? (
                      <div className="rounded-xl border border-dashed border-[#27272A] py-10 text-center text-xs text-zinc-500">
                        No hay tarjetas NFC emitidas para este filtro. Usa el formulario superior para emitir y grabar la primera.
                      </div>
                    ) : (
                      nfcCards
                        .filter((c) => !nfcFilterTenantId || c.tenantId === nfcFilterTenantId)
                        .map((card) => {
                          const nfcUrl = getNfcUrl(card);
                          const tenantBarbers = barbersByTenant[card.tenantId] || [];
                          return (
                            <div key={card.id} className="rounded-xl border border-[#27272A] bg-[#121215] p-4 space-y-2.5">
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="rounded-md bg-yellow-500/15 px-2 py-0.5 text-[11px] font-bold text-yellow-300">
                                      {card.tenantName}
                                    </span>
                                    <span className="text-sm font-bold text-white">{card.label}</span>
                                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                                      +{card.stampsAmount} sello{card.stampsAmount > 1 ? 's' : ''}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateNfcCard(card.id, { active: !card.active })}
                                      title="Clic para activar o pausar esta tarjeta"
                                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold cursor-pointer ${
                                        card.active
                                          ? 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
                                          : 'bg-red-500/20 text-red-300 hover:bg-red-500/30'
                                      }`}
                                    >
                                      {card.active ? 'Activa' : 'Pausada'}
                                    </button>
                                  </div>
                                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-zinc-400">
                                    <span className="rounded-md border border-[#27272A] bg-[#18181B] px-2.5 py-0.5 text-[11px] font-semibold text-yellow-300">
                                      🏛️ Solo Caja / Recepción
                                    </span>
                                    <span className="text-emerald-400/90">
                                      ⚡ Toque directo · {card.usesCount} uso{card.usesCount === 1 ? '' : 's'}
                                    </span>
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleWritePhysicalNfc(card)}
                                    disabled={nfcWriteBusyId === card.id}
                                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-2.5 py-1.5 text-[11px] font-bold text-white cursor-pointer"
                                  >
                                    <Smartphone className="h-3.5 w-3.5" />
                                    {nfcWriteBusyId === card.id ? 'Acerca tarjeta...' : 'Grabar NFC'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => copyNfcUrl(card)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-[#27272A] bg-[#18181B] hover:bg-zinc-800 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-200 cursor-pointer"
                                  >
                                    {copiedNfcId === card.id ? (
                                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                                    ) : (
                                      <Copy className="h-3.5 w-3.5" />
                                    )}
                                    Copiar URL
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleUpdateNfcCard(card.id, { regenerate: true })}
                                    title="Revocar y regenerar token NFC"
                                    className="rounded-lg border border-[#27272A] bg-[#18181B] hover:bg-zinc-800 p-1.5 text-zinc-300 cursor-pointer"
                                  >
                                    <RefreshCw className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteNfcCard(card.id)}
                                    title="Eliminar tarjeta NFC"
                                    className="rounded-lg border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 p-1.5 text-red-400 cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>

                              <p className="truncate rounded-lg border border-[#27272A] bg-[#0B0B0D] px-2.5 py-1.5 font-mono text-[10px] text-zinc-400">
                                {nfcUrl}
                              </p>
                            </div>
                          );
                        })
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <>
            {tenants
              .filter((t) => {
                if (subFilter === 'all') return true;
                return getSubInfo(t.subscription_ends_at).status === subFilter;
              })
              .map((t) => {
              const subInfo = getSubInfo(t.subscription_ends_at);
              const subDraft = subDrafts[t.id] || {
                endsAt: t.subscription_ends_at || '',
                fee: t.monthly_fee ? String(t.monthly_fee) : '',
              };
              const branchStats = getGroupStats(t);
              return (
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
                        <span className="rounded-md border border-yellow-500/35 bg-[#121215] px-2 py-0.5 font-mono text-[11px] font-bold text-yellow-300">
                          Serie {t.invoice_series || 'B001'}
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                            branchStats.maxBranches > 1
                              ? 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                              : 'bg-zinc-800 text-zinc-400'
                          }`}
                        >
                          {branchStats.maxBranches > 1
                            ? `Multi-Sede ${branchStats.usedActive}/${branchStats.maxBranches}`
                            : '1 sede'}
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
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            subInfo.status === 'expired'
                              ? 'bg-red-500/20 text-red-300 border border-red-500/40'
                              : subInfo.status === 'expiring'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                              : subInfo.status === 'active'
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                              : 'bg-zinc-800 text-zinc-400'
                          }`}
                        >
                          {subInfo.status === 'expired'
                            ? `Vencida (hace ${Math.abs(subInfo.daysLeft || 0)}d)`
                            : subInfo.status === 'expiring'
                            ? subInfo.daysLeft === 0
                              ? 'Vence hoy'
                              : `Por vencer (${subInfo.daysLeft}d)`
                            : subInfo.status === 'active'
                            ? `Vence ${formatYmdPe(t.subscription_ends_at)}`
                            : 'Sin vencimiento'}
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
                      onClick={() => openNfcForTenant(t.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
                    >
                      <Wifi className="h-3.5 w-3.5" />
                      NFC ({nfcCards.filter((c) => c.tenantId === t.id).length})
                    </button>
                    <button
                      type="button"
                      onClick={() => openResetPasswordModal(t)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 py-1.5 text-xs font-medium text-sky-300 hover:bg-sky-500/20 cursor-pointer"
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      Resetear clave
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

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#27272A] bg-[#121215] px-3.5 py-2.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <CalendarClock className="h-4 w-4 text-yellow-400 shrink-0" />
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                      Membresía:
                    </span>
                    <input
                      type="date"
                      value={subDraft.endsAt}
                      onChange={(e) =>
                        setSubDrafts((prev) => ({
                          ...prev,
                          [t.id]: { ...subDraft, endsAt: e.target.value },
                        }))
                      }
                      className="rounded-lg border border-[#27272A] bg-[#18181B] px-2 py-1 text-xs text-white focus:border-yellow-500 focus:outline-none"
                      title="Fecha de vencimiento"
                    />
                    <div className="inline-flex items-center rounded-lg border border-[#27272A] bg-[#18181B] px-2 py-1">
                      <span className="text-[11px] text-zinc-500 mr-1">S/</span>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        value={subDraft.fee}
                        onChange={(e) =>
                          setSubDrafts((prev) => ({
                            ...prev,
                            [t.id]: { ...subDraft, fee: e.target.value },
                          }))
                        }
                        placeholder="0"
                        className="w-16 bg-transparent text-xs font-mono text-yellow-300 focus:outline-none"
                        title="Mensualidad en soles"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={savingId === t.id}
                      onClick={() => saveSubscription(t)}
                      className="rounded-lg border border-[#27272A] bg-[#18181B] hover:border-yellow-500/50 px-2.5 py-1 text-xs font-semibold text-zinc-200 cursor-pointer"
                    >
                      Guardar
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => openInvoiceModalFor(t)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 hover:bg-emerald-500/25 px-3 py-1.5 text-xs font-semibold text-emerald-300 cursor-pointer"
                  >
                    <Receipt className="h-3.5 w-3.5" />
                    Cobrar y Emitir Recibo
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#27272A] bg-[#121215] px-3.5 py-2.5">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                      Control Multi-Sede:
                    </span>
                    <div className="inline-flex items-center rounded-lg border border-[#27272A] bg-[#18181B]">
                      <button
                        type="button"
                        disabled={savingId === t.id || branchStats.maxBranches <= 1}
                        onClick={() => updateBranchQuota(t, branchStats.maxBranches - 1)}
                        className="px-2.5 py-1 text-xs font-bold text-zinc-300 hover:text-white disabled:opacity-35 cursor-pointer"
                        title="Reducir cupo de sedes"
                      >
                        −
                      </button>
                      <span className="border-x border-[#27272A] px-3 py-1 text-xs font-bold text-yellow-300">
                        {branchStats.usedActive} / {branchStats.maxBranches}{' '}
                        {branchStats.maxBranches === 1 ? 'sede' : 'sedes'}
                      </span>
                      <button
                        type="button"
                        disabled={savingId === t.id || branchStats.maxBranches >= 20}
                        onClick={() => updateBranchQuota(t, branchStats.maxBranches + 1)}
                        className="px-2.5 py-1 text-xs font-bold text-emerald-400 hover:text-emerald-300 disabled:opacity-35 cursor-pointer"
                        title="Habilitar +1 sede adicional"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  {branchStats.usedActive < branchStats.maxBranches ? (
                    <button
                      type="button"
                      onClick={() => startAddingBranchFor(t)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#EAB308] hover:bg-[#FACC15] px-3 py-1.5 text-xs font-semibold text-zinc-950 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Agregar Sede #{branchStats.usedActive + 1} ({branchStats.nextSeries})
                    </button>
                  ) : (
                    <span className="text-[11px] text-zinc-400">
                      Pulsa <strong className="text-emerald-400">+</strong> para habilitar otra sede
                    </span>
                  )}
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
              );
            })}

            {tenants.length === 0 && (
              <div className="rounded-2xl border border-[#27272A] bg-[#18181B] py-12 text-center text-sm text-zinc-500">
                No hay barberías registradas aún.
              </div>
            )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Modal: Reset Client Password */}
      {resetTenant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-sky-500/40 bg-[#18181B] p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
                  <KeyRound className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Resetear contraseña</h3>
                  <p className="text-xs text-zinc-400">
                    {resetTenant.name} · Admin: {resetTenant.owner_name || 'Sin nombre'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setResetTenant(null);
                  setResetResult(null);
                }}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {!resetResult ? (
              <form onSubmit={handleConfirmResetPassword} className="space-y-4">
                <div className="rounded-xl border border-[#27272A] bg-[#121215] p-3 text-xs text-zinc-300 space-y-1">
                  <p>
                    <span className="text-zinc-500">Correo de acceso:</span>{' '}
                    <span className="font-medium text-white">{resetTenant.owner_email || 'Sin correo'}</span>
                  </p>
                  <p className="text-zinc-400">
                    Por defecto se usa el <strong className="text-sky-300">nombre de usuario</strong> como contraseña temporal. Cuando el cliente ingrese, el sistema le pedirá obligatoriamente crear una nueva contraseña que recuerde.
                  </p>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Contraseña temporal (por defecto: nombre de usuario)
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    value={resetCustomPwd}
                    onChange={(e) => setResetCustomPwd(e.target.value)}
                    placeholder="Nombre de usuario"
                    className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-white focus:border-sky-500/60 focus:outline-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setResetTenant(null)}
                    className="rounded-lg border border-[#27272A] bg-[#121215] px-4 py-2 text-xs text-zinc-300 hover:text-white cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={resetBusy}
                    className="rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-60 px-4 py-2 text-xs font-bold text-zinc-950 cursor-pointer"
                  >
                    {resetBusy ? 'Reseteando...' : 'Confirmar y resetear clave'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-4">
                <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-xs space-y-1.5">
                  <p className="font-semibold text-emerald-300">
                    Contraseña restablecida correctamente
                  </p>
                  <p className="text-zinc-200">
                    <span className="text-zinc-400">Correo:</span> {resetResult.ownerEmail}
                  </p>
                  <p className="text-zinc-200">
                    <span className="text-zinc-400">Clave temporal:</span>{' '}
                    <span className="rounded bg-black/40 px-1.5 py-0.5 font-mono font-bold text-yellow-300">
                      {resetResult.tempPassword}
                    </span>
                  </p>
                  <p className="text-[11px] text-emerald-200/80 pt-1">
                    Al iniciar sesión, el cliente deberá cambiarla por una contraseña propia que recuerde antes de entrar al panel.
                  </p>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={handleCopyResetCredentials}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-yellow-500/40 bg-yellow-500/10 hover:bg-yellow-500/20 px-3.5 py-2 text-xs font-semibold text-yellow-300 cursor-pointer"
                  >
                    {resetCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {resetCopied ? 'Copiado' : 'Copiar datos'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setResetTenant(null);
                      setResetResult(null);
                    }}
                    className="rounded-lg bg-[#EAB308] hover:bg-[#FACC15] px-4 py-2 text-xs font-bold text-zinc-950 cursor-pointer"
                  >
                    Listo
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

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
      {/* Modal: Emitir Factura / Recibo SaaS */}
      {invoiceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleEmitSaasInvoice}
            className="w-full max-w-lg rounded-2xl border border-yellow-500/40 bg-[#18181B] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#27272A] pb-3">
              <div className="flex items-center gap-2">
                <Receipt className="h-5 w-5 text-yellow-400" />
                <h3 className="text-base font-bold text-white">Emitir Factura / Recibo SaaS</h3>
              </div>
              <button
                type="button"
                onClick={() => setInvoiceModalOpen(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">Cliente / Barbería</label>
              <select
                required
                value={invForm.tenantId}
                onChange={(e) => {
                  const chosen = tenants.find((x) => x.id === e.target.value);
                  setInvForm((prev) => ({
                    ...prev,
                    tenantId: e.target.value,
                    amount: chosen?.monthly_fee ? String(chosen.monthly_fee) : prev.amount,
                  }));
                }}
                className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-white focus:border-yellow-500 focus:outline-none"
              >
                <option value="">Selecciona una barbería...</option>
                {tenants.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.city})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Tipo de documento</label>
                <select
                  value={invForm.docType}
                  onChange={(e) => setInvForm({ ...invForm, docType: e.target.value as 'RECIBO' | 'FACTURA' })}
                  className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-white focus:border-yellow-500 focus:outline-none"
                >
                  <option value="RECIBO">Recibo (R001)</option>
                  <option value="FACTURA">Factura (F001)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Monto pagado (S/)</label>
                <input
                  required
                  type="number"
                  min={0.01}
                  step="0.01"
                  value={invForm.amount}
                  onChange={(e) => setInvForm({ ...invForm, amount: e.target.value })}
                  placeholder="Ej. 150.00"
                  className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm font-mono font-bold text-yellow-300 focus:border-yellow-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Método de pago</label>
                <select
                  value={invForm.paymentMethod}
                  onChange={(e) => setInvForm({ ...invForm, paymentMethod: e.target.value })}
                  className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-white focus:border-yellow-500 focus:outline-none"
                >
                  <option value="Yape">Yape</option>
                  <option value="Plin">Plin</option>
                  <option value="BCP">BCP</option>
                  <option value="Transferencia">Transferencia</option>
                  <option value="Efectivo">Efectivo</option>
                  <option value="Tarjeta">Tarjeta</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-yellow-400 font-medium">Renovar membresía</label>
                <select
                  value={invForm.extendMonths}
                  onChange={(e) => setInvForm({ ...invForm, extendMonths: Number(e.target.value) })}
                  className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-white focus:border-yellow-500 focus:outline-none"
                >
                  <option value={1}>+1 mes (Desbloquea al instante)</option>
                  <option value={3}>+3 meses (Trimestral)</option>
                  <option value={6}>+6 meses (Semestral)</option>
                  <option value={12}>+12 meses (Anual)</option>
                  <option value={0}>Solo emitir recibo (no cambiar fecha)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">Concepto</label>
              <input
                required
                value={invForm.concept}
                onChange={(e) => setInvForm({ ...invForm, concept: e.target.value })}
                className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-white focus:border-yellow-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">Nota / N° operación (opcional)</label>
              <input
                value={invForm.notes}
                onChange={(e) => setInvForm({ ...invForm, notes: e.target.value })}
                placeholder="Ej. Op. Yape #483920"
                className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-white focus:border-yellow-500 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setInvoiceModalOpen(false)}
                className="rounded-lg border border-[#27272A] bg-[#121215] px-4 py-2 text-xs text-zinc-300 hover:text-white cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingInv}
                className="rounded-lg bg-[#EAB308] hover:bg-[#FACC15] disabled:opacity-60 px-5 py-2 text-xs font-bold text-zinc-950 cursor-pointer"
              >
                {savingInv ? 'Emitiendo...' : 'Emitir Comprobante'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
