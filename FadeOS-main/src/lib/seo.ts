import { ensureDbReady, hasDatabase } from '@/lib/db';

export interface PlatformSeoSettings {
  siteName: string;
  seoTitle: string;
  seoDescription: string;
  logoUrl: string;
  ogImageUrl: string;
  supportWhatsapp: string;
  version: string;
}

export interface TenantSeoSettings {
  slug: string;
  name: string;
  city: string;
  tagline: string;
  seoTitle: string;
  seoDescription: string;
  logoUrl: string;
  bannerUrl: string;
  ogImageUrl: string;
  version: string;
}

export const DEFAULT_PLATFORM_SEO: PlatformSeoSettings = {
  siteName: 'FadeOS',
  seoTitle: 'FadeOS — Sistema Profesional para Barberías',
  seoDescription:
    'Gestiona tu barbería con reservas online animadas, catálogo de cortes con fotos, tienda online, equipo, facturación PDF y Agente IA.',
  logoUrl: '',
  ogImageUrl: '',
  supportWhatsapp: '',
  version: '1',
};

export function getAppOrigin(): string {
  const raw =
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : '') ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '') ||
    'http://localhost:3000';
  return raw.replace(/\/+$/, '');
}

export async function getPlatformSettings(): Promise<PlatformSeoSettings> {
  if (!hasDatabase()) return DEFAULT_PLATFORM_SEO;
  try {
    const sql = await ensureDbReady();
    const rows = await sql`
      SELECT site_name, seo_title, seo_description, logo_url, og_image_url, support_whatsapp, updated_at
      FROM platform_settings
      WHERE id = 'main'
      LIMIT 1
    `;
    if (!rows.length) return DEFAULT_PLATFORM_SEO;
    const r = rows[0];
    return {
      siteName: String(r.site_name || DEFAULT_PLATFORM_SEO.siteName),
      seoTitle: String(r.seo_title || DEFAULT_PLATFORM_SEO.seoTitle),
      seoDescription: String(r.seo_description || DEFAULT_PLATFORM_SEO.seoDescription),
      logoUrl: String(r.logo_url || ''),
      ogImageUrl: String(r.og_image_url || ''),
      supportWhatsapp: String(r.support_whatsapp || ''),
      version: r.updated_at ? String(new Date(r.updated_at).getTime()) : '1',
    };
  } catch {
    return DEFAULT_PLATFORM_SEO;
  }
}

export async function getTenantSeo(slug: string): Promise<TenantSeoSettings | null> {
  if (!hasDatabase()) return null;
  try {
    const sql = await ensureDbReady();
    const rows = await sql`
      SELECT slug, name, city, tagline, seo_title, seo_description, logo_url, banner_url, og_image_url, updated_at
      FROM tenants
      WHERE slug = ${slug.toLowerCase()} AND is_active = TRUE
      LIMIT 1
    `;
    if (!rows.length) return null;
    const r = rows[0];
    const name = String(r.name || 'Barbería');
    const city = String(r.city || '');
    const tagline = String(r.tagline || 'Estilo, precisión y ritual de barbería');
    return {
      slug: String(r.slug),
      name,
      city,
      tagline,
      seoTitle: String(r.seo_title || `${name} — Reservas, Catálogo y Tienda`),
      seoDescription: String(
        r.seo_description || `${tagline}${city ? ` · ${city}` : ''}. Reserva tu turno online y conoce nuestros cortes y productos.`
      ),
      logoUrl: String(r.logo_url || ''),
      bannerUrl: String(r.banner_url || ''),
      ogImageUrl: String(r.og_image_url || ''),
      version: r.updated_at ? String(new Date(r.updated_at).getTime()) : '1',
    };
  } catch {
    return null;
  }
}
