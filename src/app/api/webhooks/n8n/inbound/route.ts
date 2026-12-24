import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { verifyN8nInboundSecret } from '@/lib/n8n';

export const dynamic = 'force-dynamic';

/**
 * Endpoint oficial para que tus workflows de n8n consulten configuración del Agente IA,
 * catálogo de cortes/precios y creen reservas reales directamente en Neon PostgreSQL.
 *
 * Cabecera obligatoria: x-barberflow-secret: <N8N_WEBHOOK_SECRET>
 */
export async function GET(req: Request) {
  if (!verifyN8nInboundSecret(req)) {
    return NextResponse.json({ error: 'Secreto x-barberflow-secret inválido.' }, { status: 401 });
  }
  if (!hasDatabase()) {
    return NextResponse.json({ error: 'DATABASE_URL no configurada.' }, { status: 503 });
  }
  const url = new URL(req.url);
  const slug = String(url.searchParams.get('tenant') || 'royal-cut').trim().toLowerCase();
  const sql = await ensureDbReady();
  const tRows = await sql`SELECT id, slug, name, city FROM tenants WHERE slug = ${slug} LIMIT 1`;
  if (!tRows.length) return NextResponse.json({ error: 'Barbería no encontrada.' }, { status: 404 });

  const tenant = tRows[0];
  const [agentRows, services, barbers, socials] = await Promise.all([
    sql`SELECT * FROM agent_configs WHERE tenant_id = ${tenant.id} LIMIT 1`,
    sql`SELECT id, name, category, price, duration_min, description FROM services WHERE tenant_id = ${tenant.id} AND active = TRUE ORDER BY price ASC`,
    sql`SELECT id, name, specialty, status FROM barbers WHERE tenant_id = ${tenant.id}`,
    sql`SELECT platform, label, handle, url FROM social_links WHERE tenant_id = ${tenant.id} AND active = TRUE`,
  ]);

  return NextResponse.json({
    ok: true,
    tenant,
    agent: agentRows[0] || null,
    services: services.map((s) => ({ ...s, price: Number(s.price), durationMin: Number(s.duration_min) })),
    barbers,
    socials,
  });
}

export async function POST(req: Request) {
  if (!verifyN8nInboundSecret(req)) {
    return NextResponse.json({ error: 'Secreto x-barberflow-secret inválido.' }, { status: 401 });
  }
  if (!hasDatabase()) {
    return NextResponse.json({ error: 'DATABASE_URL no configurada.' }, { status: 503 });
  }
  try {
    const body = await req.json();
    const slug = String(body.tenant || 'royal-cut').trim().toLowerCase();
    const sql = await ensureDbReady();
    const tRows = await sql`SELECT id, name FROM tenants WHERE slug = ${slug} LIMIT 1`;
    if (!tRows.length) return NextResponse.json({ error: 'Barbería no encontrada.' }, { status: 404 });
    const tenantId = tRows[0].id;

    const action = String(body.action || 'create_booking');
    if (action === 'create_booking') {
      const clientName = String(body.clientName || '').trim();
      const clientPhone = String(body.clientPhone || '').trim();
      const serviceName = String(body.serviceName || 'Corte Clásico').trim();
      const date = String(body.date || new Date().toISOString().slice(0, 10));
      const time = String(body.time || '16:00');
      if (!clientName) {
        return NextResponse.json({ error: 'clientName es obligatorio.' }, { status: 400 });
      }

      const srvRows = await sql`SELECT id, name, price FROM services WHERE tenant_id = ${tenantId} AND LOWER(name) LIKE LOWER(${'%' + serviceName + '%'}) LIMIT 1`;
      const barberRows = await sql`SELECT id, name FROM barbers WHERE tenant_id = ${tenantId} ORDER BY (CASE WHEN status = 'Disponible' THEN 0 ELSE 1 END) ASC LIMIT 1`;

      const srv = srvRows[0];
      const barber = barberRows[0];
      const bookingId = `bk-n8n-${Date.now()}`;
      const price = srv ? Number(srv.price) : 45;

      if (clientPhone) {
        await sql`
          INSERT INTO clients (id, tenant_id, name, email, phone, visits, last_visit, total_spent, rating)
          VALUES (${'c-' + Date.now()}, ${tenantId}, ${clientName}, '', ${clientPhone}, 1, ${date}, ${price}, 5.0)
          ON CONFLICT (id) DO NOTHING
        `;
      }

      await sql`
        INSERT INTO bookings (id, tenant_id, client_name, barber_id, barber_name, service_id, service_name, price, booking_date, booking_time, status, source)
        VALUES (${bookingId}, ${tenantId}, ${clientName}, ${barber?.id || ''}, ${barber?.name || 'Barbero de turno'}, ${srv?.id || ''}, ${srv?.name || serviceName}, ${price}, ${date}, ${time}, 'Confirmada', 'n8n-ai')
      `;

      return NextResponse.json({
        ok: true,
        booking: {
          id: bookingId,
          clientName,
          barberName: barber?.name || 'Barbero de turno',
          serviceName: srv?.name || serviceName,
          price,
          date,
          time,
          status: 'Confirmada',
        },
      }, { status: 201 });
    }

    return NextResponse.json({ error: 'Acción no soportada.' }, { status: 400 });
  } catch (err) {
    console.error('[api/webhooks/n8n/inbound]', err);
    return NextResponse.json({ error: 'Error procesando webhook n8n.' }, { status: 500 });
  }
}
