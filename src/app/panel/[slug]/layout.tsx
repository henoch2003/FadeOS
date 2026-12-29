import type { Metadata } from 'next';
import { getAppOrigin, getTenantSeo } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const slug = String(params?.slug || '').toLowerCase();
  const origin = getAppOrigin();
  const tenant = await getTenantSeo(slug);

  if (!tenant) {
    return {
      title: 'Panel — FadeOS',
      description: 'Panel de gestión de negocio.',
    };
  }

  const encodedSlug = encodeURIComponent(tenant.slug);
  const ver = encodeURIComponent(tenant.version || '1');
  const ogImg = `${origin}/api/og-image/${encodedSlug}?role=admin&v=${ver}`;
  const icon192 = `${origin}/api/og-image/${encodedSlug}?kind=logo&size=192&role=admin&v=${ver}`;
  const appleIcon = `${origin}/api/og-image/${encodedSlug}?kind=logo&size=180&role=admin&v=${ver}`;
  const panelTitle = `${tenant.name} — Panel de Gestión`;
  const adminShortName =
    tenant.name.length <= 6 ? `${tenant.name} Admin` : `${tenant.name.slice(0, 8).trim()} Adm`;
  const panelDesc =
    tenant.seoDescription || `Accede al panel de administración de ${tenant.name}${tenant.city ? ` · ${tenant.city}` : ''}.`;

  return {
    metadataBase: new URL(origin),
    title: `${tenant.name} — Admin`,
    manifest: `/api/manifest?admin=1&slug=${encodedSlug}&v=${ver}`,
    appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: adminShortName },
    description: panelDesc,
    icons: {
      icon: [{ url: icon192, sizes: '192x192', type: 'image/png' }],
      apple: [{ url: appleIcon, sizes: '180x180', type: 'image/png' }],
    },
    openGraph: {
      title: panelTitle,
      description: panelDesc,
      siteName: tenant.name,
      url: `${origin}/panel/${encodedSlug}`,
      type: 'website',
      locale: 'es_PE',
      images: [
        {
          url: ogImg,
          width: 1200,
          height: 630,
          alt: tenant.name,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: panelTitle,
      description: panelDesc,
      images: [ogImg],
    },
  };
}

export default function TenantAdminPanelLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
