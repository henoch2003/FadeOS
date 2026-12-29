import { NextResponse } from 'next/server';
import { getPlatformSettings, getTenantSeo } from '@/lib/seo';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { getServerSession } from '@/lib/auth';
import { normalizeTheme, PANEL_PALETTES } from '@/lib/theme';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const url = new URL(req.url);
  let slug = url.searchParams.get('slug')?.trim().toLowerCase() || '';
  const isAdminParam = url.searchParams.get('admin') === '1';
  let isAdminApp = isAdminParam;

  // If no slug was explicitly passed (root / admin panel), auto-detect the logged-in tenant from session
  if (!slug && hasDatabase()) {
    try {
      const session = getServerSession();
      if (session?.tenantId) {
        const sql = await ensureDbReady();
        const rows = await sql`SELECT slug FROM tenants WHERE id = ${session.tenantId} LIMIT 1`;
        if (rows.length && rows[0].slug) {
          slug = String(rows[0].slug).toLowerCase();
          isAdminApp = true;
        }
      }
    } catch {
      // ignore fallback to platform manifest
    }
  }

  if (slug) {
    const tenant = await getTenantSeo(slug);
    let bgColor = '#070709';
    if (hasDatabase()) {
      try {
        const sql = await ensureDbReady();
        const rows = await sql`SELECT theme_json FROM tenants WHERE slug = ${slug} LIMIT 1`;
        if (rows.length) {
          const theme = normalizeTheme(rows[0].theme_json);
          const pal = PANEL_PALETTES[theme.panelPalette] || PANEL_PALETTES['oro-grafito'];
          bgColor = isAdminApp ? pal.bg : theme.bgColor || pal.bg;
        }
      } catch {
        // ignore fallback
      }
    }

    const name = tenant?.name || 'FadeOS';
    const ver = encodeURIComponent(tenant?.version || '1');
    const encodedSlug = encodeURIComponent(slug);
    const roleQ = isAdminApp ? '&role=admin' : '';
    const icon192 = `/api/og-image/${encodedSlug}?kind=logo&size=192${roleQ}&v=${ver}`;
    const icon512 = `/api/og-image/${encodedSlug}?kind=logo&size=512${roleQ}&v=${ver}`;

    const adminShortName =
      name.length <= 6 ? `${name} Admin` : `${name.slice(0, 8).trim()} Adm`;
    const manifest = {
      id: isAdminApp ? `/panel/${encodedSlug}` : `/b/${encodedSlug}`,
      name: isAdminApp ? `${name} — Admin` : name,
      short_name: isAdminApp ? adminShortName : name.slice(0, 12),
      description: isAdminApp
        ? `Sistema de gestión de ${name}`
        : tenant?.seoDescription || `Reserva tu turno online, explora los servicios y tienda de ${name}.`,
      start_url: isAdminApp ? `/panel/${encodedSlug}?source=pwa` : `/b/${encodedSlug}?source=pwa`,
      scope: isAdminApp ? `/panel/${encodedSlug}` : `/b/${encodedSlug}`,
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
        'Cache-Control': 'no-store, max-age=0',
      },
    });
  }

  const platform = await getPlatformSettings();
  const siteName = platform.siteName || 'FadeOS';
  const ver = encodeURIComponent(platform.version || '1');
  const icon192 = `/api/og-image/platform?kind=logo&size=192&v=${ver}`;
  const icon512 = `/api/og-image/platform?kind=logo&size=512&v=${ver}`;

  const manifest = {
    id: '/',
    name: siteName,
    short_name: siteName.slice(0, 12),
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
      'Cache-Control': 'no-store, max-age=0',
    },
  });
}
