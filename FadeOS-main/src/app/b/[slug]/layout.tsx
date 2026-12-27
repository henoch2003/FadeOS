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
      title: 'Barbería — FadeOS',
      description: 'Reserva tu turno online y explora nuestros cortes y productos.',
    };
  }

  const ogImg = `${origin}/api/og-image/${tenant.slug}?v=${tenant.version}`;
  const iconImg = tenant.logoUrl
    ? `${origin}/api/og-image/${tenant.slug}?kind=logo&v=${tenant.version}`
    : undefined;

  return {
    metadataBase: new URL(origin),
    title: tenant.seoTitle,
    manifest: `/api/manifest?slug=${encodeURIComponent(tenant.slug)}`,
    appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: tenant.name },
    description: tenant.seoDescription,
    icons: iconImg ? { icon: iconImg, apple: iconImg } : undefined,
    openGraph: {
      title: tenant.seoTitle,
      description: tenant.seoDescription,
      siteName: tenant.name,
      url: `${origin}/b/${tenant.slug}`,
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
      title: tenant.seoTitle,
      description: tenant.seoDescription,
      images: [ogImg],
    },
  };
}

export default function PublicBarbershopLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
