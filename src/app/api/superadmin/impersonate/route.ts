import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { signSession, setSessionCookie } from '@/lib/auth';
import { verifySuperAdmin } from '@/lib/superadmin';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const auth = verifySuperAdmin(req);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!hasDatabase()) return NextResponse.json({ error: 'Base de datos no configurada.' }, { status: 503 });

  try {
    const body = await req.json();
    const tenantId = String(body?.tenantId || '').trim();
    if (!tenantId) {
      return NextResponse.json({ error: 'ID de barbería requerido.' }, { status: 400 });
    }

    const sql = await ensureDbReady();
    const tRows = await sql`SELECT id, name, slug FROM tenants WHERE id = ${tenantId} LIMIT 1`;
    if (!tRows.length) {
      return NextResponse.json({ error: 'Barbería no encontrada.' }, { status: 404 });
    }

    const uRows = await sql`
      SELECT id, name, email, role
      FROM users
      WHERE tenant_id = ${tenantId}
      ORDER BY CASE WHEN role = 'owner' THEN 0 ELSE 1 END, created_at ASC
      LIMIT 1
    `;

    const u = uRows[0];
    const token = signSession({
      userId: u ? String(u.id) : `superadmin-${tenantId}`,
      tenantId,
      name: u ? String(u.name) : `Super-Admin (${tRows[0].name})`,
      email: u ? String(u.email) : 'superadmin@fadeos.app',
      role: 'owner',
      impersonated: true,
    });

    setSessionCookie(token);

    return NextResponse.json({
      ok: true,
      redirectUrl: `/panel/${encodeURIComponent(String(tRows[0].slug || ''))}`,
      tenantName: tRows[0].name,
    });
  } catch (err) {
    console.error('[superadmin/impersonate POST]', err);
    return NextResponse.json({ error: 'No se pudo iniciar acceso directo.' }, { status: 500 });
  }
}
