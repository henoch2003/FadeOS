import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { dispatchN8nEvent } from '@/lib/n8n';
import { checkRateLimit } from '@/lib/rateLimit';
import { normalizeModules } from '@/lib/modules';
import { normalizeTheme } from '@/lib/theme';
import { isInLunchBreak } from '@/lib/schedule';

export const dynamic = 'force-dynamic';

function normalizePhone(raw: unknown): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length > 9 && digits.startsWith('51')) {
    return digits.slice(-9);
  }
  return digits.slice(-12);
}

export async function GET(_req: Request, { params }: { params: { slug: string } }) {
  const slug = String(params?.slug || 'royal-cut').toLowerCase();
  if (!hasDatabase()) {
    return NextResponse.json({ error: 'Conecta Neon DATABASE_URL para cargar la página pública.' }, { status: 503 });
  }
  const sql = await ensureDbReady();
  const tRows = await sql`
    SELECT id, slug, name, city, plan, modules_json, theme_json, tagline, logo_url, banner_url, whatsapp_phone
    FROM tenants
    WHERE slug = ${slug} AND is_active = TRUE
    LIMIT 1
  `;
  if (!tRows.length) return NextResponse.json({ error: 'Barbería no encontrada.' }, { status: 404 });
  const t = tRows[0];
  const modules = normalizeModules(t.modules_json);
  const theme = normalizeTheme(t.theme_json);

  const [services, products, socials, barbers, agentRows, takenRows] = await Promise.all([
    sql`SELECT id, name, category, price, duration_min, description, popular, image_url FROM services WHERE tenant_id = ${t.id} AND active = TRUE ORDER BY popular DESC, name ASC`,
    sql`SELECT id, name, category, price, stock, description, tag, image_url FROM products WHERE tenant_id = ${t.id} AND active = TRUE ORDER BY created_at DESC`,
    sql`SELECT id, platform, label, handle, url FROM social_links WHERE tenant_id = ${t.id} AND active = TRUE`,
    sql`SELECT id, name, initials, specialty, rating, reviews, image_url, status FROM barbers WHERE tenant_id = ${t.id} ORDER BY name ASC`,
    sql`SELECT address, open_time, close_time, lunch_enabled, lunch_start, lunch_end, description FROM agent_configs WHERE tenant_id = ${t.id} LIMIT 1`,
    sql`SELECT barber_id, booking_date, booking_time FROM bookings WHERE tenant_id = ${t.id} AND status <> 'Cancelada' ORDER BY booking_date DESC LIMIT 300`,
  ]);

  return NextResponse.json({
    tenant: {
      id: t.id,
      slug: t.slug,
      name: t.name,
      city: t.city,
      plan: t.plan,
      tagline: t.tagline || 'Estilo, precisión y ritual de barbería',
      logoUrl: t.logo_url || '',
      bannerUrl: t.banner_url || '',
      whatsappPhone: t.whatsapp_phone || '',
      modules,
      theme,
    },
    info: agentRows[0] || null,
    services: services.map((s) => ({
      id: s.id,
      name: s.name,
      category: s.category,
      price: Number(s.price),
      durationMin: Number(s.duration_min),
      description: s.description,
      popular: Boolean(s.popular),
      imageUrl: s.image_url || '',
    })),
    products: products.map((p) => ({
      id: p.id,
      name: p.name,
      category: p.category,
      price: Number(p.price),
      stock: Number(p.stock),
      description: p.description,
      tag: p.tag || '',
      imageUrl: p.image_url || '',
    })),
    socials,
    barbers: barbers.map((b) => ({
      id: b.id,
      name: b.name,
      initials: b.initials || String(b.name || 'B').slice(0, 2).toUpperCase(),
      specialty: b.specialty,
      rating: Number(b.rating),
      reviews: Number(b.reviews || 0),
      imageUrl: b.image_url || '',
      status: b.status,
    })),
    takenSlots: takenRows.map((r) => ({
      barberId: r.barber_id || '',
      date: r.booking_date,
      time: r.booking_time,
    })),
  }, {
    headers: { 'Cache-Control': 'no-store, max-age=0' },
  });
}

export async function POST(req: Request, { params }: { params: { slug: string } }) {
  const slug = String(params?.slug || 'royal-cut').toLowerCase();
  if (!hasDatabase()) return NextResponse.json({ error: 'DATABASE_URL no configurada.' }, { status: 503 });
  const body = await req.json();
  const sql = await ensureDbReady();
  const tRows = await sql`SELECT id, modules_json FROM tenants WHERE slug = ${slug} AND is_active = TRUE LIMIT 1`;
  if (!tRows.length) return NextResponse.json({ error: 'Barbería no encontrada.' }, { status: 404 });
  const tenantId = tRows[0].id;
  const modules = normalizeModules(tRows[0].modules_json);

  // Store order checkout from public storefront
  if (body.action === 'order') {
    if (!modules.tienda) {
      return NextResponse.json({ error: 'La tienda online no está habilitada para esta barbería.' }, { status: 403 });
    }
    const items = Array.isArray(body.items) ? body.items : [];
    const clientName = String(body.clientName || 'Cliente Tienda Web').trim().slice(0, 80);
    if (!items.length) {
      return NextResponse.json({ error: 'Tu carrito está vacío.' }, { status: 400 });
    }
    let total = 0;
    const summaryParts: string[] = [];
    for (const it of items) {
      const pid = String(it.productId || '');
      const qty = Math.max(1, Math.trunc(Number(it.qty) || 1));
      const pRows = await sql`SELECT id, name, price, stock FROM products WHERE id = ${pid} AND tenant_id = ${tenantId} LIMIT 1`;
      if (!pRows.length) continue;
      const prod = pRows[0];
      total += Number(prod.price) * qty;
      summaryParts.push(`${qty}x ${prod.name}`);
      await sql`UPDATE products SET stock = GREATEST(0, stock - ${qty}) WHERE id = ${pid} AND tenant_id = ${tenantId}`;
    }
    const invId = `inv-web-${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
    const invNum = `WEB-${String(Date.now()).slice(-4)}`;
    await sql`
      INSERT INTO invoices (id, tenant_id, number, client_name, invoice_date, amount, status, payment_method, concept)
      VALUES (${invId}, ${tenantId}, ${invNum}, ${clientName}, ${new Date().toISOString().slice(0, 10)}, ${total}, 'Pendiente', 'Transferencia', ${summaryParts.join(', ') || 'Pedido Tienda Online'})
    `;
    await dispatchN8nEvent('order.created', slug, { invoiceNumber: invNum, clientName, total, concept: summaryParts.join(', ') });
    return NextResponse.json({ ok: true, orderNumber: invNum, total }, { status: 201 });
  }

  // Lookup client's active bookings by WhatsApp/phone so they can cancel before rebooking
  if (body.action === 'lookup_booking') {
    const rl = checkRateLimit(req, `lookup-booking:${slug}`, 20, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Demasiadas consultas. Espera ${rl.retryAfterSec} segundos.` },
        { status: 429 }
      );
    }
    const phone = normalizePhone(body.clientPhone);
    if (phone.length < 6) {
      return NextResponse.json({ error: 'Ingresa tu número de WhatsApp válido (mínimo 6 dígitos).' }, { status: 400 });
    }
    const rows = await sql`
      SELECT id, client_name, barber_id, barber_name, service_name, price, booking_date, booking_time, status
      FROM bookings
      WHERE tenant_id = ${tenantId}
        AND client_phone = ${phone}
        AND status NOT IN ('Cancelada', 'Completada')
      ORDER BY booking_date ASC, booking_time ASC
      LIMIT 10
    `;
    return NextResponse.json({
      ok: true,
      bookings: rows.map((r) => ({
        id: String(r.id),
        clientName: String(r.client_name || ''),
        barberId: String(r.barber_id || ''),
        barberName: String(r.barber_name || ''),
        serviceName: String(r.service_name || ''),
        price: Number(r.price || 0),
        date: String(r.booking_date || ''),
        time: String(r.booking_time || ''),
        status: String(r.status || ''),
      })),
    });
  }

  // Client self-cancellation of their active booking (frees slot & allows booking a new turn)
  if (body.action === 'cancel_booking') {
    const bookingId = String(body.bookingId || '').trim();
    const phone = normalizePhone(body.clientPhone);
    if (!bookingId || phone.length < 6) {
      return NextResponse.json({ error: 'Faltan datos para anular la reserva.' }, { status: 400 });
    }
    const existing = await sql`
      SELECT id, barber_id, booking_date, booking_time, status
      FROM bookings
      WHERE id = ${bookingId} AND tenant_id = ${tenantId} AND client_phone = ${phone}
      LIMIT 1
    `;
    if (!existing.length) {
      return NextResponse.json({ error: 'No encontramos esa reserva asociada a tu WhatsApp.' }, { status: 404 });
    }
    await sql`
      UPDATE bookings
      SET status = 'Cancelada'
      WHERE id = ${bookingId} AND tenant_id = ${tenantId}
    `;
    await dispatchN8nEvent('booking.status_changed', slug, { id: bookingId, status: 'Cancelada', source: 'cliente-web' });
    return NextResponse.json({
      ok: true,
      cancelled: {
        id: bookingId,
        barberId: String(existing[0].barber_id || ''),
        date: String(existing[0].booking_date || ''),
        time: String(existing[0].booking_time || ''),
      },
    });
  }

  // Public booking creation
  if (!modules.reservas) {
    return NextResponse.json({ error: 'Las reservas online no están habilitadas para esta barbería.' }, { status: 403 });
  }

  const clientName = String(body.clientName || '').trim().slice(0, 80);
  const clientPhoneRaw = String(body.clientPhone || '').trim().slice(0, 30);
  const clientPhone = normalizePhone(clientPhoneRaw);
  const serviceId = String(body.serviceId || '');
  const barberId = String(body.barberId || '');
  const date = String(body.date || '');
  const time = String(body.time || '');
  if (!clientName || !serviceId || !date || !time) {
    return NextResponse.json({ error: 'Completa nombre, servicio, fecha y hora.' }, { status: 400 });
  }
  if (clientPhone.length < 6) {
    return NextResponse.json({ error: 'Ingresa un número de WhatsApp válido para confirmar tu turno.' }, { status: 400 });
  }

  // Block bookings during configured lunch break
  const scheduleRows = await sql`SELECT lunch_enabled, lunch_start, lunch_end FROM agent_configs WHERE tenant_id = ${tenantId} LIMIT 1`;
  if (scheduleRows.length) {
    const sc = scheduleRows[0];
    if (isInLunchBreak(time, sc.lunch_enabled !== false, String(sc.lunch_start || '13:00'), String(sc.lunch_end || '14:00'))) {
      return NextResponse.json(
        { error: `Ese horario corresponde a la hora de almuerzo (${sc.lunch_start || '13:00'} – ${sc.lunch_end || '14:00'}). Elige otro horario disponible.` },
        { status: 400 }
      );
    }
  }

  const srvRows = await sql`SELECT id, name, price FROM services WHERE id = ${serviceId} AND tenant_id = ${tenantId} LIMIT 1`;
  const barberRows = await sql`SELECT id, name FROM barbers WHERE id = ${barberId} AND tenant_id = ${tenantId} LIMIT 1`;
  const srv = srvRows[0];
  if (!srv) return NextResponse.json({ error: 'Servicio inválido.' }, { status: 400 });

  // Prevent same person from booking multiple active turns on the same day
  const sameDayRows = await sql`
    SELECT id, booking_date, booking_time, service_name, barber_name
    FROM bookings
    WHERE tenant_id = ${tenantId}
      AND booking_date = ${date}
      AND status NOT IN ('Cancelada', 'Completada')
      AND (
        client_phone = ${clientPhone}
        OR (client_phone = '' AND LOWER(TRIM(client_name)) = LOWER(${clientName}))
      )
    LIMIT 1
  `;
  if (sameDayRows.length) {
    const ex = sameDayRows[0];
    return NextResponse.json(
      {
        error: `Ya tienes una reserva activa el ${ex.booking_date} a las ${ex.booking_time} (${ex.service_name}). Anula tu reserva anterior para poder elegir otro turno ese mismo día.`,
        existingBooking: {
          id: String(ex.id),
          date: String(ex.booking_date),
          time: String(ex.booking_time),
          serviceName: String(ex.service_name),
          barberName: String(ex.barber_name || ''),
        },
      },
      { status: 409 }
    );
  }

  // Prevent double booking same barber + date + time
  if (barberRows[0]?.id) {
    const conflict = await sql`
      SELECT id FROM bookings
      WHERE tenant_id = ${tenantId} AND barber_id = ${barberRows[0].id} AND booking_date = ${date} AND booking_time = ${time} AND status <> 'Cancelada'
      LIMIT 1
    `;
    if (conflict.length) {
      return NextResponse.json({ error: 'Ese horario acaba de ser reservado. Elige otra hora.' }, { status: 409 });
    }
  }

  const id = `bk-web-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
  try {
    await sql`
      INSERT INTO bookings (id, tenant_id, client_name, client_phone, barber_id, barber_name, service_id, service_name, price, booking_date, booking_time, status, source)
      VALUES (${id}, ${tenantId}, ${clientName}, ${clientPhone}, ${barberRows[0]?.id || ''}, ${barberRows[0]?.name || 'Cualquier barbero'}, ${srv.id}, ${srv.name}, ${Number(srv.price)}, ${date}, ${time}, 'Confirmada', 'web-publica')
    `;
  } catch (err: unknown) {
    const pgCode = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code?: unknown }).code) : '';
    if (pgCode === '23505') {
      return NextResponse.json({ error: 'Ese horario acaba de ser reservado. Elige otra hora.' }, { status: 409 });
    }
    throw err;
  }
  if (clientPhoneRaw) {
    const cId = `c-web-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    await sql`
      INSERT INTO clients (id, tenant_id, name, phone, visits, last_visit, total_spent, rating)
      VALUES (${cId}, ${tenantId}, ${clientName}, ${clientPhoneRaw}, 1, ${date}, ${Number(srv.price)}, 5.0)
    `;
  }
  await dispatchN8nEvent('booking.created', slug, {
    id,
    clientName,
    clientPhone: clientPhoneRaw,
    barberName: barberRows[0]?.name || 'Cualquier barbero',
    serviceName: srv.name,
    price: Number(srv.price),
    date,
    time,
    source: 'web-publica',
  });
  return NextResponse.json({ ok: true, id }, { status: 201 });
}
