import { NextResponse } from 'next/server';
import { getPlatformSettings, getTenantSeo } from '@/lib/seo';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { normalizeTheme } from '@/lib/theme';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const slug = url.searchParams.get('slug')?.trim().toLowerCase() || '';

  if (slug) {
    const tenant = await getTenantSeo(slug);
    let bgColor = '#070709';
    if (hasDatabase()) {
      try {
        const sql = await ensureDbReady();
        const rows = await sql`SELECT theme_json FROM tenants WHERE slug = ${slug} LIMIT 1`;
        if (rows.length) {
          bgColor = normalizeTheme(rows[0].theme_json).bgColor;
        }
      } catch {
        // ignore fallback
      }
    }

    const name = tenant?.name || 'Barbería FadeOS';
    const icon192 = `/api/og-image/${encodeURIComponent(slug)}?kind=logo&size=192&v=${tenant?.version || '1'}`;
    const icon512 = `/api/og-image/${encodeURIComponent(slug)}?kind=logo&size=512&v=${tenant?.version || '1'}`;

    const manifest = {
      id: `/b/${encodeURIComponent(slug)}`,
      name,
      short_name: name.slice(0, 14),
      description: tenant?.seoDescription || 'Reserva tu turno online, explora cortes y tienda.',
      start_url: `/b/${encodeURIComponent(slug)}?source=pwa`,
      scope: '/',
      display: 'standalone',
      orientation: 'portrait',
      background_color: bgColor,
      theme_color: bgColor,
      icons: [
        { src: icon192, sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: icon512, sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: icon512, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    };

    return new NextResponse(JSON.stringify(manifest), {
      status: 200,
      headers: {
        'Content-Type': 'application/manifest+json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  }

  const platform = await getPlatformSettings();
  const siteName = platform.siteName || 'FadeOS';
  const icon192 = `/api/og-image/platform?kind=logo&size=192&v=${platform.version || '1'}`;
  const icon512 = `/api/og-image/platform?kind=logo&size=512&v=${platform.version || '1'}`;

  const manifest = {
    id: '/',
    name: `${siteName} — Gestión de Barberías`,
    short_name: siteName.slice(0, 14),
    description: platform.seoDescription,
    start_url: '/?source=pwa',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#0B0B0D',
    theme_color: '#0B0B0D',
    icons: [
      { src: icon192, sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: icon512, sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: icon512, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };

  return new NextResponse(JSON.stringify(manifest), {
    status: 200,
    headers: {
      'Content-Type': 'application/manifest+json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}
