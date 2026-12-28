import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { normalizeRewardTiers, normalizeClaimedMilestones, getAvailableRewards } from '@/lib/loyaltyRewards';
import { getServerSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';


function isWithinBusinessHoursLima(openHour: string, closeHour: string): { allowed: boolean; currentLima: string } {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'America/Lima',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date());
  const hh = Number(parts.find((p) => p.type === 'hour')?.value ?? '12');
  const mm = Number(parts.find((p) => p.type === 'minute')?.value ?? '00');
  const nowMin = hh * 60 + mm;
  const [oh, om] = String(openHour || '09:00').split(':').map((n) => Number(n) || 0);
  const [ch, cm] = String(closeHour || '21:00').split(':').map((n) => Number(n) || 0);
  const openMin = oh * 60 + om;
  const closeMin = ch * 60 + cm;
  const currentLima = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  if (closeMin >= openMin) {
    return { allowed: nowMin >= openMin && nowMin <= closeMin, currentLima };
  }
  // Overnight shift fallback
  return { allowed: nowMin >= openMin || nowMin <= closeMin, currentLima };
}

function normalizePhone(raw: string): string {
  return String(raw || '').replace(/\D/g, '').slice(-15);
}

export async function GET(req: Request) {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!hasDatabase()) return NextResponse.json({ error: 'Base de datos no configurada.' }, { status: 503 });

  const url = new URL(req.url);
  const rawQ = url.searchParams.get('q')?.trim() || '';
  if (!rawQ) return NextResponse.json({ error: 'Ingresa un celular o escanea un QR.' }, { status: 400 });

  // If QR contains full URL like https://.../fidelizacion?card=TOKEN, extract token
  let extractedToken = rawQ;
  if (rawQ.includes('card=')) {
    try {
      const parsed = new URL(rawQ);
      extractedToken = parsed.searchParams.get('card') || rawQ;
    } catch {
      const m = rawQ.match(/card=([a-zA-Z0-9_-]+)/);
      if (m) extractedToken = m[1];
    }
  }
  const phoneDigits = normalizePhone(rawQ);

  const sql = await ensureDbReady();
  await sql`INSERT INTO loyalty_configs (tenant_id) VALUES (${session.tenantId}) ON CONFLICT (tenant_id) DO NOTHING`;
  const cfgRows = await sql`SELECT * FROM loyalty_configs WHERE tenant_id = ${session.tenantId} LIMIT 1`;
  const cfg = cfgRows[0];
  const stampsRequired = Number(cfg?.stamps_required || 10);
  const cooldownHours = Number(cfg?.cooldown_hours ?? 24);

  const rows = await sql`
    SELECT id, qr_token, name, phone, birthday, stamps_current, stamps_lifetime, visits_count, redemptions_count, last_visit_at, created_at
    FROM loyalty_members
    WHERE tenant_id = ${session.tenantId}
      AND (qr_token = ${extractedToken} OR (LENGTH(${phoneDigits}) >= 7 AND phone LIKE ${'%' + phoneDigits}))
    LIMIT 1
  `;
  if (!rows.length) {
    return NextResponse.json({ error: 'Cliente no encontrado en tu barbería.' }, { status: 404 });
  }
  const m = rows[0];

  let cooldownMinutesLeft = 0;
  if (cooldownHours > 0) {
    const recent = await sql`
      SELECT created_at
      FROM loyalty_events
      WHERE tenant_id = ${session.tenantId}
        AND member_id = ${m.id}
        AND event_type IN ('stamp_1', 'stamp_2')
        AND created_at > NOW() - (${cooldownHours} || ' hours')::interval
      ORDER BY created_at DESC
      LIMIT 1
    `;
    if (recent.length) {
      const diffMs = cooldownHours * 3600 * 1000 - (Date.now() - new Date(recent[0].created_at).getTime());
      cooldownMinutesLeft = Math.max(1, Math.ceil(diffMs / 60000));
    }
  }

  const events = await sql`
    SELECT id, event_type, stamps_delta, stamp_number, source, staff_name, barber_name, nfc_card_label, booking_id, invoice_number, service_name, service_price, created_at
    FROM loyalty_events
    WHERE tenant_id = ${session.tenantId} AND member_id = ${m.id}
    ORDER BY created_at DESC
    LIMIT 15
  `;

  const rewards = normalizeRewardTiers(cfg?.rewards_json, stampsRequired, String(cfg?.reward_title || '1 Corte Clásico Gratis'));
  const claimedMilestones = normalizeClaimedMilestones(m.claimed_milestones_json);
  const availableRewards = getAvailableRewards(rewards, Number(m.stamps_current), claimedMilestones);

  return NextResponse.json({
    ok: true,
    stampsRequired,
    rewardTitle: String(cfg?.reward_title || '1 Corte Clásico Gratis'),
    rewards,
    availableRewards,
    cooldownMinutesLeft,
    member: {
      id: m.id,
      qrToken: m.qr_token,
      name: m.name,
      phone: m.phone,
      birthday: m.birthday || '',
      stampsCurrent: Number(m.stamps_current),
      stampsLifetime: Number(m.stamps_lifetime),
      visitsCount: Number(m.visits_count),
      redemptionsCount: Number(m.redemptions_count),
      claimedMilestones,
      lastVisitAt: m.last_visit_at,
    },
    events: events.map((e) => ({
      id: e.id,
      eventType: e.event_type,
      stampsDelta: Number(e.stamps_delta),
      stampNumber: Number(e.stamp_number || 0),
      bookingId: e.booking_id || '',
      invoiceNumber: e.invoice_number || '',
      source: e.source,
      staffName: e.staff_name || 'Caja',
      barberName: e.barber_name || e.staff_name || 'Caja',
      nfcCardLabel: e.nfc_card_label || '',
      serviceName: e.service_name || '',
      servicePrice: Number(e.service_price || 0),
      createdAt: e.created_at,
    })),
  });
}

export async function POST(req: Request) {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!hasDatabase()) return NextResponse.json({ error: 'Base de datos no configurada.' }, { status: 503 });

  const body = await req.json();
  const memberId = String(body?.memberId || '').trim();
  const action = String(body?.action || '');
  const source = ['qr', 'nfc', 'phone'].includes(String(body?.source)) ? String(body.source) : 'qr';

  if (!memberId) return NextResponse.json({ error: 'Cliente requerido.' }, { status: 400 });

  const sql = await ensureDbReady();
  await sql`INSERT INTO loyalty_configs (tenant_id) VALUES (${session.tenantId}) ON CONFLICT (tenant_id) DO NOTHING`;
  const cfgRows = await sql`SELECT * FROM loyalty_configs WHERE tenant_id = ${session.tenantId} LIMIT 1`;
  const cfg = cfgRows[0];
  const stampsRequired = Number(cfg?.stamps_required || 10);
  const cooldownHours = Number(cfg?.cooldown_hours ?? 24);

  const mRows = await sql`
    SELECT id, name, phone, stamps_current
    FROM loyalty_members
    WHERE id = ${memberId} AND tenant_id = ${session.tenantId}
    LIMIT 1
  `;
  if (!mRows.length) return NextResponse.json({ error: 'Cliente no encontrado.' }, { status: 404 });
  const member = mRows[0];

  let barberId = '';
  let barberName = String(body?.barberName || '').trim().slice(0, 80);
  const rawBarberId = String(body?.barberId || '').trim();
  if (rawBarberId) {
    const bRows = await sql`
      SELECT id, name FROM barbers
      WHERE id = ${rawBarberId} AND tenant_id = ${session.tenantId}
      LIMIT 1
    `;
    if (bRows.length) {
      barberId = String(bRows[0].id);
      barberName = String(bRows[0].name);
    }
  }
  if (!barberName) {
    barberName = session.name || 'Caja';
  }

  if (action === 'stamp') {
    const enforceBusinessHours = Boolean(cfg?.enforce_business_hours ?? true);
    const openHour = String(cfg?.open_hour || '09:00');
    const closeHour = String(cfg?.close_hour || '21:00');
    if (enforceBusinessHours) {
      const check = isWithinBusinessHoursLima(openHour, closeHour);
      if (!check.allowed) {
        return NextResponse.json(
          {
            error: `Fuera de horario laboral (${openHour} – ${closeHour}, hora actual ${check.currentLima}). No se pueden registrar sellos fuera del horario de atención.`,
          },
          { status: 403 }
        );
      }
    }
    const amount = Number(body?.amount) === 2 ? 2 : 1;
    const serviceName = String(body?.serviceName || '').trim().slice(0, 80);
    const servicePrice = Math.max(0, Number(body?.servicePrice) || 0);
    if (cooldownHours > 0) {
      const recent = await sql`
        SELECT created_at
        FROM loyalty_events
        WHERE tenant_id = ${session.tenantId}
          AND member_id = ${memberId}
          AND event_type IN ('stamp_1', 'stamp_2')
          AND created_at > NOW() - (${cooldownHours} || ' hours')::interval
        ORDER BY created_at DESC
        LIMIT 1
      `;
      if (recent.length) {
        const diffMs = cooldownHours * 3600 * 1000 - (Date.now() - new Date(recent[0].created_at).getTime());
        const minsLeft = Math.max(1, Math.ceil(diffMs / 60000));
        return NextResponse.json(
          { error: `Seguridad activa: este cliente ya recibió sello recientemente. Espera ${minsLeft} min.` },
          { status: 429 }
        );
      }
    }

    // Optional internal links for Caja stamps too (booking and/or invoice)
    let linkedBookingId = '';
    let linkedInvoiceId = '';
    let linkedInvoiceNumber = '';
    let finalServiceName = serviceName;
    let finalServicePrice = servicePrice;
    const memberNameLower = String(member.name || '').trim().toLowerCase();
    const firstWord = memberNameLower.split(/\s+/)[0] || memberNameLower;
    const phoneTail = normalizePhone(String(member.phone || '')).slice(-9);

    const bkRows = await sql`
      SELECT b.id, b.service_name, b.price
      FROM bookings b
      LEFT JOIN clients c ON c.id = b.client_id AND c.tenant_id = b.tenant_id
      WHERE b.tenant_id = ${session.tenantId}
        AND b.status IN ('Completada', 'Confirmada')
        AND COALESCE(b.loyalty_stamped, FALSE) = FALSE
        AND b.created_at > NOW() - INTERVAL '36 hours'
        AND (
          LOWER(TRIM(b.client_name)) = ${memberNameLower}
          OR (LENGTH(${firstWord}) >= 3 AND LOWER(b.client_name) LIKE ${'%' + firstWord + '%'})
          OR (LENGTH(${phoneTail}) >= 7 AND REGEXP_REPLACE(COALESCE(c.phone, ''), '[^0-9]', '', 'g') LIKE ${'%' + phoneTail})
        )
      ORDER BY b.created_at DESC
      LIMIT 1
    `;
    if (bkRows.length) {
      linkedBookingId = String(bkRows[0].id);
      if (!finalServiceName) finalServiceName = String(bkRows[0].service_name || 'Reserva');
      if (!finalServicePrice) finalServicePrice = Number(bkRows[0].price || 0);
      await sql`UPDATE bookings SET loyalty_stamped = TRUE WHERE id = ${linkedBookingId} AND tenant_id = ${session.tenantId}`;
    }

    const invRows = await sql`
      SELECT id, number, concept, amount
      FROM invoices
      WHERE tenant_id = ${session.tenantId}
        AND status = 'Pagada'
        AND COALESCE(loyalty_stamped, FALSE) = FALSE
        AND created_at > NOW() - INTERVAL '36 hours'
        AND (
          LOWER(TRIM(client_name)) = ${memberNameLower}
          OR (LENGTH(${firstWord}) >= 3 AND LOWER(client_name) LIKE ${'%' + firstWord + '%'})
        )
      ORDER BY created_at DESC
      LIMIT 1
    `;
    if (invRows.length) {
      linkedInvoiceId = String(invRows[0].id);
      linkedInvoiceNumber = String(invRows[0].number || '');
      if (!finalServiceName) finalServiceName = String(invRows[0].concept || 'Servicio / Tienda');
      if (!finalServicePrice) finalServicePrice = Number(invRows[0].amount || 0);
      await sql`UPDATE invoices SET loyalty_stamped = TRUE WHERE id = ${linkedInvoiceId} AND tenant_id = ${session.tenantId}`;
    }

    const nextStamps = Math.min(stampsRequired, Number(member.stamps_current) + amount);
    await sql`
      UPDATE loyalty_members
      SET
        stamps_current = ${nextStamps},
        stamps_lifetime = stamps_lifetime + ${amount},
        visits_count = visits_count + 1,
        last_visit_at = NOW(),
        last_stamped_at = NOW()
      WHERE id = ${memberId} AND tenant_id = ${session.tenantId}
    `;
    await sql`
      INSERT INTO loyalty_events (
        id, tenant_id, member_id, event_type, stamps_delta, stamp_number, source,
        staff_user_id, staff_name, barber_id, barber_name,
        booking_id, invoice_id, invoice_number, service_name, service_price
      )
      VALUES (
        ${`le-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`},
        ${session.tenantId},
        ${memberId},
        ${amount === 2 ? 'stamp_2' : 'stamp_1'},
        ${amount},
        ${nextStamps},
        ${source},
        ${session.userId},
        ${session.name},
        ${barberId},
        ${barberName},
        ${linkedBookingId},
        ${linkedInvoiceId},
        ${linkedInvoiceNumber},
        ${finalServiceName},
        ${finalServicePrice}
      )
    `;
    return NextResponse.json({ ok: true, stampsCurrent: nextStamps, added: amount });
  }

  if (action === 'redeem') {
    const rewards = normalizeRewardTiers(cfg?.rewards_json, stampsRequired, String(cfg?.reward_title || '1 Corte Clásico Gratis'));
    const claimed = normalizeClaimedMilestones(member.claimed_milestones_json);
    const currentStamps = Number(member.stamps_current);
    const finalTier = rewards[rewards.length - 1];
    const requestedMilestone = Math.trunc(Number(body?.milestoneStamps) || 0);

    let targetTier = requestedMilestone
      ? rewards.find((r) => r.stamps === requestedMilestone) || null
      : getAvailableRewards(rewards, currentStamps, claimed)[0] || finalTier;

    if (!targetTier) {
      return NextResponse.json({ error: 'Premio no encontrado en la configuración.' }, { status: 400 });
    }
    if (currentStamps < targetTier.stamps) {
      return NextResponse.json(
        { error: `Aún le faltan ${targetTier.stamps - currentStamps} sellos para canjear "${targetTier.title}".` },
        { status: 400 }
      );
    }
    if (claimed.indexOf(targetTier.stamps) !== -1) {
      return NextResponse.json(
        { error: `El premio del sello ${targetTier.stamps} ("${targetTier.title}") ya fue canjeado en este ciclo.` },
        { status: 400 }
      );
    }

    const isFinalReward = targetTier.stamps >= finalTier.stamps;
    const nextStamps = isFinalReward ? 0 : currentStamps;
    const nextClaimed = isFinalReward ? [] : [...claimed, targetTier.stamps].sort((a, b) => a - b);

    await sql`
      UPDATE loyalty_members
      SET
        stamps_current = ${nextStamps},
        claimed_milestones_json = ${JSON.stringify(nextClaimed)}::jsonb,
        redemptions_count = redemptions_count + 1,
        last_visit_at = NOW()
      WHERE id = ${memberId} AND tenant_id = ${session.tenantId}
    `;
    await sql`
      INSERT INTO loyalty_events (
        id, tenant_id, member_id, event_type, stamps_delta, source,
        staff_user_id, staff_name, barber_id, barber_name, service_name
      )
      VALUES (
        ${`le-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`},
        ${session.tenantId},
        ${memberId},
        'redeem',
        ${isFinalReward ? -finalTier.stamps : 0},
        ${source},
        ${session.userId},
        ${session.name},
        ${barberId},
        ${barberName},
        ${`Premio Sello ${targetTier.stamps}: ${targetTier.title}`}
      )
    `;
    return NextResponse.json({
      ok: true,
      stampsCurrent: nextStamps,
      claimedMilestones: nextClaimed,
      redeemed: true,
      redeemedTitle: targetTier.title,
      isFinalReward,
    });
  }

  return NextResponse.json({ error: 'Acción no válida.' }, { status: 400 });
}
