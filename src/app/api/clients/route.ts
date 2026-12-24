import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { getServerSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const body = await req.json();
  const tenantId = String(body.tenantId || session.tenantId);
  const id = `c-${Date.now()}`;
  const today = new Date().toISOString().slice(0, 10);
  if (hasDatabase()) {
    const sql = await ensureDbReady();
    await sql`
      INSERT INTO clients (id, tenant_id, name, email, phone, visits, last_visit, total_spent, rating)
      VALUES (${id}, ${tenantId}, ${String(body.name || 'Cliente')}, ${String(body.email || '')}, ${String(body.phone || '')}, 1, ${today}, 0, 5.0)
    `;
  }
  return NextResponse.json({ ok: true, id }, { status: 201 });
}
