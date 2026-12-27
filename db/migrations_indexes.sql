-- FadeOS — Índices de rendimiento y prevención de doble reserva
-- Ejecutar una vez en Neon SQL Editor (es idempotente: IF NOT EXISTS)

-- Tablas core
CREATE INDEX IF NOT EXISTS idx_bookings_tenant_date
  ON bookings (tenant_id, booking_date DESC);
CREATE INDEX IF NOT EXISTS idx_invoices_tenant_date
  ON invoices (tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_clients_tenant
  ON clients (tenant_id);
CREATE INDEX IF NOT EXISTS idx_services_tenant
  ON services (tenant_id);
CREATE INDEX IF NOT EXISTS idx_products_tenant
  ON products (tenant_id);

-- Fidelización y NFC
CREATE INDEX IF NOT EXISTS idx_loyalty_members_tenant_phone
  ON loyalty_members (tenant_id, phone);
CREATE INDEX IF NOT EXISTS idx_loyalty_members_tenant_qr
  ON loyalty_members (tenant_id, qr_token);
CREATE INDEX IF NOT EXISTS idx_loyalty_events_member_date
  ON loyalty_events (tenant_id, member_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_loyalty_nfc_tenant_token
  ON loyalty_nfc_cards (tenant_id, nfc_token);

-- Reseñas y Facturación SaaS
CREATE INDEX IF NOT EXISTS idx_reviews_tenant_date
  ON review_submissions (tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_saas_invoices_tenant
  ON saas_invoices (tenant_id, created_at DESC);

-- Opcional: Índice único parcial para impedir doble reserva simultánea del mismo barbero/horario
-- (Verifica primero que no existan duplicados activos antes de ejecutar esta línea)
-- CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_unique_active_slot
--   ON bookings (tenant_id, barber_id, booking_date, booking_time)
--   WHERE status <> 'Cancelada' AND barber_id IS NOT NULL AND barber_id <> '';
