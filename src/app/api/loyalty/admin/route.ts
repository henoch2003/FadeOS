import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { normalizeRewardTiers, normalizeClaimedMilestones } from '@/lib/loyaltyRewards';
import { getServerSession, isOwnerSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!isOwnerSession(session)) return NextResponse.json({ error: 'Acceso restringido al dueño.' }, { status: 403 });
  if (!hasDatabase()) return NextResponse.json({ error: 'Base de datos no configurada.' }, { status: 503 });

  const sql = await ensureDbReady();
  const tenantId = session.tenantId;

  await sql`INSERT INTO loyalty_configs (tenant_id) VALUES (${tenantId}) ON CONFLICT (tenant_id) DO NOTHING`;

  const [cfgRows, members, events, nfcCards, barbers] = await Promise.all([
    sql`SELECT * FROM loyalty_configs WHERE tenant_id = ${tenantId} LIMIT 1`,
    sql`
      SELECT id, qr_token, name, phone, birthday, stamps_current, stamps_lifetime, visits_count, redemptions_count, last_visit_at, created_at
      FROM loyalty_members
      WHERE tenant_id = ${tenantId}
      ORDER BY last_visit_at DESC
      LIMIT 300
    `,
    sql`
      SELECT
        e.id, e.member_id, e.event_type, e.stamps_delta, e.stamp_number, e.source,
        e.staff_name, e.barber_id, e.barber_name, e.nfc_card_id, e.nfc_card_label,
        e.booking_id, e.invoice_id, e.invoice_number, e.service_name, e.service_price, e.created_at,
        m.name AS member_name, m.phone AS member_phone
      FROM loyalty_events e
      LEFT JOIN loyalty_members m ON m.id = e.member_id AND m.tenant_id = e.tenant_id
      WHERE e.tenant_id = ${tenantId} AND e.created_at > NOW() - INTERVAL '60 days'
      ORDER BY e.created_at DESC
      LIMIT 250
    `,
    sql`
      SELECT id, label, nfc_token, barber_id, barber_name, require_pin, require_service_link, card_pin, stamps_amount, active, uses_count, created_at
      FROM loyalty_nfc_cards
      WHERE tenant_id = ${tenantId}
      ORDER BY created_at DESC
    `,
    sql`
      SELECT id, name, specialty
      FROM barbers
      WHERE tenant_id = ${tenantId}
      ORDER BY name ASC
    `,
  ]);

  const c = cfgRows[0];
  const stampsRequired = Number(c?.stamps_required || 10);
  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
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

  // Per-barber audit aggregation + anti-fraud burst detection
  const barberMap = new Map<
    string,
    {
      barberName: string;
      stampsToday: number;
      stampsWeek: number;
      stampsMonth: number;
      nfcCount: number;
      cajaCount: number;
      lastStampAt: string;
      nfcTimestamps7d: number[];
    }
  >();

  for (const ev of stampEvents) {
    const who = String(ev.barber_name || ev.staff_name || 'Caja / Sin asignar').trim() || 'Caja / Sin asignar';
    const ts = new Date(ev.created_at).getTime();
    const cur = barberMap.get(who) || {
      barberName: who,
      stampsToday: 0,
      stampsWeek: 0,
      stampsMonth: 0,
      nfcCount: 0,
      cajaCount: 0,
      lastStampAt: String(ev.created_at),
      nfcTimestamps7d: [],
    };
    const delta = Math.max(1, Number(ev.stamps_delta || 1));
    if (ts >= startOfToday.getTime()) cur.stampsToday += delta;
    if (ts >= weekAgo.getTime()) cur.stampsWeek += delta;
    if (ts >= monthAgo.getTime()) cur.stampsMonth += delta;
    if (ev.source === 'nfc') {
      cur.nfcCount += delta;
      if (ts >= weekAgo.getTime()) cur.nfcTimestamps7d.push(ts);
    } else {
      cur.cajaCount += delta;
    }
    if (ts > new Date(cur.lastStampAt).getTime()) {
      cur.lastStampAt = String(ev.created_at);
    }
    barberMap.set(who, cur);
  }

  const suspiciousAlerts: Array<{ id: string; severity: 'high' | 'medium'; message: string; barberName: string; timestamp: string }> = [];

  const barberAudit = Array.from(barberMap.values())
    .map((b) => {
      // Check burst: >= 3 NFC stamps within any 15-minute window in the last 7 days
      const sorted = [...b.nfcTimestamps7d].sort((a, z) => a - z);
      let maxIn15m = 0;
      let burstTs = 0;
      for (let i = 0; i < sorted.length; i++) {
        let j = i;
        while (j < sorted.length && sorted[j] - sorted[i] <= 15 * 60 * 1000) {
          j++;
        }
        const count = j - i;
        if (count > maxIn15m) {
          maxIn15m = count;
          burstTs = sorted[j - 1];
        }
      }
      if (maxIn15m >= 3) {
        suspiciousAlerts.push({
          id: `burst-${b.barberName}`,
          severity: 'high',
          barberName: b.barberName,
          timestamp: new Date(burstTs).toISOString(),
          message: `Ráfaga NFC detectada: ${b.barberName} aplicó ${maxIn15m} sellos NFC en menos de 15 minutos.`,
        });
      }
      return {
        barberName: b.barberName,
        stampsToday: b.stampsToday,
        stampsWeek: b.stampsWeek,
        stampsMonth: b.stampsMonth,
        nfcCount: b.nfcCount,
        cajaCount: b.cajaCount,
        lastStampAt: b.lastStampAt,
        hasBurstAlert: maxIn15m >= 3,
      };
    })
    .sort((a, b) => b.stampsWeek - a.stampsWeek || b.stampsMonth - a.stampsMonth);

  // Check rapid repeat: same barber stamping same client >= 2 times within 24h
  const pairMap = new Map<string, Array<{ ts: number; memberName: string; barberName: string }>>();
  for (const ev of stampEvents) {
    const ts = new Date(ev.created_at).getTime();
    if (ts < weekAgo.getTime()) continue;
    const who = String(ev.barber_name || ev.staff_name || 'Caja').trim();
    const key = `${who}::${ev.member_id}`;
    const arr = pairMap.get(key) || [];
    arr.push({ ts, memberName: String(ev.member_name || 'Cliente'), barberName: who });
    pairMap.set(key, arr);
  }
  pairMap.forEach((arr, key) => {
    if (arr.length < 2) return;
    arr.sort((a, b) => a.ts - b.ts);
    for (let i = 1; i < arr.length; i++) {
      const diffHours = (arr[i].ts - arr[i - 1].ts) / 3600000;
      if (diffHours <= 24) {
        suspiciousAlerts.push({
          id: `repeat-${key}`,
          severity: 'medium',
          barberName: arr[i].barberName,
          timestamp: new Date(arr[i].ts).toISOString(),
          message: `Cliente repetido rápido: ${arr[i].barberName} selló a ${arr[i].memberName} 2 veces en ${Math.max(1, Math.round(diffHours))}h.`,
        });
        break;
      }
    }
  });

  return NextResponse.json({
    ok: true,
    config: {
      enabled: Boolean(c?.enabled ?? true),
      rewardTitle: String(c?.reward_title || '1 Corte Clásico Gratis'),
      stampsRequired,
      rewards: normalizeRewardTiers(c?.rewards_json, stampsRequired, String(c?.reward_title || '1 Corte Clásico Gratis')),
      welcomeStamps: Number(c?.welcome_stamps ?? 2),
      cooldownHours: Number(c?.cooldown_hours ?? 24),
      enforceBusinessHours: Boolean(c?.enforce_business_hours ?? true),
      openHour: String(c?.open_hour || '09:00'),
      closeHour: String(c?.close_hour || '21:00'),
      lunchEnabled: Boolean(c?.lunch_enabled ?? false),
      lunchStart: String(c?.lunch_start || '13:00'),
      lunchEnd: String(c?.lunch_end || '14:00'),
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
    barbers: barbers.map((b) => ({
      id: String(b.id),
      name: String(b.name),
      specialty: String(b.specialty || ''),
    })),
    barberAudit,
    suspiciousAlerts,
    auditEvents: events.map((e) => ({
      id: String(e.id),
      memberId: String(e.member_id),
      memberName: String(e.member_name || 'Cliente eliminado'),
      memberPhone: String(e.member_phone || ''),
      eventType: String(e.event_type),
      stampsDelta: Number(e.stamps_delta || 0),
      stampNumber: Number(e.stamp_number || 0),
      bookingId: String(e.booking_id || ''),
      invoiceId: String(e.invoice_id || ''),
      invoiceNumber: String(e.invoice_number || ''),
      source: String(e.source || 'qr'),
      staffName: String(e.staff_name || ''),
      barberId: String(e.barber_id || ''),
      barberName: String(e.barber_name || e.staff_name || 'Sistema'),
      nfcCardLabel: String(e.nfc_card_label || ''),
      serviceName: String(e.service_name || ''),
      servicePrice: Number(e.service_price || 0),
      createdAt: String(e.created_at),
    })),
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
          claimedMilestones: normalizeClaimedMilestones(m.claimed_milestones_json),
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
      nfcToken: '',
      tokenLast4: String(n.nfc_token || '').slice(-4),
      barberId: String(n.barber_id || ''),
      barberName: String(n.barber_name || 'Caja / Recepción'),
      requirePin: Boolean(n.require_pin),
      requireServiceLink: Boolean(n.require_service_link),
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
  if (!isOwnerSession(session)) return NextResponse.json({ error: 'Acceso restringido al dueño.' }, { status: 403 });
  if (!hasDatabase()) return NextResponse.json({ error: 'Base de datos no configurada.' }, { status: 503 });

  const body = await req.json();

  // Owner action: subtract 1 stamp or reset stamps to 0
  if (body?.action === 'adjust_stamps' && body?.memberId) {
    const memberId = String(body.memberId).trim();
    const mode = body?.mode === 'reset' ? 'reset' : 'minus1';
    const sql = await ensureDbReady();
    const rows = await sql`
      SELECT id, stamps_current
      FROM loyalty_members
      WHERE id = ${memberId} AND tenant_id = ${session.tenantId}
      LIMIT 1
    `;
    if (!rows.length) {
      return NextResponse.json({ error: 'Cliente no encontrado.' }, { status: 404 });
    }
    const current = Number(rows[0].stamps_current || 0);
    const next = mode === 'reset' ? 0 : Math.max(0, current - 1);
    const delta = next - current;
    await sql`
      UPDATE loyalty_members
      SET stamps_current = ${next}
      WHERE id = ${memberId} AND tenant_id = ${session.tenantId}
    `;
    if (delta !== 0) {
      await sql`
        INSERT INTO loyalty_events (id, tenant_id, member_id, event_type, stamps_delta, source, staff_user_id, staff_name, barber_name)
        VALUES (
          ${`le-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`},
          ${session.tenantId},
          ${memberId},
          'adjust',
          ${delta},
          'admin',
          ${session.userId},
          ${session.name},
          ${session.name}
        )
      `;
    }
    return NextResponse.json({ ok: true, stampsCurrent: next });
  }
  const fallbackTitle = String(body?.rewardTitle || '1 Corte Clásico Gratis').trim().slice(0, 100);
  const fallbackStamps = Math.max(1, Math.min(30, Math.trunc(Number(body?.stampsRequired) || 10)));
  const rewards = normalizeRewardTiers(body?.rewards, fallbackStamps, fallbackTitle);
  const finalTier = rewards[rewards.length - 1];
  const rewardTitle = finalTier.title;
  const stampsRequired = Math.max(1, Math.min(30, finalTier.stamps));
  const rewardsJsonStr = JSON.stringify(rewards);
  const welcomeStamps = Math.max(0, Math.min(Math.max(0, stampsRequired - 1), Math.trunc(Number(body?.welcomeStamps) ?? 2)));
  const cooldownHours = Math.max(0, Math.min(720, Math.trunc(Number(body?.cooldownHours) ?? 24)));
  const enforceBusinessHours = body?.enforceBusinessHours !== false;
  const timeRe = /^([01]\d|2[0-3]):[0-5]\d$/;
  const openHour = timeRe.test(String(body?.openHour || '')) ? String(body.openHour) : '09:00';
  const closeHour = timeRe.test(String(body?.closeHour || '')) ? String(body.closeHour) : '21:00';
  const lunchEnabled = Boolean(body?.lunchEnabled);
  const lunchStart = timeRe.test(String(body?.lunchStart || '')) ? String(body.lunchStart) : '13:00';
  const lunchEnd = timeRe.test(String(body?.lunchEnd || '')) ? String(body.lunchEnd) : '14:00';
  const cardStyle = body?.cardStyle === 'corporativo' ? 'corporativo' : 'crema-verde';
  const brandColor = /^#[0-9a-fA-F]{6}$/.test(String(body?.brandColor || '')) ? String(body.brandColor) : '#0F3D2E';
  const accentColor = /^#[0-9a-fA-F]{6}$/.test(String(body?.accentColor || '')) ? String(body.accentColor) : '#D9AA4F';
  const staffPin = String(body?.staffPin || '1234').replace(/\D/g, '').slice(0, 6) || '1234';

  const sql = await ensureDbReady();
  await sql`
    INSERT INTO loyalty_configs (
      tenant_id, reward_title, stamps_required, rewards_json, welcome_stamps, cooldown_hours,
      enforce_business_hours, open_hour, close_hour, lunch_enabled, lunch_start, lunch_end,
      card_style, brand_color, accent_color, staff_pin, updated_at
    )
    VALUES (
      ${session.tenantId}, ${rewardTitle}, ${stampsRequired}, ${rewardsJsonStr}::jsonb, ${welcomeStamps}, ${cooldownHours},
      ${enforceBusinessHours}, ${openHour}, ${closeHour}, ${lunchEnabled}, ${lunchStart}, ${lunchEnd},
      ${cardStyle}, ${brandColor}, ${accentColor}, ${staffPin}, NOW()
    )
    ON CONFLICT (tenant_id) DO UPDATE SET
      reward_title = EXCLUDED.reward_title,
      stamps_required = EXCLUDED.stamps_required,
      rewards_json = EXCLUDED.rewards_json,
      welcome_stamps = EXCLUDED.welcome_stamps,
      cooldown_hours = EXCLUDED.cooldown_hours,
      enforce_business_hours = EXCLUDED.enforce_business_hours,
      open_hour = EXCLUDED.open_hour,
      close_hour = EXCLUDED.close_hour,
      lunch_enabled = EXCLUDED.lunch_enabled,
      lunch_start = EXCLUDED.lunch_start,
      lunch_end = EXCLUDED.lunch_end,
      card_style = EXCLUDED.card_style,
      brand_color = EXCLUDED.brand_color,
      accent_color = EXCLUDED.accent_color,
      staff_pin = EXCLUDED.staff_pin,
      updated_at = NOW()
  `;

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!hasDatabase()) return NextResponse.json({ error: 'Base de datos no configurada.' }, { status: 503 });

  const url = new URL(req.url);
  const memberId = url.searchParams.get('memberId')?.trim() || '';
  if (!memberId) return NextResponse.json({ error: 'memberId requerido.' }, { status: 400 });

  const sql = await ensureDbReady();
  await sql`DELETE FROM loyalty_members WHERE id = ${memberId} AND tenant_id = ${session.tenantId}`;
  return NextResponse.json({ ok: true });
}
