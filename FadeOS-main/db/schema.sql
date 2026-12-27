-- FadeOS SaaS Multi-Barbería — Esquema PostgreSQL completo para Neon
-- Sincronizado con src/lib/db.ts (schema_version = 2)

CREATE TABLE IF NOT EXISTS tenants (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT 'Lima, Perú',
  plan TEXT NOT NULL DEFAULT 'PRO',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  modules_json JSONB NOT NULL DEFAULT '{"perfilComercial":true,"reservas":true,"catalogo":true,"tienda":true,"equipo":true,"facturacion":true,"clientes":true,"agenteIa":true,"marketing":true}'::jsonb,
  tagline TEXT NOT NULL DEFAULT 'Estilo, precisión y ritual de barbería',
  logo_url TEXT NOT NULL DEFAULT '',
  banner_url TEXT NOT NULL DEFAULT '',
  whatsapp_phone TEXT NOT NULL DEFAULT '',
  seo_title TEXT NOT NULL DEFAULT '',
  seo_description TEXT NOT NULL DEFAULT '',
  og_image_url TEXT NOT NULL DEFAULT '',
  theme_json JSONB NOT NULL DEFAULT '{"preset":"oro-negro","accentColor":"#D9AA4F","bgColor":"#070709","bgImageUrl":"","bgBlur":16,"bgOverlay":74,"textColor":"#F7F3E8","surfaceMode":"dark"}'::jsonb,
  owner_group_id TEXT NOT NULL DEFAULT '',
  invoice_series TEXT NOT NULL DEFAULT 'B001',
  invoice_seq INTEGER NOT NULL DEFAULT 0,
  max_branches INTEGER NOT NULL DEFAULT 1,
  subscription_ends_at TEXT NOT NULL DEFAULT '',
  monthly_fee NUMERIC(10,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS platform_settings (
  id TEXT PRIMARY KEY DEFAULT 'main',
  site_name TEXT NOT NULL DEFAULT 'FadeOS',
  seo_title TEXT NOT NULL DEFAULT 'FadeOS — Sistema Profesional para Barberías',
  seo_description TEXT NOT NULL DEFAULT 'Gestiona tu barbería con reservas online animadas, catálogo de cortes con fotos, tienda online, equipo, facturación PDF y Agente IA.',
  logo_url TEXT NOT NULL DEFAULT '',
  og_image_url TEXT NOT NULL DEFAULT '',
  support_whatsapp TEXT NOT NULL DEFAULT '',
  demo_seeded BOOLEAN NOT NULL DEFAULT FALSE,
  schema_version INTEGER NOT NULL DEFAULT 4,
  saas_invoice_seq INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'owner',
  barber_id TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS services (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Cortes',
  price NUMERIC(10,2) NOT NULL DEFAULT 0,
  duration_min INTEGER NOT NULL DEFAULT 30,
  description TEXT NOT NULL DEFAULT '',
  active BOOLEAN NOT NULL DEFAULT TRUE,
  popular BOOLEAN NOT NULL DEFAULT FALSE,
  accent TEXT NOT NULL DEFAULT 'from-amber-500/20 to-yellow-600/5',
  image_url TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS barbers (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  initials TEXT NOT NULL,
  specialty TEXT NOT NULL DEFAULT 'Barbero profesional',
  rating NUMERIC(3,2) NOT NULL DEFAULT 4.9,
  reviews INTEGER NOT NULL DEFAULT 0,
  bookings_today INTEGER NOT NULL DEFAULT 0,
  revenue_today NUMERIC(10,2) NOT NULL DEFAULT 0,
  commission_pct NUMERIC(5,2) NOT NULL DEFAULT 45,
  status TEXT NOT NULL DEFAULT 'Disponible',
  check_in TEXT NOT NULL DEFAULT '09:00',
  shift TEXT NOT NULL DEFAULT '09:00 - 19:00',
  attendance TEXT NOT NULL DEFAULT 'Presente',
  commission_paid BOOLEAN NOT NULL DEFAULT FALSE,
  avatar_bg TEXT NOT NULL DEFAULT 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  image_url TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS clients (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  visits INTEGER NOT NULL DEFAULT 1,
  last_visit TEXT NOT NULL DEFAULT '',
  total_spent NUMERIC(10,2) NOT NULL DEFAULT 0,
  rating NUMERIC(3,2) NOT NULL DEFAULT 5.0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  client_id TEXT,
  client_name TEXT NOT NULL,
  client_phone TEXT NOT NULL DEFAULT '',
  barber_id TEXT,
  barber_name TEXT NOT NULL,
  service_id TEXT,
  service_name TEXT NOT NULL,
  price NUMERIC(10,2) NOT NULL DEFAULT 0,
  booking_date TEXT NOT NULL,
  booking_time TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Confirmada',
  source TEXT NOT NULL DEFAULT 'panel',
  loyalty_stamped BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Cabello',
  price NUMERIC(10,2) NOT NULL DEFAULT 0,
  stock INTEGER NOT NULL DEFAULT 0,
  description TEXT NOT NULL DEFAULT '',
  active BOOLEAN NOT NULL DEFAULT TRUE,
  tag TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS social_links (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  platform TEXT NOT NULL,
  label TEXT NOT NULL,
  handle TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  clicks INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS invoices (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  number TEXT NOT NULL,
  client_name TEXT NOT NULL,
  invoice_date TEXT NOT NULL,
  amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Pagada',
  payment_method TEXT NOT NULL DEFAULT 'Tarjeta',
  concept TEXT NOT NULL DEFAULT '',
  loyalty_stamped BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS saas_invoices (
  id TEXT PRIMARY KEY,
  number TEXT NOT NULL,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  tenant_name TEXT NOT NULL,
  concept TEXT NOT NULL,
  amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  payment_method TEXT NOT NULL DEFAULT 'Yape',
  period_from TEXT NOT NULL DEFAULT '',
  period_to TEXT NOT NULL DEFAULT '',
  issued_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pagado',
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS agent_configs (
  tenant_id TEXT PRIMARY KEY REFERENCES tenants(id) ON DELETE CASCADE,
  business_name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  open_time TEXT NOT NULL DEFAULT '09:00',
  close_time TEXT NOT NULL DEFAULT '20:00',
  tone TEXT NOT NULL DEFAULT 'Amigable',
  welcome_message TEXT NOT NULL DEFAULT '',
  capabilities_json JSONB NOT NULL DEFAULT '{"answerPrices":true,"bookAppointments":true,"sendReminders":true,"handoffHuman":true}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS marketing_campaigns (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  channel TEXT NOT NULL DEFAULT 'WhatsApp',
  code TEXT NOT NULL DEFAULT '',
  discount_label TEXT NOT NULL DEFAULT '',
  sent INTEGER NOT NULL DEFAULT 0,
  converted INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS loyalty_configs (
  tenant_id TEXT PRIMARY KEY REFERENCES tenants(id) ON DELETE CASCADE,
  program_name TEXT NOT NULL DEFAULT 'Club VIP',
  reward_title TEXT NOT NULL DEFAULT 'Corte Clásico Gratis',
  reward_description TEXT NOT NULL DEFAULT 'Canjea tu premio al completar todos los sellos.',
  stamps_required INTEGER NOT NULL DEFAULT 6,
  welcome_stamps INTEGER NOT NULL DEFAULT 1,
  cooldown_hours INTEGER NOT NULL DEFAULT 24,
  staff_pin TEXT NOT NULL DEFAULT '1234',
  enforce_business_hours BOOLEAN NOT NULL DEFAULT TRUE,
  open_hour TEXT NOT NULL DEFAULT '09:00',
  close_hour TEXT NOT NULL DEFAULT '21:00',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS loyalty_members (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  qr_token TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  birthday TEXT NOT NULL DEFAULT '',
  consent_accepted BOOLEAN NOT NULL DEFAULT TRUE,
  stamps_current INTEGER NOT NULL DEFAULT 0,
  stamps_lifetime INTEGER NOT NULL DEFAULT 0,
  visits_count INTEGER NOT NULL DEFAULT 0,
  redemptions_count INTEGER NOT NULL DEFAULT 0,
  last_visit_at TIMESTAMPTZ,
  last_stamped_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS loyalty_events (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  member_id TEXT NOT NULL REFERENCES loyalty_members(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  stamps_delta INTEGER NOT NULL DEFAULT 0,
  stamp_number INTEGER NOT NULL DEFAULT 0,
  source TEXT NOT NULL DEFAULT 'caja',
  staff_user_id TEXT NOT NULL DEFAULT '',
  staff_name TEXT NOT NULL DEFAULT '',
  barber_id TEXT NOT NULL DEFAULT '',
  barber_name TEXT NOT NULL DEFAULT '',
  nfc_card_id TEXT NOT NULL DEFAULT '',
  nfc_card_label TEXT NOT NULL DEFAULT '',
  service_name TEXT NOT NULL DEFAULT '',
  booking_id TEXT NOT NULL DEFAULT '',
  invoice_id TEXT NOT NULL DEFAULT '',
  invoice_number TEXT NOT NULL DEFAULT '',
  service_price NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS loyalty_nfc_cards (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  nfc_token TEXT UNIQUE NOT NULL,
  barber_id TEXT NOT NULL DEFAULT '',
  barber_name TEXT NOT NULL DEFAULT '',
  require_pin BOOLEAN NOT NULL DEFAULT FALSE,
  require_service_link BOOLEAN NOT NULL DEFAULT FALSE,
  card_pin TEXT NOT NULL DEFAULT '',
  stamps_amount INTEGER NOT NULL DEFAULT 1,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  uses_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS review_configs (
  tenant_id TEXT PRIMARY KEY REFERENCES tenants(id) ON DELETE CASCADE,
  google_review_url TEXT NOT NULL DEFAULT '',
  min_stars_for_google INT NOT NULL DEFAULT 4,
  auto_redirect BOOLEAN NOT NULL DEFAULT TRUE,
  direct_mode BOOLEAN NOT NULL DEFAULT TRUE,
  headline TEXT NOT NULL DEFAULT '¿Cómo estuvo tu corte hoy?',
  subheadline TEXT NOT NULL DEFAULT 'Tu opinión en 10 segundos nos ayuda muchísimo a mejorar.',
  quick_tags TEXT NOT NULL DEFAULT 'Excelente fade,Muy buena atención,Local súper limpio,Puntuales y pro',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS review_submissions (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  rating INT NOT NULL,
  client_name TEXT NOT NULL DEFAULT '',
  client_phone TEXT NOT NULL DEFAULT '',
  comment TEXT NOT NULL DEFAULT '',
  tags TEXT NOT NULL DEFAULT '',
  redirected_google BOOLEAN NOT NULL DEFAULT FALSE,
  resolved BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índices de rendimiento
CREATE INDEX IF NOT EXISTS idx_bookings_tenant_date ON bookings (tenant_id, booking_date DESC);
CREATE INDEX IF NOT EXISTS idx_invoices_tenant_date ON invoices (tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_clients_tenant ON clients (tenant_id);
CREATE INDEX IF NOT EXISTS idx_services_tenant ON services (tenant_id);
CREATE INDEX IF NOT EXISTS idx_products_tenant ON products (tenant_id);
CREATE INDEX IF NOT EXISTS idx_loyalty_members_tenant_phone ON loyalty_members (tenant_id, phone);
CREATE INDEX IF NOT EXISTS idx_loyalty_members_tenant_qr ON loyalty_members (tenant_id, qr_token);
CREATE INDEX IF NOT EXISTS idx_loyalty_events_member_date ON loyalty_events (tenant_id, member_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_loyalty_nfc_tenant_token ON loyalty_nfc_cards (tenant_id, nfc_token);
CREATE INDEX IF NOT EXISTS idx_reviews_tenant_date ON review_submissions (tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_saas_invoices_tenant ON saas_invoices (tenant_id, created_at DESC);
