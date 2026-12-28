import type { Metadata } from 'next';
import './globals.css';
import { getAppOrigin, getPlatformSettings, getTenantSeo } from '@/lib/seo';
import { getServerSession } from '@/lib/auth';
import { ensureDbReady, hasDatabase } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const origin = getAppOrigin();

  // If a barbershop client is logged in, brand the entire Admin PWA with THEIR company name & logo
  if (hasDatabase()) {
    try {
      const session = getServerSession();
      if (session?.tenantId) {
        const sql = await ensureDbReady();
        const rows = await sql`SELECT slug FROM tenants WHERE id = ${session.tenantId} LIMIT 1`;
        const slug = rows[0]?.slug ? String(rows[0].slug).toLowerCase() : '';
        if (slug) {
          const tenant = await getTenantSeo(slug);
          if (tenant) {
            const iconImg = `${origin}/api/og-image/${encodeURIComponent(tenant.slug)}?kind=logo&size=192&v=${tenant.version}`;
            const appleImg = `${origin}/api/og-image/${encodeURIComponent(tenant.slug)}?kind=logo&size=180&v=${tenant.version}`;
            const ogImg = `${origin}/api/og-image/${encodeURIComponent(tenant.slug)}?v=${tenant.version}`;
            return {
              metadataBase: new URL(origin),
              title: tenant.name,
              manifest: `/api/manifest?admin=1&slug=${encodeURIComponent(tenant.slug)}&v=${tenant.version}`,
              appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: tenant.name },
              description: tenant.seoDescription || `Panel de gestión de ${tenant.name}`,
              icons: {
                icon: [{ url: iconImg, sizes: '192x192', type: 'image/png' }],
                apple: [{ url: appleImg, sizes: '180x180', type: 'image/png' }],
              },
              openGraph: {
                title: tenant.name,
                description: tenant.seoDescription,
                siteName: tenant.name,
                type: 'website',
                locale: 'es_PE',
                images: [{ url: ogImg, width: 1200, height: 630, alt: tenant.name }],
              },
            };
          }
        }
      }
    } catch {
      // fall through to platform metadata
    }
  }

  const platform = await getPlatformSettings();
  const ogImg = `${origin}/api/og-image/platform?v=${platform.version}`;
  const iconImg = platform.logoUrl ? `${origin}/api/og-image/platform?kind=logo&size=192&v=${platform.version}` : undefined;

  return {
    metadataBase: new URL(origin),
    title: platform.seoTitle,
    manifest: '/api/manifest',
    appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: platform.siteName },
    description: platform.seoDescription,
    icons: iconImg ? { icon: iconImg, apple: iconImg } : undefined,
    openGraph: {
      title: platform.seoTitle,
      description: platform.seoDescription,
      siteName: platform.siteName,
      type: 'website',
      locale: 'es_PE',
      images: [
        {
          url: ogImg,
          width: 1200,
          height: 630,
          alt: platform.seoTitle,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: platform.seoTitle,
      description: platform.seoDescription,
      images: [ogImg],
    },
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className="dark">
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              window.__fadeosDeferredPrompt = null;
              window.addEventListener('beforeinstallprompt', function(e) {
                e.preventDefault();
                window.__fadeosDeferredPrompt = e;
                window.dispatchEvent(new CustomEvent('fadeos-pwa-ready'));
              });
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js').catch(function(){});
                });
              }
            `,
          }}
        />
      </head>
      <body className="min-h-screen bg-[#0B0B0D] text-zinc-100 antialiased">{children}</body>
    </html>
  );
}
