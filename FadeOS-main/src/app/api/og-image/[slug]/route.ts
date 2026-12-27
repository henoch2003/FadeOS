import React from 'react';
import { ImageResponse } from 'next/og';
import { getPlatformSettings, getTenantSeo } from '@/lib/seo';

export const dynamic = 'force-dynamic';

function serveDataUrl(dataUrl: string): Response | null {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return null;
  const mime = match[1];
  const buffer = Buffer.from(match[2], 'base64');
  return new Response(buffer, {
    status: 200,
    headers: {
      'Content-Type': mime,
      'Content-Length': String(buffer.length),
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  });
}

export async function GET(req: Request, { params }: { params: { slug: string } }) {
  const slug = String(params?.slug || 'platform').toLowerCase();
  const url = new URL(req.url);
  const kind = url.searchParams.get('kind') || 'og';

  let title = 'FadeOS';
  let subtitle = 'Sistema Profesional para Barberías';
  let badge = 'FADEOS · BARBERÍA PRO';
  let imageCandidate = '';

  if (slug === 'platform') {
    const platform = await getPlatformSettings();
    title = platform.siteName || 'FadeOS';
    subtitle = platform.seoDescription;
    badge = 'FADEOS · PLATAFORMA SAAS';
    imageCandidate = kind === 'logo' ? platform.logoUrl : platform.ogImageUrl || platform.logoUrl;
  } else {
    const tenant = await getTenantSeo(slug);
    if (tenant) {
      title = tenant.name;
      subtitle = tenant.seoDescription || tenant.tagline;
      badge = tenant.city ? `${tenant.city.toUpperCase()} · RESERVAS ONLINE` : 'BARBERÍA · RESERVAS ONLINE';
      imageCandidate =
        kind === 'logo'
          ? tenant.logoUrl || tenant.ogImageUrl
          : tenant.ogImageUrl || tenant.bannerUrl || tenant.logoUrl;
    }
  }

  const reqSize = Number(url.searchParams.get('size') || 0);
  const pwaPx = reqSize === 192 ? 192 : reqSize === 512 ? 512 : 0;

  // When manifest requests an exact square PWA icon (192x192 or 512x512), return an exact square PNG (fallback to raw image if webp/unsupported)
  if (kind === 'logo' && pwaPx > 0 && imageCandidate) {
    try {
      const iconBox = React.createElement(
        'div',
        {
          style: {
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#09090B',
          },
        },
        React.createElement('img', {
          src: imageCandidate,
          width: pwaPx,
          height: pwaPx,
          style: { width: '100%', height: '100%', objectFit: 'cover' },
        })
      );
      return new ImageResponse(iconBox, { width: pwaPx, height: pwaPx });
    } catch {
      // fall through to serve raw image bytes or redirect
    }
  }

  if (imageCandidate) {
    if (imageCandidate.startsWith('data:image/')) {
      const binaryRes = serveDataUrl(imageCandidate);
      if (binaryRes) return binaryRes;
    }
    if (/^https?:\/\//i.test(imageCandidate)) {
      return Response.redirect(imageCandidate, 302);
    }
  }

  const size = kind === 'logo'
    ? { width: pwaPx || 512, height: pwaPx || 512 }
    : { width: 1200, height: 630 };

  const card = React.createElement(
    'div',
    {
      style: {
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: kind === 'logo' ? '48px' : '64px 72px',
        background: 'linear-gradient(135deg, #070709 0%, #14120c 55%, #09090b 100%)',
        color: '#f7f5f0',
        fontFamily: 'sans-serif',
        border: '6px solid #d9aa4f',
      },
    },
    React.createElement(
      'div',
      {
        style: {
          display: 'flex',
          alignItems: 'center',
          gap: '14px',
          fontSize: kind === 'logo' ? 22 : 24,
          letterSpacing: '0.18em',
          color: '#f2c96b',
          fontWeight: 700,
        },
      },
      React.createElement('span', null, '✂'),
      React.createElement('span', null, badge)
    ),
    React.createElement(
      'div',
      {
        style: {
          display: 'flex',
          flexDirection: 'column',
          gap: '18px',
        },
      },
      React.createElement(
        'div',
        {
          style: {
            fontSize: kind === 'logo' ? 68 : 74,
            fontWeight: 900,
            lineHeight: 1.05,
            color: '#ffffff',
          },
        },
        title.slice(0, 46)
      ),
      kind !== 'logo'
        ? React.createElement(
            'div',
            {
              style: {
                fontSize: 30,
                lineHeight: 1.35,
                color: '#d4d4d8',
                maxWidth: '940px',
              },
            },
            subtitle.slice(0, 150)
          )
        : null
    ),
    React.createElement(
      'div',
      {
        style: {
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderTop: '1px solid rgba(217,170,79,0.35)',
          paddingTop: '24px',
          fontSize: 22,
          color: '#eab308',
          fontWeight: 600,
        },
      },
      React.createElement('span', null, 'Reservas · Catálogo · Tienda'),
      React.createElement('span', null, 'FadeOS')
    )
  );

  return new ImageResponse(card, size);
}
