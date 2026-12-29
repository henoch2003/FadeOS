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

function getInitials(name: string): string {
  const words = String(name || 'F')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return String(name || 'F').trim().slice(0, 2).toUpperCase();
}

async function fetchImageAsDataUri(imageUrl: string): Promise<{ dataUri: string; mime: string; buffer: Buffer } | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(imageUrl, {
      signal: controller.signal,
      headers: { 'User-Agent': 'FadeOS-PWA-Icon/1.0' },
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const rawMime = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    const ab = await res.arrayBuffer();
    if (!ab.byteLength || ab.byteLength > 8 * 1024 * 1024) return null;
    const buffer = Buffer.from(ab);
    const mime = rawMime.startsWith('image/') ? rawMime : 'image/png';
    const dataUri = `data:${mime};base64,${buffer.toString('base64')}`;
    return { dataUri, mime, buffer };
  } catch {
    return null;
  }
}

async function renderPngBuffer(element: React.ReactElement, width: number, height: number): Promise<Buffer | null> {
  try {
    const imgRes = new ImageResponse(element, { width, height });
    const ab = await imgRes.arrayBuffer();
    if (!ab.byteLength) return null;
    return Buffer.from(ab);
  } catch {
    return null;
  }
}

export async function GET(req: Request, { params }: { params: { slug: string } }) {
  const slug = String(params?.slug || 'platform').toLowerCase();
  const url = new URL(req.url);
  const kind = url.searchParams.get('kind') || 'og';
  const isAdmin = url.searchParams.get('role') === 'admin';

  let title = 'FadeOS';
  let subtitle = 'Reservas online, catálogo de servicios y tienda';
  let badge = 'RESERVAS ONLINE';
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
      badge = tenant.city ? `${tenant.city.toUpperCase()} · RESERVAS ONLINE` : 'RESERVAS ONLINE';
      imageCandidate =
        kind === 'logo'
          ? tenant.logoUrl || tenant.ogImageUrl
          : tenant.ogImageUrl || tenant.bannerUrl || tenant.logoUrl;
    }
  }

  const reqSize = Number(url.searchParams.get('size') || 0);
  const pwaPx = reqSize === 180 ? 180 : reqSize === 192 ? 192 : reqSize === 512 ? 512 : 0;

  // Bulletproof square PNG icon for PWA manifest & Apple touch icon (never 500, never 302)
  if (kind === 'logo') {
    const targetPx = pwaPx || 512;

    if (imageCandidate) {
      let dataUriForSatori = '';
      let rawFallbackBuffer: Buffer | null = null;
      let rawFallbackMime = 'image/png';

      if (imageCandidate.startsWith('data:image/')) {
        const m = imageCandidate.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
        if (m) {
          rawFallbackMime = m[1].toLowerCase();
          rawFallbackBuffer = Buffer.from(m[2], 'base64');
          if (rawFallbackMime === 'image/png' || rawFallbackMime === 'image/jpeg' || rawFallbackMime === 'image/jpg' || rawFallbackMime === 'image/gif') {
            dataUriForSatori = imageCandidate;
          }
        }
      } else if (/^https?:\/\//i.test(imageCandidate)) {
        const fetched = await fetchImageAsDataUri(imageCandidate);
        if (fetched) {
          rawFallbackBuffer = fetched.buffer;
          rawFallbackMime = fetched.mime;
          if (fetched.mime === 'image/png' || fetched.mime === 'image/jpeg' || fetched.mime === 'image/jpg' || fetched.mime === 'image/gif') {
            dataUriForSatori = fetched.dataUri;
          }
        }
      }

      if (dataUriForSatori) {
        const iconBox = React.createElement(
          'div',
          {
            style: {
              width: '100%',
              height: '100%',
              display: 'flex',
              position: 'relative',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#09090B',
              border: isAdmin ? `${Math.max(6, Math.round(targetPx * 0.035))}px solid #EAB308` : 'none',
            },
          },
          React.createElement('img', {
            src: dataUriForSatori,
            width: targetPx,
            height: targetPx,
            style: { width: '100%', height: '100%', objectFit: 'cover' },
          }),
          isAdmin
            ? React.createElement(
                'div',
                {
                  style: {
                    position: 'absolute',
                    bottom: 0,
                    left: 0,
                    right: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: '#EAB308',
                    color: '#09090B',
                    paddingTop: Math.max(4, Math.round(targetPx * 0.025)),
                    paddingBottom: Math.max(4, Math.round(targetPx * 0.035)),
                    fontSize: Math.max(18, Math.round(targetPx * 0.14)),
                    fontWeight: 900,
                    letterSpacing: '0.12em',
                    fontFamily: 'sans-serif',
                  },
                },
                'ADMIN'
              )
            : null
        );
        const pngBuf = await renderPngBuffer(iconBox, targetPx, targetPx);
        if (pngBuf) {
          return new Response(new Uint8Array(pngBuf), {
            status: 200,
            headers: {
              'Content-Type': 'image/png',
              'Content-Length': String(pngBuf.length),
              'Cache-Control': 'public, max-age=3600, s-maxage=3600',
            },
          });
        }
      }

      if (rawFallbackBuffer) {
        return new Response(new Uint8Array(rawFallbackBuffer), {
          status: 200,
          headers: {
            'Content-Type': rawFallbackMime,
            'Content-Length': String(rawFallbackBuffer.length),
            'Cache-Control': 'public, max-age=3600, s-maxage=3600',
          },
        });
      }
    }

    // Clean monogram app icon fallback when business has not uploaded a logo yet
    const initials = getInitials(title);
    const monogram = React.createElement(
      'div',
      {
        style: {
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #09090b 0%, #1c170d 55%, #09090b 100%)',
          border: `${Math.max(4, Math.round(targetPx * 0.025))}px solid #d9aa4f`,
          color: '#f3d48b',
          fontFamily: 'sans-serif',
        },
      },
      React.createElement(
        'div',
        {
          style: {
            fontSize: Math.round(targetPx * 0.42),
            fontWeight: 900,
            letterSpacing: '-0.03em',
            lineHeight: 1,
          },
        },
        initials
      ),
      React.createElement(
        'div',
        {
          style: {
            marginTop: Math.round(targetPx * 0.05),
            fontSize: Math.max(12, Math.round(targetPx * 0.085)),
            fontWeight: 700,
            color: '#ffffff',
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            maxWidth: '86%',
            textAlign: 'center',
          },
        },
        title.slice(0, 14)
      )
    );

    const pngBuf = await renderPngBuffer(monogram, targetPx, targetPx);
    if (pngBuf) {
      return new Response(new Uint8Array(pngBuf), {
        status: 200,
        headers: {
          'Content-Type': 'image/png',
          'Content-Length': String(pngBuf.length),
          'Cache-Control': 'public, max-age=3600, s-maxage=3600',
        },
      });
    }
    return new ImageResponse(monogram, { width: targetPx, height: targetPx });
  }

  // Distinct OpenGraph card (1200x630) for Admin Panel links (/panel/[slug])
  if (isAdmin) {
    let adminLogoUri = '';
    if (imageCandidate) {
      if (imageCandidate.startsWith('data:image/')) {
        const m = imageCandidate.match(/^data:(image\/(?:png|jpeg|jpg|gif));base64,/i);
        if (m) adminLogoUri = imageCandidate;
      } else if (/^https?:\/\//i.test(imageCandidate)) {
        const fetched = await fetchImageAsDataUri(imageCandidate);
        if (fetched && /^image\/(?:png|jpeg|jpg|gif)$/i.test(fetched.mime)) {
          adminLogoUri = fetched.dataUri;
        }
      }
    }

    const adminCard = React.createElement(
      'div',
      {
        style: {
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '58px 68px',
          background: 'linear-gradient(135deg, #09090b 0%, #1c1608 52%, #09090b 100%)',
          color: '#ffffff',
          fontFamily: 'sans-serif',
          border: '10px solid #eab308',
        },
      },
      React.createElement(
        'div',
        {
          style: {
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            height: '100%',
            maxWidth: adminLogoUri ? '700px' : '1020px',
          },
        },
        React.createElement(
          'div',
          {
            style: {
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
            },
          },
          React.createElement(
            'div',
            {
              style: {
                display: 'flex',
                backgroundColor: '#eab308',
                color: '#09090b',
                padding: '8px 18px',
                borderRadius: '999px',
                fontSize: 22,
                fontWeight: 900,
                letterSpacing: '0.12em',
              },
            },
            'PANEL ADMIN'
          )
        ),
        React.createElement(
          'div',
          {
            style: {
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            },
          },
          React.createElement(
            'div',
            {
              style: {
                fontSize: 70,
                fontWeight: 900,
                lineHeight: 1.05,
                color: '#ffffff',
              },
            },
            title.slice(0, 32)
          ),
          React.createElement(
            'div',
            {
              style: {
                fontSize: 28,
                lineHeight: 1.35,
                color: '#e4e4e7',
              },
            },
            'Acceso privado de administración y gestión del negocio.'
          )
        ),
        React.createElement(
          'div',
          {
            style: {
              display: 'flex',
              alignItems: 'center',
              gap: '18px',
              borderTop: '1px solid rgba(234,179,8,0.45)',
              paddingTop: '20px',
              fontSize: 22,
              color: '#facc15',
              fontWeight: 700,
            },
          },
          React.createElement('span', null, 'Reservas · Caja · Equipo · Clientes')
        )
      ),
      adminLogoUri
        ? React.createElement(
            'div',
            {
              style: {
                display: 'flex',
                width: '300px',
                height: '300px',
                borderRadius: '36px',
                overflow: 'hidden',
                border: '6px solid #eab308',
                backgroundColor: '#09090b',
                alignItems: 'center',
                justifyContent: 'center',
              },
            },
            React.createElement('img', {
              src: adminLogoUri,
              width: 300,
              height: 300,
              style: { width: '100%', height: '100%', objectFit: 'cover' },
            })
          )
        : null
    );

    const pngBuf = await renderPngBuffer(adminCard, 1200, 630);
    if (pngBuf) {
      return new Response(new Uint8Array(pngBuf), {
        status: 200,
        headers: {
          'Content-Type': 'image/png',
          'Content-Length': String(pngBuf.length),
          'Cache-Control': 'public, max-age=3600, s-maxage=3600',
        },
      });
    }
    return new ImageResponse(adminCard, { width: 1200, height: 630 });
  }

  // Standard OpenGraph image (1200x630) for public client links (/b/[slug])
  if (imageCandidate) {
    if (imageCandidate.startsWith('data:image/')) {
      const binaryRes = serveDataUrl(imageCandidate);
      if (binaryRes) return binaryRes;
    }
    if (/^https?:\/\//i.test(imageCandidate)) {
      return Response.redirect(imageCandidate, 302);
    }
  }

  const card = React.createElement(
    'div',
    {
      style: {
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '64px 72px',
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
          fontSize: 24,
          letterSpacing: '0.18em',
          color: '#f2c96b',
          fontWeight: 700,
        },
      },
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
            fontSize: 74,
            fontWeight: 900,
            lineHeight: 1.05,
            color: '#ffffff',
          },
        },
        title.slice(0, 46)
      ),
      React.createElement(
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
      React.createElement('span', null, title.slice(0, 24))
    )
  );

  return new ImageResponse(card, { width: 1200, height: 630 });
}
