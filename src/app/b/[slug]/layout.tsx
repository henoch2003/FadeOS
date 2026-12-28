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
      title: 'Reservas Online — FadeOS',
      description: 'Reserva tu turno online y explora nuestros servicios y productos.',
    };
  }

  const encodedSlug = encodeURIComponent(tenant.slug);
  const ver = encodeURIComponent(tenant.version || '1');
  const ogImg = `${origin}/api/og-image/${encodedSlug}?v=${ver}`;
  const icon192 = `${origin}/api/og-image/${encodedSlug}?kind=logo&size=192&v=${ver}`;
  const appleIcon = `${origin}/api/og-image/${encodedSlug}?kind=logo&size=180&v=${ver}`;

  return {
    metadataBase: new URL(origin),
    title: tenant.seoTitle || tenant.name,
    manifest: `/api/manifest?slug=${encodedSlug}&v=${ver}`,
    appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: tenant.name },
    description: tenant.seoDescription,
    icons: {
      icon: [{ url: icon192, sizes: '192x192', type: 'image/png' }],
      apple: [{ url: appleIcon, sizes: '180x180', type: 'image/png' }],
    },
    openGraph: {
      title: tenant.seoTitle || tenant.name,
      description: tenant.seoDescription,
      siteName: tenant.name,
      url: `${origin}/b/${encodedSlug}`,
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
      title: tenant.seoTitle || tenant.name,
      description: tenant.seoDescription,
      images: [ogImg],
    },
  };
}

export default function PublicBarbershopLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
