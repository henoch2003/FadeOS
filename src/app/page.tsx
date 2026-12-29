'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { DEFAULT_MODULES, type TenantModules } from '@/lib/modules';
import ThemeDesigner from '@/components/ThemeDesigner';
import { PANEL_PALETTES, getBusinessCopy, type PanelPaletteId, type BusinessType } from '@/lib/theme';
import LoyaltyModule from '@/components/LoyaltyModule';
import BarberModal from '@/components/BarberModal';
import BarberQueueView from '@/components/BarberQueueView';
import ReviewsModule from '@/components/ReviewsModule';
import InstallAppButton from '@/components/InstallAppButton';
import ExcelBulkImportModal, { downloadExcelTemplate, type ImportMode } from '@/components/ExcelBulkImportModal';
import { SOCIAL_ICON_GALLERY, renderSocialBrandIcon } from '@/lib/socialIcons';
import {
  LayoutDashboard,
  CalendarDays,
  Calendar,
  Scissors,
  Palette,
  ShoppingBag,
  Share2,
  Users,
  Receipt,
  UserCheck,
  Bot,
  Megaphone,
  Plus,
  Search,
  Star,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  Download,
  Copy,
  Check,
  Send,
  Sparkles,
  LogOut,
  Menu,
  X,
  Edit3,
  Trash2,
  ShoppingCart,
  ExternalLink,
  Instagram,
  Facebook,
  Youtube,
  MapPin,
  MessageCircle,
  Globe,
  Building2,
  CreditCard,
  Filter,
  ChevronLeft,
  ChevronRight,
  Sliders,
  Code2,
  Award,
  DollarSign,
  BarChart3,
  Package,
  RefreshCw,
  FileSpreadsheet,
  Volume2,
  VolumeX,
  KeyRound,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

type NavSection =
  | 'dashboard'
  | 'reservas'
  | 'calendario'
  | 'catalogo'
  | 'tienda'
  | 'redes'
  | 'diseno'
  | 'fidelizacion'
  | 'resenas'
  | 'equipo'
  | 'facturacion'
  | 'clientes'
  | 'agente-ia'
  | 'marketing';

type BookingStatus = 'Confirmada' | 'Pendiente' | 'Completada' | 'Cancelada' | 'En cola (Pagado)' | 'En silla' | 'No llegó';
type InvoiceStatus = 'Pagada' | 'Pendiente' | 'Vencida' | 'Anulada';
type PaymentMethod = 'Yape' | 'Plin' | 'BCP' | 'Efectivo' | 'Tarjeta' | 'Transferencia' | 'Stripe';
type AgentTone = 'Profesional' | 'Amigable' | 'Casual';

interface BarbershopTenant {
  id: string;
  name: string;
  slug: string;
  city: string;
  plan: string;
  logoUrl?: string;
  bannerUrl?: string;
  tagline?: string;
  whatsappPhone?: string;
  invoiceSeries?: string;
  ownerGroupId?: string;
  maxBranches?: number;
}

interface CutService {
  id: string;
  name: string;
  category: string;
  price: number;
  durationMin: number;
  description: string;
  active: boolean;
  popular?: boolean;
  accent: string;
  imageUrl?: string;
}

interface Barber {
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
}

interface Client {
  id: string;
  name: string;
  email: string;
  phone: string;
  visits: number;
  lastVisit: string;
  totalSpent: number;
  rating: number;
}

interface Booking {
  id: string;
  clientId: string;
  clientName: string;
  clientPhone?: string;
  barberId: string;
  barberName: string;
  serviceId: string;
  serviceName: string;
  price: number;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  status: BookingStatus;
  source?: string;
}

interface Invoice {
  id: string;
  number: string;
  clientName: string;
  date: string;
  amount: number;
  status: InvoiceStatus;
  paymentMethod: PaymentMethod;
  concept: string;
}

interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  description: string;
  active: boolean;
  tag?: string;
  imageUrl?: string;
}

interface CartItem {
  productId: string;
  qty: number;
}

interface SocialLink {
  id: string;
  platform: string;
  label: string;
  handle: string;
  url: string;
  active: boolean;
  clicks: number;
}

interface AgentConfig {
  businessName: string;
  description: string;
  address: string;
  openTime: string;
  closeTime: string;
  lunchEnabled?: boolean;
  lunchStart?: string;
  lunchEnd?: string;
  tone: AgentTone;
  welcomeMessage: string;
  capabilities: {
    answerPrices: boolean;
    bookAppointments: boolean;
    sendReminders: boolean;
    handoffHuman: boolean;
  };
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  time: string;
}

interface MarketingCampaign {
  id: string;
  title: string;
  channel: 'WhatsApp' | 'Instagram' | 'Email';
  code: string;
  discountLabel: string;
  sent: number;
  converted: number;
  active: boolean;
}

// ============================================================================
// REALISTIC SPANISH SEED DATA
// ============================================================================

const TENANTS: BarbershopTenant[] = [
  { id: 't1', name: 'Royal Cut Barber Studio', slug: 'royal-cut', city: 'Miraflores, Lima', plan: 'PRO' },
  { id: 't2', name: 'Urban Fade Club', slug: 'urban-fade', city: 'Surco, Lima', plan: 'PRO' },
  { id: 't3', name: "Gentleman's House", slug: 'gentlemans-house', city: 'San Isidro, Lima', plan: 'ENTERPRISE' },
];

const INITIAL_SERVICES: CutService[] = [
  {
    id: 'srv-1',
    name: 'Corte Clásico',
    category: 'Cortes',
    price: 45,
    durationMin: 30,
    description: 'Tijera y máquina con acabado tradicional, lavado y peinado con pomada.',
    active: true,
    accent: 'from-amber-500/20 to-yellow-600/5',
  },
  {
    id: 'srv-2',
    name: 'Corte Degradado (Skin Fade)',
    category: 'Cortes',
    price: 55,
    durationMin: 40,
    description: 'Degradado limpio a navaja o shaver, perfilado de contornos y styling.',
    active: true,
    popular: true,
    accent: 'from-yellow-500/25 to-orange-500/5',
  },
  {
    id: 'srv-3',
    name: 'Barba + Afeitado Ritual',
    category: 'Barba',
    price: 40,
    durationMin: 30,
    description: 'Perfilado de barba con toalla caliente, espuma artesanal y aceite hidratante.',
    active: true,
    accent: 'from-emerald-500/20 to-teal-500/5',
  },
  {
    id: 'srv-4',
    name: 'Combo Completo VIP',
    category: 'Combos',
    price: 85,
    durationMin: 60,
    description: 'Corte degradado o clásico + perfilado de barba + mascarilla negra + bebida.',
    active: true,
    popular: true,
    accent: 'from-amber-400/25 to-yellow-500/10',
  },
  {
    id: 'srv-5',
    name: 'Diseño & Freestyle',
    category: 'Diseño',
    price: 65,
    durationMin: 45,
    description: 'Líneas geométricas o diseño personalizado a navaja con acabado de precisión.',
    active: true,
    accent: 'from-purple-500/20 to-fuchsia-500/5',
  },
  {
    id: 'srv-6',
    name: 'Cejas & Perfilado Express',
    category: 'Diseño',
    price: 20,
    durationMin: 15,
    description: 'Limpieza y definición natural de cejas a navaja.',
    active: false,
    accent: 'from-sky-500/20 to-blue-500/5',
  },
];

const INITIAL_BARBERS: Barber[] = [
  {
    id: 'b-1',
    name: 'Mateo Mendoza',
    initials: 'MM',
    specialty: 'Especialista en degradados',
    rating: 4.9,
    reviews: 148,
    bookingsToday: 7,
    revenueToday: 445,
    commissionPct: 45,
    status: 'Disponible',
    checkIn: '09:00',
    shift: '09:00 - 19:00',
    attendance: 'Presente',
    commissionPaid: false,
    avatarBg: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  },
  {
    id: 'b-2',
    name: 'Diego Paredes',
    initials: 'DP',
    specialty: 'Maestro en barba y afeitado clásico',
    rating: 4.8,
    reviews: 112,
    bookingsToday: 6,
    revenueToday: 380,
    commissionPct: 45,
    status: 'Ocupado',
    checkIn: '09:05',
    shift: '09:00 - 19:00',
    attendance: 'Presente',
    commissionPaid: false,
    avatarBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  },
  {
    id: 'b-3',
    name: 'Sebastián Quispe',
    initials: 'SQ',
    specialty: 'Freestyle, tijera y cortes urbanos',
    rating: 4.9,
    reviews: 96,
    bookingsToday: 5,
    revenueToday: 325,
    commissionPct: 40,
    status: 'Disponible',
    checkIn: '10:00',
    shift: '10:00 - 20:00',
    attendance: 'Presente',
    commissionPaid: true,
    avatarBg: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
  },
  {
    id: 'b-4',
    name: 'Lucas Herrera',
    initials: 'LH',
    specialty: 'Estilo ejecutivo y colorimetría',
    rating: 4.7,
    reviews: 74,
    bookingsToday: 4,
    revenueToday: 260,
    commissionPct: 40,
    status: 'Ocupado',
    checkIn: '10:15',
    shift: '10:00 - 20:00',
    attendance: 'Tarde',
    commissionPaid: false,
    avatarBg: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
  },
];

const INITIAL_CLIENTS: Client[] = [
  { id: 'c-1', name: 'Carlos Mendoza', email: 'carlos.mendoza@gmail.com', phone: '+51 987 654 321', visits: 14, lastVisit: '2026-12-24', totalSpent: 980, rating: 5.0 },
  { id: 'c-2', name: 'Andrés Salazar', email: 'andres.salazar@outlook.com', phone: '+51 992 411 805', visits: 9, lastVisit: '2026-12-24', totalSpent: 645, rating: 4.9 },
  { id: 'c-3', name: 'Rodrigo Chávez', email: 'rodrigo.ch@gmail.com', phone: '+51 945 203 771', visits: 6, lastVisit: '2026-12-23', totalSpent: 410, rating: 4.8 },
  { id: 'c-4', name: 'Fernando Torres', email: 'ftorres.pe@gmail.com', phone: '+51 961 884 120', visits: 11, lastVisit: '2026-12-22', totalSpent: 820, rating: 5.0 },
  { id: 'c-5', name: 'Renato Vargas', email: 'renato.vargas@hotmail.com', phone: '+51 973 550 219', visits: 4, lastVisit: '2026-12-21', totalSpent: 275, rating: 4.7 },
  { id: 'c-6', name: 'Gabriel Morales', email: 'gmorales@empresa.pe', phone: '+51 998 312 640', visits: 8, lastVisit: '2026-12-20', totalSpent: 590, rating: 4.9 },
];

const INITIAL_BOOKINGS: Booking[] = [
  { id: 'bk-1', clientId: 'c-1', clientName: 'Carlos Mendoza', barberId: 'b-1', barberName: 'Mateo Mendoza', serviceId: 'srv-4', serviceName: 'Combo Completo VIP', price: 85, date: '2026-12-24', time: '10:00', status: 'Completada' },
  { id: 'bk-2', clientId: 'c-2', clientName: 'Andrés Salazar', barberId: 'b-2', barberName: 'Diego Paredes', serviceId: 'srv-2', serviceName: 'Corte Degradado (Skin Fade)', price: 55, date: '2026-12-24', time: '11:30', status: 'Confirmada' },
  { id: 'bk-3', clientId: 'c-3', clientName: 'Rodrigo Chávez', barberId: 'b-3', barberName: 'Sebastián Quispe', serviceId: 'srv-3', serviceName: 'Barba + Afeitado Ritual', price: 40, date: '2026-12-24', time: '13:00', status: 'Pendiente' },
  { id: 'bk-4', clientId: 'c-4', clientName: 'Fernando Torres', barberId: 'b-1', barberName: 'Mateo Mendoza', serviceId: 'srv-2', serviceName: 'Corte Degradado (Skin Fade)', price: 55, date: '2026-12-24', time: '15:30', status: 'Confirmada' },
  { id: 'bk-5', clientId: 'c-5', clientName: 'Renato Vargas', barberId: 'b-4', barberName: 'Lucas Herrera', serviceId: 'srv-1', serviceName: 'Corte Clásico', price: 45, date: '2026-12-25', time: '11:00', status: 'Confirmada' },
  { id: 'bk-6', clientId: 'c-6', clientName: 'Gabriel Morales', barberId: 'b-2', barberName: 'Diego Paredes', serviceId: 'srv-4', serviceName: 'Combo Completo VIP', price: 85, date: '2026-12-26', time: '16:00', status: 'Pendiente' },
  { id: 'bk-7', clientId: 'c-1', clientName: 'Carlos Mendoza', barberId: 'b-3', barberName: 'Sebastián Quispe', serviceId: 'srv-5', serviceName: 'Diseño & Freestyle', price: 65, date: '2026-12-28', time: '17:30', status: 'Confirmada' },
];

const INITIAL_INVOICES: Invoice[] = [
  { id: 'inv-1', number: 'FAC-0001', clientName: 'Carlos Mendoza', date: '2026-12-24', amount: 85, status: 'Pagada', paymentMethod: 'Tarjeta', concept: 'Combo Completo VIP' },
  { id: 'inv-2', number: 'FAC-0002', clientName: 'Andrés Salazar', date: '2026-12-24', amount: 110, status: 'Pagada', paymentMethod: 'Stripe', concept: 'Corte Degradado + Pomada Mate' },
  { id: 'inv-3', number: 'FAC-0003', clientName: 'Rodrigo Chávez', date: '2026-12-24', amount: 40, status: 'Pendiente', paymentMethod: 'Transferencia', concept: 'Barba + Afeitado Ritual' },
  { id: 'inv-4', number: 'FAC-0004', clientName: 'Fernando Torres', date: '2026-12-22', amount: 135, status: 'Pagada', paymentMethod: 'Efectivo', concept: 'Combo VIP + Aceite de Barba' },
  { id: 'inv-5', number: 'FAC-0005', clientName: 'Renato Vargas', date: '2026-12-18', amount: 65, status: 'Vencida', paymentMethod: 'Transferencia', concept: 'Diseño & Freestyle' },
  { id: 'inv-6', number: 'FAC-0006', clientName: 'Gabriel Morales', date: '2026-12-20', amount: 85, status: 'Pagada', paymentMethod: 'Tarjeta', concept: 'Combo Completo VIP' },
];

const INITIAL_PRODUCTS: Product[] = [
  { id: 'p-1', name: 'Pomada Mate Fijación Fuerte', category: 'Cabello', price: 55, stock: 18, description: 'Acabado natural sin brillo, base agua de fácil lavado (100g).', active: true, tag: 'Más vendido' },
  { id: 'p-2', name: 'Aceite Orgánico para Barba', category: 'Barba', price: 48, stock: 14, description: 'Argán, jojoba y aroma a madera de cedro. Suaviza e hidrata (30ml).', active: true, tag: 'Nuevo' },
  { id: 'p-3', name: 'Polvo Texturizador Volumen', category: 'Cabello', price: 45, stock: 22, description: 'Volumen instantáneo con efecto seco para fades y crop tops.', active: true },
  { id: 'p-4', name: 'Bálsamo After Shave Mentolado', category: 'Afeitado', price: 42, stock: 11, description: 'Calma la irritación post-navaja con sensación refrescante.', active: true },
  { id: 'p-5', name: 'Cepillo Cerdas de Jabalí', category: 'Accesorios', price: 65, stock: 8, description: 'Mango ergonómico de madera de nogal para moldear barba y fade.', active: true, tag: 'Premium' },
  { id: 'p-6', name: 'Cera Moldeadora Efecto Húmedo', category: 'Cabello', price: 50, stock: 15, description: 'Brillo elegante y control flexible durante todo el día.', active: true },
];

const INITIAL_SOCIALS: SocialLink[] = [
  { id: 'soc-1', platform: 'Instagram', label: 'Instagram Oficial', handle: '@royalcut.barber', url: 'https://instagram.com/royalcut.barber', active: true, clicks: 412 },
  { id: 'soc-2', platform: 'TikTok', label: 'TikTok Cortes & Fades', handle: '@royalcut.pe', url: 'https://tiktok.com/@royalcut.pe', active: true, clicks: 689 },
  { id: 'soc-3', platform: 'WhatsApp', label: 'Reservas por WhatsApp', handle: '+51 987 654 321', url: 'https://wa.me/51987654321', active: true, clicks: 534 },
  { id: 'soc-4', platform: 'Facebook', label: 'Facebook Fan Page', handle: '/RoyalCutBarberStudio', url: 'https://facebook.com/RoyalCutBarberStudio', active: true, clicks: 168 },
  { id: 'soc-5', platform: 'Google Maps', label: 'Cómo llegar al local', handle: 'Av. Larco 740, Miraflores', url: 'https://maps.google.com/?q=Av+Larco+740+Miraflores', active: true, clicks: 295 },
  { id: 'soc-6', platform: 'YouTube', label: 'Canal de Tutoriales', handle: '@RoyalCutTV', url: 'https://youtube.com/@RoyalCutTV', active: false, clicks: 84 },
];

const INITIAL_AGENT: AgentConfig = {
  businessName: 'Royal Cut Barber Studio',
  description: 'Barbería moderna especializada en degradados, perfilado de barba con toalla caliente y productos premium.',
  address: 'Av. José Larco 740, Miraflores, Lima',
  openTime: '09:00',
  closeTime: '20:00',
  lunchEnabled: true,
  lunchStart: '13:00',
  lunchEnd: '14:00',
  tone: 'Amigable',
  welcomeMessage: '¡Hola! Bienvenido a {{nombre_negocio}} 💈 ¿Te gustaría ver nuestros cortes y precios o agendar un turno hoy?',
  capabilities: {
    answerPrices: true,
    bookAppointments: true,
    sendReminders: true,
    handoffHuman: true,
  },
};

const INITIAL_CAMPAIGNS: MarketingCampaign[] = [
  { id: 'mk-1', title: 'Promo Fin de Año -15% Combo VIP', channel: 'WhatsApp', code: 'ROYAL15', discountLabel: '15% OFF', sent: 320, converted: 68, active: true },
  { id: 'mk-2', title: 'Reactivación Clientes Inactivos (30d)', channel: 'WhatsApp', code: 'VUELVE10', discountLabel: 'S/ 10 OFF', sent: 145, converted: 34, active: true },
  { id: 'mk-3', title: 'Lanzamiento Pomada Mate en Tienda', channel: 'Instagram', code: 'SHOP20', discountLabel: '20% OFF', sent: 510, converted: 49, active: false },
];

const REVENUE_SERIES = [
  { month: 'Jul', ingresos: 14200, tienda: 2100 },
  { month: 'Ago', ingresos: 15850, tienda: 2450 },
  { month: 'Sep', ingresos: 16400, tienda: 2800 },
  { month: 'Oct', ingresos: 18100, tienda: 3150 },
  { month: 'Nov', ingresos: 19650, tienda: 3600 },
  { month: 'Dic', ingresos: 23480, tienda: 4420 },
];

const WEEKLY_BOOKINGS = [
  { day: 'Lun', reservas: 18 },
  { day: 'Mar', reservas: 22 },
  { day: 'Mié', reservas: 25 },
  { day: 'Jue', reservas: 29 },
  { day: 'Vie', reservas: 38 },
  { day: 'Sáb', reservas: 46 },
  { day: 'Dom', reservas: 24 },
];

const AI_STATS_SERIES = [
  { day: 'Lun', chats: 42, turnos: 14 },
  { day: 'Mar', chats: 51, turnos: 19 },
  { day: 'Mié', chats: 48, turnos: 17 },
  { day: 'Jue', chats: 64, turnos: 24 },
  { day: 'Vie', chats: 82, turnos: 33 },
  { day: 'Sáb', chats: 95, turnos: 39 },
  { day: 'Dom', chats: 53, turnos: 18 },
];

// ============================================================================
// UTILITY: PURE CLIENT-SIDE REAL PDF INVOICE GENERATOR (NO EXTERNAL LIB NEEDED)
// ============================================================================

function escapePrintHtml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function openInvoiceWhatsApp(
  inv: Invoice,
  businessName: string,
  city: string,
  slug: string,
  phoneRaw?: string
) {
  const digits = String(phoneRaw || '').replace(/\D/g, '');
  const phone = digits.length === 9 ? `51${digits}` : digits;
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const boletaPdfUrl = slug && inv.id ? `${origin}/b/${slug}/boleta/${encodeURIComponent(inv.id)}` : '';
  const lines = [
    `*COMPROBANTE DE PAGO - ${businessName}*`,
    city ? `Direccion: ${city}` : '',
    `--------------------`,
    `*Comprobante:* ${inv.number}`,
    `*Fecha:* ${inv.date}`,
    `*Cliente:* ${inv.clientName}`,
    `*Detalle:* ${inv.concept || 'Servicio de barberia'}`,
    `*Pago:* ${inv.paymentMethod} (${inv.status})`,
    `*TOTAL:* ${formatPEN(inv.amount)}`,
    `--------------------`,
    boletaPdfUrl ? `*Ver / Descargar PDF:* ${boletaPdfUrl}` : '',
    `Gracias por tu preferencia.`,
  ].filter(Boolean);
  const text = encodeURIComponent(lines.join('\n'));
  const url = phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}

function downloadInvoicePdf(
  invoice: Invoice,
  businessName: string,
  address: string,
  logoUrl?: string,
  slug?: string,
  clientPhone?: string
) {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const profileUrl = slug ? `${origin}/b/${slug}/fidelizacion` : origin;
  const qrSrc = profileUrl
    ? `https://api.qrserver.com/v1/create-qr-code/?size=140x140&margin=4&color=000000&bgcolor=FFFFFF&data=${encodeURIComponent(profileUrl)}`
    : '';
  const initials = (businessName || 'FO')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  const subtotal = invoice.amount / 1.18;
  const igv = invoice.amount - subtotal;

  const rawParts = String(invoice.concept || 'Servicios de Barbería')
    .split(/\s*\+\s*/)
    .map((s) => s.trim())
    .filter(Boolean);

  const itemRowsHtml = rawParts
    .map((part) => {
      const isStore = /^tienda:/i.test(part);
      const isSrv = /^servicio:/i.test(part);
      const cleanLabel = part.replace(/^(servicio|tienda):\s*/i, '');
      const prefix = isStore ? '[TIENDA]' : isSrv ? '[SERVICIO]' : '[ITEM]';
      return `
        <tr>
          <td class="item-col"><strong>${prefix}</strong> ${escapePrintHtml(cleanLabel)}</td>
          <td class="amt-col">${rawParts.length === 1 ? `S/ ${invoice.amount.toFixed(2)}` : 'Incl.'}</td>
        </tr>
      `;
    })
    .join('');

  const logoBlock = logoUrl
    ? `<img src="${escapePrintHtml(logoUrl)}" alt="Logo" class="logo-bw" />`
    : `<div class="logo-mono">${escapePrintHtml(initials || 'FO')}</div>`;

  const win = window.open('', '_blank', 'width=420,height=760');
  if (!win) return;
  win.document.write(`<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>Ticket ${escapePrintHtml(invoice.number)} - ${escapePrintHtml(businessName)}</title>
  <style>
    @page { margin: 0; size: 80mm auto; }
    * { box-sizing: border-box; }
    body { margin: 0; padding: 14px 10px; background: #F4F4F5; color: #000000; font-family: ui-monospace, 'Cascadia Mono', 'Courier New', monospace; display: flex; flex-direction: column; align-items: center; }
    .toolbar { width: 100%; max-width: 310px; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px; margin-bottom: 10px; font-family: system-ui, sans-serif; }
    .btn { border: 1px solid #27272A; border-radius: 8px; padding: 6px 10px; font-weight: 700; font-size: 11px; cursor: pointer; background: #FFFFFF; color: #000000; }
    .btn-primary { background: #000000; color: #FFFFFF; }
    .btn-wa { background: #16A34A; color: #FFFFFF; border-color: #15803D; }
    .wa-bar { width: 100%; max-width: 310px; display: flex; gap: 6px; margin-bottom: 10px; font-family: system-ui, sans-serif; }
    .wa-input { flex: 1; border: 1px solid #D4D4D8; border-radius: 8px; padding: 6px 8px; font-size: 11px; background: #FFFFFF; color: #000000; }
    .copy-banner { display: none; text-align: center; font-size: 11px; font-weight: 900; border: 1.5px solid #000000; padding: 3px 6px; margin-bottom: 6px; letter-spacing: 0.6px; }
    .ticket.is-copy .copy-banner { display: block; }
    .ticket { width: 76mm; background: #FFFFFF; color: #000000; padding: 10px 8px 14px; border: 1px dashed #A1A1AA; }
    .ticket.w58 { width: 54mm; font-size: 10px; }
    .center { text-align: center; }
    .logo-bw { width: 54px; height: 54px; object-fit: cover; border-radius: 10px; border: 1.5px solid #000000; filter: grayscale(100%) contrast(1.45); display: block; margin: 0 auto 6px; }
    .logo-mono { width: 48px; height: 48px; border-radius: 10px; border: 2px solid #000000; display: flex; align-items: center; justify-content: center; margin: 0 auto 6px; font-size: 18px; font-weight: 900; }
    .shop { font-size: 15px; font-weight: 900; margin: 0; text-transform: uppercase; letter-spacing: 0.4px; }
    .addr { font-size: 10px; margin: 2px 0 0; }
    .sep { border-top: 1px dashed #000000; margin: 8px 0; }
    .sep-solid { border-top: 1.5px solid #000000; margin: 8px 0; }
    .kv { display: flex; justify-content: space-between; font-size: 11px; line-height: 1.45; }
    .kv strong { font-weight: 900; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; }
    th { text-align: left; font-size: 10px; border-bottom: 1px solid #000000; padding: 4px 0; text-transform: uppercase; }
    th.amt-col, td.amt-col { text-align: right; white-space: nowrap; padding-left: 6px; }
    td { padding: 5px 0; vertical-align: top; line-height: 1.35; }
    .total-row { display: flex; justify-content: space-between; font-size: 15px; font-weight: 900; margin-top: 4px; }
    .qr { width: 92px; height: 92px; display: block; margin: 8px auto 4px; }
    .foot { font-size: 10px; text-align: center; line-height: 1.4; margin-top: 4px; }
    @media print {
      body { background: #FFFFFF; padding: 0; }
      .toolbar, .wa-bar { display: none !important; }
      .ticket { border: 0; padding: 4mm 3mm; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <div style="display:flex;gap:4px;">
      <button class="btn" onclick="document.getElementById('tk').classList.remove('w58')">80mm</button>
      <button class="btn" onclick="document.getElementById('tk').classList.add('w58')">58mm</button>
    </div>
    <div style="display:flex;gap:4px;">
      <button class="btn btn-primary" onclick="document.getElementById('tk').classList.remove('is-copy'); window.print()">Imprimir</button>
      <button class="btn" onclick="document.getElementById('tk').classList.add('is-copy'); window.print()">Sacar Copia</button>
      <button class="btn" onclick="window.close()">Cerrar</button>
    </div>
  </div>

  <div class="wa-bar">
    <input id="waPhone" class="wa-input" type="tel" value="${escapePrintHtml(clientPhone || '')}" placeholder="WhatsApp cliente (ej. 987654321)" />
    <button class="btn btn-wa" onclick="sendVoucherWa()">Enviar WhatsApp</button>
  </div>

  <div id="tk" class="ticket">
    <div class="copy-banner">*** COPIA DE COMPROBANTE ***</div>
    <div class="center">
      ${logoBlock}
      <p class="shop">${escapePrintHtml(businessName)}</p>
      <p class="addr">${escapePrintHtml(address || 'Perú')}</p>
    </div>

    <div class="sep"></div>
    <div class="center" style="font-size:12px;font-weight:900;">COMPROBANTE DE PAGO</div>
    <div class="center" style="font-size:12px;font-weight:900;">${escapePrintHtml(invoice.number)}</div>
    <div class="sep"></div>

    <div class="kv"><span>Fecha:</span><strong>${escapePrintHtml(invoice.date)}</strong></div>
    <div class="kv"><span>Cliente:</span><strong>${escapePrintHtml(invoice.clientName)}</strong></div>
    <div class="kv"><span>Pago:</span><strong>${escapePrintHtml(invoice.paymentMethod)}</strong></div>
    <div class="kv"><span>Estado:</span><strong>${escapePrintHtml(invoice.status.toUpperCase())}</strong></div>

    <div class="sep"></div>

    <table>
      <thead>
        <tr>
          <th>Detalle</th>
          <th class="amt-col">Importe</th>
        </tr>
      </thead>
      <tbody>
        ${itemRowsHtml}
      </tbody>
    </table>

    <div class="sep"></div>
    <div class="kv"><span>Subtotal:</span><span>S/ ${subtotal.toFixed(2)}</span></div>
    <div class="kv"><span>IGV (18%):</span><span>S/ ${igv.toFixed(2)}</span></div>
    <div class="sep-solid"></div>
    <div class="total-row"><span>TOTAL</span><span>S/ ${invoice.amount.toFixed(2)}</span></div>
    <div class="sep"></div>

    ${qrSrc ? `<img class="qr" src="${qrSrc}" alt="QR" />` : ''}
    <div class="foot">
      <strong>¡Gracias por tu preferencia!</strong><br/>
      Escanea el QR para ver tus sellos VIP<br/>
      FadeOS · Sistema de Barbería
    </div>
  </div>
  <script>setTimeout(() => window.print(), 450);</script>
  <script>
    function sendVoucherWa() {
      var raw = (document.getElementById('waPhone') ? document.getElementById('waPhone').value : '').replace(/\D/g, '');
      var phone = raw.length === 9 ? '51' + raw : raw;
      var boletaLink = ${JSON.stringify(slug && invoice.id ? `${origin}/b/${slug}/boleta/${encodeURIComponent(invoice.id)}` : '')};
      var msg = [
        '*COMPROBANTE DE PAGO - ' + ${JSON.stringify(businessName)} + '*',
        ${JSON.stringify(address || '')} ? 'Direccion: ' + ${JSON.stringify(address || '')} : '',
        '--------------------',
        '*Comprobante:* ' + ${JSON.stringify(invoice.number)},
        '*Fecha:* ' + ${JSON.stringify(invoice.date)},
        '*Cliente:* ' + ${JSON.stringify(invoice.clientName)},
        '*Detalle:* ' + ${JSON.stringify(invoice.concept || 'Servicio de barberia')},
        '*Pago:* ' + ${JSON.stringify(invoice.paymentMethod)} + ' (' + ${JSON.stringify(invoice.status)} + ')',
        '*TOTAL:* S/ ' + ${JSON.stringify(invoice.amount.toFixed(2))},
        '--------------------',
        boletaLink ? '*Ver / Descargar PDF:* ' + boletaLink : '',
        'Gracias por tu preferencia.'
      ].filter(Boolean).join('\n');
      var url = phone
        ? 'https://wa.me/' + phone + '?text=' + encodeURIComponent(msg)
        : 'https://wa.me/?text=' + encodeURIComponent(msg);
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  </script>
</body>
</html>`);
  win.document.close();
}

// ============================================================================
// HELPER COMPONENTS
// ============================================================================

function formatPEN(val: number): string {
  return `S/ ${val.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function StatusBadge({ status }: { status: BookingStatus | InvoiceStatus }) {
  const styles: Record<string, string> = {
    Confirmada: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    Pagada: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    Pendiente: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    Completada: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
    Vencida: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
    Anulada: 'bg-zinc-500/15 text-zinc-400 border-zinc-500/30 line-through',
    Cancelada: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
    'En cola (Pagado)': 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    'En silla': 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    'No llegó': 'bg-zinc-700/40 text-zinc-400 border-zinc-600/40',
  };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${styles[status] || 'bg-zinc-800 text-zinc-300 border-zinc-700'}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label || 'Alternar'}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border transition-colors ${
        checked ? 'bg-yellow-500 border-yellow-400' : 'bg-zinc-800 border-zinc-700'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-zinc-950 shadow transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

function KpiCard({
  title,
  value,
  delta,
  positive = true,
  icon: Icon,
  subtitle,
}: {
  title: string;
  value: string;
  delta?: string;
  positive?: boolean;
  icon: React.ElementType;
  subtitle?: string;
}) {
  return (
    <div className="rounded-xl border border-[#27272A] bg-[#18181B] p-5 transition-colors hover:border-yellow-500/30">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">{title}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-zinc-100">{value}</p>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-yellow-500/20 bg-yellow-500/10 text-yellow-400">
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2 text-xs">
        {delta && (
          <span
            className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-semibold ${
              positive ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
            }`}
          >
            <TrendingUp className="h-3 w-3" />
            {delta}
          </span>
        )}
        {subtitle && <span className="text-zinc-500">{subtitle}</span>}
      </div>
    </div>
  );
}

// ============================================================================
// MAIN APPLICATION
// ============================================================================


async function apiCall(url: string, method: string, body?: Record<string, unknown>) {
  try {
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export default function App() {
  // Auth state
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [registerName, setRegisterName] = useState('');
  const [registerShop, setRegisterShop] = useState('');
  const [currentUser, setCurrentUser] = useState<{ name: string; email: string; role: string; barberId?: string }>({ name: 'Administrador', email: '', role: 'Dueño', barberId: '' });
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [mustChangePassword, setMustChangePassword] = useState(false);
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwdError, setPwdError] = useState('');
  const [pwdBusy, setPwdBusy] = useState(false);
  const [barberModalOpen, setBarberModalOpen] = useState(false);
  const [editingBarber, setEditingBarber] = useState<Barber | null>(null);
  const [walkInPaid, setWalkInPaid] = useState(false);
  const [walkInMethod, setWalkInMethod] = useState<PaymentMethod>('Yape');
  const [platformBrand, setPlatformBrand] = useState<{ siteName: string; logoUrl: string }>({
    siteName: 'FadeOS',
    logoUrl: '',
  });

  // Multi-barbershop tenant state
  const [tenants, setTenants] = useState<BarbershopTenant[]>(TENANTS);
  const [activeTenantId, setActiveTenantId] = useState<string>(TENANTS[0].id);
  const [panelPalette, setPanelPalette] = useState<PanelPaletteId>('oro-grafito');
  const [businessType, setBusinessType] = useState<BusinessType>('barberia');
  const bizCopy = getBusinessCopy(businessType);
  const [subscription, setSubscription] = useState<{
    endsAt: string;
    monthlyFee: number;
    daysLeft: number | null;
    status: 'unlimited' | 'active' | 'expiring' | 'expired';
    supportWhatsapp: string;
  } | null>(null);
  const activeTenant = useMemo(
    () => tenants.find((t) => t.id === activeTenantId) || tenants[0],
    [tenants, activeTenantId]
  );

  // Keep PWA manifest, app icon and document title synced with active tenant's own logo & name
  useEffect(() => {
    if (!isAuthenticated || !activeTenant?.slug || typeof document === 'undefined') return;
    const slug = encodeURIComponent(activeTenant.slug);
    const ver = encodeURIComponent(String(activeTenant.logoUrl || '').slice(-16) + '-' + (activeTenant.name || ''));
    document.title = activeTenant.name || 'FadeOS';
    const manifestHref = `/api/manifest?admin=1&slug=${slug}&v=${ver}`;
    let manifestLink = document.querySelector('link[rel="manifest"]') as HTMLLinkElement | null;
    if (!manifestLink) {
      manifestLink = document.createElement('link');
      manifestLink.rel = 'manifest';
      document.head.appendChild(manifestLink);
    }
    if (manifestLink.getAttribute('href') !== manifestHref) {
      manifestLink.setAttribute('href', manifestHref);
    }
    const appleHref = `/api/og-image/${slug}?kind=logo&size=180&v=${ver}`;
    let appleLink = document.querySelector('link[rel="apple-touch-icon"]') as HTMLLinkElement | null;
    if (!appleLink) {
      appleLink = document.createElement('link');
      appleLink.rel = 'apple-touch-icon';
      document.head.appendChild(appleLink);
    }
    if (appleLink.getAttribute('href') !== appleHref) {
      appleLink.setAttribute('href', appleHref);
    }
  }, [isAuthenticated, activeTenant?.slug, activeTenant?.name, activeTenant?.logoUrl]);

  // Navigation & UI state
  const [section, setSection] = useState<NavSection>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type?: 'ok' | 'info' } | null>(null);

  // Domain Data State (with localStorage persistence for AI config)
  const [services, setServices] = useState<CutService[]>(INITIAL_SERVICES);
  const [barbers, setBarbers] = useState<Barber[]>(INITIAL_BARBERS);
  const [clients, setClients] = useState<Client[]>(INITIAL_CLIENTS);
  const [bookings, setBookings] = useState<Booking[]>(INITIAL_BOOKINGS);
  const [invoices, setInvoices] = useState<Invoice[]>(INITIAL_INVOICES);
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [cart, setCart] = useState<CartItem[]>([{ productId: 'p-1', qty: 1 }]);
  const [cartOpen, setCartOpen] = useState(false);
  const [socials, setSocials] = useState<SocialLink[]>(INITIAL_SOCIALS);
  const [campaigns, setCampaigns] = useState<MarketingCampaign[]>(INITIAL_CAMPAIGNS);

  const [agentConfig, setAgentConfig] = useState<AgentConfig>(() => {
    try {
      const saved = localStorage.getItem('barberflow_agent_config_v1');
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_AGENT;
  });

  // Section-specific UI states
  const [bookingFilter, setBookingFilter] = useState<'Todas' | BookingStatus>('Todas');
  const [voiceAlertEnabled, setVoiceAlertEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    try {
      const saved = window.localStorage.getItem('fadeos_voice_alert');
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });
  const voiceAlertEnabledRef = useRef<boolean>(voiceAlertEnabled);
  useEffect(() => {
    voiceAlertEnabledRef.current = voiceAlertEnabled;
    try {
      window.localStorage.setItem('fadeos_voice_alert', voiceAlertEnabled ? '1' : '0');
    } catch {}
  }, [voiceAlertEnabled]);
  const knownBookingIdsRef = useRef<Set<string>>(new Set());
  const bookingsSeededRef = useRef<boolean>(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [newBooking, setNewBooking] = useState(() => ({
    clientId: '',
    clientMode: 'existing' as 'existing' | 'new',
    quickClientName: '',
    quickClientPhone: '',
    barberId: '',
    serviceId: '',
    date: new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' }),
    time: '16:00',
    status: 'Pendiente' as 'Pendiente' | 'Confirmada',
  }));

  // Calendar state (December 2026)
  const [calYear, setCalYear] = useState(2026);
  const [calMonth, setCalMonth] = useState(11); // 0-indexed (11 = Dic)
  const [selectedDay, setSelectedDay] = useState('2026-12-24');

  // Catalog modal state
  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [excelImportMode, setExcelImportMode] = useState<ImportMode | null>(null);
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [tenantModules, setTenantModules] = useState<TenantModules>(DEFAULT_MODULES);
  const [uploadingImg, setUploadingImg] = useState(false);

  const uploadImageFile = async (file: File, onUrl: (url: string) => void) => {
    setUploadingImg(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (res.ok && data.url) {
        onUrl(data.url);
        showToast('Imagen subida correctamente');
      } else {
        showToast(data.error || 'No se pudo subir la imagen', 'info');
      }
    } catch {
      showToast('Error de red al subir imagen', 'info');
    } finally {
      setUploadingImg(false);
    }
  };

  const [serviceForm, setServiceForm] = useState<{
    name: string;
    category: CutService['category'];
    price: string;
    durationMin: string;
    description: string;
    imageUrl: string;
  }>({ name: '', category: 'Cortes', price: '50', durationMin: '35', description: '', imageUrl: '' });

  // Store state
  const [storeTab, setStoreTab] = useState<'tienda' | 'admin'>('tienda');
  const [storeCategory, setStoreCategory] = useState<'Todos' | Product['category']>('Todos');
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [productForm, setProductForm] = useState<{
    name: string;
    category: string;
    price: string;
    stock: string;
    description: string;
    tag: string;
    imageUrl: string;
  }>({ name: '', category: 'Cabello', price: '45', stock: '15', description: '', tag: 'Nuevo', imageUrl: '' });

  // Social links state
  const [copiedBioLink, setCopiedBioLink] = useState(false);
  const [newSocialModal, setNewSocialModal] = useState(false);
  const [socialForm, setSocialForm] = useState<{
    platform: SocialLink['platform'];
    label: string;
    handle: string;
    url: string;
  }>({ platform: 'Web', label: 'Reserva Directa', handle: 'barberflow.pe/royal-cut', url: 'https://barberflow.pe/royal-cut' });

  // Team tab
  const [teamTab, setTeamTab] = useState<'equipo' | 'asistencia' | 'comisiones'>('equipo');

  // Billing state
  const [billingTab, setBillingTab] = useState<'facturas' | 'reportes'>('facturas');
  const [invoiceFilter, setInvoiceFilter] = useState<'Todas' | InvoiceStatus>('Todas');
  const [invoiceIsTest, setInvoiceIsTest] = useState(false);
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [invoiceForm, setInvoiceForm] = useState<{
    clientName: string;
    concept: string;
    amount: string;
    paymentMethod: PaymentMethod;
    status: InvoiceStatus;
  }>({
    clientName: '',
    concept: '',
    amount: '0',
    paymentMethod: 'Yape',
    status: 'Pagada',
  });
  const [invoiceSearch, setInvoiceSearch] = useState('');
  const [invoiceSearchTab, setInvoiceSearchTab] = useState<'todos' | 'servicios' | 'productos'>('todos');
  const [invoiceItems, setInvoiceItems] = useState<Array<{ key: string; kind: 'servicio' | 'producto'; name: string; price: number; qty: number }>>([]);

  const syncInvoiceFromItems = (items: Array<{ key: string; kind: 'servicio' | 'producto'; name: string; price: number; qty: number }>) => {
    setInvoiceItems(items);
    const total = items.reduce((sum, it) => sum + it.price * it.qty, 0);
    const srvParts = items.filter((i) => i.kind === 'servicio').map((i) => (i.qty > 1 ? `${i.name} x${i.qty}` : i.name));
    const prodParts = items.filter((i) => i.kind === 'producto').map((i) => (i.qty > 1 ? `${i.name} x${i.qty}` : i.name));
    const sections: string[] = [];
    if (srvParts.length) sections.push(`Servicio: ${srvParts.join(', ')}`);
    if (prodParts.length) sections.push(`Tienda: ${prodParts.join(', ')}`);
    setInvoiceForm((prev) => ({
      ...prev,
      concept: sections.join(' + '),
      amount: String(total),
    }));
  };

  const addInvoiceItem = (kind: 'servicio' | 'producto', id: string, name: string, price: number) => {
    const key = `${kind}:${id}`;
    const existing = invoiceItems.find((i) => i.key === key);
    const next = existing
      ? invoiceItems.map((i) => (i.key === key ? { ...i, qty: i.qty + 1 } : i))
      : [...invoiceItems, { key, kind, name, price, qty: 1 }];
    syncInvoiceFromItems(next);
  };

  const updateInvoiceItemQty = (key: string, delta: number) => {
    const next = invoiceItems
      .map((i) => (i.key === key ? { ...i, qty: i.qty + delta } : i))
      .filter((i) => i.qty > 0);
    syncInvoiceFromItems(next);
  };

  // Clients CRM state
  const [clientQuery, setClientQuery] = useState('');
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [clientForm, setClientForm] = useState({ name: '', email: '', phone: '' });

  // AI Agent state
  const [aiTab, setAiTab] = useState<'config' | 'preview' | 'stats'>('config');
  const [webhookModalOpen, setWebhookModalOpen] = useState(false);
  const [copiedWebhook, setCopiedWebhook] = useState(false);
  const [newAiServiceName, setNewAiServiceName] = useState('');
  const [newAiServicePrice, setNewAiServicePrice] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'm1',
      sender: 'bot',
      text: INITIAL_AGENT.welcomeMessage.replace('{{nombre_negocio}}', INITIAL_AGENT.businessName),
      time: '13:10',
    },
  ]);
  const chatEndRef = useRef<HTMLDivElement | null>(null);


  // Sync authenticated session & Neon PostgreSQL data on mount / tenant switch
  useEffect(() => {
    fetch('/api/platform')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.siteName || d?.logoUrl) {
          setPlatformBrand({
            siteName: d.siteName || 'FadeOS',
            logoUrl: d.logoUrl || '',
          });
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((me) => {
        if (!active || !me?.authenticated) return;
        setIsAuthenticated(true);
        if (me.user) {
          setCurrentUser({ name: me.user.name, email: me.user.email, role: me.user.role || 'Dueño', barberId: me.user.barberId || '' });
          if (me.user.mustChangePassword) {
            setMustChangePassword(true);
            setPasswordModalOpen(true);
          }
        }
        return fetch('/api/bootstrap', { credentials: 'include' })
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            if (!active || !data?.dbConnected) return;
            if (data.modules) setTenantModules(data.modules);
            if (data.theme?.panelPalette && data.theme.panelPalette in PANEL_PALETTES) setPanelPalette(data.theme.panelPalette);
            if (data.theme?.businessType === 'spa' || data.theme?.businessType === 'salon' || data.theme?.businessType === 'barberia') {
              setBusinessType(data.theme.businessType);
            }
            if (data.subscription) setSubscription(data.subscription);
            if (Array.isArray(data.tenants) && data.tenants.length) {
              setTenants(data.tenants);
              const nextActiveId = data.activeTenantId || data.tenants[0].id;
              setActiveTenantId(nextActiveId);
              if (typeof window !== 'undefined' && window.location.pathname === '/') {
                const activeObj = data.tenants.find((t: { id?: string; slug?: string }) => t.id === nextActiveId) || data.tenants[0];
                if (activeObj?.slug) {
                  window.history.replaceState(null, '', `/panel/${encodeURIComponent(activeObj.slug)}`);
                }
              }
            }
            if (Array.isArray(data.services)) setServices(data.services);
            if (Array.isArray(data.barbers)) setBarbers(data.barbers);
            if (Array.isArray(data.clients)) setClients(data.clients);
            if (Array.isArray(data.bookings)) {
              setBookings(data.bookings);
              const seeded = new Set<string>();
              data.bookings.forEach((bk: Booking) => {
                if (bk && bk.id) seeded.add(bk.id);
              });
              knownBookingIdsRef.current = seeded;
              bookingsSeededRef.current = true;
            }
            if (Array.isArray(data.products)) setProducts(data.products);
            if (Array.isArray(data.socials)) setSocials(data.socials);
            if (Array.isArray(data.invoices)) setInvoices(data.invoices);
            if (data.agentConfig) setAgentConfig(data.agentConfig);
            if (Array.isArray(data.campaigns)) setCampaigns(data.campaigns);
          });
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  // Toast helper
  const showToast = (msg: string, type: 'ok' | 'info' = 'ok') => {
    setToast({ msg, type });
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(t);
  }, [toast]);

  const playChimeTone = () => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = audioCtxRef.current || new AudioCtx();
      audioCtxRef.current = ctx;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      const now = ctx.currentTime;
      const notes = [587.33, 880]; // D5 -> A5 chime
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.14);
        gain.gain.setValueAtTime(0.001, now + idx * 0.14);
        gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.14 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.32);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.14);
        osc.stop(now + idx * 0.14 + 0.34);
      });
    } catch {
      // ignore audio restrictions
    }
  };

  const playBookingVoiceAlert = (spokenText: string) => {
    playChimeTone();
    try {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      const synth = window.speechSynthesis;
      synth.cancel();
      const utter = new SpeechSynthesisUtterance(spokenText);
      utter.lang = 'es-PE';
      utter.rate = 1.0;
      utter.pitch = 1.0;
      utter.volume = 1.0;
      const voices = synth.getVoices ? synth.getVoices() : [];
      const esVoice =
        voices.find((v) => /es[-_]PE/i.test(v.lang)) ||
        voices.find((v) => /es[-_](419|MX|CO|AR|CL)/i.test(v.lang)) ||
        voices.find((v) => /^es/i.test(v.lang));
      if (esVoice) utter.voice = esVoice;
      setTimeout(() => {
        try {
          synth.speak(utter);
        } catch {}
      }, 240);
    } catch {
      // ignore speech errors
    }
  };

  const toggleVoiceAlert = () => {
    const next = !voiceAlertEnabled;
    setVoiceAlertEnabled(next);
    if (next) {
      playBookingVoiceAlert('Alerta de voz activada. Te avisaré cuando llegue una nueva reserva.');
      showToast('Alerta de voz activada');
    } else {
      try {
        window.speechSynthesis?.cancel();
      } catch {}
      showToast('Alerta de voz silenciada', 'info');
    }
  };

  const testVoiceAlert = () => {
    if (!voiceAlertEnabled) setVoiceAlertEnabled(true);
    playBookingVoiceAlert('Atención, nueva reserva de cliente para corte a las 4 de la tarde.');
    showToast('Probando alerta de voz...');
  };

  // Live auto-sync every 5s (even in background tabs) + instant sync on focus/visibility/cross-tab booking
  useEffect(() => {
    if (!isAuthenticated) return;
    let alive = true;
    let inFlight = false;
    const pollBookings = async () => {
      if (!alive || inFlight) return;
      inFlight = true;
      try {
        const res = await fetch(`/api/bookings?_t=${Date.now()}`, {
          credentials: 'include',
          cache: 'no-store',
          headers: { 'Cache-Control': 'no-cache' },
        });
        if (!res.ok) return;
        const json = await res.json();
        if (!alive || !Array.isArray(json?.bookings)) return;
        const list = json.bookings as Booking[];

        if (!bookingsSeededRef.current) {
          const seeded = new Set<string>();
          list.forEach((bk) => { if (bk.id) seeded.add(bk.id); });
          knownBookingIdsRef.current = seeded;
          bookingsSeededRef.current = true;
          setBookings(list);
          return;
        }

        const incoming: Booking[] = [];
        list.forEach((bk) => {
          if (bk.id && !knownBookingIdsRef.current.has(bk.id)) {
            incoming.push(bk);
            knownBookingIdsRef.current.add(bk.id);
          }
        });

        setBookings(list);

        if (incoming.length > 0) {
          const latest = incoming[0];
          const toastMsg =
            incoming.length === 1
              ? `Nueva reserva: ${latest.clientName} — ${latest.serviceName} (${latest.time})`
              : `${incoming.length} nuevas reservas · Última: ${latest.clientName} (${latest.time})`;
          showToast(toastMsg);
          if (voiceAlertEnabledRef.current) {
            const spoken =
              incoming.length === 1
                ? `Nueva reserva de ${latest.clientName}, para ${latest.serviceName}, a las ${latest.time}.`
                : `Atención, tienes ${incoming.length} nuevas reservas. Última de ${latest.clientName}, a las ${latest.time}.`;
            playBookingVoiceAlert(spoken);
          }
        }
      } catch {
        // silent network retry on next tick
      } finally {
        inFlight = false;
      }
    };

    const onFocusOrVisible = () => {
      if (!document.hidden) void pollBookings();
    };
    const onStoragePing = (e: StorageEvent) => {
      if (e.key === 'fadeos_booking_ping') void pollBookings();
    };

    const intervalId = window.setInterval(() => {
      void pollBookings();
    }, 5000);
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    window.addEventListener('storage', onStoragePing);

    return () => {
      alive = false;
      window.clearInterval(intervalId);
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
      window.removeEventListener('storage', onStoragePing);
    };
  }, [isAuthenticated]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, aiTab]);

  // Keep AI business name synced when switching tenant
  const handleSwitchTenant = async (id: string) => {
    if (id === activeTenantId) return;
    const found = tenants.find((t) => t.id === id);
    try {
      const res = await fetch('/api/auth/switch-tenant', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tenantId: id }),
      });
      if (res.ok) {
        showToast(`Cambiando a ${found?.name || 'nueva sede'}...`, 'info');
        window.location.reload();
        return;
      }
    } catch {
      // fallback to local switch in demo mode
    }
    setActiveTenantId(id);
    if (found) {
      setAgentConfig((prev) => ({ ...prev, businessName: found.name, address: found.city }));
      showToast(`Cambiaste a ${found.name}`, 'info');
    }
  };

  // ============================================================================
  // COMPUTED METRICS
  // ============================================================================

  const filteredBookings = useMemo(
    () => (bookingFilter === 'Todas' ? bookings : bookings.filter((b) => b.status === bookingFilter)),
    [bookings, bookingFilter]
  );

  const filteredInvoices = useMemo(
    () => (invoiceFilter === 'Todas' ? invoices : invoices.filter((i) => i.status === invoiceFilter)),
    [invoices, invoiceFilter]
  );

  const filteredClients = useMemo(() => {
    const q = clientQuery.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) => c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q)
    );
  }, [clients, clientQuery]);

  const todayLima = useMemo(
    () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' }),
    []
  );

  const billingStats = useMemo(() => {
    const monthPrefix = todayLima.slice(0, 7);
    const valid = invoices.filter((i) => i.status !== 'Anulada' && !/^PRU-/i.test(String(i.number || '')));
    const todayTotal = valid.filter((i) => i.date === todayLima && i.status === 'Pagada').reduce((a, b) => a + b.amount, 0);
    const monthTotal = valid.filter((i) => String(i.date || '').startsWith(monthPrefix) && i.status === 'Pagada').reduce((a, b) => a + b.amount, 0);
    const paidTotal = valid.filter((i) => i.status === 'Pagada').reduce((a, b) => a + b.amount, 0);
    const pendingTotal = valid.filter((i) => i.status !== 'Pagada').reduce((a, b) => a + b.amount, 0);
    const grandTotal = valid.reduce((a, b) => a + b.amount, 0);
    return { todayTotal, monthTotal, paidTotal, pendingTotal, grandTotal, validCount: valid.length };
  }, [invoices, todayLima]);

  const realDashboard = useMemo(() => {
    const todayBookings = bookings
      .filter((b) => b.date === todayLima && b.status !== 'Cancelada')
      .sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')));
    const completedTodayCount = todayBookings.filter((b) => b.status === 'Completada').length;
    const activeBarbersCount = barbers.filter((b) => b.attendance !== 'Descanso').length;
    const capacity = Math.max(1, activeBarbersCount * 10);
    const occupancyPct = activeBarbersCount > 0 ? Math.min(100, Math.round((todayBookings.length / capacity) * 100)) : 0;

    // Last 6 months real revenue from paid invoices
    const [cy, cm] = todayLima.split('-').map(Number);
    const monthNames = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    const revenueSeries = Array.from({ length: 6 }, (_, idx) => {
      const dt = new Date(Date.UTC(cy || 2026, (cm || 1) - 1 - (5 - idx), 1));
      const key = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
      const label = monthNames[dt.getUTCMonth()] || key;
      let ingresos = 0;
      let tienda = 0;
      for (const inv of invoices) {
        if (inv.status !== 'Pagada' || /^PRU-/i.test(String(inv.number || '')) || !String(inv.date || '').startsWith(key)) continue;
        const isStore = /tienda|web-|fac-/i.test(`${inv.concept || ''} ${inv.number || ''}`);
        if (isStore) tienda += Number(inv.amount || 0);
        else ingresos += Number(inv.amount || 0);
      }
      return { month: label, ingresos: Math.round(ingresos * 100) / 100, tienda: Math.round(tienda * 100) / 100 };
    });

    // Weekly distribution (Lun..Dom) from real non-cancelled bookings
    const dayLabels = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
    const counts = [0, 0, 0, 0, 0, 0, 0];
    let totalValidBookings = 0;
    for (const b of bookings) {
      if (b.status === 'Cancelada' || !/^\d{4}-\d{2}-\d{2}$/.test(String(b.date || ''))) continue;
      const [y, m, d] = b.date.split('-').map(Number);
      const dow = new Date(Date.UTC(y, m - 1, d, 12, 0, 0)).getUTCDay(); // 0=Sun..6=Sat
      const idx = dow === 0 ? 6 : dow - 1;
      counts[idx] += 1;
      totalValidBookings += 1;
    }
    const weeklyBookings = dayLabels.map((day, idx) => ({ day, reservas: counts[idx] }));

    return {
      todayBookings,
      completedTodayCount,
      activeBarbersCount,
      occupancyPct,
      revenueSeries,
      weeklyBookings,
      totalValidBookings,
    };
  }, [bookings, invoices, barbers, todayLima]);

  const teamStats = useMemo(() => {
    const active = barbers.filter((b) => b.attendance !== 'Descanso').length;
    const avgRating = barbers.length ? barbers.reduce((a, b) => a + b.rating, 0) / barbers.length : 0;
    const totalReviews = barbers.reduce((a, b) => a + Number(b.reviews || 0), 0);
    const avgCommPct = barbers.length ? barbers.reduce((a, b) => a + Number(b.commissionPct || 0), 0) / barbers.length : 0;
    const todayValid = bookings.filter((b) => b.date === todayLima && b.status !== 'Cancelada');
    const revToday = todayValid.reduce((a, b) => a + Number(b.price || 0), 0);
    const commToday = todayValid.reduce((a, b) => {
      const br = barbers.find((x) => x.id === b.barberId);
      const pct = Number(br?.commissionPct ?? avgCommPct) / 100;
      return a + Number(b.price || 0) * pct;
    }, 0);
    return { active, avgRating, totalReviews, avgCommPct, revToday, commToday };
  }, [barbers, bookings, todayLima]);

  const clientStats = useMemo(() => {
    const total = clients.length;
    const visitsMonth = clients.reduce((a, b) => a + Math.min(b.visits, 3), 0);
    const avgSpend = total ? clients.reduce((a, b) => a + b.totalSpent, 0) / total : 0;
    const avgRating = total ? clients.reduce((a, b) => a + b.rating, 0) / total : 0;
    return { total, visitsMonth, avgSpend, avgRating };
  }, [clients]);

  const cartDetails = useMemo(() => {
    const items = cart
      .map((ci) => {
        const prod = products.find((p) => p.id === ci.productId);
        return prod ? { ...ci, product: prod, subtotal: prod.price * ci.qty } : null;
      })
      .filter(Boolean) as Array<CartItem & { product: Product; subtotal: number }>;
    const count = items.reduce((a, b) => a + b.qty, 0);
    const total = items.reduce((a, b) => a + b.subtotal, 0);
    return { items, count, total };
  }, [cart, products]);

  const paymentBreakdown = useMemo(() => {
    const map: Record<string, number> = { Tarjeta: 0, Efectivo: 0, Transferencia: 0, Stripe: 0 };
    invoices.forEach((inv) => {
      if (inv.status === 'Pagada') map[inv.paymentMethod] = (map[inv.paymentMethod] || 0) + inv.amount;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [invoices]);

  // ============================================================================
  // HANDLERS
  // ============================================================================

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    if (!loginEmail.trim() || !loginPassword.trim()) {
      setLoginError('Ingresa tu correo y contraseña.');
      return;
    }
    setLoginBusy(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          email: loginEmail.trim(),
          password: loginPassword,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLoginError(data?.error || 'Correo o contraseña incorrectos.');
        return;
      }
      setCurrentUser({
        name: data?.user?.name || 'Administrador',
        email: data?.user?.email || loginEmail.trim(),
        role: data?.user?.role || 'Dueño',
        barberId: data?.user?.barberId || '',
      });
      if (data?.user?.tenantId) {
        setActiveTenantId(data.user.tenantId);
      }
      setIsAuthenticated(true);
      showToast(`Bienvenido a ${platformBrand.siteName}`);
      window.location.reload();
    } catch {
      setLoginError('Error de conexión al iniciar sesión.');
    } finally {
      setLoginBusy(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError('');
    if ((!mustChangePassword && !pwdForm.currentPassword) || !pwdForm.newPassword) {
      setPwdError(
        mustChangePassword
          ? 'Ingresa tu nueva contraseña.'
          : 'Completa tu contraseña actual y la nueva contraseña.'
      );
      return;
    }
    if (pwdForm.newPassword.length < 6) {
      setPwdError('La nueva contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      setPwdError('La confirmación no coincide con la nueva contraseña.');
      return;
    }
    setPwdBusy(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          currentPassword: pwdForm.currentPassword,
          newPassword: pwdForm.newPassword,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPwdError(data?.error || 'No se pudo actualizar la contraseña.');
        return;
      }
      setMustChangePassword(false);
      setPasswordModalOpen(false);
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      showToast('Contraseña actualizada correctamente');
    } catch {
      setPwdError('Error de conexión al actualizar la contraseña.');
    } finally {
      setPwdBusy(false);
    }
  };

  useEffect(() => {
    if (!bookingModalOpen) return;
    setNewBooking((prev) => {
      const activeServices = services.filter((sv) => sv.active);
      const validClient = clients.some((c) => c.id === prev.clientId) ? prev.clientId : (clients[0]?.id || '');
      const validBarber = barbers.some((b) => b.id === prev.barberId) ? prev.barberId : (barbers[0]?.id || '');
      const validService = activeServices.some((sv) => sv.id === prev.serviceId)
        ? prev.serviceId
        : (activeServices[0]?.id || services[0]?.id || '');
      const nextMode = clients.length === 0 ? 'new' : prev.clientMode;
      return {
        ...prev,
        clientId: validClient,
        clientMode: nextMode,
        barberId: validBarber,
        serviceId: validService,
        date: prev.date || todayLima,
      };
    });
  }, [bookingModalOpen, clients, barbers, services, todayLima]);

  const handleCreateBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    const useQuickClient = newBooking.clientMode === 'new' || clients.length === 0;
    const selectedClient = useQuickClient ? null : (clients.find((c) => c.id === newBooking.clientId) || clients[0] || null);
    const clientName = useQuickClient ? newBooking.quickClientName.trim() : (selectedClient?.name || '');
    const clientPhone = useQuickClient ? newBooking.quickClientPhone.trim() : (selectedClient?.phone || '');
    const clientId = selectedClient?.id || '';

    if (!clientName) {
      showToast('Ingresa o selecciona el nombre del cliente.', 'info');
      return;
    }

    const activeServices = services.filter((sv) => sv.active);
    const service = activeServices.find((sv) => sv.id === newBooking.serviceId) || activeServices[0] || services[0];
    if (!service) {
      showToast('Primero crea al menos un servicio en Catálogo de Servicios.', 'info');
      return;
    }

    const barber = barbers.find((b) => b.id === newBooking.barberId) || barbers[0] || null;
    const bookingDate = newBooking.date || todayLima;
    const bookingTime = newBooking.time || '16:00';
    const tempId = `bk-${Date.now()}`;

    const created: Booking = {
      id: tempId,
      clientId,
      clientName,
      clientPhone,
      barberId: barber?.id || '',
      barberName: barber?.name || 'Cualquier especialista',
      serviceId: service.id,
      serviceName: service.name,
      price: service.price,
      date: bookingDate,
      time: bookingTime,
      status: walkInPaid ? 'En cola (Pagado)' : newBooking.status,
      source: walkInPaid ? 'walk-in' : 'panel',
    };

    knownBookingIdsRef.current.add(tempId);
    setBookings((prev) => [created, ...prev]);

    try {
      const resp = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          ...created,
          tenantId: activeTenantId,
          walkInPaid,
          paymentMethod: walkInMethod,
        }),
      });
      const res = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        setBookings((prev) => prev.filter((x) => x.id !== tempId));
        showToast(res?.error || 'No se pudo guardar la reserva.', 'info');
        return;
      }
      if (res?.booking?.id) {
        knownBookingIdsRef.current.add(String(res.booking.id));
        setBookings((prev) => prev.map((x) => (x.id === tempId ? { ...x, id: String(res.booking.id) } : x)));
      }
      if (res?.invoice?.id) {
        setInvoices((prev) => [
          {
            id: String(res.invoice.id),
            number: String(res.invoice.number || ''),
            clientName,
            date: bookingDate,
            amount: Number(res.invoice.amount || service.price),
            status: 'Pagada',
            paymentMethod: (res.invoice.paymentMethod || walkInMethod) as PaymentMethod,
            concept: service.name,
          },
          ...prev,
        ]);
      }
    } catch {
      setBookings((prev) => prev.filter((x) => x.id !== tempId));
      showToast('Error de conexión al guardar la reserva.', 'info');
      return;
    }

    if (walkInPaid) {
      setWalkInPaid(false);
    }
    if (barber) {
      setBarbers((prev) =>
        prev.map((b) =>
          b.id === barber.id
            ? { ...b, bookingsToday: b.bookingsToday + 1, revenueToday: b.revenueToday + service.price }
            : b
        )
      );
    }
    setNewBooking((prev) => ({ ...prev, quickClientName: '', quickClientPhone: '' }));
    setBookingModalOpen(false);
    showToast(`Reserva creada para ${clientName} (${bookingDate} ${bookingTime})`);
  };

  const getBookingClientPhone = (b: Booking): string => {
    const direct = String(b.clientPhone || '').trim();
    if (direct) return direct;
    const match = clients.find(
      (c) =>
        (b.clientId && c.id === b.clientId) ||
        c.name.trim().toLowerCase() === b.clientName.trim().toLowerCase()
    );
    return String(match?.phone || '').trim();
  };

  const formatPeruWaDigits = (raw: string): string => {
    const digits = raw.replace(/\D/g, '');
    if (!digits) return '';
    if (digits.length === 9 && digits.startsWith('9')) return `51${digits}`;
    return digits;
  };

  const buildBookingWhatsAppUrl = (b: Booking): string => {
    const rawPhone = getBookingClientPhone(b);
    const waDigits = formatPeruWaDigits(rawPhone);
    const bizName = activeTenant?.name || 'nuestro local';
    let msg = '';
    if (b.status === 'Pendiente') {
      msg = `Hola ${b.clientName}, te escribimos de ${bizName}. Recibimos tu solicitud de reserva para ${b.serviceName} con ${b.barberName} el ${b.date} a las ${b.time} (${formatPEN(b.price)}). Para confirmar y apartar tu turno, por favor envíanos el comprobante del adelanto. ¡Gracias!`;
    } else if (b.status === 'Confirmada') {
      msg = `Hola ${b.clientName}, ¡tu reserva en ${bizName} está CONFIRMADA!\n• Servicio: ${b.serviceName}\n• Especialista: ${b.barberName}\n• Fecha y hora: ${b.date} a las ${b.time}\n¡Te esperamos!`;
    } else {
      msg = `Hola ${b.clientName}, te escribimos de ${bizName} respecto a tu reserva de ${b.serviceName} (${b.date} · ${b.time}).`;
    }
    return waDigits.length >= 6
      ? `https://wa.me/${waDigits}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
  };

  const handleBookingStatus = (id: string, status: BookingStatus) => {
    setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)));
    void apiCall('/api/bookings', 'PATCH', { id, status, tenantId: activeTenantId });
    showToast(status === 'Confirmada' ? 'Reserva confirmada (adelanto validado)' : `Reserva actualizada a ${status}`);
  };

  const handleDeleteBooking = async (id: string, clientName: string) => {
    if (!window.confirm(`¿Eliminar definitivamente la reserva de ${clientName}?`)) return;
    setBookings((prev) => prev.filter((b) => b.id !== id));
    await apiCall(`/api/bookings?id=${encodeURIComponent(id)}`, 'DELETE');
    showToast(`Reserva de ${clientName} eliminada`);
  };

  const openNewServiceModal = () => {
    setEditingServiceId(null);
    setServiceForm({ name: '', category: 'Cortes', price: '50', durationMin: '35', description: '', imageUrl: '' });
    setServiceModalOpen(true);
  };

  const openEditServiceModal = (s: CutService) => {
    setEditingServiceId(s.id);
    setServiceForm({
      name: s.name,
      category: s.category,
      price: String(s.price),
      durationMin: String(s.durationMin),
      description: s.description,
      imageUrl: s.imageUrl || '',
    });
    setServiceModalOpen(true);
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    const priceNum = Math.max(0, Number(serviceForm.price) || 0);
    const durNum = Math.max(5, Number(serviceForm.durationMin) || 30);
    if (!serviceForm.name.trim()) return;

    const cleanDesc = serviceForm.description.trim();
    const cleanImg = serviceForm.imageUrl.trim();
    const cleanCat = serviceForm.category.trim() || 'Servicios';

    const existing = editingServiceId ? services.find((s) => s.id === editingServiceId) : undefined;
    const payload: CutService = {
      id: editingServiceId || `srv-${Date.now()}`,
      name: serviceForm.name.trim(),
      category: cleanCat,
      price: priceNum,
      durationMin: durNum,
      description: cleanDesc,
      active: existing ? existing.active : true,
      popular: existing ? existing.popular : false,
      accent: existing ? existing.accent : 'from-amber-500/20 to-yellow-600/5',
      imageUrl: cleanImg,
    };

    try {
      const res = await fetch('/api/services', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, tenantId: activeTenantId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data?.error || `Error al guardar el servicio (${res.status})`, 'info');
        return;
      }
      if (editingServiceId) {
        setServices((prev) => prev.map((s) => (s.id === editingServiceId ? payload : s)));
        showToast('Servicio actualizado y guardado en el catálogo');
      } else {
        setServices((prev) => [payload, ...prev]);
        showToast(`"${payload.name}" agregado al catálogo`);
      }
      setServiceModalOpen(false);
    } catch {
      showToast('Error de conexión al guardar el servicio', 'info');
    }
  };

  const handleDeleteService = (id: string) => {
    setServices((prev) => prev.filter((s) => s.id !== id));
    void apiCall(`/api/services?id=${encodeURIComponent(id)}&tenantId=${encodeURIComponent(activeTenantId)}`, 'DELETE');
    showToast('Servicio eliminado del catálogo', 'info');
  };

  const handleAddToCart = (productId: string) => {
    const prod = products.find((p) => p.id === productId);
    if (!prod || prod.stock <= 0) return;
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === productId);
      if (existing) {
        if (existing.qty >= prod.stock) return prev;
        return prev.map((i) => (i.productId === productId ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { productId, qty: 1 }];
    });
    showToast(`${prod.name} añadido al carrito`);
  };

  const handleCartQty = (productId: string, delta: number) => {
    const prod = products.find((p) => p.id === productId);
    setCart((prev) =>
      prev
        .map((i) => {
          if (i.productId !== productId) return i;
          const next = i.qty + delta;
          if (prod && next > prod.stock) return i;
          return { ...i, qty: next };
        })
        .filter((i) => i.qty > 0)
    );
  };

  const handleCheckoutCart = () => {
    if (!cartDetails.items.length) return;
    // Deduct stock
    setProducts((prev) =>
      prev.map((p) => {
        const bought = cartDetails.items.find((ci) => ci.productId === p.id);
        return bought ? { ...p, stock: Math.max(0, p.stock - bought.qty) } : p;
      })
    );
    // Generate invoice
    const series = (activeTenant.invoiceSeries || 'B001').toUpperCase();
    const nextNum = `${series}-${String(invoices.length + 1).padStart(4, '0')}`;
    const concept = cartDetails.items.map((i) => `${i.qty}x ${i.product.name}`).join(', ');
    const newInv: Invoice = {
      id: `inv-${Date.now()}`,
      number: nextNum,
      clientName: 'Venta Tienda Online',
      date: '2026-12-24',
      amount: cartDetails.total,
      status: 'Pagada',
      paymentMethod: 'Stripe',
      concept,
    };
    setInvoices((prev) => [newInv, ...prev]);
    void apiCall('/api/products', 'POST', { action: 'checkout', tenantId: activeTenantId, items: cart, total: newInv.amount, concept: newInv.concept, invoiceNumber: newInv.number });
    setCart([]);
    setCartOpen(false);
    showToast(`Compra completada (${formatPEN(newInv.amount)}) · Factura ${nextNum} generada`);
  };

  const openNewProductModal = () => {
    setEditingProductId(null);
    setProductForm({ name: '', category: 'Cabello', price: '45', stock: '15', description: '', tag: 'Nuevo', imageUrl: '' });
    setProductModalOpen(true);
  };

  const openEditProductModal = (prod: Product) => {
    setEditingProductId(prod.id);
    setProductForm({
      name: prod.name,
      category: prod.category || 'Cabello',
      price: String(prod.price),
      stock: String(prod.stock),
      description: prod.description || '',
      tag: prod.tag || '',
      imageUrl: prod.imageUrl || '',
    });
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productForm.name.trim()) return;
    const existing = editingProductId ? products.find((x) => x.id === editingProductId) : null;
    const saved: Product = {
      id: existing ? existing.id : `p-${Date.now()}`,
      name: productForm.name.trim(),
      category: productForm.category.trim() || 'General',
      price: Math.max(0, Number(productForm.price) || 0),
      stock: Math.max(0, Math.trunc(Number(productForm.stock) || 0)),
      description: productForm.description.trim(),
      active: existing ? existing.active : true,
      tag: productForm.tag.trim() || undefined,
      imageUrl: productForm.imageUrl.trim(),
    };
    if (existing) {
      setProducts((prev) => prev.map((x) => (x.id === existing.id ? saved : x)));
    } else {
      setProducts((prev) => [saved, ...prev]);
    }
    const res = await apiCall('/api/products', 'POST', { ...saved, tenantId: activeTenantId });
    setProductModalOpen(false);
    setEditingProductId(null);
    setProductForm({ name: '', category: 'Cabello', price: '45', stock: '15', description: '', tag: 'Nuevo', imageUrl: '' });
    if (!res) {
      showToast('No se pudo guardar el producto en el servidor', 'info');
      return;
    }
    showToast(existing ? `Producto "${saved.name}" actualizado` : `Producto "${saved.name}" publicado en tienda`);
  };

  const handlePersistProductPatch = (updated: Product) => {
    setProducts((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
    void apiCall('/api/products', 'POST', { ...updated, tenantId: activeTenantId });
  };

  const handleDeleteProduct = (prod: Product) => {
    if (!window.confirm(`¿Eliminar el producto "${prod.name}" de la tienda?`)) return;
    setProducts((prev) => prev.filter((x) => x.id !== prod.id));
    void apiCall(`/api/products?id=${encodeURIComponent(prod.id)}`, 'DELETE');
    showToast('Producto eliminado', 'info');
  };

  const getSeriesSeq = (invNumber: string, series: string): number => {
    const escaped = series.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const m = new RegExp(`^${escaped}-(\\d+)$`, 'i').exec(String(invNumber || '').trim());
    if (!m) return 0;
    const n = parseInt(m[1], 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
  };

  const latestSeriesSeq = useMemo(() => {
    const series = (activeTenant.invoiceSeries || 'B001').toUpperCase();
    let maxSeq = 0;
    invoices.forEach((inv) => {
      const n = getSeriesSeq(inv.number, series);
      if (n > maxSeq) maxSeq = n;
    });
    return maxSeq;
  }, [invoices, activeTenant.invoiceSeries]);

  const handleCreateInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = Math.max(1, Number(invoiceForm.amount) || 0);
    const series = (activeTenant.invoiceSeries || 'B001').toUpperCase();
    let maxSeq = 0;
    invoices.forEach((inv) => {
      const n = getSeriesSeq(inv.number, series);
      if (n > maxSeq) maxSeq = n;
    });
    const nextNum = `${series}-${String(maxSeq + 1).padStart(4, '0')}`;
    const todayLima = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });
    const tempId = `inv-${Date.now()}`;
    const created: Invoice = {
      id: tempId,
      number: nextNum,
      clientName: invoiceForm.clientName.trim() || 'Cliente General',
      date: todayLima,
      amount: amountNum,
      status: invoiceForm.status,
      paymentMethod: invoiceForm.paymentMethod,
      concept: invoiceForm.concept.trim() || 'Servicios de Barbería',
    };
    const sendAsTest = false;
    setInvoices((prev) => [created, ...prev]);
    void apiCall('/api/invoices', 'POST', { ...created, number: '', isTest: sendAsTest, tenantId: activeTenantId }).then((res) => {
      const r = res as { id?: string; number?: string } | null;
      if (r?.id) {
        setInvoices((prev) =>
          prev.map((x) => (x.id === tempId ? { ...x, id: r.id as string, number: r.number || x.number } : x))
        );
      }
    });
    setInvoiceModalOpen(false);
    setInvoiceIsTest(false);
    setInvoiceItems([]);
    setInvoiceSearch('');
    setInvoiceForm({ clientName: '', concept: '', amount: '0', paymentMethod: 'Yape', status: 'Pagada' });
    showToast(sendAsTest ? `Comprobante de prueba ${nextNum} creado (no afecta caja)` : `Comprobante ${nextNum} creado (${created.paymentMethod})`);
  };

  const handleVoidInvoice = async (inv: Invoice) => {
    const reason = window.prompt(
      `Motivo para anular ${inv.number} (${inv.clientName} · ${formatPEN(inv.amount)}).\nEl correlativo se mantiene sin huecos y deja de sumar en caja:`,
      'Error de monto'
    );
    if (reason === null) return;
    const cleanReason = reason.trim() || 'Anulada por caja';
    const nextConcept = inv.concept.includes('[Anulada:') ? inv.concept : `${inv.concept} [Anulada: ${cleanReason}]`.trim();
    setInvoices((prev) => prev.map((x) => (x.id === inv.id ? { ...x, status: 'Anulada', concept: nextConcept } : x)));
    const res = await apiCall('/api/invoices', 'PATCH', { id: inv.id, status: 'Anulada', reason: cleanReason });
    if (!res) {
      showToast('No se pudo anular el comprobante en el servidor', 'info');
      return;
    }
    showToast(`Comprobante ${inv.number} anulado (correlativo intacto)`);
  };

  const handleDeleteInvoice = async (inv: Invoice) => {
    const isTestVoucher = /^PRU-/i.test(inv.number);
    if (
      !window.confirm(
        isTestVoucher
          ? `¿Eliminar el comprobante de prueba ${inv.number}?`
          : `¿Eliminar definitivamente el último comprobante ${inv.number} (${inv.clientName} · ${formatPEN(inv.amount)})? El correlativo retrocederá al número anterior.`
      )
    ) {
      return;
    }
    try {
      const resp = await fetch(`/api/invoices?id=${encodeURIComponent(inv.id)}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        showToast(data?.error || 'No se pudo eliminar el comprobante', 'info');
        return;
      }
      setInvoices((prev) => prev.filter((x) => x.id !== inv.id));
      if (!isTestVoucher && data?.nextNumber) {
        showToast(`Comprobante ${inv.number} eliminado · Próximo correlativo: ${data.nextNumber}`);
      } else {
        showToast(`Comprobante ${inv.number} eliminado`, 'info');
      }
    } catch {
      showToast('Error de conexión al eliminar comprobante', 'info');
    }
  };

  const handleCreateClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientForm.name.trim()) return;
    const created: Client = {
      id: `c-${Date.now()}`,
      name: clientForm.name.trim(),
      email: clientForm.email.trim() || 'cliente@correo.com',
      phone: clientForm.phone.trim() || '+51 900 000 000',
      visits: 1,
      lastVisit: '2026-12-24',
      totalSpent: 0,
      rating: 5.0,
    };
    setClients((prev) => [created, ...prev]);
    void apiCall('/api/clients', 'POST', { ...created, tenantId: activeTenantId });
    setClientModalOpen(false);
    setClientForm({ name: '', email: '', phone: '' });
    showToast(`Cliente ${created.name} registrado en CRM`);
  };

  const handleSaveAgentConfig = () => {
    try {
      localStorage.setItem('barberflow_agent_config_v1', JSON.stringify(agentConfig));
    } catch {}
    setChatMessages([
      {
        id: `m-${Date.now()}`,
        sender: 'bot',
        text: agentConfig.welcomeMessage.replace(/\{\{nombre_negocio\}\}/g, agentConfig.businessName),
        time: 'Ahora',
      },
    ]);
    void apiCall('/api/agent', 'POST', { ...agentConfig, tenantId: activeTenantId });
    setWebhookModalOpen(true);
    showToast('Configuración del Agente de IA guardada en Neon y enviada a n8n');
  };

  const handleCopyText = (text: string, onDone: () => void) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(onDone).catch(() => {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        onDone();
      });
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      onDone();
    }
  };

  const generateBotReply = (userText: string): string => {
    const q = userText.toLowerCase();
    const activeSrv = services.filter((s) => s.active);
    const tonePrefix =
      agentConfig.tone === 'Profesional'
        ? 'Con mucho gusto.'
        : agentConfig.tone === 'Casual'
        ? '¡De una, bro!'
        : '¡Claro que sí!';

    if (q.includes('precio') || q.includes('corte') || q.includes('servicio') || q.includes('carta') || q.includes('cuanto')) {
      if (!agentConfig.capabilities.answerPrices) {
        return 'Por ahora un asesor te compartirá nuestra lista de precios actualizada en un momento.';
      }
      const list = activeSrv.map((s) => `• ${s.name}: S/ ${s.price} (${s.durationMin} min)`).join('\n');
      return `${tonePrefix} Estos son nuestros servicios activos en ${agentConfig.businessName}:\n${list}\n\n¿Te reservo alguno?`;
    }
    if (q.includes('hora') || q.includes('abierto') || q.includes('direccion') || q.includes('donde') || q.includes('ubica')) {
      return `${tonePrefix} Atendemos de ${agentConfig.openTime} a ${agentConfig.closeTime} en ${agentConfig.address}.`;
    }
    if (q.includes('reserv') || q.includes('turno') || q.includes('cita') || q.includes('agend')) {
      if (!agentConfig.capabilities.bookAppointments) {
        return 'Para confirmar tu turno te derivaré con recepción ahora mismo.';
      }
      const avail = barbers.filter((b) => b.status === 'Disponible').map((b) => b.name).join(', ') || barbers[0]?.name;
      return `${tonePrefix} Tenemos disponibilidad hoy con ${avail} a las 14:30, 16:00 y 17:30. Dime qué servicio y horario prefieres y te envío el recordatorio automático.`;
    }
    if (q.includes('humano') || q.includes('persona') || q.includes('asesor') || q.includes('reclamo')) {
      return agentConfig.capabilities.handoffHuman
        ? 'Entendido, acabo de derivar tu conversación a un barbero/encargado humano. Te escribirán en menos de 2 minutos.'
        : 'Estoy aquí para ayudarte con precios, horarios y turnos disponibles.';
    }
    return `${tonePrefix} En ${agentConfig.businessName} podemos ayudarte con precios de cortes, horarios (${agentConfig.openTime}–${agentConfig.closeTime}) o agendar tu próximo turno. ¿Qué necesitas?`;
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const txt = chatInput.trim();
    if (!txt) return;
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, sender: 'user', text: txt, time: timeStr };
    const botMsg: ChatMessage = { id: `b-${Date.now() + 1}`, sender: 'bot', text: generateBotReply(txt), time: timeStr };
    setChatMessages((prev) => [...prev, userMsg, botMsg]);
    setChatInput('');
  };

  const webhookPayload = useMemo(
    () => ({
      tenant: activeTenant.slug,
      endpoint: `https://api.barberflow.app/v1/webhooks/agent/${activeTenant.slug}`,
      channels: ['whatsapp_cloud_api', 'instagram_dm'],
      business: {
        name: agentConfig.businessName,
        description: agentConfig.description,
        address: agentConfig.address,
        hours: { open: agentConfig.openTime, close: agentConfig.closeTime },
      },
      agent: {
        tone: agentConfig.tone,
        welcomeMessage: agentConfig.welcomeMessage,
        capabilities: agentConfig.capabilities,
      },
      services: services.filter((s) => s.active).map((s) => ({ id: s.id, name: s.name, price: s.price, durationMin: s.durationMin })),
    }),
    [activeTenant.slug, agentConfig, services]
  );

  // ============================================================================
  // CALENDAR CALCULATIONS
  // ============================================================================

  const monthNames = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  const calendarDays = useMemo(() => {
    const firstDay = new Date(calYear, calMonth, 1).getDay(); // 0=Sun
    const offset = firstDay === 0 ? 6 : firstDay - 1; // Monday-first
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const cells: Array<{ dateStr: string | null; dayNum: number | null }> = [];
    for (let i = 0; i < offset; i++) cells.push({ dateStr: null, dayNum: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const mStr = String(calMonth + 1).padStart(2, '0');
      const dStr = String(d).padStart(2, '0');
      cells.push({ dateStr: `${calYear}-${mStr}-${dStr}`, dayNum: d });
    }
    return cells;
  }, [calYear, calMonth]);

  const bookingsByDate = useMemo(() => {
    const map: Record<string, Booking[]> = {};
    bookings.forEach((b) => {
      if (!map[b.date]) map[b.date] = [];
      map[b.date].push(b);
    });
    return map;
  }, [bookings]);

  // ============================================================================
  // LOGIN VIEW (/login)
  // ============================================================================

  // Sync browser tab title, favicon, apple-touch-icon and PWA manifest to the active company
  useEffect(() => {
    if (!isAuthenticated || !activeTenant?.slug) return;
    const slugEnc = encodeURIComponent(activeTenant.slug);
    const ver = encodeURIComponent((activeTenant.logoUrl || '').slice(-12) || activeTenant.name);
    document.title = activeTenant.name || 'FadeOS';
    const iconHref = `/api/og-image/${slugEnc}?kind=logo&size=192&v=${ver}`;
    const manifestHref = `/api/manifest?admin=1&slug=${slugEnc}&v=${ver}`;

    const setLink = (rel: string, href: string) => {
      let el = document.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null;
      if (!el) {
        el = document.createElement('link');
        el.rel = rel;
        document.head.appendChild(el);
      }
      if (el.getAttribute('href') !== href) el.setAttribute('href', href);
    };
    setLink('manifest', manifestHref);
    setLink('icon', iconHref);
    setLink('apple-touch-icon', iconHref);
  }, [isAuthenticated, activeTenant.slug, activeTenant.name, activeTenant.logoUrl]);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#0B0B0D] text-zinc-100 flex items-center justify-center p-4 font-sans">
        <div className="w-full max-w-md rounded-2xl border border-[#27272A] bg-[#18181B] p-8 shadow-2xl shadow-black/60">
          <div className="flex flex-col items-center text-center">
            {platformBrand.logoUrl ? (
              <img
                src={platformBrand.logoUrl}
                alt={platformBrand.siteName}
                className="h-16 w-16 rounded-2xl object-cover border-2 border-yellow-500/60 shadow-lg shadow-yellow-500/20"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-yellow-500 text-zinc-950 shadow-lg shadow-yellow-500/20">
                <Scissors className="h-7 w-7" />
              </div>
            )}
            <h1 className="mt-4 text-2xl font-bold tracking-tight text-white">{platformBrand.siteName}</h1>
            <p className="mt-1 text-sm text-zinc-400">Sistema de gestión profesional</p>
          </div>

          <form onSubmit={handleLogin} className="mt-7 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">Correo electrónico</label>
              <input
                type="email"
                autoComplete="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="tu-correo@negocio.com"
                className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 focus:border-yellow-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">Contraseña</label>
              <input
                type="password"
                autoComplete="current-password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Ingresa tu contraseña"
                className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 focus:border-yellow-500 focus:outline-none"
              />
            </div>

            {loginError && (
              <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={loginBusy}
              className="w-full rounded-lg bg-[#EAB308] hover:bg-[#FACC15] disabled:opacity-60 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition-colors cursor-pointer"
            >
              {loginBusy ? 'Ingresando...' : 'Iniciar sesión'}
            </button>
          </form>

          <div className="mt-5 flex justify-center">
            <InstallAppButton appName={platformBrand.siteName} />
          </div>
          <p className="mt-4 text-center text-xs text-zinc-500">
            Acceso exclusivo para negocios autorizados.
          </p>
        </div>
      </div>
    );
  }

  // ============================================================================
  // SIDEBAR & HEADER METADATA
  // ============================================================================

  const allMainNav: Array<{ id: NavSection; label: string; icon: React.ElementType; badge?: string; enabled: boolean }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, enabled: true },
    { id: 'reservas', label: 'Reservas', icon: CalendarDays, badge: String(bookings.filter((b) => b.status === 'Pendiente').length || ''), enabled: tenantModules.reservas },
    { id: 'calendario', label: 'Calendario', icon: Calendar, enabled: tenantModules.reservas },
    { id: 'catalogo', label: 'Catálogo de Servicios', icon: Scissors, enabled: tenantModules.catalogo },
    { id: 'tienda', label: 'Tienda Online', icon: ShoppingBag, badge: cartDetails.count > 0 ? String(cartDetails.count) : '', enabled: tenantModules.tienda },
    { id: 'redes', label: 'Redes Sociales', icon: Share2, enabled: tenantModules.perfilComercial },
    { id: 'diseno', label: 'Perfil y Diseño', icon: Palette, enabled: true },
    { id: 'fidelizacion', label: 'Fidelización & NFC', icon: Award, enabled: tenantModules.fidelizacion },
    { id: 'resenas', label: 'Reseñas Google', icon: Star, enabled: tenantModules.resenas },
    { id: 'equipo', label: 'Equipo', icon: Users, enabled: tenantModules.equipo },
    { id: 'facturacion', label: 'Facturación', icon: Receipt, enabled: tenantModules.facturacion },
    { id: 'clientes', label: 'Clientes', icon: UserCheck, enabled: tenantModules.clientes },
  ];
  const mainNav = allMainNav.filter((item) => item.enabled);

  const allProNav: Array<{ id: NavSection; label: string; icon: React.ElementType; enabled: boolean }> = [
    { id: 'agente-ia', label: 'Agente de IA', icon: Bot, enabled: tenantModules.agenteIa },
    { id: 'marketing', label: 'Marketing', icon: Megaphone, enabled: tenantModules.marketing },
  ];
  const proNav = allProNav.filter((item) => item.enabled);

  const sectionMeta: Record<NavSection, { title: string; subtitle: string; ctaLabel?: string; onCta?: () => void }> = {
    dashboard: { title: 'Dashboard', subtitle: `Resumen operativo de ${activeTenant.name}`, ctaLabel: '+ Nueva Reserva', onCta: () => setBookingModalOpen(true) },
    reservas: { title: 'Reservas', subtitle: 'Gestiona turnos, confirmaciones y agenda diaria', ctaLabel: '+ Nueva Reserva', onCta: () => setBookingModalOpen(true) },
    calendario: { title: 'Calendario', subtitle: 'Vista mensual interactiva de turnos agendados', ctaLabel: '+ Nueva Reserva', onCta: () => setBookingModalOpen(true) },
    catalogo: { title: 'Catálogo de Servicios', subtitle: 'Administra servicios, secciones, precios y fotos en tiempo real', ctaLabel: '+ Nuevo Servicio', onCta: openNewServiceModal },
    tienda: { title: 'Tienda Online', subtitle: 'Catálogo administrable y venta de productos', ctaLabel: '+ Nuevo Producto', onCta: openNewProductModal },
    redes: { title: 'Redes Sociales', subtitle: 'Conecta tus redes y comparte tu enlace oficial de barbería', ctaLabel: '+ Nuevo Enlace', onCta: () => setNewSocialModal(true) },
    diseno: { title: 'Diseño y Colores Corporativos', subtitle: 'Elige entre las 3 plantillas de barbería, ajusta tus colores y personaliza tu fondo mate borroso' },
    fidelizacion: { title: 'Fidelización & Sellador NFC', subtitle: 'Tarjeta digital de sellos, caja QR/NFC, panel de métricas y tarjetas físicas NFC' },
    resenas: { title: 'Reseñas de Google & Feedback', subtitle: 'Redirige calificaciones de 4–5 estrellas a Google Maps y atiende alertas privadas por WhatsApp' },
    equipo: { title: 'Gestión de Equipo', subtitle: `${bizCopy.staffPlural} activos, fotos, accesos de rol y comisiones`, ctaLabel: `+ Nuevo ${bizCopy.staffSingular}`, onCta: () => { setEditingBarber(null); setBarberModalOpen(true); } },
    facturacion: { title: 'Facturación', subtitle: 'Control de pagos, reportes y descarga de comprobantes PDF', ctaLabel: '+ Nueva Factura', onCta: () => setInvoiceModalOpen(true) },
    clientes: { title: 'Clientes', subtitle: 'CRM de clientes frecuentes, historial y calificaciones', ctaLabel: '+ Nuevo Cliente', onCta: () => setClientModalOpen(true) },
    'agente-ia': { title: 'Agente de IA', subtitle: 'Responde clientes de WhatsApp e Instagram automáticamente', ctaLabel: 'Guardar configuración', onCta: handleSaveAgentConfig },
    marketing: { title: 'Marketing', subtitle: 'Campañas automatizadas y cupones de fidelización' },
  };

  const currentMeta = sectionMeta[section];

  const renderSocialIcon = (platform: string) => {
    const meta = SOCIAL_ICON_GALLERY.find((x) => x.id.toLowerCase() === String(platform || '').toLowerCase());
    return (
      <span style={{ color: meta?.color || '#EAB308' }}>
        {renderSocialBrandIcon(platform, 'h-4 w-4')}
      </span>
    );
  };

  // ============================================================================
  // MAIN SHELL
  // ============================================================================

  const formatYmdPe = (ymd: string) => {
    if (!ymd || !/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return ymd;
    const [y, m, d] = ymd.split('-');
    return `${d}/${m}/${y}`;
  };

  const buildSupportWaLink = (msg: string) => {
    const clean = (subscription?.supportWhatsapp || '').replace(/[^0-9]/g, '');
    if (!clean) return '';
    return `https://wa.me/${clean}?text=${encodeURIComponent(msg)}`;
  };

  if (subscription?.status === 'expired') {
    const waUrl = buildSupportWaLink(
      `Hola, mi membresía de ${platformBrand.siteName} para "${activeTenant.name}" venció el ${formatYmdPe(subscription.endsAt)}. Quiero realizar el pago para reactivar mi sistema.`
    );
    return (
      <div className="min-h-screen bg-[#0B0B0D] text-zinc-100 flex items-center justify-center p-4 font-sans">
        <div className="w-full max-w-md rounded-2xl border border-red-500/40 bg-[#18181B] p-7 text-center shadow-2xl space-y-5">
          <div className="flex flex-col items-center">
            {platformBrand.logoUrl ? (
              <img
                src={platformBrand.logoUrl}
                alt={platformBrand.siteName}
                className="h-16 w-16 rounded-2xl object-cover border-2 border-yellow-500/50"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/15 border border-red-500/40 text-red-400">
                <AlertCircle className="h-7 w-7" />
              </div>
            )}
            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-red-500/40 bg-red-500/15 px-3 py-1 text-xs font-bold text-red-300">
              Membresía vencida
            </span>
            <h1 className="mt-3 text-xl font-bold text-white">
              Renueva tu servicio para continuar
            </h1>
            <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
              La membresía de <strong className="text-zinc-200">{activeTenant.name}</strong> en{' '}
              <strong className="text-yellow-400">{platformBrand.siteName}</strong> venció el{' '}
              <strong className="text-white">{formatYmdPe(subscription.endsAt)}</strong>.
              Para seguir usando tus reservas, facturación y panel de gestión, realiza la cancelación de tu servicio.
            </p>
          </div>

          {subscription.monthlyFee > 0 && (
            <div className="rounded-xl border border-[#27272A] bg-[#121215] px-4 py-3 flex items-center justify-between text-sm">
              <span className="text-zinc-400">Monto de renovación</span>
              <span className="font-mono text-base font-bold text-yellow-400">
                S/ {subscription.monthlyFee.toFixed(2)}
              </span>
            </div>
          )}

          <div className="space-y-2.5 pt-1">
            {waUrl ? (
              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#EAB308] hover:bg-[#FACC15] px-4 py-3 text-sm font-bold text-zinc-950 transition-colors"
              >
                <MessageSquare className="h-4 w-4" />
                Enviar comprobante por WhatsApp
              </a>
            ) : (
              <div className="rounded-xl border border-yellow-500/30 bg-yellow-500/10 px-3 py-2.5 text-xs text-yellow-200">
                Comunícate con el administrador de {platformBrand.siteName} para confirmar tu pago y reactivar tu acceso.
              </div>
            )}
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full rounded-xl border border-[#27272A] bg-[#121215] hover:bg-zinc-800 px-4 py-2.5 text-xs font-semibold text-zinc-200 cursor-pointer"
            >
              Ya realicé el pago · Verificar acceso
            </button>
            <button
              type="button"
              onClick={() => {
                void apiCall('/api/auth/logout', 'POST');
                setIsAuthenticated(false);
                setSubscription(null);
              }}
              className="w-full rounded-xl px-4 py-2 text-xs text-zinc-500 hover:text-zinc-300 cursor-pointer"
            >
              Cerrar sesión
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (String(currentUser.role || '').toLowerCase() === 'barber') {
    const myBarber = barbers.find((b) => b.id === currentUser.barberId) || barbers[0] || null;
    return (
      <BarberQueueView
        shopName={activeTenant?.name || platformBrand.siteName}
        shopLogo={activeTenant?.logoUrl}
        userName={currentUser.name}
        barber={myBarber}
        initialBookings={bookings}
        onLogout={() => {
          void apiCall('/api/auth/logout', 'POST');
          setIsAuthenticated(false);
        }}
      />
    );
  }

  const activePal = PANEL_PALETTES[panelPalette] || PANEL_PALETTES['oro-grafito'];

  return (
    <div className="fadeos-themed min-h-screen bg-[#0B0B0D] text-zinc-100 flex font-sans">
      {panelPalette !== 'oro-grafito' && (
        <style>{`
          .fadeos-themed {
            background-color: ${activePal.bg} !important;
            color: ${activePal.mode === 'light' ? '#0F172A' : '#F4F4F5'} !important;
          }
          .fadeos-themed [class*="bg-[#0B0B0D]"]:not([data-keep-colors]):not([data-keep-colors] *) {
            background-color: ${activePal.bg} !important;
          }
          .fadeos-themed header[class*="bg-[#0B0B0D]"] {
            background-color: ${activePal.mode === 'light' ? activePal.card : activePal.bg} !important;
          }
          .fadeos-themed [class*="bg-[#121215]"]:not([data-keep-colors]):not([data-keep-colors] *) {
            background-color: ${activePal.sidebar} !important;
          }
          .fadeos-themed [class*="bg-[#18181B]"]:not([data-keep-colors]):not([data-keep-colors] *) {
            background-color: ${activePal.card} !important;
            ${activePal.mode === 'light' ? 'box-shadow: 0 1px 3px rgba(15, 23, 42, 0.06);' : ''}
          }
          .fadeos-themed [class*="border-[#27272A]"]:not([data-keep-colors]):not([data-keep-colors] *) {
            border-color: ${activePal.border} !important;
          }
          .fadeos-themed [class*="divide-[#27272A]"] > * + * {
            border-color: ${activePal.border} !important;
          }
          .fadeos-themed [class*="bg-[#EAB308]"]:not([data-keep-colors]):not([data-keep-colors] *),
          .fadeos-themed [class*="bg-yellow-400"]:not([data-keep-colors]):not([data-keep-colors] *),
          .fadeos-themed [class*="bg-yellow-500"]:not([class*="bg-yellow-500/"]):not([data-keep-colors]):not([data-keep-colors] *) {
            background-color: ${activePal.accent} !important;
            color: ${activePal.textOnAccent} !important;
          }
          .fadeos-themed [class*="bg-[#EAB308]"]:not([data-keep-colors]) *,
          .fadeos-themed [class*="bg-yellow-400"]:not([data-keep-colors]) * {
            color: ${activePal.textOnAccent} !important;
          }
          .fadeos-themed [class*="hover:bg-[#FACC15]"]:hover {
            background-color: ${activePal.accentHover} !important;
          }
          .fadeos-themed [class*="bg-yellow-500/15"]:not([data-keep-colors]):not([data-keep-colors] *),
          .fadeos-themed [class*="bg-yellow-500/10"]:not([data-keep-colors]):not([data-keep-colors] *),
          .fadeos-themed [class*="bg-yellow-500/20"]:not([data-keep-colors]):not([data-keep-colors] *) {
            background-color: ${activePal.accentSoft} !important;
          }
          .fadeos-themed [class*="text-yellow-400"]:not([data-keep-colors]):not([data-keep-colors] *),
          .fadeos-themed [class*="text-yellow-500"]:not([data-keep-colors]):not([data-keep-colors] *),
          .fadeos-themed [class*="text-yellow-300"]:not([data-keep-colors]):not([data-keep-colors] *),
          .fadeos-themed [class*="text-yellow-200"]:not([data-keep-colors]):not([data-keep-colors] *) {
            color: ${activePal.accentText} !important;
          }
          .fadeos-themed [class*="border-yellow-500/"]:not([data-keep-colors]):not([data-keep-colors] *),
          .fadeos-themed [class*="border-yellow-400"]:not([data-keep-colors]):not([data-keep-colors] *) {
            border-color: ${activePal.accentBorder} !important;
          }
          .fadeos-themed [class*="ring-yellow-400"]:not([data-keep-colors]) {
            --tw-ring-color: ${activePal.accentBorder} !important;
          }
          ${activePal.mode === 'light' ? `
            .fadeos-themed [class*="text-white"]:not([data-keep-colors]):not([data-keep-colors] *):not([class*="bg-[#EAB308]"]):not([class*="bg-emerald-"]):not([class*="bg-red-"]):not([class*="bg-rose-"]):not([class*="bg-black"]) {
              color: #0F172A !important;
            }
            .fadeos-themed [class*="text-zinc-100"]:not([data-keep-colors]):not([data-keep-colors] *):not([class*="bg-black"]),
            .fadeos-themed [class*="text-zinc-200"]:not([data-keep-colors]):not([data-keep-colors] *):not([class*="bg-black"]) {
              color: #1E293B !important;
            }
            .fadeos-themed [class*="text-zinc-300"]:not([data-keep-colors]):not([data-keep-colors] *):not([class*="bg-black"]) {
              color: #334155 !important;
            }
            .fadeos-themed [class*="bg-black/"][class*="text-zinc-100"]:not([data-keep-colors]),
            .fadeos-themed [class*="bg-black/"][class*="text-zinc-200"]:not([data-keep-colors]),
            .fadeos-themed [class*="bg-black/"][class*="text-white"]:not([data-keep-colors]) {
              color: #FFFFFF !important;
            }
            .fadeos-themed [class*="text-zinc-400"]:not([data-keep-colors]):not([data-keep-colors] *) {
              color: #475569 !important;
            }
            .fadeos-themed [class*="text-zinc-500"]:not([data-keep-colors]):not([data-keep-colors] *) {
              color: #64748B !important;
            }
            .fadeos-themed [class*="bg-zinc-900"]:not([data-keep-colors]):not([data-keep-colors] *),
            .fadeos-themed [class*="bg-zinc-950"]:not([data-keep-colors]):not([data-keep-colors] *),
            .fadeos-themed [class*="bg-zinc-800"]:not([data-keep-colors]):not([data-keep-colors] *) {
              background-color: ${activePal.sidebar} !important;
            }
            .fadeos-themed [class*="hover:bg-zinc-800"]:hover,
            .fadeos-themed [class*="hover:bg-[#18181B]"]:hover {
              background-color: ${activePal.accentSoft} !important;
            }
            .fadeos-themed [class*="hover:text-zinc-100"]:hover,
            .fadeos-themed [class*="hover:text-white"]:hover {
              color: #0F172A !important;
            }
            .fadeos-themed input:not([type="color"]):not([type="checkbox"]):not([type="radio"]),
            .fadeos-themed select,
            .fadeos-themed textarea {
              background-color: #FFFFFF !important;
              color: #0F172A !important;
              border-color: ${activePal.border} !important;
            }
            .fadeos-themed input::placeholder,
            .fadeos-themed textarea::placeholder {
              color: #94A3B8 !important;
            }
            .fadeos-themed [class*="text-emerald-200"]:not([data-keep-colors]),
            .fadeos-themed [class*="text-emerald-300"]:not([data-keep-colors]),
            .fadeos-themed [class*="text-emerald-400"]:not([data-keep-colors]) {
              color: #047857 !important;
            }
            .fadeos-themed [class*="text-rose-200"]:not([data-keep-colors]),
            .fadeos-themed [class*="text-rose-300"]:not([data-keep-colors]),
            .fadeos-themed [class*="text-rose-400"]:not([data-keep-colors]),
            .fadeos-themed [class*="text-red-200"]:not([data-keep-colors]),
            .fadeos-themed [class*="text-red-300"]:not([data-keep-colors]),
            .fadeos-themed [class*="text-red-400"]:not([data-keep-colors]) {
              color: #BE123C !important;
            }
            .fadeos-themed [class*="text-amber-200"]:not([data-keep-colors]),
            .fadeos-themed [class*="text-amber-300"]:not([data-keep-colors]),
            .fadeos-themed [class*="text-amber-400"]:not([data-keep-colors]) {
              color: #B45309 !important;
            }
            .fadeos-themed [class*="text-sky-200"]:not([data-keep-colors]),
            .fadeos-themed [class*="text-sky-300"]:not([data-keep-colors]),
            .fadeos-themed [class*="text-sky-400"]:not([data-keep-colors]) {
              color: #0369A1 !important;
            }
            .fadeos-themed [class*="text-blue-200"]:not([data-keep-colors]),
            .fadeos-themed [class*="text-blue-300"]:not([data-keep-colors]),
            .fadeos-themed [class*="text-blue-400"]:not([data-keep-colors]) {
              color: #1D4ED8 !important;
            }
            .fadeos-themed [class*="text-cyan-200"]:not([data-keep-colors]),
            .fadeos-themed [class*="text-cyan-300"]:not([data-keep-colors]),
            .fadeos-themed [class*="text-cyan-400"]:not([data-keep-colors]) {
              color: #0E7490 !important;
            }
            .fadeos-themed [class*="text-teal-200"]:not([data-keep-colors]),
            .fadeos-themed [class*="text-teal-300"]:not([data-keep-colors]),
            .fadeos-themed [class*="text-teal-400"]:not([data-keep-colors]) {
              color: #0F766E !important;
            }
            .fadeos-themed [class*="text-pink-200"]:not([data-keep-colors]),
            .fadeos-themed [class*="text-pink-300"]:not([data-keep-colors]),
            .fadeos-themed [class*="text-pink-400"]:not([data-keep-colors]),
            .fadeos-themed [class*="text-fuchsia-200"]:not([data-keep-colors]),
            .fadeos-themed [class*="text-fuchsia-300"]:not([data-keep-colors]),
            .fadeos-themed [class*="text-fuchsia-400"]:not([data-keep-colors]) {
              color: #BE185D !important;
            }
            .fadeos-themed [class*="text-purple-200"]:not([data-keep-colors]),
            .fadeos-themed [class*="text-purple-300"]:not([data-keep-colors]),
            .fadeos-themed [class*="text-purple-400"]:not([data-keep-colors]),
            .fadeos-themed [class*="text-violet-200"]:not([data-keep-colors]),
            .fadeos-themed [class*="text-violet-300"]:not([data-keep-colors]),
            .fadeos-themed [class*="text-violet-400"]:not([data-keep-colors]) {
              color: #6D28D9 !important;
            }
            .fadeos-themed [class*="text-indigo-200"]:not([data-keep-colors]),
            .fadeos-themed [class*="text-indigo-300"]:not([data-keep-colors]),
            .fadeos-themed [class*="text-indigo-400"]:not([data-keep-colors]) {
              color: #4338CA !important;
            }
            .fadeos-themed [class*="text-orange-200"]:not([data-keep-colors]),
            .fadeos-themed [class*="text-orange-300"]:not([data-keep-colors]),
            .fadeos-themed [class*="text-orange-400"]:not([data-keep-colors]) {
              color: #C2410C !important;
            }
          ` : ''}
        `}</style>
      )}
      {/* Mobile Sidebar Overlay */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      {/* Fixed Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-[#27272A] bg-[#121215] transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="flex items-center justify-between border-b border-[#27272A] px-5 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            {activeTenant.logoUrl || platformBrand.logoUrl ? (
              <img
                src={activeTenant.logoUrl || platformBrand.logoUrl}
                alt={activeTenant.name}
                className="h-9 w-9 shrink-0 rounded-xl object-cover border border-yellow-500/50"
              />
            ) : (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EAB308] text-zinc-950">
                <Scissors className="h-5 w-5" />
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-bold leading-tight text-white">{activeTenant.name}</p>
              <p className="mt-0.5 truncate text-[11px] text-zinc-400">{activeTenant.city || 'Panel de Gestión'}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-4 pt-3">
          <InstallAppButton variant="sidebar" appName={activeTenant.name} logoUrl={activeTenant.logoUrl} accentColor={activePal.accent} installUrl={activeTenant?.slug ? `/panel/${encodeURIComponent(activeTenant.slug)}` : ""} />
        </div>

        {/* Multi-barbershop / Active Branch selector */}
        <div className="border-b border-[#27272A] px-4 py-3">
          <div className="mb-1.5 flex items-center justify-between">
            <label className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              <Building2 className="h-3 w-3 text-yellow-500" />
              {tenants.length > 1 ? `Sede activa (${tenants.length})` : bizCopy.sidebarLabel}
            </label>
            <span className="rounded bg-yellow-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-yellow-400">
              {activeTenant.invoiceSeries || 'B001'}
            </span>
          </div>
          {tenants.length > 1 ? (
            <select
              value={activeTenantId}
              onChange={(e) => handleSwitchTenant(e.target.value)}
              className="w-full rounded-lg border border-[#27272A] bg-[#18181B] px-2.5 py-2 text-xs font-semibold text-zinc-100 focus:border-yellow-500 focus:outline-none"
            >
              {tenants.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.invoiceSeries || 'B001'})
                </option>
              ))}
            </select>
          ) : (
            <div className="flex items-center gap-2 rounded-lg border border-[#27272A] bg-[#18181B] px-2.5 py-2">
              {activeTenant.logoUrl ? (
                <img src={activeTenant.logoUrl} alt="" className="h-6 w-6 rounded-md object-cover border border-yellow-500/40" />
              ) : null}
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-zinc-100">{activeTenant.name}</p>
                <p className="truncate text-[10px] text-zinc-500">{activeTenant.city}</p>
              </div>
            </div>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            Menú Principal
          </p>
          {mainNav.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  setMobileNavOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-yellow-500/15 text-yellow-400 border border-yellow-500/30'
                    : 'text-zinc-400 hover:bg-[#18181B] hover:text-zinc-100 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`h-4 w-4 ${active ? 'text-yellow-400' : 'text-zinc-500'}`} />
                  {item.label}
                </span>
                {item.badge && (
                  <span className="rounded-full bg-yellow-500/20 px-2 py-0.5 text-[11px] font-bold text-yellow-400">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          <div className="pt-4">
            <div className="flex items-center justify-between px-2.5 pb-1.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                Automatización
              </p>
              <span className="rounded bg-yellow-500 px-1.5 py-0.5 text-[10px] font-bold text-zinc-950">
                PRO
              </span>
            </div>
            {proNav.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSection(item.id);
                    setMobileNavOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-yellow-500/15 text-yellow-400 border border-yellow-500/30'
                      : 'text-zinc-400 hover:bg-[#18181B] hover:text-zinc-100 border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className={`h-4 w-4 ${active ? 'text-yellow-400' : 'text-yellow-500/70'}`} />
                    {item.label}
                  </span>
                  <span className="rounded border border-yellow-500/30 bg-yellow-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-yellow-400">
                    PRO
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* User Footer */}
        <div className="border-t border-[#27272A] p-3 space-y-2">
          <div className="flex items-center justify-between rounded-lg bg-[#18181B] px-3 py-2.5 border border-[#27272A]">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-zinc-200">{currentUser.name}</p>
              <p className="truncate text-[11px] text-zinc-500">{currentUser.email}</p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                title="Cambiar contraseña"
                onClick={() => {
                  setPwdError('');
                  setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
                  setPasswordModalOpen(true);
                }}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-yellow-400 cursor-pointer"
              >
                <KeyRound className="h-4 w-4" />
              </button>
              <button
                type="button"
                title="Cerrar sesión"
                onClick={() => {
                  void apiCall('/api/auth/logout', 'POST');
                  setLoginEmail('');
                  setLoginPassword('');
                  setIsAuthenticated(false);
                }}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-rose-400 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setPwdError('');
              setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
              setPasswordModalOpen(true);
            }}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#27272A] bg-[#121215] px-3 py-1.5 text-[11px] font-semibold text-zinc-300 hover:border-yellow-500/40 hover:text-yellow-400 transition-colors cursor-pointer"
          >
            <KeyRound className="h-3.5 w-3.5" />
            Cambiar contraseña
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-[#27272A] bg-[#0B0B0D]/90 px-4 py-3.5 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="rounded-lg border border-[#27272A] bg-[#18181B] p-2 text-zinc-300 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h2 className="text-lg font-bold text-white sm:text-xl">{currentMeta.title}</h2>
              <p className="text-xs text-zinc-400">{currentMeta.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleVoiceAlert}
              title={voiceAlertEnabled ? 'Alerta de voz activa para nuevas reservas (clic para silenciar)' : 'Alerta de voz silenciada (clic para activar)'}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                voiceAlertEnabled
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                  : 'border-[#27272A] bg-[#18181B] text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {voiceAlertEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              <span className="hidden sm:inline">{voiceAlertEnabled ? 'Voz activa' : 'Voz off'}</span>
            </button>
            {section === 'tienda' && (
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="relative inline-flex items-center gap-2 rounded-lg border border-[#27272A] bg-[#18181B] hover:border-yellow-500/40 px-3.5 py-2 text-xs font-semibold text-zinc-200 cursor-pointer"
              >
                <ShoppingCart className="h-4 w-4 text-yellow-400" />
                Carrito
                {cartDetails.count > 0 && (
                  <span className="rounded-full bg-[#EAB308] px-1.5 py-0.5 text-[10px] font-bold text-zinc-950">
                    {cartDetails.count}
                  </span>
                )}
              </button>
            )}
            {currentMeta.ctaLabel && currentMeta.onCta && (
              <button
                type="button"
                onClick={currentMeta.onCta}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#EAB308] hover:bg-[#FACC15] px-4 py-2 text-xs font-bold text-zinc-950 transition-colors cursor-pointer sm:text-sm"
              >
                {currentMeta.ctaLabel}
              </button>
            )}
          </div>
        </header>

        {subscription?.status === 'expiring' && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/35 bg-amber-500/15 px-4 py-2.5 text-xs text-amber-200 sm:px-6">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-amber-400" />
              <span>
                <strong>Aviso de membresía:</strong>{' '}
                {subscription.daysLeft === 0
                  ? `Tu membresía vence hoy (${formatYmdPe(subscription.endsAt)}).`
                  : `Tu membresía vence en ${subscription.daysLeft} ${subscription.daysLeft === 1 ? 'día' : 'días'} (${formatYmdPe(subscription.endsAt)}).`}{' '}
                Realiza tu pago a tiempo para evitar la suspensión del sistema.
              </span>
            </div>
            {buildSupportWaLink(
              `Hola, quiero renovar la membresía de "${activeTenant.name}" en ${platformBrand.siteName} (vence el ${formatYmdPe(subscription.endsAt)}).`
            ) && (
              <a
                href={buildSupportWaLink(
                  `Hola, quiero renovar la membresía de "${activeTenant.name}" en ${platformBrand.siteName} (vence el ${formatYmdPe(subscription.endsAt)}).`
                )}
                target="_blank"
                rel="noreferrer"
                className="shrink-0 rounded-lg bg-[#EAB308] hover:bg-[#FACC15] px-3 py-1 font-bold text-zinc-950"
              >
                Renovar por WhatsApp
              </a>
            )}
          </div>
        )}

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 space-y-6">
          {/* ============================================================== */}
          {/* 1. DASHBOARD                                                   */}
          {/* ============================================================== */}
          {section === 'dashboard' && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <KpiCard
                  title="Ingresos del mes"
                  value={formatPEN(billingStats.monthTotal)}
                  icon={DollarSign}
                  subtitle={`Hoy: ${formatPEN(billingStats.todayTotal)}`}
                />
                <KpiCard
                  title="Reservas de hoy"
                  value={String(realDashboard.todayBookings.length)}
                  icon={CalendarDays}
                  subtitle={`${realDashboard.activeBarbersCount} barberos activos`}
                />
                <KpiCard
                  title="Clientes totales"
                  value={String(clients.length)}
                  icon={UserCheck}
                  subtitle={`${realDashboard.totalValidBookings} turnos registrados`}
                />
                <KpiCard
                  title="Ocupación hoy"
                  value={`${realDashboard.occupancyPct}%`}
                  icon={TrendingUp}
                  subtitle={`${realDashboard.completedTodayCount} completadas hoy`}
                />
              </div>

              <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                {/* Revenue Line Chart */}
                <div className="rounded-xl border border-[#27272A] bg-[#18181B] p-5">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-white">Evolución de Ingresos</h3>
                      <p className="text-xs text-zinc-400">Servicios de barbería + tienda online (últimos 6 meses)</p>
                    </div>
                    <span className="rounded-md bg-yellow-500/10 border border-yellow-500/20 px-2 py-1 text-xs font-medium text-yellow-400">
                      PEN (S/)
                    </span>
                  </div>
                  <div className="relative h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={realDashboard.revenueSeries}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#27272A" />
                        <XAxis dataKey="month" stroke="#71717A" fontSize={12} />
                        <YAxis stroke="#71717A" fontSize={12} />
                        <Tooltip
                          contentStyle={{ backgroundColor: '#121215', border: '1px solid #27272A', borderRadius: '8px', color: '#F4F4F5' }}
                        />
                        <Line type="monotone" dataKey="ingresos" name="Servicios (S/)" stroke={activePal.accent} strokeWidth={3} dot={{ r: 4, fill: '#FACC15' }} />
                        <Line type="monotone" dataKey="tienda" name="Tienda Online (S/)" stroke="#38BDF8" strokeWidth={2} dot={{ r: 3, fill: '#38BDF8' }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Bookings Bar Chart */}
                <div className="rounded-xl border border-[#27272A] bg-[#18181B] p-5">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-white">Volumen de Reservas por Día</h3>
                      <p className="text-xs text-zinc-400">Distribución semanal de turnos atendidos</p>
                    </div>
                    <span className="text-xs text-zinc-400">Total: {realDashboard.totalValidBookings} turnos</span>
                  </div>
                  <div className="relative h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={realDashboard.weeklyBookings}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#27272A" />
                        <XAxis dataKey="day" stroke="#71717A" fontSize={12} />
                        <YAxis stroke="#71717A" fontSize={12} />
                        <Tooltip
                          contentStyle={{ backgroundColor: '#121215', border: '1px solid #27272A', borderRadius: '8px', color: '#F4F4F5' }}
                        />
                        <Bar dataKey="reservas" name="Reservas" fill={activePal.accent} radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Quick Summary Row */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2 rounded-xl border border-[#27272A] bg-[#18181B] p-5">
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-white">Próximas Reservas de Hoy</h3>
                    <button
                      type="button"
                      onClick={() => setSection('reservas')}
                      className="text-xs font-medium text-yellow-400 hover:text-yellow-300 cursor-pointer"
                    >
                      Ver todas →
                    </button>
                  </div>
                  <div className="space-y-2.5">
                    {realDashboard.todayBookings.length === 0 ? (
                      <div className="rounded-lg border border-[#27272A] bg-[#121215] px-4 py-6 text-center text-xs text-zinc-400">
                        Sin reservas registradas para hoy ({todayLima}).
                      </div>
                    ) : realDashboard.todayBookings.slice(0, 5).map((b) => (
                      <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#27272A] bg-[#121215] px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span className="rounded-md bg-yellow-500/15 px-2.5 py-1 text-xs font-bold text-yellow-400">
                            {b.time}
                          </span>
                          <div>
                            <p className="text-sm font-medium text-zinc-100">{b.clientName}</p>
                            <p className="text-xs text-zinc-400">{b.serviceName} · con {b.barberName}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-semibold text-zinc-200">{formatPEN(b.price)}</span>
                          <StatusBadge status={b.status} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-[#27272A] bg-[#18181B] p-5">
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-white">Accesos Rápidos SaaS</h3>
                  </div>
                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={() => setSection('catalogo')}
                      className="flex w-full items-center justify-between rounded-lg border border-[#27272A] bg-[#121215] p-3 text-left hover:border-yellow-500/40 cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5 text-sm text-zinc-200">
                        <Scissors className="h-4 w-4 text-yellow-400" />
                        Catálogo ({services.filter((s) => s.active).length} servicios)
                      </span>
                      <ChevronRight className="h-4 w-4 text-zinc-500" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSection('tienda')}
                      className="flex w-full items-center justify-between rounded-lg border border-[#27272A] bg-[#121215] p-3 text-left hover:border-yellow-500/40 cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5 text-sm text-zinc-200">
                        <ShoppingBag className="h-4 w-4 text-yellow-400" />
                        Tienda ({products.length} productos)
                      </span>
                      <ChevronRight className="h-4 w-4 text-zinc-500" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSection('redes')}
                      className="flex w-full items-center justify-between rounded-lg border border-[#27272A] bg-[#121215] p-3 text-left hover:border-yellow-500/40 cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5 text-sm text-zinc-200">
                        <Share2 className="h-4 w-4 text-yellow-400" />
                        Redes ({socials.filter((s) => s.active).length} activas)
                      </span>
                      <ChevronRight className="h-4 w-4 text-zinc-500" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSection('agente-ia')}
                      className="flex w-full items-center justify-between rounded-lg border border-yellow-500/30 bg-yellow-500/10 p-3 text-left hover:bg-yellow-500/15 cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5 text-sm font-medium text-yellow-300">
                        <Bot className="h-4 w-4 text-yellow-400" />
                        Probar Agente de IA
                      </span>
                      <ChevronRight className="h-4 w-4 text-yellow-400" />
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ============================================================== */}
          {/* 2. RESERVAS                                                    */}
          {/* ============================================================== */}
          {section === 'reservas' && (
            <div className="space-y-4">
              {['owner', 'admin', 'dueño'].includes(String(currentUser.role || 'owner').toLowerCase()) && (
                <div className="flex flex-wrap items-end justify-between gap-3 rounded-xl border border-[#27272A] bg-[#18181B] p-4">
                  <div className="flex flex-wrap items-end gap-3">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-zinc-400">Apertura</label>
                      <input
                        type="time"
                        value={agentConfig.openTime}
                        onChange={(e) => setAgentConfig({ ...agentConfig, openTime: e.target.value })}
                        className="rounded-lg border border-[#27272A] bg-[#121215] px-2.5 py-1.5 text-xs font-semibold text-zinc-100"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-zinc-400">Cierre</label>
                      <input
                        type="time"
                        value={agentConfig.closeTime}
                        onChange={(e) => setAgentConfig({ ...agentConfig, closeTime: e.target.value })}
                        className="rounded-lg border border-[#27272A] bg-[#121215] px-2.5 py-1.5 text-xs font-semibold text-zinc-100"
                      />
                    </div>
                    <label className="inline-flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={agentConfig.lunchEnabled !== false}
                        onChange={(e) => setAgentConfig({ ...agentConfig, lunchEnabled: e.target.checked })}
                        className="h-3.5 w-3.5 accent-amber-500"
                      />
                      Hora de refrigerio
                    </label>
                    {agentConfig.lunchEnabled !== false && (
                      <>
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-zinc-400">Inicio refrigerio</label>
                          <input
                            type="time"
                            value={agentConfig.lunchStart || '13:00'}
                            onChange={(e) => setAgentConfig({ ...agentConfig, lunchStart: e.target.value })}
                            className="rounded-lg border border-[#27272A] bg-[#121215] px-2.5 py-1.5 text-xs font-semibold text-zinc-100"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-zinc-400">Fin refrigerio</label>
                          <input
                            type="time"
                            value={agentConfig.lunchEnd || '14:00'}
                            onChange={(e) => setAgentConfig({ ...agentConfig, lunchEnd: e.target.value })}
                            className="rounded-lg border border-[#27272A] bg-[#121215] px-2.5 py-1.5 text-xs font-semibold text-zinc-100"
                          />
                        </div>
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      void apiCall('/api/agent', 'POST', { ...agentConfig, tenantId: activeTenantId });
                      showToast('Horario de atención y refrigerio guardado');
                    }}
                    className="rounded-lg bg-[#EAB308] hover:bg-[#FACC15] px-3.5 py-2 text-xs font-bold text-zinc-950 cursor-pointer"
                  >
                    Guardar horario
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#27272A] bg-[#18181B] p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Filter className="h-4 w-4 text-zinc-400 mr-1" />
                  {(['Todas', 'Confirmada', 'Pendiente', 'Completada', 'Cancelada'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setBookingFilter(st)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        bookingFilter === st
                          ? 'bg-[#EAB308] text-zinc-950'
                          : 'bg-[#121215] text-zinc-400 border border-[#27272A] hover:text-zinc-100'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-300">
                    <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                    En vivo (5s)
                  </span>
                  <button
                    type="button"
                    onClick={testVoiceAlert}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Probar voz
                  </button>
                  {bookingFilter !== 'Todas' && (
                    <button
                      type="button"
                      onClick={() => setBookingFilter('Todas')}
                      className="text-xs font-medium text-zinc-400 hover:text-yellow-400 cursor-pointer"
                    >
                      Limpiar filtros
                    </button>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[#27272A] bg-[#18181B]">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#27272A] bg-[#121215] text-xs uppercase text-zinc-400">
                    <tr>
                      <th className="px-4 py-3.5">Cliente</th>
                      <th className="px-4 py-3.5">{bizCopy.staffSingular}</th>
                      <th className="px-4 py-3.5">Fecha / Hora</th>
                      <th className="px-4 py-3.5">Servicio</th>
                      <th className="px-4 py-3.5">Precio</th>
                      <th className="px-4 py-3.5">Estado</th>
                      <th className="px-4 py-3.5 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#27272A]">
                    {filteredBookings.map((b) => {
                      const clientPhone = getBookingClientPhone(b);
                      const waUrl = buildBookingWhatsAppUrl(b);
                      return (
                      <tr key={b.id} className="hover:bg-zinc-900/50">
                        <td className="px-4 py-3.5">
                          <div className="font-medium text-zinc-100">{b.clientName}</div>
                          {clientPhone && <div className="text-[11px] text-zinc-400">{clientPhone}</div>}
                        </td>
                        <td className="px-4 py-3.5 text-zinc-300">{b.barberName}</td>
                        <td className="px-4 py-3.5 text-zinc-300">
                          <span className="font-mono text-xs">{b.date}</span> · <span className="text-yellow-400 font-semibold">{b.time}</span>
                        </td>
                        <td className="px-4 py-3.5 text-zinc-300">{b.serviceName}</td>
                        <td className="px-4 py-3.5 font-semibold text-zinc-100">{formatPEN(b.price)}</td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={b.status} />
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            {b.status !== 'Confirmada' && b.status !== 'Completada' && (
                              <button
                                type="button"
                                onClick={() => handleBookingStatus(b.id, 'Confirmada')}
                                title="Confirmar reserva al recibir el adelanto"
                                className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/20 px-2.5 py-1 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/30 cursor-pointer"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Confirmar reserva
                              </button>
                            )}
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noreferrer"
                              title={clientPhone ? `Enviar mensaje de WhatsApp a ${clientPhone}` : 'Abrir WhatsApp con mensaje prellenado'}
                              className="inline-flex items-center gap-1 rounded-md border border-[#25D366]/40 bg-[#25D366]/15 px-2.5 py-1 text-xs font-semibold text-[#4ade80] hover:bg-[#25D366]/25 cursor-pointer"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              WhatsApp
                            </a>
                            {b.status !== 'Completada' && b.status !== 'Cancelada' && (
                              <button
                                type="button"
                                onClick={() => handleBookingStatus(b.id, 'Completada')}
                                className="rounded-md border border-sky-500/30 bg-sky-500/10 px-2 py-1 text-xs font-medium text-sky-400 hover:bg-sky-500/20 cursor-pointer"
                              >
                                Completar
                              </button>
                            )}
                            {b.status !== 'Completada' && b.status !== 'Cancelada' && (
                              <button
                                type="button"
                                onClick={() => handleBookingStatus(b.id, 'Cancelada')}
                                className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-xs font-medium text-amber-400 hover:bg-amber-500/20 cursor-pointer"
                              >
                                Anular
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteBooking(b.id, b.clientName)}
                              title="Eliminar reserva definitivamente"
                              className="inline-flex items-center gap-1 rounded-md border border-rose-500/30 bg-rose-500/10 px-2 py-1 text-xs font-medium text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Eliminar
                            </button>
                          </div>
                        </td>
                      </tr>
                      );
                    })}
                    {filteredBookings.length === 0 && (
                      <tr>
                        <td colSpan={7} className="px-4 py-10 text-center text-zinc-500">
                          No hay reservas con el filtro seleccionado.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 3. CALENDARIO                                                  */}
          {/* ============================================================== */}
          {section === 'calendario' && (
            <div className="space-y-6">
              <div className="rounded-xl border border-[#27272A] bg-[#18181B] p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-base font-bold text-white">
                    {monthNames[calMonth]} {calYear}
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (calMonth === 0) {
                          setCalMonth(11);
                          setCalYear((y) => y - 1);
                        } else setCalMonth((m) => m - 1);
                      }}
                      className="rounded-lg border border-[#27272A] bg-[#121215] p-2 text-zinc-300 hover:border-yellow-500/40 cursor-pointer"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCalYear(2026);
                        setCalMonth(11);
                        setSelectedDay('2026-12-24');
                      }}
                      className="rounded-lg border border-[#27272A] bg-[#121215] px-3 py-1.5 text-xs font-medium text-zinc-300 hover:text-yellow-400 cursor-pointer"
                    >
                      Hoy
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (calMonth === 11) {
                          setCalMonth(0);
                          setCalYear((y) => y + 1);
                        } else setCalMonth((m) => m + 1);
                      }}
                      className="rounded-lg border border-[#27272A] bg-[#121215] p-2 text-zinc-300 hover:border-yellow-500/40 cursor-pointer"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-2 text-center text-xs font-semibold text-zinc-500 pb-2">
                  {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => (
                    <div key={d}>{d}</div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-2">
                  {calendarDays.map((cell, idx) => {
                    if (!cell.dateStr) return <div key={`empty-${idx}`} className="h-16 sm:h-20 rounded-lg bg-[#121215]/40" />;
                    const dayBookings = bookingsByDate[cell.dateStr] || [];
                    const isSelected = selectedDay === cell.dateStr;
                    return (
                      <button
                        key={cell.dateStr}
                        type="button"
                        onClick={() => setSelectedDay(cell.dateStr!)}
                        className={`flex h-16 sm:h-20 flex-col items-start justify-between rounded-lg border p-2 text-left transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-yellow-500 bg-yellow-500/15'
                            : 'border-[#27272A] bg-[#121215] hover:border-zinc-600'
                        }`}
                      >
                        <span className={`text-xs font-bold ${isSelected ? 'text-yellow-400' : 'text-zinc-200'}`}>
                          {cell.dayNum}
                        </span>
                        {dayBookings.length > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-yellow-500/20 px-2 py-0.5 text-[10px] font-bold text-yellow-400">
                            {dayBookings.length} {dayBookings.length === 1 ? 'turno' : 'turnos'}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Selected Day Agenda */}
              <div className="rounded-xl border border-[#27272A] bg-[#18181B] p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-white">Reservas del {selectedDay}</h3>
                    <p className="text-xs text-zinc-400">
                      {(bookingsByDate[selectedDay] || []).length} turno(s) programados para esta fecha
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setNewBooking((prev) => ({ ...prev, date: selectedDay }));
                      setBookingModalOpen(true);
                    }}
                    className="rounded-lg border border-yellow-500/40 bg-yellow-500/10 px-3 py-1.5 text-xs font-semibold text-yellow-400 hover:bg-yellow-500/20 cursor-pointer"
                  >
                    + Agendar este día
                  </button>
                </div>

                {(bookingsByDate[selectedDay] || []).length === 0 ? (
                  <p className="rounded-lg border border-dashed border-[#27272A] py-8 text-center text-sm text-zinc-500">
                    No hay turnos agendados para el {selectedDay}.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {(bookingsByDate[selectedDay] || [])
                      .slice()
                      .sort((a, b) => a.time.localeCompare(b.time))
                      .map((b) => (
                        <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#27272A] bg-[#121215] px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="flex items-center gap-1.5 rounded-md bg-yellow-500/15 px-2.5 py-1.5 text-xs font-bold text-yellow-400">
                              <Clock className="h-3.5 w-3.5" />
                              {b.time}
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-zinc-100">{b.clientName}</p>
                              <p className="text-xs text-zinc-400">
                                {b.serviceName} · {bizCopy.staffSingular}: <span className="text-zinc-200">{b.barberName}</span>
                              </p>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-zinc-200">{formatPEN(b.price)}</span>
                            <StatusBadge status={b.status} />
                            {b.status !== 'Confirmada' && b.status !== 'Completada' && (
                              <button
                                type="button"
                                onClick={() => handleBookingStatus(b.id, 'Confirmada')}
                                className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/20 px-2 py-1 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/30 cursor-pointer"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Confirmar
                              </button>
                            )}
                            <a
                              href={buildBookingWhatsAppUrl(b)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-md border border-[#25D366]/40 bg-[#25D366]/15 px-2 py-1 text-xs font-semibold text-[#4ade80] hover:bg-[#25D366]/25 cursor-pointer"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              WhatsApp
                            </a>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 4. CATÁLOGO DE CORTES (ADMINISTRABLE)                          */}
          {/* ============================================================== */}
          {section === 'catalogo' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#27272A] bg-[#18181B] px-4 py-3">
                <p className="text-xs text-zinc-400">
                  Carga servicios uno por uno o importa todo tu catálogo desde Excel.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => downloadExcelTemplate('services')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#121215] hover:border-emerald-500/40 px-3 py-1.5 text-xs font-semibold text-zinc-200 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5 text-emerald-400" /> Plantilla Excel
                  </button>
                  <button
                    type="button"
                    onClick={() => setExcelImportMode('services')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 px-3 py-1.5 text-xs font-bold text-emerald-300 cursor-pointer"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" /> Importar Excel
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {services.map((srv) => (
                <div
                  key={srv.id}
                  className={`flex flex-col justify-between rounded-xl border bg-[#18181B] overflow-hidden transition-colors ${
                    srv.active ? 'border-[#27272A] hover:border-yellow-500/40' : 'border-zinc-800/70 opacity-65'
                  }`}
                >
                  {srv.imageUrl && srv.imageUrl.trim() ? (
                    <div className="relative h-40 w-full overflow-hidden border-b border-[#27272A] bg-zinc-900">
                      <img
                        src={srv.imageUrl}
                        alt={srv.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/80 to-transparent" />
                      <div className="absolute left-3 top-3 flex items-center gap-1.5">
                        <span className="rounded-md bg-black/65 border border-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-100 backdrop-blur">
                          {srv.category}
                        </span>
                        {srv.popular && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-yellow-500 px-2 py-0.5 text-[10px] font-bold text-zinc-950">
                            <Star className="h-3 w-3 fill-current" /> Popular
                          </span>
                        )}
                      </div>
                    </div>
                  ) : null}
                  <div className={`${srv.imageUrl && srv.imageUrl.trim() ? 'bg-[#18181B]' : `bg-gradient-to-br ${srv.accent}`} border-b border-[#27272A] p-5`}>
                    {!(srv.imageUrl && srv.imageUrl.trim()) && (
                      <div className="flex items-center justify-between mb-3">
                        <span className="rounded-md bg-black/40 border border-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-200">
                          {srv.category}
                        </span>
                        {srv.popular && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-yellow-500 px-2 py-0.5 text-[10px] font-bold text-zinc-950">
                            <Star className="h-3 w-3 fill-current" /> Popular
                          </span>
                        )}
                      </div>
                    )}
                    <h3 className="text-lg font-bold text-white">{srv.name}</h3>
                    {srv.description && srv.description.trim() && (
                      <p className="mt-1 text-xs text-zinc-300 leading-relaxed">{srv.description}</p>
                    )}
                  </div>

                  <div className="p-5 flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-2xl font-bold text-yellow-400">{Number(srv.price) > 0 ? formatPEN(srv.price) : 'A consultar'}</p>
                        <p className="text-xs text-zinc-400 flex items-center gap-1 mt-0.5">
                          <Clock className="h-3.5 w-3.5" /> {srv.durationMin} min
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-zinc-400">{srv.active ? 'Visible' : 'Oculto'}</span>
                        <ToggleSwitch
                          checked={srv.active}
                          label={`Activar ${srv.name}`}
                          onChange={(next) => {
                            const updated = { ...srv, active: next };
                            setServices((prev) => prev.map((x) => (x.id === srv.id ? updated : x)));
                            void apiCall('/api/services', 'POST', { ...updated, tenantId: activeTenantId });
                            showToast(`${srv.name} ${next ? 'activado' : 'ocultado'}`);
                          }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2 border-t border-[#27272A] pt-3">
                      <button
                        type="button"
                        onClick={() => openEditServiceModal(srv)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#27272A] bg-[#121215] py-2 text-xs font-semibold text-zinc-200 hover:border-yellow-500/40 cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setNewBooking((prev) => ({ ...prev, serviceId: srv.id }));
                          setBookingModalOpen(true);
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-yellow-500/15 border border-yellow-500/30 py-2 text-xs font-semibold text-yellow-400 hover:bg-yellow-500/25 cursor-pointer"
                      >
                        <CalendarDays className="h-3.5 w-3.5" /> Reservar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteService(srv.id)}
                        className="rounded-lg border border-[#27272A] bg-[#121215] p-2 text-zinc-400 hover:text-rose-400 hover:border-rose-500/30 cursor-pointer"
                        title="Eliminar"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 5. TIENDA ONLINE (PRODUCTOS DE BARBERÍA)                       */}
          {/* ============================================================== */}
          {section === 'tienda' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#27272A] bg-[#18181B] p-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setStoreTab('tienda')}
                    className={`rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                      storeTab === 'tienda' ? 'bg-[#EAB308] text-zinc-950' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Vista Tienda Online
                  </button>
                  <button
                    type="button"
                    onClick={() => setStoreTab('admin')}
                    className={`rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                      storeTab === 'admin' ? 'bg-[#EAB308] text-zinc-950' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Administrar Inventario ({products.length})
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => downloadExcelTemplate('products')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#121215] hover:border-emerald-500/40 px-3 py-1.5 text-xs font-semibold text-zinc-200 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5 text-emerald-400" /> Plantilla Excel
                  </button>
                  <button
                    type="button"
                    onClick={() => setExcelImportMode('products')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 px-3 py-1.5 text-xs font-bold text-emerald-300 cursor-pointer"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" /> Importar Excel
                  </button>
                </div>

                {storeTab === 'tienda' && (
                  <div className="flex w-full flex-wrap items-center gap-1.5 pt-1">
                    {['Todos', ...Array.from(new Set(products.map((p) => p.category).filter(Boolean)))].map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setStoreCategory(cat)}
                        className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                          storeCategory === cat
                            ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/40'
                            : 'bg-[#121215] text-zinc-400 border border-[#27272A]'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {storeTab === 'tienda' ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {products
                    .filter((p) => p.active && (storeCategory === 'Todos' || p.category === storeCategory))
                    .map((p) => (
                      <div key={p.id} className="flex flex-col justify-between rounded-xl border border-[#27272A] bg-[#18181B] p-5 hover:border-yellow-500/40 transition-colors">
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="rounded-md bg-[#121215] border border-[#27272A] px-2 py-0.5 text-[11px] font-medium text-zinc-400">
                              {p.category}
                            </span>
                            {p.tag && (
                              <span className="rounded-full bg-yellow-500/15 border border-yellow-500/30 px-2 py-0.5 text-[10px] font-bold text-yellow-400">
                                {p.tag}
                              </span>
                            )}
                          </div>
                          <div className="my-4 flex h-40 items-center justify-center overflow-hidden rounded-xl border border-[#27272A] bg-gradient-to-br from-zinc-900 to-[#121215]">
                            {p.imageUrl ? (
                              <img
                                src={p.imageUrl}
                                alt={p.name}
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <Package className="h-9 w-9 text-yellow-500/80" />
                            )}
                          </div>
                          <h3 className="text-base font-bold text-white">{p.name}</h3>
                          <p className="mt-1 text-xs text-zinc-400">{p.description}</p>
                        </div>

                        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#27272A] pt-4">
                          <div>
                            <p className="text-xl font-bold text-yellow-400">{formatPEN(p.price)}</p>
                            <p className="text-[11px] text-zinc-500">{p.stock} disponibles</p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditProductModal(p)}
                              title="Editar producto, precio, descripción o foto"
                              className="inline-flex items-center gap-1 rounded-lg border border-[#27272A] bg-[#121215] hover:border-yellow-500/40 px-2.5 py-2 text-xs font-semibold text-zinc-200 cursor-pointer"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              Editar
                            </button>
                            <button
                              type="button"
                              disabled={p.stock <= 0}
                              onClick={() => handleAddToCart(p.id)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#EAB308] hover:bg-[#FACC15] disabled:opacity-40 px-3.5 py-2 text-xs font-bold text-zinc-950 cursor-pointer"
                            >
                              <ShoppingCart className="h-3.5 w-3.5" />
                              Agregar
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-[#27272A] bg-[#18181B]">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[#27272A] bg-[#121215] text-xs uppercase text-zinc-400">
                      <tr>
                        <th className="px-4 py-3">Producto</th>
                        <th className="px-4 py-3">Categoría</th>
                        <th className="px-4 py-3">Precio</th>
                        <th className="px-4 py-3">Stock</th>
                        <th className="px-4 py-3">Estado</th>
                        <th className="px-4 py-3 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#27272A]">
                      {products.map((p) => (
                        <tr key={p.id}>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#27272A] bg-[#121215]">
                                {p.imageUrl ? (
                                  <img src={p.imageUrl} alt={p.name} referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                                ) : (
                                  <Package className="h-4 w-4 text-yellow-500/70" />
                                )}
                              </div>
                              <div>
                                <div className="font-medium text-zinc-100">{p.name}</div>
                                {p.description && <div className="max-w-[240px] truncate text-[11px] text-zinc-400">{p.description}</div>}
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-zinc-400">{p.category}</td>
                          <td className="px-4 py-3 font-semibold text-yellow-400">{formatPEN(p.price)}</td>
                          <td className="px-4 py-3">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handlePersistProductPatch({ ...p, stock: Math.max(0, p.stock - 1) })}
                                className="h-6 w-6 rounded border border-[#27272A] bg-[#121215] text-xs hover:border-yellow-500 cursor-pointer"
                              >
                                -
                              </button>
                              <span className="w-8 text-center font-mono text-xs">{p.stock}</span>
                              <button
                                type="button"
                                onClick={() => handlePersistProductPatch({ ...p, stock: p.stock + 1 })}
                                className="h-6 w-6 rounded border border-[#27272A] bg-[#121215] text-xs hover:border-yellow-500 cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <ToggleSwitch
                              checked={p.active}
                              onChange={(next) => handlePersistProductPatch({ ...p, active: next })}
                            />
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditProductModal(p)}
                                title="Editar producto"
                                className="inline-flex items-center gap-1 rounded-lg border border-[#27272A] bg-[#121215] hover:border-yellow-500/40 px-2.5 py-1 text-xs font-medium text-zinc-200 cursor-pointer"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                                Editar
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteProduct(p)}
                                title="Eliminar producto"
                                className="rounded-lg p-1.5 text-zinc-400 hover:text-rose-400 cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* 6. REDES SOCIALES (LINK HUB ADMINISTRABLE)                     */}
          {/* ============================================================== */}
          {section === 'diseno' && (
            <ThemeDesigner
              shopName={activeTenant.name}
              slug={activeTenant.slug}
              onToast={showToast}
              onProfileUpdated={(updated) => {
                setTenants((prev) =>
                  prev.map((t) =>
                    t.id === activeTenantId
                      ? { ...t, name: updated.name, city: updated.city, logoUrl: updated.logoUrl, invoiceSeries: updated.invoiceSeries }
                      : t
                  )
                );
                if (updated.panelPalette && updated.panelPalette in PANEL_PALETTES) {
                  setPanelPalette(updated.panelPalette);
                }
              }}
            />
          )}

          {section === 'fidelizacion' && (
            <LoyaltyModule
              shopName={activeTenant.name}
              slug={activeTenant.slug}
              logoUrl={activeTenant.logoUrl}
              city={activeTenant.city}
              onToast={showToast}
            />
          )}

          {section === 'resenas' && (
            <ReviewsModule
              shopName={activeTenant.name}
              slug={activeTenant.slug}
              logoUrl={activeTenant.logoUrl}
              city={activeTenant.city}
              onToast={showToast}
            />
          )}

          {section === 'redes' && (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
              <div className="xl:col-span-2 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-yellow-500/30 bg-yellow-500/10 p-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-yellow-400">
                      Tu enlace público Link-in-Bio
                    </p>
                    <p className="mt-1 font-mono text-sm text-white">
                      /b/{activeTenant.slug}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(`${typeof window !== 'undefined' ? window.location.origin : 'https://tu-app.vercel.app'}/b/${activeTenant.slug}`, () => {
                        setCopiedBioLink(true);
                        showToast('Enlace público copiado');
                        setTimeout(() => setCopiedBioLink(false), 2000);
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#EAB308] hover:bg-[#FACC15] px-3.5 py-2 text-xs font-bold text-zinc-950 cursor-pointer"
                  >
                    {copiedBioLink ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    {copiedBioLink ? 'Copiado' : 'Copiar enlace'}
                  </button>
                </div>

                <div className="space-y-3">
                  {socials.map((soc) => (
                    <div key={soc.id} className="rounded-xl border border-[#27272A] bg-[#18181B] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#27272A] bg-[#121215]">
                            {renderSocialIcon(soc.platform)}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-white">{soc.label}</p>
                            <p className="text-xs text-zinc-400">{soc.platform} · {soc.clicks} clics este mes</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <ToggleSwitch
                            checked={soc.active}
                            onChange={(next) => {
                              const updated = { ...soc, active: next };
                              setSocials((prev) => prev.map((x) => (x.id === soc.id ? updated : x)));
                              void fetch('/api/socials', {
                                method: 'POST',
                                credentials: 'include',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify(updated),
                              });
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setSocials((prev) => prev.filter((x) => x.id !== soc.id));
                              void fetch(`/api/socials?id=${encodeURIComponent(soc.id)}`, {
                                method: 'DELETE',
                                credentials: 'include',
                              });
                              showToast('Enlace eliminado', 'info');
                            }}
                            className="rounded-lg p-1.5 text-zinc-500 hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <input
                          type="text"
                          value={soc.handle}
                          onChange={(e) =>
                            setSocials((prev) => prev.map((x) => (x.id === soc.id ? { ...x, handle: e.target.value } : x)))
                          }
                          onBlur={(e) => {
                            void fetch('/api/socials', {
                              method: 'POST',
                              credentials: 'include',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ ...soc, handle: e.target.value }),
                            });
                          }}
                          placeholder="@usuario"
                          className="rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-xs text-zinc-200 focus:border-yellow-500 focus:outline-none"
                        />
                        <input
                          type="url"
                          value={soc.url}
                          onChange={(e) =>
                            setSocials((prev) => prev.map((x) => (x.id === soc.id ? { ...x, url: e.target.value } : x)))
                          }
                          onBlur={(e) => {
                            void fetch('/api/socials', {
                              method: 'POST',
                              credentials: 'include',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ ...soc, url: e.target.value }),
                            });
                          }}
                          placeholder="https://..."
                          className="rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-xs text-zinc-200 focus:border-yellow-500 focus:outline-none"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Mobile Link-in-Bio Preview */}
              <div className="rounded-2xl border border-[#27272A] bg-[#121215] p-5 flex flex-col items-center">
                <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Vista previa móvil (Link-in-Bio)
                </p>
                <div className="w-full max-w-[300px] rounded-[28px] border-4 border-zinc-800 bg-[#0B0B0D] p-5 shadow-2xl">
                  <div className="flex flex-col items-center text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EAB308] text-zinc-950">
                      <Scissors className="h-7 w-7" />
                    </div>
                    <h4 className="mt-3 text-base font-bold text-white">{activeTenant.name}</h4>
                    <p className="text-[11px] text-zinc-400">{activeTenant.city}</p>
                  </div>

                  <div className="mt-5 space-y-2.5">
                    <button
                      type="button"
                      onClick={() => setBookingModalOpen(true)}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#EAB308] py-2.5 text-xs font-bold text-zinc-950 cursor-pointer"
                    >
                      <CalendarDays className="h-4 w-4" /> Reservar Turno Ahora
                    </button>
                    <button
                      type="button"
                      onClick={() => setSection('tienda')}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-yellow-500/40 bg-yellow-500/10 py-2.5 text-xs font-semibold text-yellow-300 cursor-pointer"
                    >
                      <ShoppingBag className="h-4 w-4" /> Ver Tienda Online
                    </button>

                    <div className="pt-2 space-y-2">
                      {socials
                        .filter((s) => s.active)
                        .map((s) => (
                          <a
                            key={s.id}
                            href={s.url}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center justify-between rounded-xl border border-[#27272A] bg-[#18181B] px-3.5 py-2.5 text-xs text-zinc-200 hover:border-yellow-500/40"
                          >
                            <span className="flex items-center gap-2.5">
                              {renderSocialIcon(s.platform)}
                              <span className="font-medium">{s.label}</span>
                            </span>
                            <ExternalLink className="h-3.5 w-3.5 text-zinc-500" />
                          </a>
                        ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 7. GESTIÓN DE EQUIPO                                           */}
          {/* ============================================================== */}
          {section === 'equipo' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <KpiCard title={`${bizCopy.staffPlural} Activos`} value={`${teamStats.active}/${barbers.length}`} icon={Users} subtitle="En turno hoy" />
                <KpiCard title="Rating Promedio" value={teamStats.avgRating.toFixed(1)} icon={Star} subtitle={`${teamStats.totalReviews} reseñas totales`} />
                <KpiCard title="Ingresos Hoy" value={formatPEN(teamStats.revToday)} icon={DollarSign} subtitle="Turnos de hoy" />
                <KpiCard title="Comisiones Hoy" value={formatPEN(teamStats.commToday)} icon={Award} subtitle={`Promedio ${teamStats.avgCommPct.toFixed(1)}%`} />
              </div>

              <div className="flex items-center gap-2 border-b border-[#27272A] pb-3">
                {(
                  [
                    { id: 'equipo', label: 'Mi Equipo' },
                    { id: 'asistencia', label: 'Asistencia' },
                    { id: 'comisiones', label: 'Comisiones' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTeamTab(t.id)}
                    className={`rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer ${
                      teamTab === t.id
                        ? 'bg-[#EAB308] text-zinc-950'
                        : 'bg-[#18181B] text-zinc-400 border border-[#27272A] hover:text-zinc-100'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {teamTab === 'equipo' && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {barbers.map((b) => (
                    <div key={b.id} className="rounded-xl border border-[#27272A] bg-[#18181B] p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3.5">
                          {b.imageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={b.imageUrl}
                              alt={b.name}
                              className="h-12 w-12 rounded-xl border border-[#27272A] object-cover"
                            />
                          ) : (
                            <div className={`flex h-12 w-12 items-center justify-center rounded-xl border text-base font-bold ${b.avatarBg}`}>
                              {b.initials}
                            </div>
                          )}
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-base font-bold text-white">{b.name}</h3>
                              {b.accountEmail && (
                                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                                  Acceso Mi Cola
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-zinc-400">{b.specialty}</p>
                            <div className="mt-1 flex items-center gap-1 text-xs text-yellow-400">
                              <Star className="h-3.5 w-3.5 fill-current" />
                              <span className="font-semibold">{b.rating.toFixed(1)}</span>
                              <span className="text-zinc-500">({b.reviews} reseñas)</span>
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const next = b.status === 'Disponible' ? 'Ocupado' : 'Disponible';
                            setBarbers((prev) => prev.map((x) => (x.id === b.id ? { ...x, status: next } : x)));
                            void apiCall('/api/barbers', 'PATCH', { id: b.id, status: next });
                            showToast(`${b.name} marcado como ${next}`);
                          }}
                          className={`rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer ${
                            b.status === 'Disponible'
                              ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-400'
                              : 'border-amber-500/30 bg-amber-500/15 text-amber-400'
                          }`}
                        >
                          {b.status}
                        </button>
                      </div>

                      <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg border border-[#27272A] bg-[#121215] p-3 text-center">
                        <div>
                          <p className="text-[11px] text-zinc-500">Reservas hoy</p>
                          <p className="text-sm font-bold text-white">{b.bookingsToday}</p>
                        </div>
                        <div>
                          <p className="text-[11px] text-zinc-500">Ingresos hoy</p>
                          <p className="text-sm font-bold text-yellow-400">{formatPEN(b.revenueToday)}</p>
                        </div>
                        <div>
                          <p className="text-[11px] text-zinc-500">Comisión</p>
                          <p className="text-sm font-bold text-zinc-200">{b.commissionPct}%</p>
                        </div>
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#27272A]/80 pt-3">
                        <span className="text-[11px] text-zinc-500 truncate">
                          {b.accountEmail ? `Usuario: ${b.accountEmail}` : `Turno: ${b.shift}`}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingBarber(b);
                              setBarberModalOpen(true);
                            }}
                            className="rounded-lg border border-[#27272A] bg-[#121215] hover:border-[#EAB308]/50 px-3 py-1.5 text-xs font-semibold text-zinc-200 cursor-pointer"
                          >
                            Editar / Foto
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              if (!window.confirm(`¿Eliminar a ${b.name} del equipo?`)) return;
                              const res = await fetch(`/api/barbers?id=${encodeURIComponent(b.id)}`, { method: 'DELETE' });
                              if (res.ok) {
                                setBarbers((prev) => prev.filter((x) => x.id !== b.id));
                                showToast(`${b.name} eliminado del equipo`, 'info');
                              } else {
                                showToast('No se pudo eliminar el barbero', 'info');
                              }
                            }}
                            className="rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 px-2.5 py-1.5 text-xs font-semibold text-rose-300 cursor-pointer"
                          >
                            Eliminar
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {teamTab === 'asistencia' && (
                <div className="overflow-x-auto rounded-xl border border-[#27272A] bg-[#18181B]">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[#27272A] bg-[#121215] text-xs uppercase text-zinc-400">
                      <tr>
                        <th className="px-4 py-3">Barbero</th>
                        <th className="px-4 py-3">Turno</th>
                        <th className="px-4 py-3">Hora Entrada</th>
                        <th className="px-4 py-3">Estado</th>
                        <th className="px-4 py-3 text-right">Cambiar</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#27272A]">
                      {barbers.map((b) => (
                        <tr key={b.id}>
                          <td className="px-4 py-3 font-medium text-white">{b.name}</td>
                          <td className="px-4 py-3 text-zinc-400">{b.shift}</td>
                          <td className="px-4 py-3 font-mono text-xs text-zinc-300">{b.checkIn}</td>
                          <td className="px-4 py-3">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                b.attendance === 'Presente'
                                  ? 'bg-emerald-500/15 text-emerald-400'
                                  : b.attendance === 'Tarde'
                                  ? 'bg-amber-500/15 text-amber-400'
                                  : 'bg-zinc-700 text-zinc-300'
                              }`}
                            >
                              {b.attendance}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <select
                              value={b.attendance}
                              onChange={(e) =>
                                setBarbers((prev) =>
                                  prev.map((x) => (x.id === b.id ? { ...x, attendance: e.target.value as Barber['attendance'] } : x))
                                )
                              }
                              className="rounded-md border border-[#27272A] bg-[#121215] px-2 py-1 text-xs text-zinc-200"
                            >
                              <option value="Presente">Presente</option>
                              <option value="Tarde">Tarde</option>
                              <option value="Descanso">Descanso</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {teamTab === 'comisiones' && (
                <div className="overflow-x-auto rounded-xl border border-[#27272A] bg-[#18181B]">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[#27272A] bg-[#121215] text-xs uppercase text-zinc-400">
                      <tr>
                        <th className="px-4 py-3">Barbero</th>
                        <th className="px-4 py-3">Ventas Hoy</th>
                        <th className="px-4 py-3">% Comisión</th>
                        <th className="px-4 py-3">A Pagar</th>
                        <th className="px-4 py-3 text-right">Estado Pago</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#27272A]">
                      {barbers.map((b) => {
                        const comm = (b.revenueToday * b.commissionPct) / 100;
                        return (
                          <tr key={b.id}>
                            <td className="px-4 py-3 font-medium text-white">{b.name}</td>
                            <td className="px-4 py-3 text-zinc-300">{formatPEN(b.revenueToday)}</td>
                            <td className="px-4 py-3 text-zinc-300">{b.commissionPct}%</td>
                            <td className="px-4 py-3 font-bold text-yellow-400">{formatPEN(comm)}</td>
                            <td className="px-4 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  setBarbers((prev) =>
                                    prev.map((x) => (x.id === b.id ? { ...x, commissionPaid: !x.commissionPaid } : x))
                                  );
                                  showToast(`Comisión de ${b.name} actualizada`);
                                }}
                                className={`rounded-lg px-3 py-1 text-xs font-semibold cursor-pointer ${
                                  b.commissionPaid
                                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                    : 'bg-yellow-500 text-zinc-950'
                                }`}
                              >
                                {b.commissionPaid ? 'Pagada ✓' : 'Marcar Pagada'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* 8. FACTURACIÓN                                                 */}
          {/* ============================================================== */}
          {section === 'facturacion' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <KpiCard title="Ingresos Hoy" value={formatPEN(billingStats.todayTotal)} icon={DollarSign} subtitle="Boletas pagadas hoy" />
                <KpiCard title="Ingresos del Mes" value={formatPEN(billingStats.monthTotal)} icon={TrendingUp} subtitle="Mes en curso" />
                <KpiCard title="Pendiente de Cobro" value={formatPEN(billingStats.pendingTotal)} positive={false} icon={AlertCircle} subtitle="Por cobrar" />
                <KpiCard title="Total Facturado" value={formatPEN(billingStats.grandTotal)} icon={Receipt} subtitle={`${invoices.length} comprobantes`} />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBillingTab('facturas')}
                    className={`rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer ${
                      billingTab === 'facturas' ? 'bg-[#EAB308] text-zinc-950' : 'bg-[#18181B] text-zinc-400 border border-[#27272A]'
                    }`}
                  >
                    Facturas
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillingTab('reportes')}
                    className={`rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer ${
                      billingTab === 'reportes' ? 'bg-[#EAB308] text-zinc-950' : 'bg-[#18181B] text-zinc-400 border border-[#27272A]'
                    }`}
                  >
                    Reportes
                  </button>
                </div>

                {billingTab === 'facturas' && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(['Todas', 'Pagada', 'Pendiente', 'Vencida', 'Anulada'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setInvoiceFilter(st)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                          invoiceFilter === st
                            ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/40'
                            : 'bg-[#18181B] text-zinc-400 border border-[#27272A]'
                        }`}
                      >
                        {st === 'Pagada' ? 'Pagadas' : st === 'Pendiente' ? 'Pendientes' : st === 'Vencida' ? 'Vencidas' : st === 'Anulada' ? 'Anuladas' : 'Todas'}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {billingTab === 'facturas' ? (
                <div className="overflow-x-auto rounded-xl border border-[#27272A] bg-[#18181B]">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[#27272A] bg-[#121215] text-xs uppercase text-zinc-400">
                      <tr>
                        <th className="px-4 py-3.5">N° Factura</th>
                        <th className="px-4 py-3.5">Cliente</th>
                        <th className="px-4 py-3.5">Fecha</th>
                        <th className="px-4 py-3.5">Monto</th>
                        <th className="px-4 py-3.5">Estado</th>
                        <th className="px-4 py-3.5">Método de pago</th>
                        <th className="px-4 py-3.5 text-right">PDF</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#27272A]">
                      {filteredInvoices.map((inv) => {
                        const isTestVoucher = /^PRU-/i.test(inv.number);
                        const series = (activeTenant.invoiceSeries || 'B001').toUpperCase();
                        const invSeq = getSeriesSeq(inv.number, series);
                        const isLatestInSeries = !isTestVoucher && invSeq > 0 && invSeq === latestSeriesSeq;
                        const isOwnerUser = ['owner', 'admin', 'dueño'].includes(String(currentUser.role || '').toLowerCase());
                        const canDelete = isOwnerUser && (isTestVoucher || isLatestInSeries);
                        return (
                        <tr key={inv.id} className={`hover:bg-zinc-900/50 ${inv.status === 'Anulada' ? 'opacity-60' : ''}`}>
                          <td className="px-4 py-3.5 font-mono text-xs font-bold text-yellow-400">
                            <div className="flex items-center gap-1.5">
                              <span>{inv.number}</span>
                              {isTestVoucher && (
                                <span className="rounded bg-amber-500/15 border border-amber-500/35 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-300">
                                  Prueba
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="font-medium text-zinc-100">{inv.clientName}</p>
                            <p className="text-xs text-zinc-500">{inv.concept}</p>
                          </td>
                          <td className="px-4 py-3.5 font-mono text-xs text-zinc-400">{inv.date}</td>
                          <td className="px-4 py-3.5 font-bold text-zinc-100">{formatPEN(inv.amount)}</td>
                          <td className="px-4 py-3.5">
                            <StatusBadge status={inv.status} />
                          </td>
                          <td className="px-4 py-3.5 text-zinc-300">
                            <span className="inline-flex items-center gap-1.5 text-xs">
                              <CreditCard className="h-3.5 w-3.5 text-zinc-500" />
                              {inv.paymentMethod}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  const matchedClient = clients.find(
                                    (c) => c.name.trim().toLowerCase() === inv.clientName.trim().toLowerCase()
                                  );
                                  openInvoiceWhatsApp(
                                    inv,
                                    activeTenant.name,
                                    agentConfig.address || activeTenant.city,
                                    activeTenant.slug,
                                    matchedClient?.phone
                                  );
                                  showToast(`Abriendo WhatsApp con ${inv.number}`);
                                }}
                                title="Enviar comprobante por WhatsApp"
                                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-1.5 text-xs font-semibold text-emerald-400 hover:bg-emerald-500/25 cursor-pointer"
                              >
                                <MessageSquare className="h-3.5 w-3.5" />
                                WhatsApp
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const matchedClient = clients.find(
                                    (c) => c.name.trim().toLowerCase() === inv.clientName.trim().toLowerCase()
                                  );
                                  downloadInvoicePdf(inv, activeTenant.name, agentConfig.address || activeTenant.city, activeTenant.logoUrl, activeTenant.slug, matchedClient?.phone);
                                  showToast(`Abriendo voucher ${inv.number}`);
                                }}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-yellow-500/30 bg-yellow-500/10 px-3 py-1.5 text-xs font-semibold text-yellow-400 hover:bg-yellow-500/20 cursor-pointer"
                              >
                                <Download className="h-3.5 w-3.5" />
                                Voucher
                              </button>
                              {inv.status !== 'Anulada' && !isTestVoucher && (
                                <button
                                  type="button"
                                  onClick={() => void handleVoidInvoice(inv)}
                                  title="Anular comprobante manteniendo el correlativo sin huecos"
                                  className="inline-flex items-center gap-1 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 cursor-pointer"
                                >
                                  Anular
                                </button>
                              )}
                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteInvoice(inv)}
                                  title={isTestVoucher ? 'Eliminar comprobante de prueba' : 'Eliminar último comprobante y retroceder correlativo'}
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-500/35 bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  Eliminar
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <div className="rounded-xl border border-[#27272A] bg-[#18181B] p-5">
                    <h3 className="mb-4 text-sm font-semibold text-white">Ingresos por Método de Pago</h3>
                    <div className="relative h-72 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={paymentBreakdown} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={95} label>
                            {paymentBreakdown.map((_, idx) => (
                              <Cell key={idx} fill={['#EAB308', '#10B981', '#38BDF8', '#A855F7'][idx % 4]} />
                            ))}
                          </Pie>
                          <Tooltip contentStyle={{ backgroundColor: '#121215', border: '1px solid #27272A', borderRadius: '8px' }} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#27272A] bg-[#18181B] p-5 space-y-3">
                    <h3 className="text-sm font-semibold text-white">Desglose Financiero</h3>
                    {paymentBreakdown.map((item) => (
                      <div key={item.name} className="flex items-center justify-between rounded-lg border border-[#27272A] bg-[#121215] px-4 py-3">
                        <span className="text-sm text-zinc-300">{item.name}</span>
                        <span className="text-sm font-bold text-yellow-400">{formatPEN(item.value)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* 9. CLIENTES (CRM)                                              */}
          {/* ============================================================== */}
          {section === 'clientes' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <KpiCard title="Total Clientes" value={String(clientStats.total)} delta="+9.2%" icon={Users} />
                <KpiCard title="Visitas Este Mes" value={String(clientStats.visitsMonth)} delta="+14%" icon={CalendarDays} />
                <KpiCard title="Gasto Promedio" value={formatPEN(clientStats.avgSpend)} icon={DollarSign} />
                <KpiCard title="Rating Promedio" value={clientStats.avgRating.toFixed(1)} icon={Star} />
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  value={clientQuery}
                  onChange={(e) => setClientQuery(e.target.value)}
                  placeholder="Buscar cliente por nombre, correo o teléfono..."
                  className="w-full rounded-xl border border-[#27272A] bg-[#18181B] py-2.5 pl-10 pr-4 text-sm text-zinc-100 placeholder-zinc-500 focus:border-yellow-500 focus:outline-none"
                />
              </div>

              <div className="overflow-x-auto rounded-xl border border-[#27272A] bg-[#18181B]">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#27272A] bg-[#121215] text-xs uppercase text-zinc-400">
                    <tr>
                      <th className="px-4 py-3.5">Cliente</th>
                      <th className="px-4 py-3.5">Teléfono</th>
                      <th className="px-4 py-3.5">Total Visitas</th>
                      <th className="px-4 py-3.5">Última Visita</th>
                      <th className="px-4 py-3.5">Total Gastado</th>
                      <th className="px-4 py-3.5">Rating</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#27272A]">
                    {filteredClients.map((c) => (
                      <tr key={c.id} className="hover:bg-zinc-900/50">
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-zinc-100">{c.name}</p>
                          <p className="text-xs text-zinc-500">{c.email}</p>
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs text-zinc-300">{c.phone}</td>
                        <td className="px-4 py-3.5 font-semibold text-zinc-200">{c.visits}</td>
                        <td className="px-4 py-3.5 font-mono text-xs text-zinc-400">{c.lastVisit}</td>
                        <td className="px-4 py-3.5 font-bold text-yellow-400">{formatPEN(c.totalSpent)}</td>
                        <td className="px-4 py-3.5">
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-yellow-400">
                            <Star className="h-3.5 w-3.5 fill-current" />
                            {c.rating.toFixed(1)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 10. AGENTE DE IA (PRO)                                         */}
          {/* ============================================================== */}
          {section === 'agente-ia' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#27272A] pb-3">
                <div className="flex items-center gap-2">
                  {(
                    [
                      { id: 'config', label: 'Configuración', icon: Sliders },
                      { id: 'preview', label: 'Vista previa', icon: MessageCircle },
                      { id: 'stats', label: 'Estadísticas', icon: BarChart3 },
                    ] as const
                  ).map((t) => {
                    const Icon = t.icon;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setAiTab(t.id)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer ${
                          aiTab === t.id
                            ? 'bg-[#EAB308] text-zinc-950'
                            : 'bg-[#18181B] text-zinc-400 border border-[#27272A] hover:text-white'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {t.label}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => setWebhookModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 text-xs font-medium text-zinc-300 hover:border-yellow-500/40 cursor-pointer"
                >
                  <Code2 className="h-3.5 w-3.5 text-yellow-400" />
                  Ver JSON / Webhook n8n
                </button>
              </div>

              {aiTab === 'config' && (
                <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                  {/* Left Column */}
                  <div className="space-y-6">
                    <div className="rounded-xl border border-[#27272A] bg-[#18181B] p-5 space-y-4">
                      <h3 className="text-sm font-bold text-white">Información del negocio</h3>
                      <div>
                        <label className="mb-1 block text-xs text-zinc-400">Nombre del negocio</label>
                        <input
                          type="text"
                          value={agentConfig.businessName}
                          onChange={(e) => setAgentConfig({ ...agentConfig, businessName: e.target.value })}
                          className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100 focus:border-yellow-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-zinc-400">Descripción</label>
                        <textarea
                          rows={3}
                          value={agentConfig.description}
                          onChange={(e) => setAgentConfig({ ...agentConfig, description: e.target.value })}
                          className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100 focus:border-yellow-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-zinc-400">Dirección</label>
                        <input
                          type="text"
                          value={agentConfig.address}
                          onChange={(e) => setAgentConfig({ ...agentConfig, address: e.target.value })}
                          className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100 focus:border-yellow-500 focus:outline-none"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="mb-1 block text-xs text-zinc-400">Horario de apertura</label>
                          <input
                            type="time"
                            value={agentConfig.openTime}
                            onChange={(e) => setAgentConfig({ ...agentConfig, openTime: e.target.value })}
                            className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100 focus:border-yellow-500 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs text-zinc-400">Horario de cierre</label>
                          <input
                            type="time"
                            value={agentConfig.closeTime}
                            onChange={(e) => setAgentConfig({ ...agentConfig, closeTime: e.target.value })}
                            className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100 focus:border-yellow-500 focus:outline-none"
                          />
                        </div>
                      </div>
                      <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3.5 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="text-xs font-bold text-amber-300">Horario de almuerzo (bloquea reservas)</p>
                            <p className="text-[11px] text-zinc-400">
                              No se podrán agendar citas dentro de este rango en tu página pública.
                            </p>
                          </div>
                          <label className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-200 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={agentConfig.lunchEnabled !== false}
                              onChange={(e) => setAgentConfig({ ...agentConfig, lunchEnabled: e.target.checked })}
                              className="h-4 w-4 accent-yellow-500"
                            />
                            Activo
                          </label>
                        </div>
                        {agentConfig.lunchEnabled !== false && (
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="mb-1 block text-xs text-zinc-400">Inicio almuerzo</label>
                              <input
                                type="time"
                                value={agentConfig.lunchStart || '13:00'}
                                onChange={(e) => setAgentConfig({ ...agentConfig, lunchStart: e.target.value })}
                                className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100 focus:border-yellow-500 focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-xs text-zinc-400">Fin almuerzo</label>
                              <input
                                type="time"
                                value={agentConfig.lunchEnd || '14:00'}
                                onChange={(e) => setAgentConfig({ ...agentConfig, lunchEnd: e.target.value })}
                                className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100 focus:border-yellow-500 focus:outline-none"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#27272A] bg-[#18181B] p-5 space-y-4">
                      <h3 className="text-sm font-bold text-white">Personalidad del agente</h3>
                      <div className="grid grid-cols-3 gap-2.5">
                        {(['Profesional', 'Amigable', 'Casual'] as AgentTone[]).map((tone) => (
                          <button
                            key={tone}
                            type="button"
                            onClick={() => setAgentConfig({ ...agentConfig, tone })}
                            className={`rounded-xl border p-3 text-center text-xs font-semibold transition-colors cursor-pointer ${
                              agentConfig.tone === tone
                                ? 'border-yellow-500 bg-yellow-500/15 text-yellow-400'
                                : 'border-[#27272A] bg-[#121215] text-zinc-400 hover:text-zinc-200'
                            }`}
                          >
                            {tone}
                          </button>
                        ))}
                      </div>
                      <div>
                        <label className="mb-1 flex items-center justify-between text-xs text-zinc-400">
                          <span>Mensaje de bienvenida</span>
                          <span className="font-mono text-[11px] text-yellow-400">{'{{nombre_negocio}}'}</span>
                        </label>
                        <textarea
                          rows={3}
                          value={agentConfig.welcomeMessage}
                          onChange={(e) => setAgentConfig({ ...agentConfig, welcomeMessage: e.target.value })}
                          className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100 focus:border-yellow-500 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Right Column */}
                  <div className="space-y-6">
                    <div className="rounded-xl border border-[#27272A] bg-[#18181B] p-5 space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-white">Servicios y precios</h3>
                        <span className="text-[11px] text-zinc-500">Sincronizado con Catálogo</span>
                      </div>

                      <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                        {services.map((s) => (
                          <div key={s.id} className="flex items-center justify-between gap-2 rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2.5">
                            <input
                              type="text"
                              value={s.name}
                              onChange={(e) =>
                                setServices((prev) => prev.map((x) => (x.id === s.id ? { ...x, name: e.target.value } : x)))
                              }
                              className="flex-1 bg-transparent text-xs font-medium text-zinc-100 focus:outline-none"
                            />
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-zinc-500">S/</span>
                              <input
                                type="number"
                                value={s.price}
                                onChange={(e) =>
                                  setServices((prev) =>
                                    prev.map((x) => (x.id === s.id ? { ...x, price: Math.max(0, Number(e.target.value) || 0) } : x))
                                  )
                                }
                                className="w-16 rounded border border-[#27272A] bg-[#18181B] px-2 py-1 text-right text-xs font-bold text-yellow-400 focus:border-yellow-500 focus:outline-none"
                              />
                              <ToggleSwitch
                                checked={s.active}
                                onChange={(next) => setServices((prev) => prev.map((x) => (x.id === s.id ? { ...x, active: next } : x)))}
                              />
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="flex items-center gap-2 pt-2 border-t border-[#27272A]">
                        <input
                          type="text"
                          value={newAiServiceName}
                          onChange={(e) => setNewAiServiceName(e.target.value)}
                          placeholder="Nuevo servicio..."
                          className="flex-1 rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-xs text-zinc-100 focus:border-yellow-500 focus:outline-none"
                        />
                        <input
                          type="number"
                          value={newAiServicePrice}
                          onChange={(e) => setNewAiServicePrice(e.target.value)}
                          placeholder="S/"
                          className="w-20 rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-xs text-zinc-100 focus:border-yellow-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!newAiServiceName.trim()) return;
                            setServices((prev) => [
                              ...prev,
                              {
                                id: `srv-${Date.now()}`,
                                name: newAiServiceName.trim(),
                                category: 'Cortes',
                                price: Math.max(1, Number(newAiServicePrice) || 40),
                                durationMin: 30,
                                description: 'Servicio agregado desde Agente de IA.',
                                active: true,
                                accent: 'from-yellow-500/20 to-amber-500/5',
                              },
                            ]);
                            setNewAiServiceName('');
                            setNewAiServicePrice('');
                            showToast('Servicio agregado');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#EAB308] hover:bg-[#FACC15] px-3 py-2 text-xs font-bold text-zinc-950 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" /> Agregar
                        </button>
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#27272A] bg-[#18181B] p-5 space-y-3.5">
                      <h3 className="text-sm font-bold text-white">Capacidades del agente</h3>
                      {(
                        [
                          { key: 'answerPrices', label: 'Responder consultas de precios y servicios' },
                          { key: 'bookAppointments', label: 'Agendar y confirmar turnos' },
                          { key: 'sendReminders', label: 'Enviar recordatorios de turno' },
                          { key: 'handoffHuman', label: 'Derivar a humano cuando no puede responder' },
                        ] as const
                      ).map((cap) => (
                        <div key={cap.key} className="flex items-center justify-between gap-3 rounded-lg border border-[#27272A] bg-[#121215] px-3.5 py-3">
                          <span className="text-xs font-medium text-zinc-200">{cap.label}</span>
                          <ToggleSwitch
                            checked={agentConfig.capabilities[cap.key]}
                            onChange={(next) =>
                              setAgentConfig((prev) => ({
                                ...prev,
                                capabilities: { ...prev.capabilities, [cap.key]: next },
                              }))
                            }
                          />
                        </div>
                      ))}

                      <button
                        type="button"
                        onClick={handleSaveAgentConfig}
                        className="mt-2 w-full rounded-lg bg-[#EAB308] hover:bg-[#FACC15] py-2.5 text-sm font-bold text-zinc-950 transition-colors cursor-pointer"
                      >
                        Guardar configuración y generar Webhook
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {aiTab === 'preview' && (
                <div className="mx-auto max-w-xl rounded-2xl border border-[#27272A] bg-[#18181B] overflow-hidden">
                  <div className="flex items-center justify-between border-b border-[#27272A] bg-[#121215] px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-yellow-500 text-zinc-950">
                        <Bot className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white">{agentConfig.businessName} · IA</p>
                        <p className="text-[11px] text-emerald-400">En línea · Tono {agentConfig.tone}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setChatMessages([
                          {
                            id: `m-${Date.now()}`,
                            sender: 'bot',
                            text: agentConfig.welcomeMessage.replace(/\{\{nombre_negocio\}\}/g, agentConfig.businessName),
                            time: 'Ahora',
                          },
                        ])
                      }
                      className="rounded-lg border border-[#27272A] p-1.5 text-zinc-400 hover:text-yellow-400 cursor-pointer"
                      title="Reiniciar chat"
                    >
                      <RefreshCw className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="h-96 overflow-y-auto bg-[#0B0B0D] p-4 space-y-3">
                    {chatMessages.map((m) => (
                      <div key={m.id} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[82%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                            m.sender === 'user'
                              ? 'bg-[#EAB308] text-zinc-950 font-medium rounded-br-sm'
                              : 'bg-[#18181B] border border-[#27272A] text-zinc-200 rounded-bl-sm'
                          }`}
                        >
                          {m.text}
                          <span className={`mt-1 block text-[10px] ${m.sender === 'user' ? 'text-zinc-800' : 'text-zinc-500'}`}>
                            {m.time}
                          </span>
                        </div>
                      </div>
                    ))}
                    <div ref={chatEndRef} />
                  </div>

                  <div className="border-t border-[#27272A] bg-[#121215] p-3 space-y-2">
                    <div className="flex flex-wrap gap-1.5">
                      {['¿Cuáles son los precios?', '¿Horario y dirección?', 'Quiero reservar un turno', 'Hablar con un humano'].map((quick) => (
                        <button
                          key={quick}
                          type="button"
                          onClick={() => {
                            const userMsg: ChatMessage = { id: `u-${Date.now()}`, sender: 'user', text: quick, time: 'Ahora' };
                            const botMsg: ChatMessage = { id: `b-${Date.now() + 1}`, sender: 'bot', text: generateBotReply(quick), time: 'Ahora' };
                            setChatMessages((prev) => [...prev, userMsg, botMsg]);
                          }}
                          className="rounded-full border border-[#27272A] bg-[#18181B] px-2.5 py-1 text-[11px] text-zinc-300 hover:border-yellow-500/40 hover:text-yellow-400 cursor-pointer"
                        >
                          {quick}
                        </button>
                      ))}
                    </div>
                    <form onSubmit={handleSendChat} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder="Escribe un mensaje como cliente..."
                        className="flex-1 rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 text-xs text-zinc-100 focus:border-yellow-500 focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-[#EAB308] hover:bg-[#FACC15] p-2 text-zinc-950 cursor-pointer"
                      >
                        <Send className="h-4 w-4" />
                      </button>
                    </form>
                  </div>
                </div>
              )}

              {aiTab === 'stats' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <KpiCard title="Conversaciones (7d)" value="435" delta="+24%" icon={MessageCircle} subtitle="WhatsApp + Instagram" />
                    <KpiCard title="Turnos Agendados por IA" value="164" delta="+31%" icon={CalendarDays} subtitle="37.7% tasa de conversión" />
                    <KpiCard title="Resolución Autónoma" value="91.4%" delta="+3.2%" icon={Bot} subtitle="Solo 8.6% derivado a humano" />
                  </div>
                  <div className="rounded-xl border border-[#27272A] bg-[#18181B] p-5">
                    <h3 className="mb-4 text-sm font-semibold text-white">Chats Atendidos vs. Turnos Confirmados</h3>
                    <div className="relative h-72 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={AI_STATS_SERIES}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#27272A" />
                          <XAxis dataKey="day" stroke="#71717A" fontSize={12} />
                          <YAxis stroke="#71717A" fontSize={12} />
                          <Tooltip contentStyle={{ backgroundColor: '#121215', border: '1px solid #27272A', borderRadius: '8px' }} />
                          <Bar dataKey="chats" name="Conversaciones" fill="#3F3F46" radius={[6, 6, 0, 0]} />
                          <Bar dataKey="turnos" name="Turnos Confirmados" fill={activePal.accent} radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* 11. MARKETING (PRO)                                            */}
          {/* ============================================================== */}
          {section === 'marketing' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <KpiCard title="Mensajes Enviados" value="975" delta="+22%" icon={Megaphone} subtitle="Campañas activas" />
                <KpiCard title="Reservas Generadas" value="151" delta="+19%" icon={CalendarDays} subtitle="15.4% conversión" />
                <KpiCard title="ROI Estimado" value="8.4x" delta="+1.2x" icon={TrendingUp} subtitle="Retorno de inversión" />
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {campaigns.map((cp) => (
                  <div key={cp.id} className="rounded-xl border border-[#27272A] bg-[#18181B] p-5 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="rounded-md bg-yellow-500/15 border border-yellow-500/30 px-2 py-0.5 text-[11px] font-bold text-yellow-400">
                          {cp.channel}
                        </span>
                        <ToggleSwitch
                          checked={cp.active}
                          onChange={(next) => {
                            setCampaigns((prev) => prev.map((x) => (x.id === cp.id ? { ...x, active: next } : x)));
                            showToast(`Campaña ${next ? 'activada' : 'pausada'}`);
                          }}
                        />
                      </div>
                      <h3 className="mt-3 text-base font-bold text-white">{cp.title}</h3>
                      <p className="mt-1 font-mono text-xs text-zinc-400">
                        Cupón: <span className="text-yellow-400 font-bold">{cp.code}</span> · {cp.discountLabel}
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2 rounded-lg border border-[#27272A] bg-[#121215] p-3 text-center">
                      <div>
                        <p className="text-[11px] text-zinc-500">Enviados</p>
                        <p className="text-sm font-bold text-zinc-100">{cp.sent}</p>
                      </div>
                      <div>
                        <p className="text-[11px] text-zinc-500">Convertidos</p>
                        <p className="text-sm font-bold text-emerald-400">{cp.converted}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ================================================================== */}
      {/* MODALS & DRAWERS                                                   */}
      {/* ================================================================== */}

      {/* Modal: Nueva Reserva */}
      {bookingModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#27272A] bg-[#18181B] p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Nueva Reserva</h3>
              <button type="button" onClick={() => setBookingModalOpen(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateBooking} className="space-y-3.5">
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs text-zinc-400">Cliente</label>
                  {clients.length > 0 && (
                    <div className="inline-flex rounded-lg border border-[#27272A] bg-[#121215] p-0.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setNewBooking({ ...newBooking, clientMode: 'existing' })}
                        className={`rounded-md px-2 py-0.5 font-semibold cursor-pointer ${
                          newBooking.clientMode === 'existing' ? 'bg-[#EAB308] text-zinc-950' : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        Registrado
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewBooking({ ...newBooking, clientMode: 'new' })}
                        className={`rounded-md px-2 py-0.5 font-semibold cursor-pointer ${
                          newBooking.clientMode === 'new' ? 'bg-[#EAB308] text-zinc-950' : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        + Nuevo rápido
                      </button>
                    </div>
                  )}
                </div>
                {newBooking.clientMode === 'existing' && clients.length > 0 ? (
                  <select
                    value={newBooking.clientId}
                    onChange={(e) => setNewBooking({ ...newBooking, clientId: e.target.value })}
                    className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100"
                  >
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}{c.phone ? ` (${c.phone})` : ''}</option>
                    ))}
                  </select>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      value={newBooking.quickClientName}
                      onChange={(e) => setNewBooking({ ...newBooking, quickClientName: e.target.value })}
                      placeholder="Nombre del cliente"
                      className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100"
                    />
                    <input
                      type="tel"
                      value={newBooking.quickClientPhone}
                      onChange={(e) => setNewBooking({ ...newBooking, quickClientPhone: e.target.value })}
                      placeholder="WhatsApp (ej. 999888777)"
                      className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100"
                    />
                  </div>
                )}
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">{bizCopy.staffSingular}</label>
                <select
                  value={newBooking.barberId}
                  onChange={(e) => setNewBooking({ ...newBooking, barberId: e.target.value })}
                  className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100"
                >
                  {barbers.map((b) => (
                    <option key={b.id} value={b.id}>{b.name} ({b.status})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Servicio</label>
                <select
                  value={newBooking.serviceId}
                  onChange={(e) => setNewBooking({ ...newBooking, serviceId: e.target.value })}
                  className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100"
                >
                  {services.filter((s) => s.active).map((s) => (
                    <option key={s.id} value={s.id}>{s.name} — {formatPEN(s.price)}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">Fecha</label>
                  <input
                    type="date"
                    value={newBooking.date}
                    onChange={(e) => setNewBooking({ ...newBooking, date: e.target.value })}
                    className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">Hora</label>
                  <input
                    type="time"
                    value={newBooking.time}
                    onChange={(e) => setNewBooking({ ...newBooking, time: e.target.value })}
                    className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100"
                  />
                </div>
              </div>
              {!walkInPaid && (
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">Estado inicial de la reserva</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setNewBooking({ ...newBooking, status: 'Pendiente' })}
                      className={`rounded-lg border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                        newBooking.status === 'Pendiente'
                          ? 'border-amber-400/60 bg-amber-500/15 text-amber-300'
                          : 'border-[#27272A] bg-[#121215] text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      Pendiente (sin adelanto)
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewBooking({ ...newBooking, status: 'Confirmada' })}
                      className={`rounded-lg border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                        newBooking.status === 'Confirmada'
                          ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-300'
                          : 'border-[#27272A] bg-[#121215] text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      Confirmada (con adelanto)
                    </button>
                  </div>
                </div>
              )}
              <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3 space-y-2">
                <label className="flex items-center gap-2 text-xs font-semibold text-emerald-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={walkInPaid}
                    onChange={(e) => setWalkInPaid(e.target.checked)}
                    className="h-4 w-4 rounded accent-emerald-500"
                  />
                  Cliente en local (Ya pagó — enviar directo a la cola del barbero)
                </label>
                {walkInPaid && (
                  <div className="flex items-center gap-2 pt-1">
                    <span className="text-[11px] text-zinc-400">Medio de pago:</span>
                    <select
                      value={walkInMethod}
                      onChange={(e) => setWalkInMethod(e.target.value as PaymentMethod)}
                      className="rounded-lg border border-[#27272A] bg-[#121215] px-2.5 py-1 text-xs text-zinc-100"
                    >
                      <option value="Yape">Yape</option>
                      <option value="Plin">Plin</option>
                      <option value="Efectivo">Efectivo</option>
                      <option value="Tarjeta">Tarjeta</option>
                      <option value="Transferencia">Transferencia</option>
                    </select>
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button type="button" onClick={() => setBookingModalOpen(false)} className="rounded-lg border border-[#27272A] px-4 py-2 text-xs font-medium text-zinc-300 cursor-pointer">
                  Cancelar
                </button>
                <button type="submit" className="rounded-lg bg-[#EAB308] hover:bg-[#FACC15] px-4 py-2 text-xs font-bold text-zinc-950 cursor-pointer">
                  {walkInPaid ? 'Cobrar y Enviar a Cola' : newBooking.status === 'Pendiente' ? 'Registrar Pendiente' : 'Confirmar Reserva'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <BarberModal
        open={barberModalOpen}
        editing={editingBarber}
        onClose={() => {
          setBarberModalOpen(false);
          setEditingBarber(null);
        }}
        onSaved={(saved, isEdit) => {
          if (isEdit) {
            setBarbers((prev) =>
              prev.map((x) =>
                x.id === saved.id
                  ? {
                      ...x,
                      name: saved.name,
                      initials: saved.initials,
                      specialty: saved.specialty,
                      commissionPct: saved.commissionPct,
                      shift: saved.shift,
                      checkIn: saved.checkIn,
                      imageUrl: saved.imageUrl,
                      accountEmail: saved.accountEmail ?? x.accountEmail,
                    }
                  : x
              )
            );
          } else {
            setBarbers((prev) => [...prev, saved]);
          }
        }}
        onToast={showToast}
      />

      {/* Modal: Nuevo / Editar Corte */}
      {serviceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#27272A] bg-[#18181B] p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-white">{editingServiceId ? 'Editar Servicio' : 'Nuevo Servicio'}</h3>
              <button type="button" onClick={() => setServiceModalOpen(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveService} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Nombre del servicio</label>
                <input
                  type="text"
                  required
                  value={serviceForm.name}
                  onChange={(e) => setServiceForm({ ...serviceForm, name: e.target.value })}
                  placeholder="Ej. Taper Fade + Perfilado"
                  className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100"
                />
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div className="col-span-3">
                  <label className="mb-1 block text-xs text-zinc-400">Sección / Categoría (elige o escribe una nueva)</label>
                  <input
                    type="text"
                    required
                    list="service-category-suggestions"
                    value={serviceForm.category}
                    onChange={(e) => setServiceForm({ ...serviceForm, category: e.target.value })}
                    placeholder="Ej. Manicure y Pedicure, Pestañas y Cejas, Faciales, Cabello, Cortes..."
                    className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100"
                  />
                  <datalist id="service-category-suggestions">
                    {Array.from(
                      new Set([
                        ...services.map((x) => x.category).filter(Boolean),
                        'Manicure y Pedicure',
                        'Pestañas y Cejas',
                        'Faciales',
                        'Cabello',
                        'Masajes',
                        'Otros',
                        'Cortes',
                        'Barba',
                        'Combos',
                        'Diseño',
                      ])
                    ).map((cat) => (
                      <option key={cat} value={cat} />
                    ))}
                  </datalist>
                </div>
                <div className="col-span-2">
                  <label className="mb-1 block text-xs text-zinc-400">Precio S/ (0 = A consultar)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    required
                    value={serviceForm.price}
                    onChange={(e) => setServiceForm({ ...serviceForm, price: e.target.value })}
                    className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">Minutos</label>
                  <input
                    type="number"
                    required
                    value={serviceForm.durationMin}
                    onChange={(e) => setServiceForm({ ...serviceForm, durationMin: e.target.value })}
                    className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Descripción</label>
                <textarea
                  rows={2}
                  value={serviceForm.description}
                  onChange={(e) => setServiceForm({ ...serviceForm, description: e.target.value })}
                  placeholder="Detalles del acabado, lavado o productos incluidos..."
                  className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Foto del servicio (subir imagen o pegar URL)</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={serviceForm.imageUrl}
                    onChange={(e) => setServiceForm({ ...serviceForm, imageUrl: e.target.value })}
                    placeholder="https://... o sube una foto"
                    className="flex-1 rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-xs text-zinc-100"
                  />
                  <label className="flex items-center rounded-lg border border-yellow-500/40 bg-yellow-500/10 px-3 py-2 text-xs font-semibold text-yellow-300 hover:bg-yellow-500/20 cursor-pointer">
                    {uploadingImg ? 'Subiendo...' : 'Subir'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void uploadImageFile(f, (url) => setServiceForm((prev) => ({ ...prev, imageUrl: url })));
                      }}
                    />
                  </label>
                </div>
                {serviceForm.imageUrl && (
                  <img src={serviceForm.imageUrl} alt="Vista previa" referrerPolicy="no-referrer" className="mt-2 h-24 w-full rounded-lg object-cover border border-[#27272A]" />
                )}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setServiceModalOpen(false)} className="rounded-lg border border-[#27272A] px-4 py-2 text-xs text-zinc-300 cursor-pointer">
                  Cancelar
                </button>
                <button type="submit" className="rounded-lg bg-[#EAB308] hover:bg-[#FACC15] px-4 py-2 text-xs font-bold text-zinc-950 cursor-pointer">
                  Guardar Servicio
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {excelImportMode && (
        <ExcelBulkImportModal
          mode={excelImportMode}
          tenantId={activeTenantId}
          onClose={() => setExcelImportMode(null)}
          onImported={(createdItems, count) => {
            if (excelImportMode === 'products') {
              setProducts((prev) => [...(createdItems as unknown as Product[]), ...prev]);
              showToast(`${count} producto(s) importados desde Excel`);
            } else {
              setServices((prev) => [...(createdItems as unknown as CutService[]), ...prev]);
              showToast(`${count} servicio(s) importados desde Excel`);
            }
          }}
        />
      )}

      {/* Modal: Nuevo / Editar Producto */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#27272A] bg-[#18181B] p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                {editingProductId ? 'Editar Producto de Tienda' : 'Nuevo Producto de Tienda'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setProductModalOpen(false);
                  setEditingProductId(null);
                }}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveProduct} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Nombre del producto</label>
                <input
                  type="text"
                  required
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  placeholder="Ej. Gel Elegance"
                  className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">Categoría</label>
                  <input
                    type="text"
                    list="product-category-options"
                    value={productForm.category}
                    onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                    placeholder="Ej. Cabello, Barba, Skincare"
                    className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100"
                  />
                  <datalist id="product-category-options">
                    {Array.from(new Set(['Cabello', 'Barba', 'Afeitado', 'Accesorios', 'Skincare', 'Cuidado Personal', ...products.map((x) => x.category).filter(Boolean)])).map((cat) => (
                      <option key={cat} value={cat} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">Etiqueta (opcional)</label>
                  <input
                    type="text"
                    value={productForm.tag}
                    onChange={(e) => setProductForm({ ...productForm, tag: e.target.value })}
                    placeholder="Ej. Nuevo, Oferta, Top"
                    className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">Precio (S/)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={productForm.price}
                    onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                    className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">Stock</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={productForm.stock}
                    onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                    className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Descripción</label>
                <textarea
                  rows={2}
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                  placeholder="Describe beneficios, tamaño o uso del producto..."
                  className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Foto del producto (subir imagen o pegar URL)</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={productForm.imageUrl}
                    onChange={(e) => setProductForm({ ...productForm, imageUrl: e.target.value })}
                    placeholder="https://... o sube una foto"
                    className="flex-1 rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-xs text-zinc-100"
                  />
                  <label className="flex items-center rounded-lg border border-yellow-500/40 bg-yellow-500/10 px-3 py-2 text-xs font-semibold text-yellow-300 hover:bg-yellow-500/20 cursor-pointer">
                    {uploadingImg ? 'Subiendo...' : 'Subir'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void uploadImageFile(f, (url) => setProductForm((prev) => ({ ...prev, imageUrl: url })));
                      }}
                    />
                  </label>
                </div>
                {productForm.imageUrl && (
                  <div className="relative mt-2">
                    <img
                      src={productForm.imageUrl}
                      alt="Vista previa"
                      referrerPolicy="no-referrer"
                      className="h-32 w-full rounded-lg object-cover border border-[#27272A]"
                    />
                    <button
                      type="button"
                      onClick={() => setProductForm((prev) => ({ ...prev, imageUrl: '' }))}
                      className="absolute right-2 top-2 rounded-md bg-black/75 px-2 py-1 text-[11px] font-semibold text-zinc-200 hover:bg-black cursor-pointer"
                    >
                      Quitar foto
                    </button>
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setProductModalOpen(false);
                    setEditingProductId(null);
                  }}
                  className="rounded-lg border border-[#27272A] px-4 py-2 text-xs text-zinc-300 cursor-pointer"
                >
                  Cancelar
                </button>
                <button type="submit" className="rounded-lg bg-[#EAB308] hover:bg-[#FACC15] px-4 py-2 text-xs font-bold text-zinc-950 cursor-pointer">
                  {editingProductId ? 'Guardar Cambios' : 'Publicar Producto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Drawer: Carrito de Compras */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs">
          <div className="flex h-full w-full max-w-sm flex-col border-l border-[#27272A] bg-[#18181B]">
            <div className="flex items-center justify-between border-b border-[#27272A] px-5 py-4">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <ShoppingCart className="h-4 w-4 text-yellow-400" />
                Carrito ({cartDetails.count})
              </h3>
              <button type="button" onClick={() => setCartOpen(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {cartDetails.items.length === 0 ? (
                <p className="py-12 text-center text-sm text-zinc-500">Tu carrito está vacío.</p>
              ) : (
                cartDetails.items.map((item) => (
                  <div key={item.productId} className="flex items-center justify-between gap-3 rounded-xl border border-[#27272A] bg-[#121215] p-3">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-white">{item.product.name}</p>
                      <p className="text-xs text-yellow-400 font-bold mt-0.5">{formatPEN(item.subtotal)}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCartQty(item.productId, -1)}
                        className="h-6 w-6 rounded border border-[#27272A] bg-[#18181B] text-xs cursor-pointer"
                      >
                        -
                      </button>
                      <span className="w-6 text-center text-xs font-bold">{item.qty}</span>
                      <button
                        type="button"
                        onClick={() => handleCartQty(item.productId, 1)}
                        className="h-6 w-6 rounded border border-[#27272A] bg-[#18181B] text-xs cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="border-t border-[#27272A] p-5 space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-zinc-400">Total a pagar</span>
                <span className="text-lg font-bold text-yellow-400">{formatPEN(cartDetails.total)}</span>
              </div>
              <button
                type="button"
                disabled={cartDetails.items.length === 0}
                onClick={handleCheckoutCart}
                className="w-full rounded-lg bg-[#EAB308] hover:bg-[#FACC15] disabled:opacity-40 py-2.5 text-sm font-bold text-zinc-950 cursor-pointer"
              >
                Finalizar Compra y Facturar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Nuevo Enlace Social */}
      {newSocialModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#27272A] bg-[#18181B] p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Agregar Red Social / Enlace</h3>
              <button type="button" onClick={() => setNewSocialModal(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!socialForm.label.trim() || !socialForm.url.trim()) return;
                const createdSocial: SocialLink = {
                  id: `soc-${Date.now()}`,
                  platform: socialForm.platform,
                  label: socialForm.label.trim(),
                  handle: socialForm.handle.trim() || socialForm.platform,
                  url: socialForm.url.trim(),
                  active: true,
                  clicks: 0,
                };
                setSocials((prev) => [...prev, createdSocial]);
                setNewSocialModal(false);
                void fetch('/api/socials', {
                  method: 'POST',
                  credentials: 'include',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(createdSocial),
                }).then((r) => {
                  if (r.ok) showToast('Enlace guardado en tu perfil público');
                  else showToast('No se pudo guardar el enlace', 'info');
                });
              }}
              className="space-y-3.5"
            >
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Elige un ícono (Redes sociales y otros)
                </label>
                <div className="grid max-h-48 grid-cols-4 gap-2 overflow-y-auto rounded-xl border border-[#27272A] bg-[#121215] p-2">
                  {SOCIAL_ICON_GALLERY.map((opt) => {
                    const active = socialForm.platform === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setSocialForm((prev) => ({
                            ...prev,
                            platform: opt.id,
                            label: prev.label.trim() ? prev.label : opt.label,
                            handle: prev.handle.trim() ? prev.handle : opt.placeholderHandle,
                            url: prev.url.trim() ? prev.url : opt.placeholderUrl,
                          }))
                        }
                        className={`flex flex-col items-center justify-center gap-1 rounded-lg border p-2 text-center transition-all cursor-pointer ${
                          active
                            ? 'border-yellow-400 bg-yellow-500/15 text-white'
                            : 'border-[#27272A] bg-[#18181B] text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                        }`}
                      >
                        <span style={{ color: opt.color }}>{renderSocialBrandIcon(opt.id, 'h-4 w-4')}</span>
                        <span className="truncate w-full text-[10px] font-medium">{opt.id}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Título del botón</label>
                <input
                  type="text"
                  required
                  value={socialForm.label}
                  onChange={(e) => setSocialForm({ ...socialForm, label: e.target.value })}
                  className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Usuario / Handle</label>
                <input
                  type="text"
                  value={socialForm.handle}
                  onChange={(e) => setSocialForm({ ...socialForm, handle: e.target.value })}
                  className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">URL destino</label>
                <input
                  type="url"
                  required
                  value={socialForm.url}
                  onChange={(e) => setSocialForm({ ...socialForm, url: e.target.value })}
                  className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setNewSocialModal(false)} className="rounded-lg border border-[#27272A] px-4 py-2 text-xs text-zinc-300 cursor-pointer">
                  Cancelar
                </button>
                <button type="submit" className="rounded-lg bg-[#EAB308] hover:bg-[#FACC15] px-4 py-2 text-xs font-bold text-zinc-950 cursor-pointer">
                  Guardar Enlace
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Nueva Factura */}
      {invoiceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#27272A] bg-[#18181B] p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">Nueva Factura</h3>
                <p className="text-[11px] text-zinc-400">Declara cortes/combos, productos de tienda o ambos juntos.</p>
              </div>
              <button type="button" onClick={() => setInvoiceModalOpen(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateInvoice} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Cliente</label>
                <input
                  type="text"
                  list="fadeos-clients-list"
                  required
                  placeholder="Nombre del cliente..."
                  value={invoiceForm.clientName}
                  onChange={(e) => setInvoiceForm({ ...invoiceForm, clientName: e.target.value })}
                  className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100"
                />
                <datalist id="fadeos-clients-list">
                  {clients.map((c) => (
                    <option key={c.id} value={c.name} />
                  ))}
                </datalist>
              </div>

              {/* Buscador multi-ítem de Servicios y Productos */}
              <div className="rounded-xl border border-[#27272A] bg-[#121215] p-3">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-yellow-400">
                    Agregar Servicios y/o Productos
                  </span>
                  <div className="flex gap-1">
                    {(['todos', 'servicios', 'productos'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setInvoiceSearchTab(t)}
                        className={`rounded-md px-2 py-1 text-[10px] font-bold cursor-pointer ${
                          invoiceSearchTab === t
                            ? 'bg-yellow-500 text-black'
                            : 'bg-zinc-900 text-zinc-400 hover:text-white'
                        }`}
                      >
                        {t === 'todos' ? 'Todos' : t === 'servicios' ? '✂️ Servicios' : '🛍️ Tienda'}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-500" />
                  <input
                    type="text"
                    value={invoiceSearch}
                    onChange={(e) => setInvoiceSearch(e.target.value)}
                    placeholder="Buscar corte, combo, pomada, aceite..."
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 pl-8 pr-3 text-xs text-white outline-none focus:border-yellow-500"
                  />
                </div>
                <div className="mt-2 max-h-36 space-y-1 overflow-y-auto pr-1">
                  {invoiceSearchTab !== 'productos' &&
                    services
                      .filter((s) => s.active && (!invoiceSearch.trim() || s.name.toLowerCase().includes(invoiceSearch.toLowerCase()) || s.category.toLowerCase().includes(invoiceSearch.toLowerCase())))
                      .map((s) => (
                        <button
                          key={`srv-${s.id}`}
                          type="button"
                          onClick={() => addInvoiceItem('servicio', s.id, s.name, Number(s.price || 0))}
                          className="flex w-full items-center justify-between rounded-lg border border-zinc-800/80 bg-zinc-900/70 px-2.5 py-1.5 text-left text-xs hover:border-yellow-500/60 cursor-pointer"
                        >
                          <span className="flex items-center gap-1.5 truncate text-zinc-100">
                            <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[9px] font-bold text-sky-300">SERVICIO</span>
                            <span className="truncate font-semibold">{s.name}</span>
                          </span>
                          <span className="ml-2 shrink-0 font-mono text-[11px] font-bold text-yellow-400">+ S/ {s.price}</span>
                        </button>
                      ))}
                  {invoiceSearchTab !== 'servicios' &&
                    products
                      .filter((p) => p.active && (!invoiceSearch.trim() || p.name.toLowerCase().includes(invoiceSearch.toLowerCase()) || p.category.toLowerCase().includes(invoiceSearch.toLowerCase())))
                      .map((p) => (
                        <button
                          key={`prod-${p.id}`}
                          type="button"
                          onClick={() => addInvoiceItem('producto', p.id, p.name, Number(p.price || 0))}
                          className="flex w-full items-center justify-between rounded-lg border border-zinc-800/80 bg-zinc-900/70 px-2.5 py-1.5 text-left text-xs hover:border-emerald-500/60 cursor-pointer"
                        >
                          <span className="flex items-center gap-1.5 truncate text-zinc-100">
                            <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">TIENDA</span>
                            <span className="truncate font-semibold">{p.name}</span>
                          </span>
                          <span className="ml-2 shrink-0 font-mono text-[11px] font-bold text-emerald-400">+ S/ {p.price}</span>
                        </button>
                      ))}
                </div>

                {/* Ítems seleccionados */}
                {invoiceItems.length > 0 && (
                  <div className="mt-2.5 space-y-1.5 border-t border-zinc-800 pt-2.5">
                    <p className="text-[10px] font-bold uppercase text-zinc-400">Declarado en esta factura ({invoiceItems.length})</p>
                    {invoiceItems.map((it) => (
                      <div key={it.key} className="flex items-center justify-between rounded-lg bg-zinc-950 px-2.5 py-1.5 text-xs">
                        <span className="truncate text-zinc-200">
                          <span className={`mr-1.5 text-[10px] font-bold ${it.kind === 'servicio' ? 'text-sky-400' : 'text-emerald-400'}`}>
                            {it.kind === 'servicio' ? '✂️' : '🛍️'}
                          </span>
                          {it.name}
                        </span>
                        <div className="ml-2 flex shrink-0 items-center gap-1.5">
                          <button type="button" onClick={() => updateInvoiceItemQty(it.key, -1)} className="h-5 w-5 rounded bg-zinc-800 text-xs font-bold text-white hover:bg-zinc-700">-</button>
                          <span className="w-4 text-center font-mono text-[11px] font-bold text-white">{it.qty}</span>
                          <button type="button" onClick={() => updateInvoiceItemQty(it.key, 1)} className="h-5 w-5 rounded bg-zinc-800 text-xs font-bold text-white hover:bg-zinc-700">+</button>
                          <span className="ml-1 font-mono text-[11px] font-bold text-yellow-400">S/ {it.price * it.qty}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs text-zinc-400">Concepto declarado (editable)</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Servicio: Corte Degradado + Tienda: Pomada Mate"
                  value={invoiceForm.concept}
                  onChange={(e) => setInvoiceForm({ ...invoiceForm, concept: e.target.value })}
                  className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100"
                />
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">Monto (S/)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={invoiceForm.amount}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, amount: e.target.value })}
                    className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm font-bold text-yellow-400"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">Tipo de pago</label>
                  <select
                    value={invoiceForm.paymentMethod}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, paymentMethod: e.target.value as PaymentMethod })}
                    className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-2 py-2 text-sm font-semibold text-zinc-100"
                  >
                    <option value="Yape">Yape</option>
                    <option value="Plin">Plin</option>
                    <option value="BCP">BCP</option>
                    <option value="Efectivo">Efectivo</option>
                    <option value="Tarjeta">Tarjeta</option>
                    <option value="Transferencia">Transferencia</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">Estado</label>
                  <select
                    value={invoiceForm.status}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, status: e.target.value as InvoiceStatus })}
                    className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-2 py-2 text-sm text-zinc-100"
                  >
                    <option value="Pagada">Pagada</option>
                    <option value="Pendiente">Pendiente</option>
                    <option value="Vencida">Vencida</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => { setInvoiceModalOpen(false); setInvoiceIsTest(false); }} className="rounded-lg border border-[#27272A] px-4 py-2 text-xs text-zinc-300 cursor-pointer">
                  Cancelar
                </button>
                <button type="submit" className="rounded-lg bg-[#EAB308] hover:bg-[#FACC15] px-4 py-2 text-xs font-bold text-zinc-950 cursor-pointer">
                  Emitir Comprobante
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Cambiar Contraseña */}
      {passwordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#27272A] bg-[#18181B] p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-yellow-400" />
                <h3 className="text-base font-bold text-white">
                  {mustChangePassword ? 'Crea tu nueva contraseña' : 'Actualizar Contraseña'}
                </h3>
              </div>
              {!mustChangePassword && (
                <button
                  type="button"
                  onClick={() => setPasswordModalOpen(false)}
                  className="text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              )}
            </div>
            {mustChangePassword && (
              <div className="mb-3.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200 leading-relaxed">
                Tu contraseña fue restablecida. Por seguridad, elige una <strong className="text-amber-100">nueva contraseña que recuerdes</strong> antes de continuar usando el sistema.
              </div>
            )}
            <form onSubmit={handleChangePassword} className="space-y-3.5">
              {!mustChangePassword && (
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">Contraseña actual</label>
                  <input
                    type="password"
                    required
                    autoComplete="current-password"
                    value={pwdForm.currentPassword}
                    onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
                    placeholder="Ingresa tu contraseña actual"
                    className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100"
                  />
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Nueva contraseña (mín. 6 caracteres)</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={pwdForm.newPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                  placeholder="Nueva contraseña"
                  className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Confirmar nueva contraseña</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={pwdForm.confirmPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
                  placeholder="Repite la nueva contraseña"
                  className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100"
                />
              </div>
              {pwdError && (
                <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                  {pwdError}
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                {!mustChangePassword ? (
                  <button
                    type="button"
                    onClick={() => setPasswordModalOpen(false)}
                    className="rounded-lg border border-[#27272A] px-4 py-2 text-xs text-zinc-300 cursor-pointer"
                  >
                    Cancelar
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).finally(() => {
                        setMustChangePassword(false);
                        setPasswordModalOpen(false);
                        setIsAuthenticated(false);
                      });
                    }}
                    className="rounded-lg border border-[#27272A] px-4 py-2 text-xs text-zinc-400 hover:text-zinc-200 cursor-pointer"
                  >
                    Cerrar sesión
                  </button>
                )}
                <button
                  type="submit"
                  disabled={pwdBusy}
                  className="rounded-lg bg-[#EAB308] hover:bg-[#FACC15] disabled:opacity-60 px-4 py-2 text-xs font-bold text-zinc-950 cursor-pointer"
                >
                  {pwdBusy ? 'Guardando...' : mustChangePassword ? 'Guardar y Continuar' : 'Guardar Contraseña'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Nuevo Cliente */}
      {clientModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#27272A] bg-[#18181B] p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Nuevo Cliente CRM</h3>
              <button type="button" onClick={() => setClientModalOpen(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateClient} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Nombre completo</label>
                <input
                  type="text"
                  required
                  value={clientForm.name}
                  onChange={(e) => setClientForm({ ...clientForm, name: e.target.value })}
                  className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Correo electrónico</label>
                <input
                  type="email"
                  required
                  value={clientForm.email}
                  onChange={(e) => setClientForm({ ...clientForm, email: e.target.value })}
                  className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Teléfono / WhatsApp</label>
                <input
                  type="tel"
                  required
                  value={clientForm.phone}
                  onChange={(e) => setClientForm({ ...clientForm, phone: e.target.value })}
                  placeholder="+51 999 888 777"
                  className="w-full rounded-lg border border-[#27272A] bg-[#121215] px-3 py-2 text-sm text-zinc-100"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setClientModalOpen(false)} className="rounded-lg border border-[#27272A] px-4 py-2 text-xs text-zinc-300 cursor-pointer">
                  Cancelar
                </button>
                <button type="submit" className="rounded-lg bg-[#EAB308] hover:bg-[#FACC15] px-4 py-2 text-xs font-bold text-zinc-950 cursor-pointer">
                  Registrar Cliente
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Webhook JSON Agente IA */}
      {webhookModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xl rounded-2xl border border-[#27272A] bg-[#18181B] p-6">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">JSON de Configuración & Webhook (n8n / WhatsApp Cloud API)</h3>
                <p className="text-xs text-zinc-400">Listo para conectar con tu flujo automatizado de mensajería</p>
              </div>
              <button type="button" onClick={() => setWebhookModalOpen(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <pre className="max-h-80 overflow-auto rounded-xl border border-[#27272A] bg-[#0B0B0D] p-4 font-mono text-xs text-yellow-300">
              {JSON.stringify(webhookPayload, null, 2)}
            </pre>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() =>
                  handleCopyText(JSON.stringify(webhookPayload, null, 2), () => {
                    setCopiedWebhook(true);
                    showToast('JSON Webhook copiado al portapapeles');
                    setTimeout(() => setCopiedWebhook(false), 2000);
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#EAB308] hover:bg-[#FACC15] px-4 py-2 text-xs font-bold text-zinc-950 cursor-pointer"
              >
                {copiedWebhook ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copiedWebhook ? 'Copiado' : 'Copiar JSON'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-yellow-500/40 bg-[#18181B] px-4 py-3 text-xs font-semibold text-zinc-100 shadow-2xl">
          <CheckCircle2 className="h-4 w-4 text-yellow-400" />
          {toast.msg}
        </div>
      )}
    </div>
  );
}