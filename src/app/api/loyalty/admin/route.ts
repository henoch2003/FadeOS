import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { getServerSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!hasDatabase()) return NextResponse.json({ error: 'Base de datos no configurada.' }, { status: 503 });

  const sql = await ensureDbReady();
  const tenantId = session.tenantId;

  await sql`INSERT INTO loyalty_configs (tenant_id) VALUES (${tenantId}) ON CONFLICT (tenant_id) DO NOTHING`;

  const [cfgRows, members, events, nfcCards] = await Promise.all([
    sql`SELECT * FROM loyalty_configs WHERE tenant_id = ${tenantId} LIMIT 1`,
    sql`
      SELECT id, qr_token, name, phone, birthday, stamps_current, stamps_lifetime, visits_count, redemptions_count, last_visit_at, created_at
      FROM loyalty_members
      WHERE tenant_id = ${tenantId}
      ORDER BY last_visit_at DESC
      LIMIT 300
    `,
    sql`
      SELECT id, member_id, event_type, stamps_delta, source, staff_name, created_at
      FROM loyalty_events
      WHERE tenant_id = ${tenantId} AND created_at > NOW() - INTERVAL '60 days'
      ORDER BY created_at DESC
    `,
    sql`
      SELECT id, label, nfc_token, require_pin, require_service_link, card_pin, stamps_amount, active, uses_count, created_at
      FROM loyalty_nfc_cards
      WHERE tenant_id = ${tenantId}
      ORDER BY created_at DESC
    `,
  ]);

  const c = cfgRows[0];
  const stampsRequired = Number(c?.stamps_required || 10);
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 86400000);
  const monthAgo = new Date(now.getTime() - 30 * 86400000);
  const currentMonth = String(now.getMonth() + 1).padStart(2, '0');

  const stampEvents = events.filter((e) => e.event_type === 'stamp_1' || e.event_type === 'stamp_2');
  const visitsWeek = stampEvents.filter((e) => new Date(e.created_at) >= weekAgo).length;
  const visitsMonth = stampEvents.filter((e) => new Date(e.created_at) >= monthAgo).length;

  const totalMembers = members.length;
  const repeatCount = members.filter((m) => Number(m.visits_count) >= 2).length;
  const repeatRatePct = totalMembers > 0 ? Math.round((repeatCount / totalMembers) * 100) : 0;

  // Build 6-week visits chart
  const weeklyChart: Array<{ week: string; visitas: number; nuevos: number }> = [];
  for (let w = 5; w >= 0; w--) {
    const start = new Date(now.getTime() - (w + 1) * 7 * 86400000);
    const end = new Date(now.getTime() - w * 7 * 86400000);
    const label = w === 0 ? 'Esta sem.' : `Sem -${w}`;
    const visitas = stampEvents.filter((e) => {
      const d = new Date(e.created_at);
      return d >= start && d < end;
    }).length;
    const nuevos = members.filter((m) => {
      const d = new Date(m.created_at);
      return d >= start && d < end;
    }).length;
    weeklyChart.push({ week: label, visitas, nuevos });
  }

  return NextResponse.json({
    ok: true,
    config: {
      enabled: Boolean(c?.enabled ?? true),
      rewardTitle: String(c?.reward_title || '1 Corte Clásico Gratis'),
      stampsRequired,
      welcomeStamps: Number(c?.welcome_stamps ?? 2),
      cooldownHours: Number(c?.cooldown_hours ?? 2),
      cardStyle: String(c?.card_style || 'crema-verde'),
      brandColor: String(c?.brand_color || '#0F3D2E'),
      accentColor: String(c?.accent_color || '#D9AA4F'),
      staffPin: String(c?.staff_pin || '1234'),
    },
    kpis: {
      totalMembers,
      visitsWeek,
      visitsMonth,
      repeatRatePct,
    },
    weeklyChart,
    members: members.map((m) => {
      const stamps = Number(m.stamps_current);
      const remaining = Math.max(0, stampsRequired - stamps);
      const lastVisit = new Date(m.last_visit_at);
      const created = new Date(m.created_at);
      const bday = String(m.birthday || '');
      const bdayMonth = bday.length >= 7 ? bday.slice(5, 7) : '';
      return {
        id: m.id,
        qrToken: m.qr_token,
        name: m.name,
        phone: m.phone,
        birthday: bday,
        stampsCurrent: stamps,
        stampsLifetime: Number(m.stamps_lifetime),
        visitsCount: Number(m.visits_count),
        redemptionsCount: Number(m.redemptions_count),
        lastVisitAt: m.last_visit_at,
        createdAt: m.created_at,
        flags: {
          rewardReady: stamps >= stampsRequired,
          nearReward: remaining >= 1 && remaining <= 2,
          inactive30d: lastVisit < monthAgo,
          birthdayMonth: bdayMonth === currentMonth,
          isNew: created >= weekAgo,
        },
      };
    }),
    nfcCards: nfcCards.map((n) => ({
      id: n.id,
      label: n.label,
      nfcToken: n.nfc_token,
      requirePin: Boolean(n.require_pin),
      requireServiceLink: n.require_service_link !== false,
      cardPin: String(n.card_pin || ''),
      stampsAmount: Number(n.stamps_amount || 1),
      active: Boolean(n.active),
      usesCount: Number(n.uses_count || 0),
      createdAt: n.created_at,
    })),
  });
}

export async function PATCH(req: Request) {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!hasDatabase()) return NextResponse.json({ error: 'Base de datos no configurada.' }, { status: 503 });

  const body = await req.json();
  const rewardTitle = String(body?.rewardTitle || '1 Corte Clásico Gratis').trim().slice(0, 100);
  const stampsRequired = Math.max(3, Math.min(20, Math.trunc(Number(body?.stampsRequired) || 10)));
  const welcomeStamps = Math.max(0, Math.min(stampsRequired - 1, Math.trunc(Number(body?.welcomeStamps) ?? 2)));
  const cooldownHours = Math.max(0, Math.min(48, Math.trunc(Number(body?.cooldownHours) ?? 2)));
  const cardStyle = body?.cardStyle === 'corporativo' ? 'corporativo' : 'crema-verde';
  const brandColor = /^#[0-9a-fA-F]{6}$/.test(String(body?.brandColor || '')) ? String(body.brandColor) : '#0F3D2E';
  const accentColor = /^#[0-9a-fA-F]{6}$/.test(String(body?.accentColor || '')) ? String(body.accentColor) : '#D9AA4F';
  const staffPin = String(body?.staffPin || '1234').replace(/\D/g, '').slice(0, 6) || '1234';

  const sql = await ensureDbReady();
  await sql`
    INSERT INTO loyalty_configs (
      tenant_id, reward_title, stamps_required, welcome_stamps, cooldown_hours,
      card_style, brand_color, accent_color, staff_pin, updated_at
    )
    VALUES (
      ${session.tenantId}, ${rewardTitle}, ${stampsRequired}, ${welcomeStamps}, ${cooldownHours},
      ${cardStyle}, ${brandColor}, ${accentColor}, ${staffPin}, NOW()
    )
    ON CONFLICT (tenant_id) DO UPDATE SET
      reward_title = EXCLUDED.reward_title,
      stamps_required = EXCLUDED.stamps_required,
      welcome_stamps = EXCLUDED.welcome_stamps,
      cooldown_hours = EXCLUDED.cooldown_hours,
      card_style = EXCLUDED.card_style,
      brand_color = EXCLUDED.brand_color,
      accent_color = EXCLUDED.accent_color,
      staff_pin = EXCLUDED.staff_pin,
      updated_at = NOW()
  `;

  return NextResponse.json({ ok: true });
}
