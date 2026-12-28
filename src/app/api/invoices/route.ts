import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { getServerSession, canManageCajaSession, isOwnerSession } from '@/lib/auth';
import { dispatchN8nEvent } from '@/lib/n8n';

export const dynamic = 'force-dynamic';

function extractSeriesSeq(invNumber: string, series: string): number {
  const escaped = series.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = new RegExp(`^${escaped}-(\\d+)$`, 'i').exec(String(invNumber || '').trim());
  if (!m) return 0;
  const n = parseInt(m[1], 10);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export async function POST(req: Request) {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!canManageCajaSession(session)) return NextResponse.json({ error: 'Sin permiso para emitir comprobantes.' }, { status: 403 });
  const body = await req.json();
  const tenantId = session.tenantId;
  const id = `inv-${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
  const isTest = Boolean(body.isTest);
  let number = String(body.number || '').trim();
  const date = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });
  let tenantSlug = 'royal-cut';
  if (hasDatabase()) {
    const sql = await ensureDbReady();
    const tRows = await sql`SELECT slug, invoice_series, invoice_seq FROM tenants WHERE id = ${tenantId} LIMIT 1`;
    if (tRows[0]?.slug) tenantSlug = tRows[0].slug;
    const series = String(tRows[0]?.invoice_series || 'B001').toUpperCase();
    const existingRows = await sql`SELECT number FROM invoices WHERE tenant_id = ${tenantId}`;

    if (isTest) {
      let maxTest = 0;
      for (let i = 0; i < existingRows.length; i++) {
        const n = extractSeriesSeq(String(existingRows[i].number || ''), 'PRU');
        if (n > maxTest) maxTest = n;
      }
      number = `PRU-${String(maxTest + 1).padStart(4, '0')}`;
    } else {
      let maxExisting = 0;
      for (let i = 0; i < existingRows.length; i++) {
        const n = extractSeriesSeq(String(existingRows[i].number || ''), series);
        if (n > maxExisting) maxExisting = n;
      }
      if (!number) {
        const nextSeq = Math.max(Number(tRows[0]?.invoice_seq || 0), maxExisting) + 1;
        await sql`UPDATE tenants SET invoice_seq = ${nextSeq} WHERE id = ${tenantId}`;
        number = `${series}-${String(nextSeq).padStart(4, '0')}`;
      } else {
        const parsed = extractSeriesSeq(number, series);
        const nextSeq = Math.max(Number(tRows[0]?.invoice_seq || 0), maxExisting, parsed);
        await sql`UPDATE tenants SET invoice_seq = ${nextSeq} WHERE id = ${tenantId}`;
      }
    }

    await sql`
      INSERT INTO invoices (id, tenant_id, number, client_name, invoice_date, amount, status, payment_method, concept)
      VALUES (${id}, ${tenantId}, ${number}, ${String(body.clientName || 'Cliente')}, ${date}, ${Number(body.amount) || 0}, ${String(body.status || 'Pagada')}, ${String(body.paymentMethod || 'Yape')}, ${String(body.concept || 'Servicio')})
    `;
  } else if (!number) {
    number = isTest ? `PRU-${String(Date.now()).slice(-4)}` : `B001-${String(Date.now()).slice(-4)}`;
  }
  await dispatchN8nEvent('invoice.created', tenantSlug, { id, number, clientName: body.clientName, amount: Number(body.amount) || 0, status: body.status, isTest });
  return NextResponse.json({ ok: true, id, number }, { status: 201 });
}

export async function PATCH(req: Request) {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!canManageCajaSession(session)) {
    return NextResponse.json({ error: 'No tienes permiso para anular comprobantes.' }, { status: 403 });
  }
  try {
    const body = await req.json();
    const id = String(body.id || '').trim();
    const status = String(body.status || 'Anulada').trim();
    const reason = String(body.reason || '').trim().slice(0, 140);
    if (!id) return NextResponse.json({ error: 'ID de comprobante requerido.' }, { status: 400 });

    const tenantId = session.tenantId;
    let nextConcept = '';

    if (hasDatabase()) {
      const sql = await ensureDbReady();
      const rows = await sql`SELECT id, concept FROM invoices WHERE id = ${id} AND tenant_id = ${tenantId} LIMIT 1`;
      if (!rows.length) return NextResponse.json({ error: 'Comprobante no encontrado.' }, { status: 404 });
      const currentConcept = String(rows[0].concept || '');
      nextConcept =
        status === 'Anulada' && reason && !currentConcept.includes('[Anulada:')
          ? `${currentConcept} [Anulada: ${reason}]`.trim()
          : currentConcept;
      await sql`
        UPDATE invoices
        SET status = ${status}, concept = ${nextConcept}
        WHERE id = ${id} AND tenant_id = ${tenantId}
      `;
    }
    return NextResponse.json({ ok: true, id, status, concept: nextConcept });
  } catch (err) {
    console.error('[api/invoices PATCH]', err);
    return NextResponse.json({ error: 'Error actualizando comprobante.' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!isOwnerSession(session)) {
    return NextResponse.json(
      { error: 'Solo el dueño puede eliminar comprobantes. Usa Anular si deseas invalidar una venta.' },
      { status: 403 }
    );
  }
  try {
    const url = new URL(req.url);
    const id = String(url.searchParams.get('id') || '').trim();
    if (!id) return NextResponse.json({ error: 'ID de comprobante requerido.' }, { status: 400 });

    const tenantId = session.tenantId;
    let series = 'B001';
    let maxRemainingSeq = 0;

    if (hasDatabase()) {
      const sql = await ensureDbReady();
      const tRows = await sql`SELECT invoice_series FROM tenants WHERE id = ${tenantId} LIMIT 1`;
      series = String(tRows[0]?.invoice_series || 'B001').toUpperCase();

      const targetRows = await sql`SELECT id, number FROM invoices WHERE id = ${id} AND tenant_id = ${tenantId} LIMIT 1`;
      if (!targetRows.length) return NextResponse.json({ error: 'Comprobante no encontrado.' }, { status: 404 });

      const targetNumber = String(targetRows[0].number || '').trim();
      const isTestVoucher = /^PRU-/i.test(targetNumber);

      if (!isTestVoucher) {
        const allRows = await sql`SELECT number FROM invoices WHERE tenant_id = ${tenantId}`;
        let maxSeq = 0;
        for (let i = 0; i < allRows.length; i++) {
          const n = extractSeriesSeq(String(allRows[i].number || ''), series);
          if (n > maxSeq) maxSeq = n;
        }
        const targetSeq = extractSeriesSeq(targetNumber, series);
        if (targetSeq > 0 && maxSeq > 0 && targetSeq !== maxSeq) {
          const latestLabel = `${series}-${String(maxSeq).padStart(4, '0')}`;
          return NextResponse.json(
            {
              error: `Solo puedes eliminar el último comprobante emitido (${latestLabel}) para no romper el correlativo. Usa "Anular" para este comprobante.`,
            },
            { status: 409 }
          );
        }
      }

      await sql`DELETE FROM invoices WHERE id = ${id} AND tenant_id = ${tenantId}`;

      const remaining = await sql`SELECT number FROM invoices WHERE tenant_id = ${tenantId}`;
      for (let i = 0; i < remaining.length; i++) {
        const n = extractSeriesSeq(String(remaining[i].number || ''), series);
        if (n > maxRemainingSeq) maxRemainingSeq = n;
      }
      await sql`UPDATE tenants SET invoice_seq = ${maxRemainingSeq} WHERE id = ${tenantId}`;
    }

    const nextSeq = maxRemainingSeq + 1;
    const nextNumber = `${series}-${String(nextSeq).padStart(4, '0')}`;
    return NextResponse.json({ ok: true, id, invoiceSeq: maxRemainingSeq, nextNumber });
  } catch (err) {
    console.error('[api/invoices DELETE]', err);
    return NextResponse.json({ error: 'Error eliminando comprobante.' }, { status: 500 });
  }
}
