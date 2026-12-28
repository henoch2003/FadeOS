import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { getServerSession, isOwnerSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!isOwnerSession(session)) return NextResponse.json({ error: 'Acceso restringido al dueño.' }, { status: 403 });
  try {
    const body = await req.json();
    const tenantId = session.tenantId;

    if (body.action === 'bulk_import' && Array.isArray(body.items)) {
      const rawItems = body.items.slice(0, 500);
      const created: Record<string, unknown>[] = [];
      const sql = hasDatabase() ? await ensureDbReady() : null;
      for (let i = 0; i < rawItems.length; i++) {
        const it = rawItems[i] || {};
        const name = String(it.name || '').trim();
        if (!name) continue;
        const id = `srv-${Date.now()}-${i}-${crypto.randomBytes(3).toString('hex')}`;
        const category = String(it.category || 'Servicios').trim() || 'Servicios';
        const price = Math.max(0, Number(it.price) || 0);
        const durationMin = Math.max(5, Math.trunc(Number(it.durationMin) || 30));
        const description = String(it.description || '').trim();
        const active = it.active !== false;
        const popular = Boolean(it.popular);
        const accent = 'from-amber-500/20 to-yellow-600/5';
        const imageUrl = String(it.imageUrl || '').trim();
        if (sql) {
          await sql`
            INSERT INTO services (id, tenant_id, name, category, price, duration_min, description, active, popular, accent, image_url)
            VALUES (${id}, ${tenantId}, ${name}, ${category}, ${price}, ${durationMin}, ${description}, ${active}, ${popular}, ${accent}, ${imageUrl})
          `;
        }
        created.push({ id, name, category, price, durationMin, description, active, popular, accent, imageUrl });
      }
      return NextResponse.json({ ok: true, count: created.length, items: created });
    }

    const id = String(body.id || `srv-${Date.now()}`);
    const imageUrl = String(body.imageUrl || '').trim();
    if (hasDatabase()) {
      const sql = await ensureDbReady();
      await sql`
        INSERT INTO services (id, tenant_id, name, category, price, duration_min, description, active, popular, accent, image_url)
        VALUES (${id}, ${tenantId}, ${String(body.name || 'Corte')}, ${String(body.category || 'Cortes')}, ${Number(body.price) || 0}, ${Number(body.durationMin) || 30}, ${String(body.description || '')}, ${body.active !== false}, ${Boolean(body.popular)}, ${String(body.accent || 'from-amber-500/20 to-yellow-600/5')}, ${imageUrl})
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          category = EXCLUDED.category,
          price = EXCLUDED.price,
          duration_min = EXCLUDED.duration_min,
          description = EXCLUDED.description,
          active = EXCLUDED.active,
          popular = EXCLUDED.popular,
          image_url = EXCLUDED.image_url
      `;
    }
    return NextResponse.json({ ok: true, id });
  } catch (err) {
    console.error('[api/services POST]', err);
    return NextResponse.json({ error: 'Error guardando servicio.' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!isOwnerSession(session)) return NextResponse.json({ error: 'Acceso restringido al dueño.' }, { status: 403 });
  try {
    const url = new URL(req.url);
    const id = url.searchParams.get('id') || '';
    const tenantId = session.tenantId;
    if (hasDatabase() && id) {
      const sql = await ensureDbReady();
      await sql`DELETE FROM services WHERE id = ${id} AND tenant_id = ${tenantId}`;
    }
    return NextResponse.json({ ok: true, deleted: id });
  } catch (err) {
    console.error('[api/services DELETE]', err);
    return NextResponse.json({ error: 'Error eliminando servicio.' }, { status: 500 });
  }
}
