import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { getServerSession, canManageCajaSession } from '@/lib/auth';
import { dispatchN8nEvent } from '@/lib/n8n';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!hasDatabase()) {
    return NextResponse.json({ ok: true, bookings: [] }, { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate', Pragma: 'no-cache', Expires: '0' } });
  }
  try {
    const sql = await ensureDbReady();
    const tenantId = session.tenantId;
    const rows = await sql`
      SELECT id, client_id, client_name, client_phone, barber_id, barber_name, service_id, service_name, price, booking_date, booking_time, status, source
      FROM bookings
      WHERE tenant_id = ${tenantId}
      ORDER BY booking_date DESC, booking_time DESC
      LIMIT 200
    `;
    const roleLower = String(session.role || 'owner').toLowerCase();
    const isBarberRole = roleLower === 'barber';
    const myBarberId = String(session.barberId || '');
    const todayLima = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });
    const filtered = isBarberRole
      ? rows.filter((b) => {
          const isToday = String(b.booking_date || '') === todayLima;
          const assigned = String(b.barber_id || '');
          if (!myBarberId) return true;
          if (assigned === myBarberId) return true;
          return assigned === '' && isToday;
        })
      : rows;
    return NextResponse.json(
      {
        ok: true,
        bookings: filtered.map((bk) => ({
          id: String(bk.id),
          clientId: String(bk.client_id || ''),
          clientName: String(bk.client_name || ''),
          clientPhone: String(bk.client_phone || ''),
          barberId: String(bk.barber_id || ''),
          barberName: String(bk.barber_name || ''),
          serviceId: String(bk.service_id || ''),
          serviceName: String(bk.service_name || ''),
          price: Number(bk.price || 0),
          date: String(bk.booking_date || ''),
          time: String(bk.booking_time || ''),
          status: String(bk.status || 'Pendiente'),
          source: String(bk.source || ''),
        })),
      },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate', Pragma: 'no-cache', Expires: '0' } }
    );
  } catch (err) {
    console.error('[api/bookings GET]', err);
    return NextResponse.json({ error: 'Error consultando reservas.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!canManageCajaSession(session)) {
    return NextResponse.json({ error: 'Solo dueño o recepción pueden crear turnos.' }, { status: 403 });
  }
  try {
    const body = await req.json();
    const tenantId = session.tenantId;
    const isWalkInPaid = Boolean(body.walkInPaid);
    const id = `bk-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const limaNow = new Date();
    const defaultDate = limaNow.toLocaleDateString('en-CA', { timeZone: 'America/Lima' });
    const defaultTime = limaNow.toLocaleTimeString('en-GB', { timeZone: 'America/Lima', hour: '2-digit', minute: '2-digit' });

    const booking = {
      id,
      clientId: String(body.clientId || ''),
      clientName: String(body.clientName || 'Cliente').trim().slice(0, 80),
      clientPhone: String(body.clientPhone || '').trim().slice(0, 30),
      barberId: String(body.barberId || ''),
      barberName: String(body.barberName || 'Barbero'),
      serviceId: String(body.serviceId || ''),
      serviceName: String(body.serviceName || 'Corte'),
      price: Math.max(0, Number(body.price) || 0),
      date: String(body.date || defaultDate),
      time: String(body.time || defaultTime),
      status: isWalkInPaid ? 'En cola (Pagado)' : String(body.status || 'Pendiente'),
      source: isWalkInPaid ? 'walk-in' : String(body.source || 'panel'),
    };

    let tenantSlug = 'royal-cut';
    let createdInvoice: { id: string; number: string; amount: number; paymentMethod: string } | null = null;

    if (hasDatabase()) {
      const sql = await ensureDbReady();
      const tRows = await sql`SELECT slug, invoice_series FROM tenants WHERE id = ${tenantId} LIMIT 1`;
      if (tRows[0]?.slug) tenantSlug = tRows[0].slug;
      await sql`
        INSERT INTO bookings (id, tenant_id, client_id, client_name, client_phone, barber_id, barber_name, service_id, service_name, price, booking_date, booking_time, status, source)
        VALUES (${booking.id}, ${tenantId}, ${booking.clientId}, ${booking.clientName}, ${booking.clientPhone}, ${booking.barberId}, ${booking.barberName}, ${booking.serviceId}, ${booking.serviceName}, ${booking.price}, ${booking.date}, ${booking.time}, ${booking.status}, ${booking.source})
      `;

      // If client paid upfront as walk-in, emit paid invoice atomically
      if (isWalkInPaid && booking.price > 0) {
        const series = String(tRows[0]?.invoice_series || 'B001').toUpperCase();
        const seqRows = await sql`
          UPDATE tenants
          SET invoice_seq = GREATEST(
            COALESCE(invoice_seq, 0),
            (SELECT COUNT(*)::int FROM invoices WHERE tenant_id = ${tenantId})
          ) + 1
          WHERE id = ${tenantId}
          RETURNING invoice_seq
        `;
        const seq = Number(seqRows[0]?.invoice_seq || 1);
        const invNumber = `${series}-${String(seq).padStart(4, '0')}`;
        const invId = `inv-${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
        const payMethod = String(body.paymentMethod || 'Yape');
        await sql`
          INSERT INTO invoices (id, tenant_id, number, client_name, invoice_date, amount, status, payment_method, concept)
          VALUES (${invId}, ${tenantId}, ${invNumber}, ${booking.clientName}, ${booking.date}, ${booking.price}, 'Pagada', ${payMethod}, ${booking.serviceName})
        `;
        createdInvoice = { id: invId, number: invNumber, amount: booking.price, paymentMethod: payMethod };
      }
    }
    await dispatchN8nEvent('booking.created', tenantSlug, booking);
    return NextResponse.json({ ok: true, booking, invoice: createdInvoice }, { status: 201 });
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
    const id = String(body.id || '').trim();
    const status = String(body.status || 'Confirmada');
    const tenantId = session.tenantId;
    const role = String(session.role || 'owner').toLowerCase();
    let tenantSlug = 'royal-cut';

    if (hasDatabase() && id) {
      const sql = await ensureDbReady();
      const tRows = await sql`SELECT slug FROM tenants WHERE id = ${tenantId} LIMIT 1`;
      if (tRows[0]?.slug) tenantSlug = tRows[0].slug;

      if (role === 'barber') {
        const allowedForBarber = new Set(['En silla', 'Completada', 'No llegó']);
        if (!allowedForBarber.has(status)) {
          return NextResponse.json({ error: 'Estado no permitido para el rol barbero.' }, { status: 403 });
        }
        const bkRows = await sql`
          SELECT id, barber_id FROM bookings WHERE id = ${id} AND tenant_id = ${tenantId} LIMIT 1
        `;
        if (!bkRows.length) {
          return NextResponse.json({ error: 'Turno no encontrado.' }, { status: 404 });
        }
        const assignedBarber = String(bkRows[0].barber_id || '');
        if (assignedBarber && session.barberId && assignedBarber !== session.barberId) {
          return NextResponse.json({ error: 'Este turno pertenece a otro barbero.' }, { status: 403 });
        }
        // Assign to this barber if it was unassigned walk-in
        await sql`
          UPDATE bookings
          SET status = ${status},
              barber_id = CASE WHEN barber_id IS NULL OR barber_id = '' THEN ${session.barberId || ''} ELSE barber_id END
          WHERE id = ${id} AND tenant_id = ${tenantId}
        `;
        if (session.barberId) {
          const nextBarberStatus = status === 'En silla' ? 'Ocupado' : 'Disponible';
          await sql`UPDATE barbers SET status = ${nextBarberStatus} WHERE id = ${session.barberId} AND tenant_id = ${tenantId}`;
        }
      } else {
        await sql`UPDATE bookings SET status = ${status} WHERE id = ${id} AND tenant_id = ${tenantId}`;
      }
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
  if (!canManageCajaSession(session)) {
    return NextResponse.json({ error: 'No tienes permiso para eliminar reservas.' }, { status: 403 });
  }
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
