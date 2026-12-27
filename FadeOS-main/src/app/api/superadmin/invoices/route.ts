import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { verifySuperAdmin } from '@/lib/superadmin';

export const dynamic = 'force-dynamic';

function getLimaToday(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value || '2026';
  const m = parts.find((p) => p.type === 'month')?.value || '01';
  const d = parts.find((p) => p.type === 'day')?.value || '01';
  return `${y}-${m}-${d}`;
}

function addMonthsIso(baseYmd: string, months: number): string {
  const [y, m, d] = baseYmd.split('-').map((n) => Number(n) || 1);
  const dt = new Date(Date.UTC(y, m - 1 + months, d));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export async function GET(req: Request) {
  const auth = verifySuperAdmin(req);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!hasDatabase()) return NextResponse.json({ error: 'Base de datos no configurada.' }, { status: 503 });

  try {
    const url = new URL(req.url);
    const tenantId = url.searchParams.get('tenantId')?.trim() || '';
    const sql = await ensureDbReady();
    const rows = tenantId
      ? await sql`SELECT * FROM saas_invoices WHERE tenant_id = ${tenantId} ORDER BY created_at DESC LIMIT 200`
      : await sql`SELECT * FROM saas_invoices ORDER BY created_at DESC LIMIT 300`;

    return NextResponse.json({
      ok: true,
      invoices: rows.map((r) => ({
        id: r.id,
        number: r.number,
        tenantId: r.tenant_id,
        tenantName: r.tenant_name,
        concept: r.concept,
        amount: Number(r.amount || 0),
        paymentMethod: r.payment_method || 'Yape',
        periodFrom: r.period_from || '',
        periodTo: r.period_to || '',
        issuedDate: r.issued_date || '',
        status: r.status || 'Pagado',
        notes: r.notes || '',
        createdAt: r.created_at,
      })),
    });
  } catch (err) {
    console.error('[superadmin/invoices GET]', err);
    return NextResponse.json({ error: 'No se pudieron cargar los recibos.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = verifySuperAdmin(req);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!hasDatabase()) return NextResponse.json({ error: 'Base de datos no configurada.' }, { status: 503 });

  try {
    const body = await req.json();
    const tenantId = String(body?.tenantId || '').trim();
    const concept = String(body?.concept || 'Membresía mensual FadeOS').trim().slice(0, 180);
    const amount = Math.max(0, Number(body?.amount || 0) || 0);
    const paymentMethod = String(body?.paymentMethod || 'Yape').trim().slice(0, 40);
    const docType = String(body?.docType || 'RECIBO').toUpperCase() === 'FACTURA' ? 'F001' : 'R001';
    const extendMonths = Math.min(24, Math.max(0, Math.floor(Number(body?.extendMonths || 0) || 0)));
    const notes = String(body?.notes || '').trim().slice(0, 260);

    if (!tenantId || amount <= 0) {
      return NextResponse.json({ error: 'Selecciona un cliente e ingresa un monto mayor a 0.' }, { status: 400 });
    }

    const sql = await ensureDbReady();
    const tRows = await sql`
      SELECT id, name, owner_group_id, subscription_ends_at, monthly_fee
      FROM tenants
      WHERE id = ${tenantId}
      LIMIT 1
    `;
    if (!tRows.length) {
      return NextResponse.json({ error: 'Barbería no encontrada.' }, { status: 404 });
    }

    const tenant = tRows[0];
    const today = getLimaToday();
    const currentEnds = String(tenant.subscription_ends_at || '').trim();
    let periodFrom = today;
    let periodTo = currentEnds || today;

    if (extendMonths > 0) {
      const base = currentEnds && currentEnds > today ? currentEnds : today;
      periodFrom = base;
      periodTo = addMonthsIso(base, extendMonths);
      const grp = String(tenant.owner_group_id || '').trim();
      if (grp) {
        await sql`
          UPDATE tenants
          SET subscription_ends_at = ${periodTo},
              monthly_fee = CASE WHEN ${amount} > 0 AND monthly_fee = 0 THEN ${amount} ELSE monthly_fee END,
              is_active = TRUE,
              updated_at = NOW()
          WHERE owner_group_id = ${grp}
        `;
      } else {
        await sql`
          UPDATE tenants
          SET subscription_ends_at = ${periodTo},
              monthly_fee = CASE WHEN ${amount} > 0 AND monthly_fee = 0 THEN ${amount} ELSE monthly_fee END,
              is_active = TRUE,
              updated_at = NOW()
          WHERE id = ${tenantId}
        `;
      }
    }

    const seqRows = await sql`
      UPDATE platform_settings
      SET saas_invoice_seq = GREATEST(
        COALESCE(saas_invoice_seq, 0),
        (SELECT COUNT(*)::int FROM saas_invoices WHERE number LIKE ${docType + '-%'})
      ) + 1
      WHERE id = 'main'
      RETURNING saas_invoice_seq
    `;
    const seq = Number(seqRows[0]?.saas_invoice_seq || 1);
    const number = `${docType}-${String(seq).padStart(4, '0')}`;
    const id = `sinv-${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;

    await sql`
      INSERT INTO saas_invoices (
        id, number, tenant_id, tenant_name, concept, amount, payment_method,
        period_from, period_to, issued_date, status, notes
      )
      VALUES (
        ${id}, ${number}, ${tenantId}, ${tenant.name}, ${concept}, ${amount}, ${paymentMethod},
        ${periodFrom}, ${periodTo}, ${today}, 'Pagado', ${notes}
      )
    `;

    return NextResponse.json(
      {
        ok: true,
        invoice: {
          id,
          number,
          tenantId,
          tenantName: tenant.name,
          concept,
          amount,
          paymentMethod,
          periodFrom,
          periodTo,
          issuedDate: today,
          status: 'Pagado',
          notes,
        },
        newSubscriptionEndsAt: extendMonths > 0 ? periodTo : currentEnds,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('[superadmin/invoices POST]', err);
    return NextResponse.json({ error: 'No se pudo emitir el recibo.' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const auth = verifySuperAdmin(req);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!hasDatabase()) return NextResponse.json({ error: 'Base de datos no configurada.' }, { status: 503 });

  try {
    const url = new URL(req.url);
    const id = url.searchParams.get('id')?.trim() || '';
    if (!id) return NextResponse.json({ error: 'ID de recibo requerido.' }, { status: 400 });
    const sql = await ensureDbReady();
    await sql`DELETE FROM saas_invoices WHERE id = ${id}`;
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[superadmin/invoices DELETE]', err);
    return NextResponse.json({ error: 'No se pudo eliminar el recibo.' }, { status: 500 });
  }
}
