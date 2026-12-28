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
  const icon192 = `${origin}/api/og-image/${encodedSlug}?kind=logo&size=192&v=${ver}`;
  const appleIcon = `${origin}/api/og-image/${encodedSlug}?kind=logo&size=180&v=${ver}`;

  return {
    metadataBase: new URL(origin),
    title: tenant.name,
    manifest: `/api/manifest?admin=1&slug=${encodedSlug}&v=${ver}`,
    appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: tenant.name },
    description: `Panel de gestión de ${tenant.name}`,
    icons: {
      icon: [{ url: icon192, sizes: '192x192', type: 'image/png' }],
      apple: [{ url: appleIcon, sizes: '180x180', type: 'image/png' }],
    },
  };
}

export default function TenantAdminPanelLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
