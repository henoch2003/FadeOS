import { neon } from '@neondatabase/serverless';
import { hashPassword } from './auth';

export function hasDatabase(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

export function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('Configura DATABASE_URL de Neon en las variables de entorno.');
  }
  return neon(url);
}

const CURRENT_SCHEMA_VERSION = 8;

let initialized = false;
let initPromise: Promise<void> | null = null;

export async function ensureDbReady() {
  const sql = getSql();
  if (initialized) return sql;
  if (initPromise) {
    await initPromise;
    return sql;
  }
  initPromise = (async () => {
    // Fast-path: 1 single SELECT on warm/already-migrated Neon databases
    try {
      const vRows = await sql`SELECT schema_version FROM platform_settings WHERE id = 'main' LIMIT 1`;
      if (Number(vRows[0]?.schema_version || 0) >= CURRENT_SCHEMA_VERSION) {
        initialized = true;
        return;
      }
    } catch {
      // Fresh DB or older schema without schema_version -> run full idempotent setup
    }
    await sql`CREATE TABLE IF NOT EXISTS tenants (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      city TEXT NOT NULL DEFAULT 'Lima, Perú',
      plan TEXT NOT NULL DEFAULT 'PRO',
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;
    await sql`CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'owner',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;
    await sql`CREATE TABLE IF NOT EXISTS services (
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
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;
    await sql`CREATE TABLE IF NOT EXISTS barbers (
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
      avatar_bg TEXT NOT NULL DEFAULT 'bg-amber-500/20 text-amber-300 border-amber-500/40'
    )`;
    await sql`CREATE TABLE IF NOT EXISTS clients (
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
    )`;
    await sql`CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
      client_id TEXT,
      client_name TEXT NOT NULL,
      barber_id TEXT,
      barber_name TEXT NOT NULL,
      service_id TEXT,
      service_name TEXT NOT NULL,
      price NUMERIC(10,2) NOT NULL DEFAULT 0,
      booking_date TEXT NOT NULL,
      booking_time TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Confirmada',
      source TEXT NOT NULL DEFAULT 'panel',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;
    await sql`CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Cabello',
      price NUMERIC(10,2) NOT NULL DEFAULT 0,
      stock INTEGER NOT NULL DEFAULT 0,
      description TEXT NOT NULL DEFAULT '',
      active BOOLEAN NOT NULL DEFAULT TRUE,
      tag TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;
    await sql`CREATE TABLE IF NOT EXISTS social_links (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
      platform TEXT NOT NULL,
      label TEXT NOT NULL,
      handle TEXT NOT NULL DEFAULT '',
      url TEXT NOT NULL,
      active BOOLEAN NOT NULL DEFAULT TRUE,
      clicks INTEGER NOT NULL DEFAULT 0
    )`;
    await sql`CREATE TABLE IF NOT EXISTS invoices (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
      number TEXT NOT NULL,
      client_name TEXT NOT NULL,
      invoice_date TEXT NOT NULL,
      amount NUMERIC(10,2) NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Pagada',
      payment_method TEXT NOT NULL DEFAULT 'Yape',
      concept TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;
    await sql`CREATE TABLE IF NOT EXISTS agent_configs (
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
    )`;
    await sql`CREATE TABLE IF NOT EXISTS marketing_campaigns (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      channel TEXT NOT NULL DEFAULT 'WhatsApp',
      code TEXT NOT NULL DEFAULT '',
      discount_label TEXT NOT NULL DEFAULT '',
      sent INTEGER NOT NULL DEFAULT 0,
      converted INTEGER NOT NULL DEFAULT 0,
      active BOOLEAN NOT NULL DEFAULT TRUE
    )`;

    // Idempotent column upgrades for existing Neon databases (modules + images)
    await sql`ALTER TABLE tenants ADD COLUMN IF NOT EXISTS modules_json JSONB NOT NULL DEFAULT '{"perfilComercial":true,"reservas":true,"catalogo":true,"tienda":true,"equipo":true,"facturacion":true,"clientes":true,"agenteIa":true,"marketing":true}'::jsonb`;
    await sql`ALTER TABLE tenants ADD COLUMN IF NOT EXISTS tagline TEXT NOT NULL DEFAULT 'Estilo, precisión y ritual de barbería'`;
    await sql`ALTER TABLE tenants ADD COLUMN IF NOT EXISTS logo_url TEXT NOT NULL DEFAULT ''`;
    await sql`ALTER TABLE tenants ADD COLUMN IF NOT EXISTS banner_url TEXT NOT NULL DEFAULT ''`;
    await sql`ALTER TABLE tenants ADD COLUMN IF NOT EXISTS whatsapp_phone TEXT NOT NULL DEFAULT ''`;
    await sql`ALTER TABLE services ADD COLUMN IF NOT EXISTS image_url TEXT NOT NULL DEFAULT ''`;
    await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS image_url TEXT NOT NULL DEFAULT ''`;
    await sql`ALTER TABLE barbers ADD COLUMN IF NOT EXISTS image_url TEXT NOT NULL DEFAULT ''`;
    await sql`ALTER TABLE tenants ADD COLUMN IF NOT EXISTS seo_title TEXT NOT NULL DEFAULT ''`;
    await sql`ALTER TABLE tenants ADD COLUMN IF NOT EXISTS seo_description TEXT NOT NULL DEFAULT ''`;
    await sql`ALTER TABLE tenants ADD COLUMN IF NOT EXISTS og_image_url TEXT NOT NULL DEFAULT ''`;
    await sql`ALTER TABLE tenants ADD COLUMN IF NOT EXISTS theme_json JSONB NOT NULL DEFAULT '{"preset":"oro-negro","accentColor":"#D9AA4F","bgColor":"#070709","bgImageUrl":"","bgBlur":16,"bgOverlay":74,"textColor":"#F7F3E8","surfaceMode":"dark"}'::jsonb`;
    await sql`ALTER TABLE tenants ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`;
    await sql`CREATE TABLE IF NOT EXISTS platform_settings (
      id TEXT PRIMARY KEY DEFAULT 'main',
      site_name TEXT NOT NULL DEFAULT 'FadeOS',
      seo_title TEXT NOT NULL DEFAULT 'FadeOS — Sistema Profesional para Barberías',
      seo_description TEXT NOT NULL DEFAULT 'Gestiona tu barbería con reservas online animadas, catálogo de cortes con fotos, tienda online, equipo, facturación PDF y Agente IA.',
      logo_url TEXT NOT NULL DEFAULT '',
      og_image_url TEXT NOT NULL DEFAULT '',
      demo_seeded BOOLEAN NOT NULL DEFAULT FALSE,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;
    await sql`ALTER TABLE platform_settings ADD COLUMN IF NOT EXISTS demo_seeded BOOLEAN NOT NULL DEFAULT FALSE`;
    await sql`ALTER TABLE platform_settings ADD COLUMN IF NOT EXISTS schema_version INTEGER NOT NULL DEFAULT 0`;
    await sql`ALTER TABLE platform_settings ADD COLUMN IF NOT EXISTS saas_invoice_seq INTEGER NOT NULL DEFAULT 0`;
    await sql`
      INSERT INTO platform_settings (id)
      VALUES ('main')
      ON CONFLICT (id) DO NOTHING
    `;
    await sql`CREATE TABLE IF NOT EXISTS loyalty_configs (
      tenant_id TEXT PRIMARY KEY REFERENCES tenants(id) ON DELETE CASCADE,
      enabled BOOLEAN NOT NULL DEFAULT TRUE,
      reward_title TEXT NOT NULL DEFAULT '1 Corte Clásico Gratis',
      stamps_required INTEGER NOT NULL DEFAULT 10,
      welcome_stamps INTEGER NOT NULL DEFAULT 2,
      cooldown_hours INTEGER NOT NULL DEFAULT 24,
      card_style TEXT NOT NULL DEFAULT 'crema-verde',
      brand_color TEXT NOT NULL DEFAULT '#0F3D2E',
      accent_color TEXT NOT NULL DEFAULT '#D9AA4F',
      staff_pin TEXT NOT NULL DEFAULT '1234',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;
    await sql`CREATE TABLE IF NOT EXISTS loyalty_members (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
      qr_token TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      birthday TEXT NOT NULL DEFAULT '',
      consent_accepted BOOLEAN NOT NULL DEFAULT TRUE,
      stamps_current INTEGER NOT NULL DEFAULT 0,
      stamps_lifetime INTEGER NOT NULL DEFAULT 0,
      visits_count INTEGER NOT NULL DEFAULT 1,
      redemptions_count INTEGER NOT NULL DEFAULT 0,
      last_visit_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (tenant_id, phone)
    )`;
    await sql`CREATE TABLE IF NOT EXISTS loyalty_events (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
      member_id TEXT NOT NULL REFERENCES loyalty_members(id) ON DELETE CASCADE,
      event_type TEXT NOT NULL,
      stamps_delta INTEGER NOT NULL DEFAULT 0,
      source TEXT NOT NULL DEFAULT 'qr',
      staff_user_id TEXT NOT NULL DEFAULT '',
      staff_name TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;
    await sql`CREATE TABLE IF NOT EXISTS loyalty_nfc_cards (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
      label TEXT NOT NULL,
      nfc_token TEXT UNIQUE NOT NULL,
      require_pin BOOLEAN NOT NULL DEFAULT FALSE,
      card_pin TEXT NOT NULL DEFAULT '',
      stamps_amount INTEGER NOT NULL DEFAULT 1,
      active BOOLEAN NOT NULL DEFAULT TRUE,
      uses_count INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;
  await sql`ALTER TABLE loyalty_nfc_cards ADD COLUMN IF NOT EXISTS card_pin TEXT NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE loyalty_nfc_cards ADD COLUMN IF NOT EXISTS require_service_link BOOLEAN NOT NULL DEFAULT FALSE`;
  await sql`ALTER TABLE loyalty_events ADD COLUMN IF NOT EXISTS service_name TEXT NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE loyalty_events ADD COLUMN IF NOT EXISTS booking_id TEXT NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE loyalty_configs ADD COLUMN IF NOT EXISTS rewards_json JSONB NOT NULL DEFAULT '[]'::jsonb`;
  await sql`ALTER TABLE loyalty_members ADD COLUMN IF NOT EXISTS claimed_milestones_json JSONB NOT NULL DEFAULT '[]'::jsonb`;
  await sql`ALTER TABLE agent_configs ADD COLUMN IF NOT EXISTS lunch_enabled BOOLEAN NOT NULL DEFAULT TRUE`;
  await sql`ALTER TABLE agent_configs ADD COLUMN IF NOT EXISTS lunch_start TEXT NOT NULL DEFAULT '13:00'`;
  await sql`ALTER TABLE agent_configs ADD COLUMN IF NOT EXISTS lunch_end TEXT NOT NULL DEFAULT '14:00'`;
  await sql`ALTER TABLE loyalty_configs ADD COLUMN IF NOT EXISTS lunch_enabled BOOLEAN NOT NULL DEFAULT FALSE`;
  await sql`ALTER TABLE loyalty_configs ADD COLUMN IF NOT EXISTS lunch_start TEXT NOT NULL DEFAULT '13:00'`;
  await sql`ALTER TABLE loyalty_configs ADD COLUMN IF NOT EXISTS lunch_end TEXT NOT NULL DEFAULT '14:00'`;
  await sql`ALTER TABLE loyalty_events ADD COLUMN IF NOT EXISTS service_price NUMERIC NOT NULL DEFAULT 0`;
  await sql`ALTER TABLE loyalty_nfc_cards ADD COLUMN IF NOT EXISTS barber_id TEXT NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE loyalty_nfc_cards ADD COLUMN IF NOT EXISTS barber_name TEXT NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS client_phone TEXT NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE loyalty_events ADD COLUMN IF NOT EXISTS barber_id TEXT NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE loyalty_events ADD COLUMN IF NOT EXISTS barber_name TEXT NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE loyalty_events ADD COLUMN IF NOT EXISTS nfc_card_id TEXT NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE loyalty_events ADD COLUMN IF NOT EXISTS nfc_card_label TEXT NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE loyalty_configs ADD COLUMN IF NOT EXISTS enforce_business_hours BOOLEAN NOT NULL DEFAULT TRUE`;
  await sql`ALTER TABLE loyalty_configs ADD COLUMN IF NOT EXISTS open_hour TEXT NOT NULL DEFAULT '09:00'`;
  await sql`ALTER TABLE loyalty_configs ADD COLUMN IF NOT EXISTS close_hour TEXT NOT NULL DEFAULT '21:00'`;
  await sql`ALTER TABLE loyalty_nfc_cards ALTER COLUMN require_pin SET DEFAULT FALSE`;
  await sql`ALTER TABLE loyalty_nfc_cards ALTER COLUMN require_service_link SET DEFAULT FALSE`;
  await sql`ALTER TABLE loyalty_events ADD COLUMN IF NOT EXISTS stamp_number INTEGER NOT NULL DEFAULT 0`;
  await sql`ALTER TABLE loyalty_events ADD COLUMN IF NOT EXISTS invoice_id TEXT NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE loyalty_events ADD COLUMN IF NOT EXISTS invoice_number TEXT NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE tenants ADD COLUMN IF NOT EXISTS owner_group_id TEXT NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE tenants ADD COLUMN IF NOT EXISTS invoice_series TEXT NOT NULL DEFAULT 'B001'`;
  await sql`ALTER TABLE tenants ADD COLUMN IF NOT EXISTS invoice_seq INTEGER NOT NULL DEFAULT 0`;
  await sql`ALTER TABLE loyalty_members ADD COLUMN IF NOT EXISTS last_stamped_at TIMESTAMPTZ`;
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS barber_id TEXT NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT FALSE`;
  await sql`ALTER TABLE tenants ADD COLUMN IF NOT EXISTS max_branches INTEGER NOT NULL DEFAULT 1`;
  await sql`ALTER TABLE tenants ADD COLUMN IF NOT EXISTS subscription_ends_at TEXT NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE tenants ADD COLUMN IF NOT EXISTS monthly_fee NUMERIC(10,2) NOT NULL DEFAULT 0`;
  await sql`ALTER TABLE platform_settings ADD COLUMN IF NOT EXISTS support_whatsapp TEXT NOT NULL DEFAULT ''`;
  await sql`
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
    )
  `;
  await sql`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS loyalty_stamped BOOLEAN NOT NULL DEFAULT FALSE`;
  await sql`ALTER TABLE invoices ADD COLUMN IF NOT EXISTS loyalty_stamped BOOLEAN NOT NULL DEFAULT FALSE`;

  await sql`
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
    )
  `;
  await sql`ALTER TABLE review_configs ADD COLUMN IF NOT EXISTS direct_mode BOOLEAN NOT NULL DEFAULT TRUE`;

  await sql`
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
    )
  `;

    // Indexes for core & loyalty/reviews/billing tables
    await sql`CREATE INDEX IF NOT EXISTS idx_bookings_tenant_date ON bookings (tenant_id, booking_date DESC)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_invoices_tenant_date ON invoices (tenant_id, created_at DESC)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_clients_tenant ON clients (tenant_id)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_services_tenant ON services (tenant_id)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_products_tenant ON products (tenant_id)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_loyalty_members_tenant_phone ON loyalty_members (tenant_id, phone)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_loyalty_members_tenant_qr ON loyalty_members (tenant_id, qr_token)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_loyalty_events_member_date ON loyalty_events (tenant_id, member_id, created_at DESC)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_loyalty_nfc_tenant_token ON loyalty_nfc_cards (tenant_id, nfc_token)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_reviews_tenant_date ON review_submissions (tenant_id, created_at DESC)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_saas_invoices_tenant ON saas_invoices (tenant_id, created_at DESC)`;
    try {
      await sql`CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_unique_active_slot ON bookings (tenant_id, barber_id, booking_date, booking_time) WHERE status <> 'Cancelada' AND barber_id IS NOT NULL AND barber_id <> ''`;
    } catch {
      // Skip if legacy duplicate active slots already exist in DB
    }

    // Seed initial demo tenant only once (never re-seed after founder deletes demos)
    const existingTenants = await sql`SELECT id FROM tenants LIMIT 1`;
    const seededRow = await sql`SELECT demo_seeded FROM platform_settings WHERE id = 'main' LIMIT 1`;
    const alreadySeeded = Boolean(seededRow[0]?.demo_seeded);
    if (existingTenants.length === 0 && !alreadySeeded) {
      await seedInitialTenant(sql);
      await sql`UPDATE platform_settings SET demo_seeded = TRUE WHERE id = 'main'`;
    }
    await sql`UPDATE platform_settings SET schema_version = ${CURRENT_SCHEMA_VERSION} WHERE id = 'main'`;
    initialized = true;
  })();
  try {
    await initPromise;
  } catch (err) {
    initPromise = null;
    throw err;
  }
  return sql;
}

export async function seedInitialTenant(sql: ReturnType<typeof getSql>) {
  await sql`
    INSERT INTO tenants (id, slug, name, city, plan)
    VALUES
      ('t1', 'royal-cut', 'Royal Cut Barber Studio', 'Miraflores, Lima', 'PRO'),
      ('t2', 'urban-fade', 'Urban Fade Club', 'Surco, Lima', 'PRO')
    ON CONFLICT (id) DO NOTHING
  `;
  const demoHash = hashPassword('Barber2026!');
  await sql`
    INSERT INTO users (id, tenant_id, name, email, password_hash, role)
    VALUES ('u1', 't1', 'Administrador', 'admin@barberflow.pe', ${demoHash}, 'owner')
    ON CONFLICT (email) DO NOTHING
  `;
  await sql`
    INSERT INTO services (id, tenant_id, name, category, price, duration_min, description, active, popular, accent)
    VALUES
      ('srv-1', 't1', 'Corte Clásico', 'Cortes', 45, 30, 'Tijera y máquina con acabado tradicional, lavado y peinado con pomada.', TRUE, FALSE, 'from-amber-500/20 to-yellow-600/5'),
      ('srv-2', 't1', 'Corte Degradado (Skin Fade)', 'Cortes', 55, 40, 'Degradado limpio a navaja o shaver, perfilado de contornos y styling.', TRUE, TRUE, 'from-yellow-500/25 to-orange-500/5'),
      ('srv-3', 't1', 'Barba + Afeitado Ritual', 'Barba', 40, 30, 'Perfilado de barba con toalla caliente, espuma artesanal y aceite hidratante.', TRUE, FALSE, 'from-emerald-500/20 to-teal-500/5'),
      ('srv-4', 't1', 'Combo Completo VIP', 'Combos', 85, 60, 'Corte degradado o clásico + perfilado de barba + mascarilla negra + bebida.', TRUE, TRUE, 'from-amber-400/25 to-yellow-500/10'),
      ('srv-5', 't1', 'Diseño & Freestyle', 'Diseño', 65, 45, 'Líneas geométricas o diseño personalizado a navaja con acabado de precisión.', TRUE, FALSE, 'from-purple-500/20 to-fuchsia-500/5')
    ON CONFLICT (id) DO NOTHING
  `;
  await sql`
    INSERT INTO barbers (id, tenant_id, name, initials, specialty, rating, reviews, bookings_today, revenue_today, commission_pct, status, check_in, shift, attendance, avatar_bg)
    VALUES
      ('b-1', 't1', 'Mateo Mendoza', 'MM', 'Especialista en degradados', 4.9, 148, 7, 445, 45, 'Disponible', '09:00', '09:00 - 19:00', 'Presente', 'bg-amber-500/20 text-amber-300 border-amber-500/40'),
      ('b-2', 't1', 'Diego Paredes', 'DP', 'Maestro en barba y afeitado clásico', 4.8, 112, 6, 380, 45, 'Ocupado', '09:05', '09:00 - 19:00', 'Presente', 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'),
      ('b-3', 't1', 'Sebastián Quispe', 'SQ', 'Freestyle, tijera y cortes urbanos', 4.9, 96, 5, 325, 40, 'Disponible', '10:00', '10:00 - 20:00', 'Presente', 'bg-sky-500/20 text-sky-300 border-sky-500/40'),
      ('b-4', 't1', 'Lucas Herrera', 'LH', 'Estilo ejecutivo y colorimetría', 4.7, 74, 4, 260, 40, 'Ocupado', '10:15', '10:00 - 20:00', 'Tarde', 'bg-purple-500/20 text-purple-300 border-purple-500/40')
    ON CONFLICT (id) DO NOTHING
  `;
  await sql`
    INSERT INTO clients (id, tenant_id, name, email, phone, visits, last_visit, total_spent, rating)
    VALUES
      ('c-1', 't1', 'Carlos Mendoza', 'carlos.mendoza@gmail.com', '+51 987 654 321', 14, '2026-12-24', 980, 5.0),
      ('c-2', 't1', 'Andrés Salazar', 'andres.salazar@outlook.com', '+51 992 411 805', 9, '2026-12-24', 645, 4.9),
      ('c-3', 't1', 'Rodrigo Chávez', 'rodrigo.ch@gmail.com', '+51 945 203 771', 6, '2026-12-23', 410, 4.8),
      ('c-4', 't1', 'Fernando Torres', 'ftorres.pe@gmail.com', '+51 961 884 120', 11, '2026-12-22', 820, 5.0)
    ON CONFLICT (id) DO NOTHING
  `;
  await sql`
    INSERT INTO bookings (id, tenant_id, client_id, client_name, barber_id, barber_name, service_id, service_name, price, booking_date, booking_time, status)
    VALUES
      ('bk-1', 't1', 'c-1', 'Carlos Mendoza', 'b-1', 'Mateo Mendoza', 'srv-4', 'Combo Completo VIP', 85, '2026-12-24', '10:00', 'Completada'),
      ('bk-2', 't1', 'c-2', 'Andrés Salazar', 'b-2', 'Diego Paredes', 'srv-2', 'Corte Degradado (Skin Fade)', 55, '2026-12-24', '11:30', 'Confirmada'),
      ('bk-3', 't1', 'c-3', 'Rodrigo Chávez', 'b-3', 'Sebastián Quispe', 'srv-3', 'Barba + Afeitado Ritual', 40, '2026-12-24', '13:00', 'Pendiente'),
      ('bk-4', 't1', 'c-4', 'Fernando Torres', 'b-1', 'Mateo Mendoza', 'srv-2', 'Corte Degradado (Skin Fade)', 55, '2026-12-24', '15:30', 'Confirmada')
    ON CONFLICT (id) DO NOTHING
  `;
  await sql`
    INSERT INTO products (id, tenant_id, name, category, price, stock, description, active, tag)
    VALUES
      ('p-1', 't1', 'Pomada Mate Fijación Fuerte', 'Cabello', 55, 18, 'Acabado natural sin brillo, base agua de fácil lavado (100g).', TRUE, 'Más vendido'),
      ('p-2', 't1', 'Aceite Orgánico para Barba', 'Barba', 48, 14, 'Argán, jojoba y aroma a madera de cedro. Suaviza e hidrata (30ml).', TRUE, 'Nuevo'),
      ('p-3', 't1', 'Polvo Texturizador Volumen', 'Cabello', 45, 22, 'Volumen instantáneo con efecto seco para fades y crop tops.', TRUE, ''),
      ('p-4', 't1', 'Bálsamo After Shave Mentolado', 'Afeitado', 42, 11, 'Calma la irritación post-navaja con sensación refrescante.', TRUE, ''),
      ('p-5', 't1', 'Cepillo Cerdas de Jabalí', 'Accesorios', 65, 8, 'Mango ergonómico de madera de nogal para moldear barba y fade.', TRUE, 'Premium')
    ON CONFLICT (id) DO NOTHING
  `;
  await sql`
    INSERT INTO social_links (id, tenant_id, platform, label, handle, url, active, clicks)
    VALUES
      ('soc-1', 't1', 'Instagram', 'Instagram Oficial', '@royalcut.barber', 'https://instagram.com/royalcut.barber', TRUE, 412),
      ('soc-2', 't1', 'TikTok', 'TikTok Cortes & Fades', '@royalcut.pe', 'https://tiktok.com/@royalcut.pe', TRUE, 689),
      ('soc-3', 't1', 'WhatsApp', 'Reservas por WhatsApp', '+51 987 654 321', 'https://wa.me/51987654321', TRUE, 534),
      ('soc-4', 't1', 'Facebook', 'Facebook Fan Page', '/RoyalCutBarberStudio', 'https://facebook.com/RoyalCutBarberStudio', TRUE, 168),
      ('soc-5', 't1', 'Google Maps', 'Cómo llegar al local', 'Av. Larco 740, Miraflores', 'https://maps.google.com/?q=Av+Larco+740+Miraflores', TRUE, 295)
    ON CONFLICT (id) DO NOTHING
  `;
  await sql`
    INSERT INTO invoices (id, tenant_id, number, client_name, invoice_date, amount, status, payment_method, concept)
    VALUES
      ('inv-1', 't1', 'FAC-0001', 'Carlos Mendoza', '2026-12-24', 85, 'Pagada', 'Tarjeta', 'Combo Completo VIP'),
      ('inv-2', 't1', 'FAC-0002', 'Andrés Salazar', '2026-12-24', 110, 'Pagada', 'Stripe', 'Corte Degradado + Pomada Mate'),
      ('inv-3', 't1', 'FAC-0003', 'Rodrigo Chávez', '2026-12-24', 40, 'Pendiente', 'Transferencia', 'Barba + Afeitado Ritual'),
      ('inv-4', 't1', 'FAC-0004', 'Fernando Torres', '2026-12-22', 135, 'Pagada', 'Efectivo', 'Combo VIP + Aceite de Barba')
    ON CONFLICT (id) DO NOTHING
  `;
  await sql`
    INSERT INTO agent_configs (tenant_id, business_name, description, address, open_time, close_time, tone, welcome_message)
    VALUES (
      't1',
      'Royal Cut Barber Studio',
      'Barbería moderna especializada en degradados, perfilado de barba con toalla caliente y productos premium.',
      'Av. José Larco 740, Miraflores, Lima',
      '09:00',
      '20:00',
      'Amigable',
      '¡Hola! Bienvenido a {{nombre_negocio}} 💈 ¿Te gustaría ver nuestros cortes y precios o agendar un turno hoy?'
    )
    ON CONFLICT (tenant_id) DO NOTHING
  `;
  await sql`
    INSERT INTO marketing_campaigns (id, tenant_id, title, channel, code, discount_label, sent, converted, active)
    VALUES
      ('mk-1', 't1', 'Promo Fin de Año -15% Combo VIP', 'WhatsApp', 'ROYAL15', '15% OFF', 320, 68, TRUE),
      ('mk-2', 't1', 'Reactivación Clientes Inactivos (30d)', 'WhatsApp', 'VUELVE10', 'S/ 10 OFF', 145, 34, TRUE),
      ('mk-3', 't1', 'Lanzamiento Pomada Mate en Tienda', 'Instagram', 'SHOP20', '20% OFF', 510, 49, FALSE)
    ON CONFLICT (id) DO NOTHING
  `;
}
