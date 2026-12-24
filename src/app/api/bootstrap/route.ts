import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { getServerSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const session = getServerSession();
  if (!session) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }
  if (!hasDatabase()) {
    return NextResponse.json({ dbConnected: false, session });
  }

  try {
    const url = new URL(req.url);
    const tenantId = url.searchParams.get('tenantId') || session.tenantId || 't1';
    const sql = await ensureDbReady();

    const [tenants, services, barbers, clients, bookings, products, socials, invoices, agentRows, campaigns] = await Promise.all([
      sql`SELECT id, slug, name, city, plan FROM tenants WHERE is_active = TRUE ORDER BY created_at ASC`,
      sql`SELECT * FROM services WHERE tenant_id = ${tenantId} ORDER BY created_at DESC`,
      sql`SELECT * FROM barbers WHERE tenant_id = ${tenantId} ORDER BY name ASC`,
      sql`SELECT * FROM clients WHERE tenant_id = ${tenantId} ORDER BY created_at DESC`,
      sql`SELECT * FROM bookings WHERE tenant_id = ${tenantId} ORDER BY booking_date DESC, booking_time DESC LIMIT 200`,
      sql`SELECT * FROM products WHERE tenant_id = ${tenantId} ORDER BY created_at DESC`,
      sql`SELECT * FROM social_links WHERE tenant_id = ${tenantId}`,
      sql`SELECT * FROM invoices WHERE tenant_id = ${tenantId} ORDER BY created_at DESC LIMIT 200`,
      sql`SELECT * FROM agent_configs WHERE tenant_id = ${tenantId} LIMIT 1`,
      sql`SELECT * FROM marketing_campaigns WHERE tenant_id = ${tenantId}`,
    ]);

    return NextResponse.json({
      dbConnected: true,
      session,
      tenants,
      services: services.map((s) => ({
        id: s.id,
        name: s.name,
        category: s.category,
        price: Number(s.price),
        durationMin: Number(s.duration_min),
        description: s.description,
        active: Boolean(s.active),
        popular: Boolean(s.popular),
        accent: s.accent,
      })),
      barbers: barbers.map((b) => ({
        id: b.id,
        name: b.name,
        initials: b.initials,
        specialty: b.specialty,
        rating: Number(b.rating),
        reviews: Number(b.reviews),
        bookingsToday: Number(b.bookings_today),
        revenueToday: Number(b.revenue_today),
        commissionPct: Number(b.commission_pct),
        status: b.status,
        checkIn: b.check_in,
        shift: b.shift,
        attendance: b.attendance,
        commissionPaid: Boolean(b.commission_paid),
        avatarBg: b.avatar_bg,
      })),
      clients: clients.map((c) => ({
        id: c.id,
        name: c.name,
        email: c.email,
        phone: c.phone,
        visits: Number(c.visits),
        lastVisit: c.last_visit,
        totalSpent: Number(c.total_spent),
        rating: Number(c.rating),
      })),
      bookings: bookings.map((bk) => ({
        id: bk.id,
        clientId: bk.client_id || '',
        clientName: bk.client_name,
        barberId: bk.barber_id || '',
        barberName: bk.barber_name,
        serviceId: bk.service_id || '',
        serviceName: bk.service_name,
        price: Number(bk.price),
        date: bk.booking_date,
        time: bk.booking_time,
        status: bk.status,
        source: bk.source,
      })),
      products: products.map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        price: Number(p.price),
        stock: Number(p.stock),
        description: p.description,
        active: Boolean(p.active),
        tag: p.tag || undefined,
      })),
      socials: socials.map((sc) => ({
        id: sc.id,
        platform: sc.platform,
        label: sc.label,
        handle: sc.handle,
        url: sc.url,
        active: Boolean(sc.active),
        clicks: Number(sc.clicks),
      })),
      invoices: invoices.map((i) => ({
        id: i.id,
        number: i.number,
        clientName: i.client_name,
        date: i.invoice_date,
        amount: Number(i.amount),
        status: i.status,
        paymentMethod: i.payment_method,
        concept: i.concept,
      })),
      agentConfig: agentRows[0]
        ? {
            businessName: agentRows[0].business_name,
            description: agentRows[0].description,
            address: agentRows[0].address,
            openTime: agentRows[0].open_time,
            closeTime: agentRows[0].close_time,
            tone: agentRows[0].tone,
            welcomeMessage: agentRows[0].welcome_message,
            capabilities: agentRows[0].capabilities_json,
          }
        : null,
      campaigns: campaigns.map((cp) => ({
        id: cp.id,
        title: cp.title,
        channel: cp.channel,
        code: cp.code,
        discountLabel: cp.discount_label,
        sent: Number(cp.sent),
        converted: Number(cp.converted),
        active: Boolean(cp.active),
      })),
    });
  } catch (err) {
    console.error('[api/bootstrap]', err);
    return NextResponse.json({ error: 'Error cargando datos de Neon.' }, { status: 500 });
  }
}
