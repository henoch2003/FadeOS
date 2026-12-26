import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { getServerSession } from '@/lib/auth';
import { dispatchN8nEvent } from '@/lib/n8n';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  try {
    const body = await req.json();
    const tenantId = session.tenantId;
    const id = `bk-${Date.now()}`;
    const booking = {
      id,
      clientId: String(body.clientId || ''),
      clientName: String(body.clientName || 'Cliente'),
      barberId: String(body.barberId || ''),
      barberName: String(body.barberName || 'Barbero'),
      serviceId: String(body.serviceId || ''),
      serviceName: String(body.serviceName || 'Corte'),
      price: Math.max(0, Number(body.price) || 0),
      date: String(body.date || new Date().toISOString().slice(0, 10)),
      time: String(body.time || '12:00'),
      status: 'Confirmada',
    };

    let tenantSlug = 'royal-cut';
    if (hasDatabase()) {
      const sql = await ensureDbReady();
      const tRows = await sql`SELECT slug FROM tenants WHERE id = ${tenantId} LIMIT 1`;
      if (tRows[0]?.slug) tenantSlug = tRows[0].slug;
      await sql`
        INSERT INTO bookings (id, tenant_id, client_id, client_name, barber_id, barber_name, service_id, service_name, price, booking_date, booking_time, status, source)
        VALUES (${booking.id}, ${tenantId}, ${booking.clientId}, ${booking.clientName}, ${booking.barberId}, ${booking.barberName}, ${booking.serviceId}, ${booking.serviceName}, ${booking.price}, ${booking.date}, ${booking.time}, ${booking.status}, 'panel')
      `;
    }
    await dispatchN8nEvent('booking.created', tenantSlug, booking);
    return NextResponse.json({ ok: true, booking }, { status: 201 });
  } catch (err) {
    console.error('[api/bookings POST]', err);
    return NextResponse.json({ error: 'Error creando reserva.' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  try {
    const body = await req.json();
    const id = String(body.id || '');
    const status = String(body.status || 'Confirmada');
    const tenantId = session.tenantId;
    let tenantSlug = 'royal-cut';
    if (hasDatabase() && id) {
      const sql = await ensureDbReady();
      const tRows = await sql`SELECT slug FROM tenants WHERE id = ${tenantId} LIMIT 1`;
      if (tRows[0]?.slug) tenantSlug = tRows[0].slug;
      await sql`UPDATE bookings SET status = ${status} WHERE id = ${id} AND tenant_id = ${tenantId}`;
    }
    await dispatchN8nEvent('booking.status_changed', tenantSlug, { id, status });
    return NextResponse.json({ ok: true, id, status });
  } catch (err) {
    console.error('[api/bookings PATCH]', err);
    return NextResponse.json({ error: 'Error actualizando reserva.' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  try {
    const url = new URL(req.url);
    const id = url.searchParams.get('id')?.trim() || '';
    if (!id) return NextResponse.json({ error: 'ID de reserva requerido.' }, { status: 400 });
    if (hasDatabase()) {
      const sql = await ensureDbReady();
      await sql`DELETE FROM bookings WHERE id = ${id} AND tenant_id = ${session.tenantId}`;
    }
    return NextResponse.json({ ok: true, id });
  } catch (err) {
    console.error('[api/bookings DELETE]', err);
    return NextResponse.json({ error: 'Error eliminando reserva.' }, { status: 500 });
  }
}
