import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { getServerSession } from '@/lib/auth';
import { dispatchN8nEvent } from '@/lib/n8n';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const body = await req.json();
  const tenantId = String(body.tenantId || session.tenantId);
  const id = `inv-${Date.now()}`;
  const number = String(body.number || `FAC-${String(Date.now()).slice(-4)}`);
  const date = new Date().toISOString().slice(0, 10);
  let tenantSlug = 'royal-cut';
  if (hasDatabase()) {
    const sql = await ensureDbReady();
    const tRows = await sql`SELECT slug FROM tenants WHERE id = ${tenantId} LIMIT 1`;
    if (tRows[0]?.slug) tenantSlug = tRows[0].slug;
    await sql`
      INSERT INTO invoices (id, tenant_id, number, client_name, invoice_date, amount, status, payment_method, concept)
      VALUES (${id}, ${tenantId}, ${number}, ${String(body.clientName || 'Cliente')}, ${date}, ${Number(body.amount) || 0}, ${String(body.status || 'Pagada')}, ${String(body.paymentMethod || 'Tarjeta')}, ${String(body.concept || 'Servicio')})
    `;
  }
  await dispatchN8nEvent('invoice.created', tenantSlug, { id, number, clientName: body.clientName, amount: Number(body.amount) || 0, status: body.status });
  return NextResponse.json({ ok: true, id, number }, { status: 201 });
}
