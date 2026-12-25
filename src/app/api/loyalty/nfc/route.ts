import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { getServerSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

function sanitizePin(raw: unknown): string {
  return String(raw || '').replace(/\D/g, '').slice(0, 6);
}

export async function POST(req: Request) {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!hasDatabase()) return NextResponse.json({ error: 'Base de datos no configurada.' }, { status: 503 });

  const body = await req.json();
  const label = String(body?.label || 'Tarjeta NFC Barbero').trim().slice(0, 60);
  const requireServiceLink = Boolean(body?.requireServiceLink);
  const requirePin = Boolean(body?.requirePin);
  const stampsAmount = Number(body?.stampsAmount) === 2 ? 2 : 1;
  const rawPin = sanitizePin(body?.cardPin);
  const cardPin = rawPin.length >= 4 ? rawPin : String(1000 + crypto.randomInt(9000));
  const rawBarberId = String(body?.barberId || '').trim();

  const id = `nfc-${Date.now()}`;
  const nfcToken = crypto.randomBytes(12).toString('hex');

  const sql = await ensureDbReady();
  let barberId = '';
  let barberName = String(body?.barberName || '').trim().slice(0, 80);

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
    barberName = 'Caja / Recepción';
  }

  await sql`
    INSERT INTO loyalty_nfc_cards (
      id, tenant_id, label, nfc_token, require_pin, require_service_link,
      card_pin, stamps_amount, barber_id, barber_name, active
    )
    VALUES (
      ${id}, ${session.tenantId}, ${label}, ${nfcToken}, ${requirePin}, ${requireServiceLink},
      ${cardPin}, ${stampsAmount}, ${barberId}, ${barberName}, TRUE
    )
  `;

  return NextResponse.json(
    { ok: true, id, nfcToken, label, requirePin, requireServiceLink, cardPin, stampsAmount, barberId, barberName },
    { status: 201 }
  );
}

export async function PATCH(req: Request) {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!hasDatabase()) return NextResponse.json({ error: 'Base de datos no configurada.' }, { status: 503 });

  const body = await req.json();
  const id = String(body?.id || '').trim();
  if (!id) return NextResponse.json({ error: 'ID requerido.' }, { status: 400 });

  const sql = await ensureDbReady();
  if (typeof body?.active === 'boolean') {
    await sql`UPDATE loyalty_nfc_cards SET active = ${body.active} WHERE id = ${id} AND tenant_id = ${session.tenantId}`;
  }
  if (typeof body?.requirePin === 'boolean') {
    await sql`UPDATE loyalty_nfc_cards SET require_pin = ${body.requirePin} WHERE id = ${id} AND tenant_id = ${session.tenantId}`;
  }
  if (typeof body?.requireServiceLink === 'boolean') {
    await sql`UPDATE loyalty_nfc_cards SET require_service_link = ${body.requireServiceLink} WHERE id = ${id} AND tenant_id = ${session.tenantId}`;
  }
  if (typeof body?.barberId === 'string') {
    const rawBarberId = body.barberId.trim();
    let barberId = '';
    let barberName = 'Caja / Recepción';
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
    await sql`
      UPDATE loyalty_nfc_cards
      SET barber_id = ${barberId}, barber_name = ${barberName}
      WHERE id = ${id} AND tenant_id = ${session.tenantId}
    `;
  }
  if (typeof body?.cardPin === 'string') {
    const cleanPin = sanitizePin(body.cardPin);
    if (cleanPin.length < 4) {
      return NextResponse.json({ error: 'El PIN debe tener entre 4 y 6 dígitos.' }, { status: 400 });
    }
    await sql`UPDATE loyalty_nfc_cards SET card_pin = ${cleanPin} WHERE id = ${id} AND tenant_id = ${session.tenantId}`;
  }
  if (body?.regenerate === true) {
    const freshToken = crypto.randomBytes(12).toString('hex');
    await sql`UPDATE loyalty_nfc_cards SET nfc_token = ${freshToken} WHERE id = ${id} AND tenant_id = ${session.tenantId}`;
    return NextResponse.json({ ok: true, nfcToken: freshToken });
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!hasDatabase()) return NextResponse.json({ error: 'Base de datos no configurada.' }, { status: 503 });

  const url = new URL(req.url);
  const id = url.searchParams.get('id')?.trim() || '';
  if (!id) return NextResponse.json({ error: 'ID requerido.' }, { status: 400 });

  const sql = await ensureDbReady();
  await sql`DELETE FROM loyalty_nfc_cards WHERE id = ${id} AND tenant_id = ${session.tenantId}`;
  return NextResponse.json({ ok: true });
}
