import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { getServerSession, canManageCajaSession } from '@/lib/auth';
import { dispatchN8nEvent } from '@/lib/n8n';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!canManageCajaSession(session)) return NextResponse.json({ error: 'Sin permiso para emitir comprobantes.' }, { status: 403 });
  const body = await req.json();
  const tenantId = session.tenantId;
  const id = `inv-${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
  let number = String(body.number || '').trim();
  const date = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });
  let tenantSlug = 'royal-cut';
  if (hasDatabase()) {
    const sql = await ensureDbReady();
    const tRows = await sql`SELECT slug, invoice_series FROM tenants WHERE id = ${tenantId} LIMIT 1`;
    if (tRows[0]?.slug) tenantSlug = tRows[0].slug;
    const series = String(tRows[0]?.invoice_series || 'B001').toUpperCase();
    if (!number) {
      const seqRows = await sql`
        UPDATE tenants
        SET invoice_seq = GREATEST(
          COALESCE(invoice_seq, 0),
          (SELECT COUNT(*)::int FROM invoices WHERE tenant_id = ${tenantId})
        ) + 1
        WHERE id = ${tenantId}
        RETURNING invoice_seq
      `;
      const seq = Number(seqRows[0]?.invoice_seq || 1);
      number = `${series}-${String(seq).padStart(4, '0')}`;
    }
    await sql`
      INSERT INTO invoices (id, tenant_id, number, client_name, invoice_date, amount, status, payment_method, concept)
      VALUES (${id}, ${tenantId}, ${number}, ${String(body.clientName || 'Cliente')}, ${date}, ${Number(body.amount) || 0}, ${String(body.status || 'Pagada')}, ${String(body.paymentMethod || 'Yape')}, ${String(body.concept || 'Servicio')})
    `;
  } else if (!number) {
    number = `B001-${String(Date.now()).slice(-4)}`;
  }
  await dispatchN8nEvent('invoice.created', tenantSlug, { id, number, clientName: body.clientName, amount: Number(body.amount) || 0, status: body.status });
  return NextResponse.json({ ok: true, id, number }, { status: 201 });
}
