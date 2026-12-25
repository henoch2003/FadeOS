import type { Metadata } from 'next';
import './globals.css';
import { getAppOrigin, getPlatformSettings } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const platform = await getPlatformSettings();
  const origin = getAppOrigin();
  const ogImg = `${origin}/api/og-image/platform?v=${platform.version}`;
  const iconImg = platform.logoUrl ? `${origin}/api/og-image/platform?kind=logo&v=${platform.version}` : undefined;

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
      <body className="min-h-screen bg-[#0B0B0D] text-zinc-100 antialiased">{children}</body>
    </html>
  );
}
