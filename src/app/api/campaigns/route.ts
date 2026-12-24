import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { getServerSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function PATCH(req: Request) {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const body = await req.json();
  const tenantId = String(body.tenantId || session.tenantId);
  if (hasDatabase() && body.id) {
    const sql = await ensureDbReady();
    await sql`UPDATE marketing_campaigns SET active = ${Boolean(body.active)} WHERE id = ${String(body.id)} AND tenant_id = ${tenantId}`;
  }
  return NextResponse.json({ ok: true });
}
