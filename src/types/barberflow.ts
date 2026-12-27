export type NavSection =
  | 'dashboard'
  | 'reservas'
  | 'calendario'
  | 'catalogo'
  | 'tienda'
  | 'redes'
  | 'equipo'
  | 'facturacion'
  | 'clientes'
  | 'agente-ia'
  | 'marketing';

export type BookingStatus = 'Confirmada' | 'Pendiente' | 'Completada' | 'En cola (Pagado)' | 'En silla' | 'No llegó' | 'Cancelada';
export type InvoiceStatus = 'Pagada' | 'Pendiente' | 'Vencida';
export type PaymentMethod = 'Yape' | 'Plin' | 'BCP' | 'Efectivo' | 'Tarjeta' | 'Transferencia' | 'Stripe';
export type AgentTone = 'Profesional' | 'Amigable' | 'Casual';

export interface BarbershopTenant {
  id: string;
  name: string;
  slug: string;
  city: string;
  plan: 'PRO' | 'ENTERPRISE';
}

export interface CutService {
  id: string;
  name: string;
  category: 'Cortes' | 'Barba' | 'Combos' | 'Diseño';
  price: number;
  durationMin: number;
  description: string;
  active: boolean;
  popular?: boolean;
  accent: string;
}

export interface Barber {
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

export interface Client {
  id: string;
  name: string;
  email: string;
  phone: string;
  visits: number;
  lastVisit: string;
  totalSpent: number;
  rating: number;
}

export interface Booking {
  id: string;
  clientId: string;
  clientName: string;
  barberId: string;
  barberName: string;
  serviceId: string;
  serviceName: string;
  price: number;
  date: string;
  time: string;
  status: BookingStatus;
  source?: string;
}

export interface Invoice {
  id: string;
  number: string;
  clientName: string;
  date: string;
  amount: number;
  status: InvoiceStatus;
  paymentMethod: PaymentMethod;
  concept: string;
}

export interface Product {
  id: string;
  name: string;
  category: 'Cabello' | 'Barba' | 'Afeitado' | 'Accesorios';
  price: number;
  stock: number;
  description: string;
  active: boolean;
  tag?: string;
}

export interface SocialLink {
  id: string;
  platform: string;
  label: string;
  handle: string;
  url: string;
  active: boolean;
  clicks: number;
}

export interface AgentConfig {
  businessName: string;
  description: string;
  address: string;
  openTime: string;
  closeTime: string;
  tone: AgentTone;
  welcomeMessage: string;
  capabilities: {
    answerPrices: boolean;
    bookAppointments: boolean;
    sendReminders: boolean;
    handoffHuman: boolean;
  };
}

export interface MarketingCampaign {
  id: string;
  title: string;
  channel: 'WhatsApp' | 'Instagram' | 'Email';
  code: string;
  discountLabel: string;
  sent: number;
  converted: number;
  active: boolean;
}
