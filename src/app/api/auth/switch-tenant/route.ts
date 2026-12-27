import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { getServerSession, signSession, setSessionCookie, isOwnerSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!isOwnerSession(session)) return NextResponse.json({ error: 'Solo el dueño puede cambiar de sede.' }, { status: 403 });
  if (!hasDatabase()) return NextResponse.json({ error: 'Base de datos no configurada.' }, { status: 503 });

  const body = await req.json();
  const targetTenantId = String(body?.tenantId || '').trim();
  if (!targetTenantId) {
    return NextResponse.json({ error: 'Sede destino requerida.' }, { status: 400 });
  }
  if (targetTenantId === session.tenantId) {
    return NextResponse.json({ ok: true, tenantId: targetTenantId });
  }

  const sql = await ensureDbReady();
  const currentRows = await sql`
    SELECT id, owner_group_id, max_branches FROM tenants WHERE id = ${session.tenantId} AND is_active = TRUE LIMIT 1
  `;
  const targetRows = await sql`
    SELECT id, name, owner_group_id, max_branches FROM tenants WHERE id = ${targetTenantId} AND is_active = TRUE LIMIT 1
  `;
  if (!currentRows.length || !targetRows.length) {
    return NextResponse.json({ error: 'Sede no encontrada.' }, { status: 404 });
  }

  const curGroup = String(currentRows[0].owner_group_id || '').trim();
  const tgtGroup = String(targetRows[0].owner_group_id || '').trim();
  const maxBranches = Number(currentRows[0].max_branches || 1);
  if (maxBranches <= 1) {
    return NextResponse.json({ error: 'Multi-Sede no habilitado para esta cuenta.' }, { status: 403 });
  }
  if (!curGroup || curGroup !== tgtGroup) {
    return NextResponse.json({ error: 'No tienes permiso para acceder a esta sede.' }, { status: 403 });
  }

  const token = signSession({
    userId: session.userId,
    tenantId: targetTenantId,
    name: session.name,
    email: session.email,
    role: session.role,
  });
  setSessionCookie(token);

  return NextResponse.json({ ok: true, tenantId: targetTenantId, name: targetRows[0].name });
}
