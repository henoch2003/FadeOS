import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { getServerSession, isOwnerSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!isOwnerSession(session)) return NextResponse.json({ error: 'Acceso restringido al dueño.' }, { status: 403 });
  const body = await req.json();
  const tenantId = session.tenantId;
  const id = String(body.id || `soc-${Date.now()}`);
  if (hasDatabase()) {
    const sql = await ensureDbReady();
    await sql`
      INSERT INTO social_links (id, tenant_id, platform, label, handle, url, active, clicks)
      VALUES (${id}, ${tenantId}, ${String(body.platform || 'Web')}, ${String(body.label || 'Enlace')}, ${String(body.handle || '')}, ${String(body.url || '')}, ${body.active !== false}, ${Number(body.clicks) || 0})
      ON CONFLICT (id) DO UPDATE SET
        label = EXCLUDED.label,
        handle = EXCLUDED.handle,
        url = EXCLUDED.url,
        active = EXCLUDED.active
    `;
  }
  return NextResponse.json({ ok: true, id });
}

export async function DELETE(req: Request) {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!isOwnerSession(session)) return NextResponse.json({ error: 'Acceso restringido al dueño.' }, { status: 403 });
  const url = new URL(req.url);
  const id = url.searchParams.get('id') || '';
  const tenantId = session.tenantId;
  if (hasDatabase() && id) {
    const sql = await ensureDbReady();
    await sql`DELETE FROM social_links WHERE id = ${id} AND tenant_id = ${tenantId}`;
  }
  return NextResponse.json({ ok: true });
}
