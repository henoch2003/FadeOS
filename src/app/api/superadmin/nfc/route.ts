import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { verifySuperAdmin } from '@/lib/superadmin';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = verifySuperAdmin(req);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!hasDatabase()) return NextResponse.json({ error: 'Base de datos no configurada.' }, { status: 503 });

  try {
    const url = new URL(req.url);
    const tenantId = url.searchParams.get('tenantId')?.trim() || '';
    const sql = await ensureDbReady();

    const [cards, barbers] = await Promise.all([
      tenantId
        ? sql`
            SELECT
              c.id, c.tenant_id, c.label, c.nfc_token, c.barber_id, c.barber_name,
              c.stamps_amount, c.active, c.uses_count, c.created_at,
              t.name AS tenant_name, t.slug AS tenant_slug, t.city AS tenant_city
            FROM loyalty_nfc_cards c
            JOIN tenants t ON t.id = c.tenant_id
            WHERE c.tenant_id = ${tenantId}
            ORDER BY c.created_at DESC
          `
        : sql`
            SELECT
              c.id, c.tenant_id, c.label, c.nfc_token, c.barber_id, c.barber_name,
              c.stamps_amount, c.active, c.uses_count, c.created_at,
              t.name AS tenant_name, t.slug AS tenant_slug, t.city AS tenant_city
            FROM loyalty_nfc_cards c
            JOIN tenants t ON t.id = c.tenant_id
            ORDER BY c.created_at DESC
            LIMIT 300
          `,
      sql`
        SELECT id, tenant_id, name
        FROM barbers
        ORDER BY name ASC
      `,
    ]);

    const barbersByTenant: Record<string, Array<{ id: string; name: string }>> = {};
    for (const b of barbers) {
      const tid = String(b.tenant_id);
      if (!barbersByTenant[tid]) barbersByTenant[tid] = [];
      barbersByTenant[tid].push({ id: String(b.id), name: String(b.name) });
    }

    return NextResponse.json({
      ok: true,
      cards: cards.map((c) => ({
        id: String(c.id),
        tenantId: String(c.tenant_id),
        tenantName: String(c.tenant_name || ''),
        tenantSlug: String(c.tenant_slug || ''),
        tenantCity: String(c.tenant_city || ''),
        label: String(c.label || ''),
        nfcToken: String(c.nfc_token || ''),
        barberId: String(c.barber_id || ''),
        barberName: String(c.barber_name || 'Caja / Recepción'),
        stampsAmount: Number(c.stamps_amount || 1),
        active: Boolean(c.active),
        usesCount: Number(c.uses_count || 0),
        createdAt: c.created_at,
      })),
      barbersByTenant,
    });
  } catch (err) {
    console.error('[superadmin/nfc GET]', err);
    return NextResponse.json({ error: 'No se pudieron cargar las tarjetas NFC.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = verifySuperAdmin(req);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!hasDatabase()) return NextResponse.json({ error: 'Base de datos no configurada.' }, { status: 503 });

  try {
    const body = await req.json();
    const tenantId = String(body?.tenantId || '').trim();
    if (!tenantId) {
      return NextResponse.json({ error: 'Debes seleccionar una barbería.' }, { status: 400 });
    }

    const label = String(body?.label || 'Tarjeta NFC Oficial').trim().slice(0, 60) || 'Tarjeta NFC Oficial';
    const stampsAmount = Number(body?.stampsAmount) === 2 ? 2 : 1;
    const rawBarberId = String(body?.barberId || '').trim();

    const sql = await ensureDbReady();
    const tenantRows = await sql`SELECT id, slug, name, city FROM tenants WHERE id = ${tenantId} LIMIT 1`;
    if (!tenantRows.length) {
      return NextResponse.json({ error: 'Barbería no encontrada.' }, { status: 404 });
    }
    const t = tenantRows[0];

    let barberId = '';
    let barberName = 'Caja / Recepción';
    if (rawBarberId) {
      const bRows = await sql`
        SELECT id, name FROM barbers
        WHERE id = ${rawBarberId} AND tenant_id = ${tenantId}
        LIMIT 1
      `;
      if (bRows.length) {
        barberId = String(bRows[0].id);
        barberName = String(bRows[0].name);
      }
    }

    const id = `nfc-${Date.now()}-${crypto.randomInt(100, 999)}`;
    const nfcToken = crypto.randomBytes(12).toString('hex');
    const cardPin = String(1000 + crypto.randomInt(9000));

    await sql`
      INSERT INTO loyalty_nfc_cards (
        id, tenant_id, label, nfc_token, require_pin, require_service_link,
        card_pin, stamps_amount, barber_id, barber_name, active
      )
      VALUES (
        ${id}, ${tenantId}, ${label}, ${nfcToken}, FALSE, FALSE,
        ${cardPin}, ${stampsAmount}, ${barberId}, ${barberName}, TRUE
      )
    `;

    return NextResponse.json(
      {
        ok: true,
        card: {
          id,
          tenantId,
          tenantName: String(t.name || ''),
          tenantSlug: String(t.slug || ''),
          tenantCity: String(t.city || ''),
          label,
          nfcToken,
          barberId,
          barberName,
          stampsAmount,
          active: true,
          usesCount: 0,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('[superadmin/nfc POST]', err);
    return NextResponse.json({ error: 'No se pudo emitir la tarjeta NFC.' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const auth = verifySuperAdmin(req);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!hasDatabase()) return NextResponse.json({ error: 'Base de datos no configurada.' }, { status: 503 });

  try {
    const body = await req.json();
    const id = String(body?.id || '').trim();
    if (!id) return NextResponse.json({ error: 'ID de tarjeta requerido.' }, { status: 400 });

    const sql = await ensureDbReady();
    const existing = await sql`SELECT id, tenant_id FROM loyalty_nfc_cards WHERE id = ${id} LIMIT 1`;
    if (!existing.length) {
      return NextResponse.json({ error: 'Tarjeta NFC no encontrada.' }, { status: 404 });
    }
    const tenantId = String(existing[0].tenant_id);

    if (typeof body?.active === 'boolean') {
      await sql`UPDATE loyalty_nfc_cards SET active = ${body.active} WHERE id = ${id}`;
    }
    if (typeof body?.label === 'string' && body.label.trim()) {
      const cleanLabel = body.label.trim().slice(0, 60);
      await sql`UPDATE loyalty_nfc_cards SET label = ${cleanLabel} WHERE id = ${id}`;
    }
    if (body?.stampsAmount === 1 || body?.stampsAmount === 2) {
      await sql`UPDATE loyalty_nfc_cards SET stamps_amount = ${body.stampsAmount} WHERE id = ${id}`;
    }
    if (typeof body?.barberId === 'string') {
      const rawBarberId = body.barberId.trim();
      let barberId = '';
      let barberName = 'Caja / Recepción';
      if (rawBarberId) {
        const bRows = await sql`
          SELECT id, name FROM barbers
          WHERE id = ${rawBarberId} AND tenant_id = ${tenantId}
          LIMIT 1
        `;
        if (bRows.length) {
          barberId = String(bRows[0].id);
          barberName = String(bRows[0].name);
        }
      }
      await sql`UPDATE loyalty_nfc_cards SET barber_id = ${barberId}, barber_name = ${barberName} WHERE id = ${id}`;
    }
    if (body?.regenerate === true) {
      const freshToken = crypto.randomBytes(12).toString('hex');
      await sql`UPDATE loyalty_nfc_cards SET nfc_token = ${freshToken} WHERE id = ${id}`;
      return NextResponse.json({ ok: true, nfcToken: freshToken });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[superadmin/nfc PATCH]', err);
    return NextResponse.json({ error: 'No se pudo actualizar la tarjeta NFC.' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const auth = verifySuperAdmin(req);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!hasDatabase()) return NextResponse.json({ error: 'Base de datos no configurada.' }, { status: 503 });

  try {
    const url = new URL(req.url);
    const id = url.searchParams.get('id')?.trim() || '';
    if (!id) return NextResponse.json({ error: 'ID requerido.' }, { status: 400 });

    const sql = await ensureDbReady();
    await sql`DELETE FROM loyalty_nfc_cards WHERE id = ${id}`;
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[superadmin/nfc DELETE]', err);
    return NextResponse.json({ error: 'No se pudo eliminar la tarjeta NFC.' }, { status: 500 });
  }
}
