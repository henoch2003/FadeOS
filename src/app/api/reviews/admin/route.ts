import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { getServerSession, isOwnerSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!isOwnerSession(session)) return NextResponse.json({ error: 'Acceso restringido al dueño.' }, { status: 403 });
  if (!hasDatabase()) return NextResponse.json({ error: 'Base de datos no configurada.' }, { status: 503 });

  const sql = await ensureDbReady();
  const tenantId = session.tenantId;

  await sql`INSERT INTO review_configs (tenant_id) VALUES (${tenantId}) ON CONFLICT (tenant_id) DO NOTHING`;

  const [cfgRows, submissions] = await Promise.all([
    sql`SELECT * FROM review_configs WHERE tenant_id = ${tenantId} LIMIT 1`,
    sql`
      SELECT id, rating, client_name, client_phone, comment, tags, redirected_google, resolved, created_at
      FROM review_submissions
      WHERE tenant_id = ${tenantId}
      ORDER BY created_at DESC
      LIMIT 200
    `,
  ]);

  const c = cfgRows[0];
  const total = submissions.length;
  const avgRating =
    total > 0
      ? Math.round((submissions.reduce((acc, r) => acc + Number(r.rating), 0) / total) * 10) / 10
      : 0;
  const highCount = submissions.filter((r) => Number(r.rating) >= 4).length;
  const googleClicks = submissions.filter((r) => Boolean(r.redirected_google)).length;
  const pendingPrivate = submissions.filter((r) => Number(r.rating) < 4 && !r.resolved).length;

  return NextResponse.json({
    ok: true,
    config: {
      googleReviewUrl: String(c?.google_review_url || ''),
      minStarsForGoogle: Number(c?.min_stars_for_google || 4),
      autoRedirect: Boolean(c?.auto_redirect ?? true),
      directMode: c?.direct_mode !== false,
      headline: String(c?.headline || '¿Cómo estuvo tu corte hoy?'),
      subheadline: String(c?.subheadline || 'Tu opinión en 10 segundos nos ayuda muchísimo a mejorar.'),
      quickTags: String(c?.quick_tags || 'Excelente fade,Muy buena atención,Local súper limpio,Puntuales y pro'),
    },
    kpis: {
      total,
      avgRating,
      highCount,
      googleClicks,
      pendingPrivate,
    },
    submissions: submissions.map((r) => ({
      id: r.id,
      rating: Number(r.rating),
      clientName: r.client_name || 'Cliente anónimo',
      clientPhone: r.client_phone || '',
      comment: r.comment || '',
      tags: r.tags || '',
      redirectedGoogle: Boolean(r.redirected_google),
      resolved: Boolean(r.resolved),
      createdAt: r.created_at,
    })),
  });
}

export async function PATCH(req: Request) {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!isOwnerSession(session)) return NextResponse.json({ error: 'Acceso restringido al dueño.' }, { status: 403 });
  if (!hasDatabase()) return NextResponse.json({ error: 'Base de datos no configurada.' }, { status: 503 });

  const body = await req.json();
  const sql = await ensureDbReady();

  // Resolve/unresolve a private feedback item
  if (body?.action === 'toggle_resolved' && body?.id) {
    await sql`
      UPDATE review_submissions
      SET resolved = ${Boolean(body.resolved)}
      WHERE id = ${String(body.id)} AND tenant_id = ${session.tenantId}
    `;
    return NextResponse.json({ ok: true });
  }

  // Save review module configuration
  const googleReviewUrl = String(body?.googleReviewUrl || '').trim().slice(0, 500);
  const minStarsForGoogle = Math.max(3, Math.min(5, Math.trunc(Number(body?.minStarsForGoogle) || 4)));
  const autoRedirect = Boolean(body?.autoRedirect);
  const directMode = body?.directMode !== false;
  const headline = String(body?.headline || '¿Cómo estuvo tu corte hoy?').trim().slice(0, 120);
  const subheadline = String(body?.subheadline || '').trim().slice(0, 200);
  const quickTags = String(body?.quickTags || '').trim().slice(0, 300);

  await sql`
    INSERT INTO review_configs (
      tenant_id, google_review_url, min_stars_for_google, auto_redirect, direct_mode, headline, subheadline, quick_tags, updated_at
    )
    VALUES (
      ${session.tenantId}, ${googleReviewUrl}, ${minStarsForGoogle}, ${autoRedirect}, ${directMode}, ${headline}, ${subheadline}, ${quickTags}, NOW()
    )
    ON CONFLICT (tenant_id) DO UPDATE SET
      google_review_url = EXCLUDED.google_review_url,
      min_stars_for_google = EXCLUDED.min_stars_for_google,
      auto_redirect = EXCLUDED.auto_redirect,
      direct_mode = EXCLUDED.direct_mode,
      headline = EXCLUDED.headline,
      subheadline = EXCLUDED.subheadline,
      quick_tags = EXCLUDED.quick_tags,
      updated_at = NOW()
  `;

  return NextResponse.json({ ok: true });
}
