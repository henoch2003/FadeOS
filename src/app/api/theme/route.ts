import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { getServerSession } from '@/lib/auth';
import { normalizeTheme } from '@/lib/theme';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!hasDatabase()) return NextResponse.json({ error: 'Base de datos no configurada.' }, { status: 503 });

  const sql = await ensureDbReady();
  const rows = await sql`
    SELECT id, slug, name, tagline, logo_url, banner_url, whatsapp_phone, theme_json
    FROM tenants
    WHERE id = ${session.tenantId}
    LIMIT 1
  `;
  if (!rows.length) return NextResponse.json({ error: 'Barbería no encontrada.' }, { status: 404 });
  const t = rows[0];
  return NextResponse.json({
    ok: true,
    theme: normalizeTheme(t.theme_json),
    profile: {
      name: t.name,
      slug: t.slug,
      tagline: t.tagline || 'Estilo, precisión y ritual de barbería',
      logoUrl: t.logo_url || '',
      bannerUrl: t.banner_url || '',
      whatsappPhone: t.whatsapp_phone || '',
    },
  });
}

export async function PATCH(req: Request) {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!hasDatabase()) return NextResponse.json({ error: 'Base de datos no configurada.' }, { status: 503 });

  try {
    const body = await req.json();
    const theme = normalizeTheme(body?.theme);
    const sql = await ensureDbReady();

    if (body?.profile && typeof body.profile === 'object') {
      const tagline = String(body.profile.tagline || '').trim().slice(0, 140) || 'Estilo, precisión y ritual de barbería';
      const logoUrl = String(body.profile.logoUrl ?? '').trim();
      const bannerUrl = String(body.profile.bannerUrl ?? '').trim();
      const whatsappPhone = String(body.profile.whatsappPhone ?? '').trim().slice(0, 30);
      await sql`
        UPDATE tenants
        SET
          theme_json = ${JSON.stringify(theme)}::jsonb,
          tagline = ${tagline},
          logo_url = ${logoUrl},
          banner_url = ${bannerUrl},
          whatsapp_phone = ${whatsappPhone},
          updated_at = NOW()
        WHERE id = ${session.tenantId}
      `;
    } else {
      await sql`
        UPDATE tenants
        SET theme_json = ${JSON.stringify(theme)}::jsonb, updated_at = NOW()
        WHERE id = ${session.tenantId}
      `;
    }

    return NextResponse.json({ ok: true, theme });
  } catch (err) {
    console.error('[api/theme PATCH]', err);
    return NextResponse.json({ error: 'No se pudo guardar el diseño.' }, { status: 500 });
  }
}
