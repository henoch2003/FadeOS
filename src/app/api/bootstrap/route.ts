import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { getServerSession } from '@/lib/auth';
import { normalizeModules } from '@/lib/modules';
import { normalizeTheme } from '@/lib/theme';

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
      sql`SELECT id, slug, name, city, plan, modules_json, theme_json, tagline, logo_url, banner_url, whatsapp_phone FROM tenants WHERE id = ${tenantId} AND is_active = TRUE LIMIT 1`,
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

    const currentTenant = tenants[0] || null;
    const modules = normalizeModules(currentTenant?.modules_json);
    const theme = normalizeTheme(currentTenant?.theme_json);

    return NextResponse.json({
      dbConnected: true,
      session,
      modules,
      theme,
      tenants: tenants.map((t) => ({
        id: t.id,
        slug: t.slug,
        name: t.name,
        city: t.city,
        plan: t.plan,
        tagline: t.tagline || '',
        logoUrl: t.logo_url || '',
        bannerUrl: t.banner_url || '',
        whatsappPhone: t.whatsapp_phone || '',
      })),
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
        imageUrl: s.image_url || '',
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
        imageUrl: b.image_url || '',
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
        imageUrl: p.image_url || '',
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
      campaigns: campaigns.map((cm) => ({
        id: cm.id,
        title: cm.title,
        channel: cm.channel,
        code: cm.code,
        discountLabel: cm.discount_label,
        sent: Number(cm.sent),
        converted: Number(cm.converted),
        active: Boolean(cm.active),
      })),
    });
  } catch (err) {
    console.error('[api/bootstrap]', err);
    return NextResponse.json({ error: 'Error cargando datos.' }, { status: 500 });
  }
}
