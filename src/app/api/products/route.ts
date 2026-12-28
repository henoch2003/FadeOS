import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { getServerSession, isOwnerSession, canManageCajaSession } from '@/lib/auth';
import { dispatchN8nEvent } from '@/lib/n8n';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  try {
    const body = await req.json();
    const tenantId = session.tenantId;

    if (body.action === 'checkout' && Array.isArray(body.items)) {
      if (!canManageCajaSession(session)) return NextResponse.json({ error: 'Sin permiso para registrar ventas.' }, { status: 403 });
      let tenantSlug = 'royal-cut';
      const total = Number(body.total) || 0;
      const concept = String(body.concept || 'Compra Tienda Online');
      const invId = `inv-${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
      const invNumber = String(body.invoiceNumber || `FAC-${String(Date.now()).slice(-4)}`);
      if (hasDatabase()) {
        const sql = await ensureDbReady();
        const tRows = await sql`SELECT slug FROM tenants WHERE id = ${tenantId} LIMIT 1`;
        if (tRows[0]?.slug) tenantSlug = tRows[0].slug;
        for (const it of body.items) {
          await sql`UPDATE products SET stock = GREATEST(0, stock - ${Number(it.qty) || 1}) WHERE id = ${String(it.productId)} AND tenant_id = ${tenantId}`;
        }
        await sql`
          INSERT INTO invoices (id, tenant_id, number, client_name, invoice_date, amount, status, payment_method, concept)
          VALUES (${invId}, ${tenantId}, ${invNumber}, 'Venta Tienda Online', ${new Date().toISOString().slice(0, 10)}, ${total}, 'Pagada', 'Stripe', ${concept})
        `;
      }
      await dispatchN8nEvent('order.created', tenantSlug, { invoiceNumber: invNumber, total, concept, items: body.items });
      return NextResponse.json({ ok: true, invoiceId: invId, invoiceNumber: invNumber });
    }

    if (!isOwnerSession(session)) return NextResponse.json({ error: 'Solo el dueño puede gestionar productos.' }, { status: 403 });

    if (body.action === 'bulk_import' && Array.isArray(body.items)) {
      const rawItems = body.items.slice(0, 500);
      const created: Record<string, unknown>[] = [];
      const sql = hasDatabase() ? await ensureDbReady() : null;
      for (let i = 0; i < rawItems.length; i++) {
        const it = rawItems[i] || {};
        const name = String(it.name || '').trim();
        if (!name) continue;
        const id = `p-${Date.now()}-${i}-${crypto.randomBytes(3).toString('hex')}`;
        const category = String(it.category || 'General').trim() || 'General';
        const price = Math.max(0, Number(it.price) || 0);
        const stock = Math.max(0, Math.trunc(Number(it.stock) || 0));
        const description = String(it.description || '').trim();
        const active = it.active !== false;
        const tag = String(it.tag || '').trim();
        const imageUrl = String(it.imageUrl || '').trim();
        if (sql) {
          await sql`
            INSERT INTO products (id, tenant_id, name, category, price, stock, description, active, tag, image_url)
            VALUES (${id}, ${tenantId}, ${name}, ${category}, ${price}, ${stock}, ${description}, ${active}, ${tag}, ${imageUrl})
          `;
        }
        created.push({ id, name, category, price, stock, description, active, tag, imageUrl });
      }
      return NextResponse.json({ ok: true, count: created.length, items: created });
    }

    const id = String(body.id || `p-${Date.now()}`);
    const imageUrl = String(body.imageUrl || '').trim();
    if (hasDatabase()) {
      const sql = await ensureDbReady();
      await sql`
        INSERT INTO products (id, tenant_id, name, category, price, stock, description, active, tag, image_url)
        VALUES (${id}, ${tenantId}, ${String(body.name || 'Producto')}, ${String(body.category || 'Cabello')}, ${Number(body.price) || 0}, ${Math.max(0, Math.trunc(Number(body.stock) || 0))}, ${String(body.description || '')}, ${body.active !== false}, ${String(body.tag || '')}, ${imageUrl})
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          category = EXCLUDED.category,
          price = EXCLUDED.price,
          stock = EXCLUDED.stock,
          description = EXCLUDED.description,
          active = EXCLUDED.active,
          tag = EXCLUDED.tag,
          image_url = EXCLUDED.image_url
      `;
    }
    return NextResponse.json({ ok: true, id });
  } catch (err) {
    console.error('[api/products POST]', err);
    return NextResponse.json({ error: 'Error en tienda online.' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!isOwnerSession(session)) return NextResponse.json({ error: 'Solo el dueño puede eliminar productos.' }, { status: 403 });
  const url = new URL(req.url);
  const id = url.searchParams.get('id') || '';
  const tenantId = session.tenantId;
  if (hasDatabase() && id) {
    const sql = await ensureDbReady();
    await sql`DELETE FROM products WHERE id = ${id} AND tenant_id = ${tenantId}`;
  }
  return NextResponse.json({ ok: true });
}
