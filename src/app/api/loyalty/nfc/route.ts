import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { getServerSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!hasDatabase()) return NextResponse.json({ error: 'Base de datos no configurada.' }, { status: 503 });

  const body = await req.json();
  const label = String(body?.label || 'Tarjeta NFC Caja').trim().slice(0, 60);
  const requirePin = body?.requirePin !== false;
  const stampsAmount = Number(body?.stampsAmount) === 2 ? 2 : 1;

  const id = `nfc-${Date.now()}`;
  const nfcToken = crypto.randomBytes(12).toString('hex');

  const sql = await ensureDbReady();
  await sql`
    INSERT INTO loyalty_nfc_cards (id, tenant_id, label, nfc_token, require_pin, stamps_amount, active)
    VALUES (${id}, ${session.tenantId}, ${label}, ${nfcToken}, ${requirePin}, ${stampsAmount}, TRUE)
  `;

  return NextResponse.json({ ok: true, id, nfcToken, label, requirePin, stampsAmount }, { status: 201 });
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
