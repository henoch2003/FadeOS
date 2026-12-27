import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { normalizeModules } from '@/lib/modules';
import { normalizeTheme } from '@/lib/theme';

export const dynamic = 'force-dynamic';

async function getOrCreateReviewConfig(sql: ReturnType<typeof import('@/lib/db').getSql>, tenantId: string) {
  await sql`
    INSERT INTO review_configs (tenant_id)
    VALUES (${tenantId})
    ON CONFLICT (tenant_id) DO NOTHING
  `;
  const rows = await sql`SELECT * FROM review_configs WHERE tenant_id = ${tenantId} LIMIT 1`;
  const c = rows[0];
  return {
    googleReviewUrl: String(c?.google_review_url || ''),
    minStarsForGoogle: Number(c?.min_stars_for_google || 4),
    autoRedirect: Boolean(c?.auto_redirect ?? true),
    directMode: c?.direct_mode !== false,
    headline: String(c?.headline || '¿Cómo estuvo tu corte hoy?'),
    subheadline: String(c?.subheadline || 'Tu opinión en 10 segundos nos ayuda muchísimo a mejorar.'),
    quickTags: String(c?.quick_tags || 'Excelente fade,Muy buena atención,Local súper limpio,Puntuales y pro'),
  };
}

export async function GET(_req: Request, { params }: { params: { slug: string } }) {
  if (!hasDatabase()) {
    return NextResponse.json({ error: 'Base de datos no configurada.' }, { status: 503 });
  }
  const slug = String(params?.slug || '').toLowerCase();
  const sql = await ensureDbReady();

  const tRows = await sql`
    SELECT id, slug, name, city, logo_url, modules_json, theme_json
    FROM tenants
    WHERE slug = ${slug} AND is_active = TRUE
    LIMIT 1
  `;
  if (!tRows.length) return NextResponse.json({ error: 'Barbería no encontrada.' }, { status: 404 });
  const tenant = tRows[0];
  const modules = normalizeModules(tenant.modules_json);
  if (!modules.resenas) {
    return NextResponse.json({ error: 'El módulo de reseñas no está activo para este local.' }, { status: 403 });
  }

  const cfg = await getOrCreateReviewConfig(sql, tenant.id);

  return NextResponse.json({
    ok: true,
    tenant: {
      slug: tenant.slug,
      name: tenant.name,
      city: tenant.city,
      logoUrl: tenant.logo_url || '',
      panelPalette: normalizeTheme(tenant.theme_json).panelPalette,
    },
    config: cfg,
  });
}

export async function POST(req: Request, { params }: { params: { slug: string } }) {
  if (!hasDatabase()) {
    return NextResponse.json({ error: 'Base de datos no configurada.' }, { status: 503 });
  }
  const slug = String(params?.slug || '').toLowerCase();
  const body = await req.json();
  const sql = await ensureDbReady();

  const tRows = await sql`
    SELECT id, modules_json
    FROM tenants
    WHERE slug = ${slug} AND is_active = TRUE
    LIMIT 1
  `;
  if (!tRows.length) return NextResponse.json({ error: 'Barbería no encontrada.' }, { status: 404 });
  const tenant = tRows[0];
  const modules = normalizeModules(tenant.modules_json);
  if (!modules.resenas) {
    return NextResponse.json({ error: 'Módulo de reseñas desactivado.' }, { status: 403 });
  }

  // Track click to Google Maps review link
  if (body.action === 'google_click') {
    const submissionId = String(body.submissionId || '').trim();
    if (submissionId) {
      await sql`
        UPDATE review_submissions
        SET redirected_google = TRUE
        WHERE id = ${submissionId} AND tenant_id = ${tenant.id}
      `;
    }
    return NextResponse.json({ ok: true });
  }

  const rating = Math.max(1, Math.min(5, Math.trunc(Number(body.rating) || 5)));
  const clientName = String(body.clientName || '').trim().slice(0, 80);
  const clientPhone = String(body.clientPhone || '').replace(/\D/g, '').slice(-15);
  const comment = String(body.comment || '').trim().slice(0, 600);
  const tags = String(body.tags || '').trim().slice(0, 200);
  const redirectedGoogle = Boolean(body.redirectedGoogle);

  const id = `rev-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
  await sql`
    INSERT INTO review_submissions (
      id, tenant_id, rating, client_name, client_phone, comment, tags, redirected_google, resolved
    )
    VALUES (
      ${id}, ${tenant.id}, ${rating}, ${clientName}, ${clientPhone}, ${comment}, ${tags}, ${redirectedGoogle}, ${rating >= 4}
    )
  `;

  return NextResponse.json({ ok: true, id }, { status: 201 });
}
