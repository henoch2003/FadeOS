import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { getServerSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function PATCH(req: Request) {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const body = await req.json();
  const tenantId = String(body.tenantId || session.tenantId);
  const id = String(body.id || '');
  if (hasDatabase() && id) {
    const sql = await ensureDbReady();
    await sql`
      UPDATE barbers SET
        status = COALESCE(${body.status ?? null}, status),
        attendance = COALESCE(${body.attendance ?? null}, attendance),
        commission_paid = COALESCE(${typeof body.commissionPaid === 'boolean' ? body.commissionPaid : null}, commission_paid)
      WHERE id = ${id} AND tenant_id = ${tenantId}
    `;
  }
  return NextResponse.json({ ok: true });
}
