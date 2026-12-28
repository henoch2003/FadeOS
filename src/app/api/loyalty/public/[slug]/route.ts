import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { normalizeRewardTiers, normalizeClaimedMilestones } from '@/lib/loyaltyRewards';
import { normalizeModules } from '@/lib/modules';
import { checkRateLimit } from '@/lib/rateLimit';
import { normalizeTheme } from '@/lib/theme';
import { isInLunchBreak } from '@/lib/schedule';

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

async function getOrCreateLoyaltyConfig(sql: ReturnType<typeof import('@/lib/db').getSql>, tenantId: string) {
  await sql`
    INSERT INTO loyalty_configs (tenant_id)
    VALUES (${tenantId})
    ON CONFLICT (tenant_id) DO NOTHING
  `;
  const rows = await sql`SELECT * FROM loyalty_configs WHERE tenant_id = ${tenantId} LIMIT 1`;
  const c = rows[0];
  return {
    enabled: Boolean(c?.enabled ?? true),
    rewardTitle: String(c?.reward_title || '1 Corte Clásico Gratis'),
    stampsRequired: Number(c?.stamps_required || 10),
    rewards: normalizeRewardTiers(c?.rewards_json, Number(c?.stamps_required || 10), String(c?.reward_title || '1 Corte Clásico Gratis')),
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
  };
}

export async function GET(req: Request, { params }: { params: { slug: string } }) {
  if (!hasDatabase()) {
    return NextResponse.json({ error: 'Base de datos no configurada.' }, { status: 503 });
  }
  const slug = String(params?.slug || '').toLowerCase();
  const url = new URL(req.url);
  const cardToken = url.searchParams.get('card')?.trim() || '';
  const nfcToken = url.searchParams.get('nfc')?.trim() || '';

  const sql = await ensureDbReady();
  const tRows = await sql`
    SELECT id, slug, name, city, logo_url, modules_json, theme_json
    FROM tenants
    WHERE slug = ${slug} AND is_active = TRUE
    LIMIT 1
  `;
  if (!tRows.length) return NextResponse.json({ error: 'Barbería no encontrada.' }, { status: 404 });
  const tenant = tRows[0];
  const modules = normalizeModules(tenant.modules_json);
  if (!modules.fidelizacion) {
    return NextResponse.json({ error: 'El módulo de fidelización no está activo para este local.' }, { status: 403 });
  }

  const cfg = await getOrCreateLoyaltyConfig(sql, tenant.id);

  let member = null;
  let history: Array<{ id: string; eventType: string; stampsDelta: number; stampNumber: number; source: string; staffName: string; barberName: string; nfcCardLabel: string; bookingId: string; invoiceNumber: string; serviceName: string; servicePrice: number; createdAt: string }> = [];

  if (cardToken) {
    const mRows = await sql`
      SELECT id, qr_token, name, phone, birthday, stamps_current, stamps_lifetime, visits_count, redemptions_count, last_visit_at, created_at
      FROM loyalty_members
      WHERE tenant_id = ${tenant.id} AND qr_token = ${cardToken}
      LIMIT 1
    `;
    if (mRows.length) {
      const m = mRows[0];
      member = {
        id: m.id,
        qrToken: m.qr_token,
        name: m.name,
        phone: m.phone,
        birthday: m.birthday || '',
        stampsCurrent: Number(m.stamps_current),
        stampsLifetime: Number(m.stamps_lifetime),
        visitsCount: Number(m.visits_count),
        redemptionsCount: Number(m.redemptions_count),
        claimedMilestones: normalizeClaimedMilestones(m.claimed_milestones_json),
        lastVisitAt: m.last_visit_at,
        createdAt: m.created_at,
      };
      const evRows = await sql`
        SELECT id, event_type, stamps_delta, stamp_number, source, staff_name, barber_name, nfc_card_label, booking_id, invoice_number, service_name, service_price, created_at
        FROM loyalty_events
        WHERE tenant_id = ${tenant.id} AND member_id = ${m.id}
        ORDER BY created_at DESC
        LIMIT 25
      `;
      history = evRows.map((e) => ({
        id: e.id,
        eventType: e.event_type,
        stampsDelta: Number(e.stamps_delta),
        stampNumber: Number(e.stamp_number || 0),
        source: e.source,
        staffName: e.staff_name || '',
        barberName: e.barber_name || e.staff_name || '',
        nfcCardLabel: e.nfc_card_label || '',
        bookingId: e.booking_id || '',
        invoiceNumber: e.invoice_number || '',
        serviceName: e.service_name || '',
        servicePrice: Number(e.service_price || 0),
        createdAt: e.created_at,
      }));
    }
  }

  let nfcCard = null;
  if (nfcToken) {
    const nRows = await sql`
      SELECT id, label, barber_name, require_pin, require_service_link, stamps_amount, active
      FROM loyalty_nfc_cards
      WHERE tenant_id = ${tenant.id} AND nfc_token = ${nfcToken}
      LIMIT 1
    `;
    if (nRows.length && nRows[0].active) {
      nfcCard = {
        valid: true,
        label: nRows[0].label,
        barberName: nRows[0].barber_name || '',
        requirePin: false,
        requireServiceLink: false,
        stampsAmount: Number(nRows[0].stamps_amount || 1),
      };
    } else {
      nfcCard = { valid: false, label: '', barberName: '', requirePin: false, requireServiceLink: false, stampsAmount: 1 };
    }
  }

  return NextResponse.json({
    ok: true,
    tenant: {
      slug: tenant.slug,
      name: tenant.name,
      city: tenant.city,
      logoUrl: tenant.logo_url || '',
      panelPalette: normalizeTheme(tenant.theme_json).panelPalette,
    },
    config: {
      rewardTitle: cfg.rewardTitle,
      stampsRequired: cfg.stampsRequired,
      rewards: cfg.rewards,
      welcomeStamps: cfg.welcomeStamps,
      cooldownHours: cfg.cooldownHours,
      cardStyle: cfg.cardStyle,
      brandColor: cfg.brandColor,
      accentColor: cfg.accentColor,
    },
    member,
    history,
    nfcCard,
  });
}

export async function POST(req: Request, { params }: { params: { slug: string } }) {
  if (!hasDatabase()) {
    return NextResponse.json({ error: 'Base de datos no configurada.' }, { status: 503 });
  }
  const slug = String(params?.slug || '').toLowerCase();
  const body = await req.json();
  const sql = await ensureDbReady();

  const tRows = await sql`
    SELECT id, name, modules_json
    FROM tenants
    WHERE slug = ${slug} AND is_active = TRUE
    LIMIT 1
  `;
  if (!tRows.length) return NextResponse.json({ error: 'Barbería no encontrada.' }, { status: 404 });
  const tenant = tRows[0];
  const modules = normalizeModules(tenant.modules_json);
  if (!modules.fidelizacion) {
    return NextResponse.json({ error: 'Módulo de fidelización desactivado.' }, { status: 403 });
  }
  const cfg = await getOrCreateLoyaltyConfig(sql, tenant.id);

  // Action 0: Quick recover existing card by phone only (no re-registration!)
  if (body.action === 'recover') {
    const rl = checkRateLimit(req, `loyalty-recover:${slug}`, 15, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Demasiados intentos. Espera ${rl.retryAfterSec} segundos.` },
        { status: 429 }
      );
    }
    const phone = normalizePhone(body.phone);
    if (phone.length < 9) {
      return NextResponse.json({ error: 'Ingresa tu número de celular completo (9 dígitos).' }, { status: 400 });
    }
    const phoneTail9 = phone.slice(-9);
    const existing = await sql`
      SELECT qr_token, name
      FROM loyalty_members
      WHERE tenant_id = ${tenant.id}
        AND RIGHT(REGEXP_REPLACE(phone, '[^0-9]', '', 'g'), 9) = ${phoneTail9}
      LIMIT 1
    `;
    if (!existing.length) {
      return NextResponse.json(
        { error: 'No encontramos una tarjeta con ese celular. Cambia a "Soy nuevo" para crearla.' },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true, recovered: true, qrToken: existing[0].qr_token });
  }

  // Action 1: Register or recover card by phone
  if (body.action === 'register') {
    const name = String(body.name || '').trim().slice(0, 80);
    const phone = normalizePhone(body.phone);
    const birthday = String(body.birthday || '').trim().slice(0, 10);
    const consent = Boolean(body.consent);

    if (!name || phone.length < 7) {
      return NextResponse.json({ error: 'Ingresa tu nombre y un celular válido.' }, { status: 400 });
    }
    if (!consent) {
      return NextResponse.json({ error: 'Debes aceptar el uso de datos para crear tu tarjeta.' }, { status: 400 });
    }

    const existing = await sql`
      SELECT id, qr_token, name, phone, stamps_current, stamps_lifetime, visits_count, redemptions_count
      FROM loyalty_members
      WHERE tenant_id = ${tenant.id} AND phone = ${phone}
      LIMIT 1
    `;
    if (existing.length) {
      return NextResponse.json({
        ok: true,
        recovered: true,
        qrToken: existing[0].qr_token,
      });
    }

    const memberId = `lm-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const qrToken = crypto.randomBytes(16).toString('hex');
    const welcome = Math.max(0, Math.min(cfg.stampsRequired, cfg.welcomeStamps));

    await sql`
      INSERT INTO loyalty_members (
        id, tenant_id, qr_token, name, phone, birthday, consent_accepted,
        stamps_current, stamps_lifetime, visits_count, redemptions_count, last_visit_at
      )
      VALUES (
        ${memberId}, ${tenant.id}, ${qrToken}, ${name}, ${phone}, ${birthday}, TRUE,
        ${welcome}, ${welcome}, 1, 0, NOW()
      )
    `;

    if (welcome > 0) {
      await sql`
        INSERT INTO loyalty_events (id, tenant_id, member_id, event_type, stamps_delta, source, staff_name)
        VALUES (${`le-${Date.now()}`}, ${tenant.id}, ${memberId}, 'welcome', ${welcome}, 'welcome', 'Regalo de bienvenida')
      `;
    }

    return NextResponse.json({ ok: true, recovered: false, qrToken, welcomeStamps: welcome }, { status: 201 });
  }

  // Action 2: Secure NFC Sealer Tap
  if (body.action === 'nfc_tap') {
    const nfcToken = String(body.nfcToken || '').trim();
    const cardToken = String(body.cardToken || '').trim();
    const pin = String(body.pin || '').trim();

    if (!nfcToken || !cardToken) {
      return NextResponse.json({ error: 'Falta tarjeta del cliente o token NFC.' }, { status: 400 });
    }

    const nRows = await sql`
      SELECT id, label, barber_id, barber_name, require_pin, require_service_link, card_pin, stamps_amount, active
      FROM loyalty_nfc_cards
      WHERE tenant_id = ${tenant.id} AND nfc_token = ${nfcToken}
      LIMIT 1
    `;
    if (!nRows.length || !nRows[0].active) {
      return NextResponse.json({ error: 'Esta tarjeta NFC está desactivada o no es válida.' }, { status: 403 });
    }
    const card = nRows[0];

    if (card.require_pin) {
      const cardSpecificPin = String(card.card_pin || '').trim();
      const expectedPin = cardSpecificPin.length >= 4 ? cardSpecificPin : (cfg.staffPin || '1234');
      const a = Buffer.from(pin);
      const b = Buffer.from(expectedPin);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return NextResponse.json({ error: 'PIN de caja incorrecto.' }, { status: 401 });
      }
    }

    const mRows = await sql`
      SELECT id, name, phone, stamps_current, stamps_lifetime, visits_count
      FROM loyalty_members
      WHERE tenant_id = ${tenant.id} AND qr_token = ${cardToken}
      LIMIT 1
    `;
    if (!mRows.length) {
      return NextResponse.json({ error: 'Tarjeta de cliente no encontrada.' }, { status: 404 });
    }
    const m = mRows[0];

    // Enforce business hours lock (America/Lima)
    if (cfg.enforceBusinessHours) {
      const check = isWithinBusinessHoursLima(cfg.openHour, cfg.closeHour);
      if (!check.allowed) {
        return NextResponse.json(
          {
            error: `Fuera de horario laboral (${cfg.openHour} – ${cfg.closeHour}, hora actual ${check.currentLima}). No se pueden registrar sellos fuera del horario de atención.`,
          },
          { status: 403 }
        );
      }
      if (cfg.lunchEnabled && isInLunchBreak(check.currentLima, true, cfg.lunchStart, cfg.lunchEnd)) {
        return NextResponse.json(
          {
            error: `Hora de refrigerio (${cfg.lunchStart} – ${cfg.lunchEnd}, hora actual ${check.currentLima}). El sellado se reanuda al terminar el refrigerio.`,
          },
          { status: 403 }
        );
      }
    }

    // Enforce server-side cooldown (default 24 hours)
    const cooldownHours = Math.max(0, cfg.cooldownHours);
    if (cooldownHours > 0) {
      const recent = await sql`
        SELECT created_at
        FROM loyalty_events
        WHERE tenant_id = ${tenant.id}
          AND member_id = ${m.id}
          AND event_type IN ('stamp_1', 'stamp_2')
          AND created_at > NOW() - (${cooldownHours} || ' hours')::interval
        ORDER BY created_at DESC
        LIMIT 1
      `;
      if (recent.length) {
        const diffMs = cooldownHours * 3600 * 1000 - (Date.now() - new Date(recent[0].created_at).getTime());
        const minsLeft = Math.max(1, Math.ceil(diffMs / 60000));
        return NextResponse.json(
          { error: `Límite de seguridad: espera ${minsLeft} min antes de sellar nuevamente a este cliente.` },
          { status: 429 }
        );
      }
    }

    // Optional internal links: attach matching booking and/or invoice if they exist (NEVER blocks walk-ins)
    let linkedServiceName = '';
    let linkedServicePrice = 0;
    let linkedBookingId = '';
    let linkedInvoiceId = '';
    let linkedInvoiceNumber = '';
    let linkedBarberId = '';
    let linkedBarberName = '';
    const needsServiceLink = Boolean(card.require_service_link);

    const memberNameLower = String(m.name || '').trim().toLowerCase();
    const firstWord = memberNameLower.split(/\s+/)[0] || memberNameLower;
    const phoneTail = normalizePhone(m.phone).slice(-9);

    // 1) Optional booking link (Completada or Confirmada in last 36h)
    const bkRows = await sql`
      SELECT b.id, b.service_name, b.price, b.barber_id, b.barber_name
      FROM bookings b
      LEFT JOIN clients c ON c.id = b.client_id AND c.tenant_id = b.tenant_id
      WHERE b.tenant_id = ${tenant.id}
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
      linkedServiceName = String(bkRows[0].service_name || 'Reserva');
      linkedServicePrice = Number(bkRows[0].price || 0);
      linkedBarberId = String(bkRows[0].barber_id || '');
      linkedBarberName = String(bkRows[0].barber_name || '');
      await sql`UPDATE bookings SET loyalty_stamped = TRUE WHERE id = ${linkedBookingId} AND tenant_id = ${tenant.id}`;
    }

    // 2) Optional invoice link (service or online store invoice paid in last 36h)
    const invRows = await sql`
      SELECT id, number, concept, amount
      FROM invoices
      WHERE tenant_id = ${tenant.id}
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
      if (!linkedServiceName) {
        linkedServiceName = String(invRows[0].concept || 'Servicio / Tienda');
        linkedServicePrice = Number(invRows[0].amount || 0);
      }
      await sql`UPDATE invoices SET loyalty_stamped = TRUE WHERE id = ${linkedInvoiceId} AND tenant_id = ${tenant.id}`;
    }

    if (needsServiceLink && !linkedBookingId && !linkedInvoiceId) {
      return NextResponse.json(
        {
          error:
            'Aún no figura un corte Completado o factura Pagada hoy a tu nombre. Pide a tu barbero o en caja que marquen tu servicio como Completado/Pagado y vuelve a pasar la tarjeta NFC.',
        },
        { status: 409 }
      );
    }

    const delta = Number(card.stamps_amount) === 2 ? 2 : 1;
    const lockIntervalSql = cooldownHours > 0 ? `${cooldownHours} hours` : '10 seconds';

    // Atomic conditional UPDATE prevents double-tap race conditions on Android NFC
    const updatedRows = await sql`
      UPDATE loyalty_members
      SET
        stamps_current = LEAST(${cfg.stampsRequired}, stamps_current + ${delta}),
        stamps_lifetime = stamps_lifetime + ${delta},
        visits_count = visits_count + 1,
        last_visit_at = NOW(),
        last_stamped_at = NOW()
      WHERE id = ${m.id}
        AND tenant_id = ${tenant.id}
        AND (
          last_stamped_at IS NULL
          OR last_stamped_at <= NOW() - (${lockIntervalSql})::interval
        )
      RETURNING stamps_current
    `;
    if (!updatedRows.length) {
      return NextResponse.json(
        { error: 'Sello ya registrado recientemente. Evita pasar la tarjeta NFC dos veces seguidas.' },
        { status: 429 }
      );
    }
    const nextStamps = Number(updatedRows[0].stamps_current);
    const attendedBarberId = String(card.barber_id || linkedBarberId || '');
    const attendedBarberName = String(card.barber_name || linkedBarberName || card.label || 'NFC');

    await sql`
      INSERT INTO loyalty_events (
        id, tenant_id, member_id, event_type, stamps_delta, stamp_number, source,
        staff_name, barber_id, barber_name, nfc_card_id, nfc_card_label,
        service_name, booking_id, invoice_id, invoice_number, service_price
      )
      VALUES (
        ${`le-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`},
        ${tenant.id},
        ${m.id},
        ${delta === 2 ? 'stamp_2' : 'stamp_1'},
        ${delta},
        ${nextStamps},
        'nfc',
        ${attendedBarberName},
        ${attendedBarberId},
        ${attendedBarberName},
        ${card.id},
        ${card.label},
        ${linkedServiceName},
        ${linkedBookingId},
        ${linkedInvoiceId},
        ${linkedInvoiceNumber},
        ${linkedServicePrice}
      )
    `;
    await sql`
      UPDATE loyalty_nfc_cards SET uses_count = uses_count + 1 WHERE id = ${card.id}
    `;

    return NextResponse.json({
      ok: true,
      added: delta,
      stampsCurrent: nextStamps,
      rewardReady: nextStamps >= cfg.stampsRequired,
      barberName: attendedBarberName,
      linkedServiceName,
      linkedServicePrice,
    });
  }

  return NextResponse.json({ error: 'Acción no válida.' }, { status: 400 });
}
