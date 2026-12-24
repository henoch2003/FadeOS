import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { dispatchN8nEvent } from '@/lib/n8n';

export const dynamic = 'force-dynamic';

export async function GET(_req: Request, { params }: { params: { slug: string } }) {
  const slug = String(params?.slug || 'royal-cut').toLowerCase();
  if (!hasDatabase()) {
    return NextResponse.json({ error: 'Conecta Neon DATABASE_URL para cargar la página pública.' }, { status: 503 });
  }
  const sql = await ensureDbReady();
  const tRows = await sql`SELECT id, slug, name, city FROM tenants WHERE slug = ${slug} AND is_active = TRUE LIMIT 1`;
  if (!tRows.length) return NextResponse.json({ error: 'Barbería no encontrada.' }, { status: 404 });
  const tenant = tRows[0];
  const [services, products, socials, barbers, agentRows] = await Promise.all([
    sql`SELECT id, name, category, price, duration_min, description, popular FROM services WHERE tenant_id = ${tenant.id} AND active = TRUE`,
    sql`SELECT id, name, category, price, stock, description, tag FROM products WHERE tenant_id = ${tenant.id} AND active = TRUE`,
    sql`SELECT id, platform, label, handle, url FROM social_links WHERE tenant_id = ${tenant.id} AND active = TRUE`,
    sql`SELECT id, name, specialty, rating FROM barbers WHERE tenant_id = ${tenant.id}`,
    sql`SELECT address, open_time, close_time, description FROM agent_configs WHERE tenant_id = ${tenant.id} LIMIT 1`,
  ]);
  return NextResponse.json({
    tenant,
    info: agentRows[0] || null,
    services: services.map((s) => ({ ...s, price: Number(s.price), durationMin: Number(s.duration_min) })),
    products: products.map((p) => ({ ...p, price: Number(p.price), stock: Number(p.stock) })),
    socials,
    barbers,
  });
}

export async function POST(req: Request, { params }: { params: { slug: string } }) {
  const slug = String(params?.slug || 'royal-cut').toLowerCase();
  if (!hasDatabase()) return NextResponse.json({ error: 'DATABASE_URL no configurada.' }, { status: 503 });
  const body = await req.json();
  const sql = await ensureDbReady();
  const tRows = await sql`SELECT id FROM tenants WHERE slug = ${slug} AND is_active = TRUE LIMIT 1`;
  if (!tRows.length) return NextResponse.json({ error: 'Barbería no encontrada.' }, { status: 404 });
  const tenantId = tRows[0].id;

  const clientName = String(body.clientName || '').trim();
  const serviceId = String(body.serviceId || '');
  const barberId = String(body.barberId || '');
  const date = String(body.date || '');
  const time = String(body.time || '');
  if (!clientName || !serviceId || !date || !time) {
    return NextResponse.json({ error: 'Completa nombre, servicio, fecha y hora.' }, { status: 400 });
  }
  const srvRows = await sql`SELECT id, name, price FROM services WHERE id = ${serviceId} AND tenant_id = ${tenantId} LIMIT 1`;
  const barberRows = await sql`SELECT id, name FROM barbers WHERE id = ${barberId} AND tenant_id = ${tenantId} LIMIT 1`;
  const srv = srvRows[0];
  if (!srv) return NextResponse.json({ error: 'Servicio inválido.' }, { status: 400 });

  const id = `bk-web-${Date.now()}`;
  await sql`
    INSERT INTO bookings (id, tenant_id, client_name, barber_id, barber_name, service_id, service_name, price, booking_date, booking_time, status, source)
    VALUES (${id}, ${tenantId}, ${clientName}, ${barberRows[0]?.id || ''}, ${barberRows[0]?.name || 'Cualquier barbero'}, ${srv.id}, ${srv.name}, ${Number(srv.price)}, ${date}, ${time}, 'Pendiente', 'web-publica')
  `;
  await dispatchN8nEvent('booking.created', slug, { id, clientName, serviceName: srv.name, price: Number(srv.price), date, time, source: 'web-publica' });
  return NextResponse.json({ ok: true, id }, { status: 201 });
}
