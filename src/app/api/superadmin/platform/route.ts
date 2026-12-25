import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { verifySuperAdmin } from '@/lib/superadmin';
import { getPlatformSettings } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = verifySuperAdmin(req);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const settings = await getPlatformSettings();
  return NextResponse.json({ ok: true, platform: settings });
}

export async function PATCH(req: Request) {
  const auth = verifySuperAdmin(req);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!hasDatabase()) return NextResponse.json({ error: 'Base de datos no configurada.' }, { status: 503 });

  try {
    const body = await req.json();
    const siteName = String(body?.siteName || 'FadeOS').trim().slice(0, 80);
    const seoTitle = String(body?.seoTitle || `${siteName} — Sistema Profesional para Barberías`)
      .trim()
      .slice(0, 120);
    const seoDescription = String(
      body?.seoDescription ||
        'Gestiona tu barbería con reservas online animadas, catálogo de cortes con fotos, tienda online, equipo, facturación PDF y Agente IA.'
    )
      .trim()
      .slice(0, 260);
    const logoUrl = String(body?.logoUrl || '').trim();
    const ogImageUrl = String(body?.ogImageUrl || '').trim();
    const supportWhatsapp = String(body?.supportWhatsapp || '').replace(/[^0-9+]/g, '').slice(0, 24);

    const sql = await ensureDbReady();
    await sql`
      INSERT INTO platform_settings (id, site_name, seo_title, seo_description, logo_url, og_image_url, support_whatsapp, updated_at)
      VALUES ('main', ${siteName}, ${seoTitle}, ${seoDescription}, ${logoUrl}, ${ogImageUrl}, ${supportWhatsapp}, NOW())
      ON CONFLICT (id) DO UPDATE SET
        site_name = EXCLUDED.site_name,
        seo_title = EXCLUDED.seo_title,
        seo_description = EXCLUDED.seo_description,
        logo_url = EXCLUDED.logo_url,
        og_image_url = EXCLUDED.og_image_url,
        support_whatsapp = EXCLUDED.support_whatsapp,
        updated_at = NOW()
    `;

    const updated = await getPlatformSettings();
    return NextResponse.json({ ok: true, platform: updated });
  } catch (err) {
    console.error('[superadmin/platform PATCH]', err);
    return NextResponse.json({ error: 'No se pudo guardar la configuración del sistema.' }, { status: 500 });
  }
}
