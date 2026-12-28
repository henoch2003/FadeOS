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
    const tenantId = session.tenantId;
    const sql = await ensureDbReady();

    const [tenants, services, barbers, clients, bookings, products, socials, invoices, agentRows, campaigns] = await Promise.all([
      sql`SELECT id, slug, name, city, plan, modules_json, theme_json, tagline, logo_url, banner_url, whatsapp_phone, owner_group_id, invoice_series, max_branches, subscription_ends_at, monthly_fee FROM tenants WHERE id = ${tenantId} AND is_active = TRUE LIMIT 1`,
      sql`SELECT * FROM services WHERE tenant_id = ${tenantId} ORDER BY created_at DESC`,
      sql`
        SELECT b.*, COALESCE(u.email, '') AS account_email
        FROM barbers b
        LEFT JOIN users u ON u.tenant_id = b.tenant_id AND u.barber_id = b.id AND u.role = 'barber'
        WHERE b.tenant_id = ${tenantId}
        ORDER BY b.name ASC
      `,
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
    const ownerGroupId = String(currentTenant?.owner_group_id || '').trim();
    const maxBranches = Math.max(1, Number(currentTenant?.max_branches || 1));
    const visibleTenants = ownerGroupId && maxBranches > 1
      ? await sql`
          SELECT id, slug, name, city, plan, tagline, logo_url, banner_url, whatsapp_phone, owner_group_id, invoice_series, max_branches
          FROM tenants
          WHERE owner_group_id = ${ownerGroupId} AND is_active = TRUE
          ORDER BY created_at ASC
          LIMIT ${maxBranches}
        `
      : tenants;

    const platRows = await sql`SELECT support_whatsapp FROM platform_settings WHERE id = 'main' LIMIT 1`;
    const supportWhatsapp = String(platRows[0]?.support_whatsapp || '').trim();
    const endsAt = String(currentTenant?.subscription_ends_at || '').trim();
    const monthlyFee = Number(currentTenant?.monthly_fee || 0);
    let subStatus: 'unlimited' | 'active' | 'expiring' | 'expired' = 'unlimited';
    let daysLeft: number | null = null;
    if (endsAt && /^\d{4}-\d{2}-\d{2}$/.test(endsAt)) {
      const limaParts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Lima',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).formatToParts(new Date());
      const ty = Number(limaParts.find((p) => p.type === 'year')?.value || 2026);
      const tm = Number(limaParts.find((p) => p.type === 'month')?.value || 1);
      const td = Number(limaParts.find((p) => p.type === 'day')?.value || 1);
      const [ey, em, ed] = endsAt.split('-').map(Number);
      const todayMs = Date.UTC(ty, tm - 1, td);
      const endMs = Date.UTC(ey, em - 1, ed);
      daysLeft = Math.floor((endMs - todayMs) / 86400000);
      if (daysLeft < 0) subStatus = 'expired';
      else if (daysLeft <= 5) subStatus = 'expiring';
      else subStatus = 'active';
    }

    const roleLower = String(session.role || 'owner').toLowerCase();
    const isBarberRole = roleLower === 'barber';
    const myBarberId = String(session.barberId || '');
    const todayLima = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });

    const filteredBarbers = isBarberRole && myBarberId
      ? barbers.filter((b) => String(b.id) === myBarberId)
      : barbers;
    const filteredBookings = isBarberRole
      ? bookings.filter((b) => {
          const isToday = String(b.booking_date || '') === todayLima;
          const assigned = String(b.barber_id || '');
          if (!myBarberId) return true;
          if (assigned === myBarberId) return true;
          return assigned === '' && isToday;
        })
      : bookings;

    return NextResponse.json({
      dbConnected: true,
      session,
      activeTenantId: tenantId,
      modules,
      theme,
      subscription: {
        endsAt,
        monthlyFee,
        daysLeft,
        status: subStatus,
        supportWhatsapp,
      },
      tenants: visibleTenants.map((t) => ({
        id: t.id,
        slug: t.slug,
        name: t.name,
        city: t.city,
        plan: t.plan,
        tagline: t.tagline || '',
        logoUrl: t.logo_url || '',
        bannerUrl: t.banner_url || '',
        whatsappPhone: t.whatsapp_phone || '',
        ownerGroupId: t.owner_group_id || '',
        invoiceSeries: t.invoice_series || 'B001',
        maxBranches: Math.max(1, Number(t.max_branches || 1)),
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
      barbers: filteredBarbers.map((b) => ({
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
        accountEmail: isBarberRole ? '' : (b.account_email || ''),
      })),
      clients: (isBarberRole ? [] : clients).map((c) => ({
        id: c.id,
        name: c.name,
        email: c.email,
        phone: c.phone,
        visits: Number(c.visits),
        lastVisit: c.last_visit,
        totalSpent: Number(c.total_spent),
        rating: Number(c.rating),
      })),
      bookings: filteredBookings.map((bk) => ({
        id: bk.id,
        clientId: bk.client_id || '',
        clientName: bk.client_name,
        clientPhone: bk.client_phone || '',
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
      products: (isBarberRole ? [] : products).map((p) => ({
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
      socials: (isBarberRole ? [] : socials).map((sc) => ({
        id: sc.id,
        platform: sc.platform,
        label: sc.label,
        handle: sc.handle,
        url: sc.url,
        active: Boolean(sc.active),
        clicks: Number(sc.clicks),
      })),
      invoices: (isBarberRole ? [] : invoices).map((i) => ({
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
            lunchEnabled: agentRows[0].lunch_enabled !== false,
            lunchStart: agentRows[0].lunch_start || '13:00',
            lunchEnd: agentRows[0].lunch_end || '14:00',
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
