import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { hashPassword } from '@/lib/auth';
import { normalizeModules } from '@/lib/modules';
import { verifySuperAdmin } from '@/lib/superadmin';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = verifySuperAdmin(req);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!hasDatabase()) return NextResponse.json({ error: 'Base de datos no configurada.' }, { status: 503 });

  try {
    const sql = await ensureDbReady();
    const rows = await sql`
      SELECT
        t.id,
        t.slug,
        t.name,
        t.city,
        t.plan,
        t.is_active,
        t.modules_json,
        t.tagline,
        t.logo_url,
        t.banner_url,
        t.whatsapp_phone,
        t.seo_title,
        t.seo_description,
        t.og_image_url,
        t.created_at,
        u.name AS owner_name,
        u.email AS owner_email
      FROM tenants t
      LEFT JOIN users u ON u.tenant_id = t.id AND u.role = 'owner'
      ORDER BY t.created_at DESC
    `;
    return NextResponse.json({
      ok: true,
      tenants: rows.map((r) => ({
        ...r,
        tagline: r.tagline || 'Estilo, precisión y ritual de barbería',
        logo_url: r.logo_url || '',
        banner_url: r.banner_url || '',
        whatsapp_phone: r.whatsapp_phone || '',
        seo_title: r.seo_title || '',
        seo_description: r.seo_description || '',
        og_image_url: r.og_image_url || '',
        modules: normalizeModules(r.modules_json),
      })),
    });
  } catch (err) {
    console.error('[superadmin/tenants GET]', err);
    return NextResponse.json({ error: 'No se pudieron cargar las barberías.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = verifySuperAdmin(req);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!hasDatabase()) return NextResponse.json({ error: 'Base de datos no configurada.' }, { status: 503 });

  try {
    const body = await req.json();
    const shopName = String(body?.shopName || '').trim().slice(0, 80);
    const city = String(body?.city || 'Lima, Perú').trim().slice(0, 80);
    const plan = ['BASICO', 'PRO', 'ENTERPRISE'].includes(String(body?.plan || '').toUpperCase())
      ? String(body.plan).toUpperCase()
      : 'PRO';
    const ownerName = String(body?.ownerName || '').trim().slice(0, 80);
    const email = String(body?.email || '').trim().toLowerCase();
    const password = String(body?.password || '');
    const modules = normalizeModules(body?.modules);
    const tagline = String(body?.tagline || 'Estilo, precisión y ritual de barbería').trim().slice(0, 140);
    const logoUrl = String(body?.logoUrl || '').trim();
    const ogImageUrl = String(body?.ogImageUrl || '').trim();
    const seoTitle = String(body?.seoTitle || '').trim().slice(0, 120);
    const seoDescription = String(body?.seoDescription || '').trim().slice(0, 260);
    const whatsappPhone = String(body?.whatsappPhone || '').trim().slice(0, 30);

    if (!shopName || !ownerName || !email || password.length < 6) {
      return NextResponse.json(
        { error: 'Completa barbería, nombre del dueño, correo y contraseña (mín. 6 caracteres).' },
        { status: 400 }
      );
    }

    const sql = await ensureDbReady();
    const exists = await sql`SELECT id FROM users WHERE LOWER(email) = ${email} LIMIT 1`;
    if (exists.length) {
      return NextResponse.json({ error: 'Ese correo ya está registrado.' }, { status: 409 });
    }

    const baseSlug =
      shopName
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || `barberia-${Date.now()}`;

    const slugExists = await sql`SELECT id FROM tenants WHERE slug = ${baseSlug} LIMIT 1`;
    const slug = slugExists.length ? `${baseSlug}-${String(Date.now()).slice(-4)}` : baseSlug;

    const tenantId = `t-${Date.now()}`;
    const userId = `u-${Date.now()}`;

    await sql`
      INSERT INTO tenants (
        id, slug, name, city, plan, is_active, modules_json,
        tagline, logo_url, banner_url, whatsapp_phone, seo_title, seo_description, og_image_url, updated_at
      )
      VALUES (
        ${tenantId}, ${slug}, ${shopName}, ${city}, ${plan}, TRUE, ${JSON.stringify(modules)}::jsonb,
        ${tagline}, ${logoUrl}, ${ogImageUrl}, ${whatsappPhone}, ${seoTitle}, ${seoDescription}, ${ogImageUrl}, NOW()
      )
    `;
    await sql`
      INSERT INTO users (id, tenant_id, name, email, password_hash, role)
      VALUES (${userId}, ${tenantId}, ${ownerName}, ${email}, ${hashPassword(password)}, 'owner')
    `;
    await sql`
      INSERT INTO agent_configs (tenant_id, business_name, description, address, open_time, close_time, tone, welcome_message)
      VALUES (
        ${tenantId},
        ${shopName},
        ${seoDescription || 'Barbería profesional gestionada con FadeOS.'},
        ${city},
        '09:00',
        '20:00',
        'Amigable',
        '¡Hola! Bienvenido a {{nombre_negocio}} 💈 ¿Deseas agendar un turno?'
      )
    `;

    return NextResponse.json(
      {
        ok: true,
        tenant: {
          id: tenantId,
          slug,
          name: shopName,
          city,
          plan,
          is_active: true,
          modules,
          tagline,
          logo_url: logoUrl,
          og_image_url: ogImageUrl,
          seo_title: seoTitle,
          seo_description: seoDescription,
          whatsapp_phone: whatsappPhone,
          owner_name: ownerName,
          owner_email: email,
        },
        credentials: {
          email,
          password,
          publicPath: `/b/${slug}`,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('[superadmin/tenants POST]', err);
    return NextResponse.json({ error: 'No se pudo crear la barbería.' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const auth = verifySuperAdmin(req);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!hasDatabase()) return NextResponse.json({ error: 'Base de datos no configurada.' }, { status: 503 });

  try {
    const body = await req.json();
    const id = String(body?.id || '').trim();
    if (!id) return NextResponse.json({ error: 'ID de barbería requerido.' }, { status: 400 });

    const sql = await ensureDbReady();
    if (typeof body?.is_active === 'boolean') {
      await sql`UPDATE tenants SET is_active = ${body.is_active}, updated_at = NOW() WHERE id = ${id}`;
    }
    if (typeof body?.plan === 'string' && ['BASICO', 'PRO', 'ENTERPRISE'].includes(body.plan.toUpperCase())) {
      await sql`UPDATE tenants SET plan = ${body.plan.toUpperCase()}, updated_at = NOW() WHERE id = ${id}`;
    }
    if (body?.modules && typeof body.modules === 'object') {
      const clean = normalizeModules(body.modules);
      await sql`UPDATE tenants SET modules_json = ${JSON.stringify(clean)}::jsonb, updated_at = NOW() WHERE id = ${id}`;
    }
    if (body?.profile && typeof body.profile === 'object') {
      const p = body.profile;
      const tagline = String(p.tagline ?? '').trim().slice(0, 140);
      const logoUrl = String(p.logoUrl ?? '').trim();
      const ogImageUrl = String(p.ogImageUrl ?? '').trim();
      const whatsappPhone = String(p.whatsappPhone ?? '').trim().slice(0, 30);
      const seoTitle = String(p.seoTitle ?? '').trim().slice(0, 120);
      const seoDescription = String(p.seoDescription ?? '').trim().slice(0, 260);
      await sql`
        UPDATE tenants
        SET
          tagline = ${tagline || 'Estilo, precisión y ritual de barbería'},
          logo_url = ${logoUrl},
          banner_url = ${ogImageUrl},
          og_image_url = ${ogImageUrl},
          whatsapp_phone = ${whatsappPhone},
          seo_title = ${seoTitle},
          seo_description = ${seoDescription},
          updated_at = NOW()
        WHERE id = ${id}
      `;
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[superadmin/tenants PATCH]', err);
    return NextResponse.json({ error: 'No se pudo actualizar la barbería.' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const auth = verifySuperAdmin(req);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!hasDatabase()) return NextResponse.json({ error: 'Base de datos no configurada.' }, { status: 503 });

  try {
    const url = new URL(req.url);
    let id = url.searchParams.get('id')?.trim() || '';
    if (!id) {
      const body = await req.json().catch(() => ({}));
      id = String(body?.id || '').trim();
    }
    if (!id) return NextResponse.json({ error: 'ID de barbería requerido.' }, { status: 400 });

    const sql = await ensureDbReady();
    await sql`UPDATE platform_settings SET demo_seeded = TRUE WHERE id = 'main'`;
    await sql`DELETE FROM tenants WHERE id = ${id}`;
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[superadmin/tenants DELETE]', err);
    return NextResponse.json({ error: 'No se pudo eliminar la barbería.' }, { status: 500 });
  }
}
