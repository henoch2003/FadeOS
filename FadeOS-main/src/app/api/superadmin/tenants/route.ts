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
        t.owner_group_id,
        t.invoice_series,
        t.max_branches,
        t.subscription_ends_at,
        t.monthly_fee,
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
        owner_group_id: r.owner_group_id || '',
        invoice_series: r.invoice_series || 'B001',
        max_branches: Math.max(1, Number(r.max_branches || 1)),
        subscription_ends_at: String(r.subscription_ends_at || ''),
        monthly_fee: Number(r.monthly_fee || 0),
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
    const parentTenantId = String(body?.parentTenantId || '').trim();
    const rawSeries = String(body?.invoiceSeries || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    const requestedMaxBranches = Math.min(20, Math.max(1, Math.floor(Number(body?.maxBranches || 1) || 1)));
    const subscriptionEndsAt = String(body?.subscriptionEndsAt || '').trim().slice(0, 10);
    const monthlyFee = Math.max(0, Number(body?.monthlyFee || 0) || 0);

    const isLinkedBranch = Boolean(parentTenantId);
    if (!shopName || (!isLinkedBranch && (!ownerName || !email || password.length < 6))) {
      return NextResponse.json(
        { error: 'Completa barbería, nombre del dueño, correo y contraseña (mín. 6 caracteres), o vincula a una empresa existente.' },
        { status: 400 }
      );
    }

    const sql = await ensureDbReady();
    if (!isLinkedBranch) {
      const exists = await sql`SELECT id FROM users WHERE LOWER(email) = ${email} LIMIT 1`;
      if (exists.length) {
        return NextResponse.json({ error: 'Ese correo ya está registrado.' }, { status: 409 });
      }
    }

    let ownerGroupId = '';
    let invoiceSeries = rawSeries.length >= 2 ? rawSeries : 'B001';
    let finalMaxBranches = requestedMaxBranches;
    let inheritedLogo = logoUrl;
    let inheritedTagline = tagline;
    let inheritedWhatsapp = whatsappPhone;
    let inheritedModules = modules;

    if (isLinkedBranch) {
      const pRows = await sql`
        SELECT id, name, owner_group_id, max_branches, logo_url, tagline, whatsapp_phone, modules_json
        FROM tenants
        WHERE id = ${parentTenantId}
        LIMIT 1
      `;
      if (!pRows.length) {
        return NextResponse.json({ error: 'La barbería principal seleccionada no existe.' }, { status: 404 });
      }
      const parent = pRows[0];
      const groupMax = Math.max(1, Number(parent.max_branches || 1));
      ownerGroupId = String(parent.owner_group_id || '').trim() || `grp-${parentTenantId}`;
      if (!parent.owner_group_id) {
        await sql`UPDATE tenants SET owner_group_id = ${ownerGroupId} WHERE id = ${parentTenantId}`;
      }

      const sibRows = await sql`
        SELECT COUNT(*)::int AS cnt FROM tenants WHERE owner_group_id = ${ownerGroupId} AND is_active = TRUE
      `;
      const activeCount = Number(sibRows[0]?.cnt || 1);
      if (activeCount >= groupMax) {
        return NextResponse.json(
          {
            error: `"${parent.name}" tiene límite de ${groupMax} sede(s) y ya usa ${activeCount}. Sube su límite (+1) antes de agregar otra.`,
          },
          { status: 403 }
        );
      }
      finalMaxBranches = groupMax;
      if (!inheritedLogo && parent.logo_url) inheritedLogo = String(parent.logo_url);
      if (!body?.tagline && parent.tagline) inheritedTagline = String(parent.tagline);
      if (!inheritedWhatsapp && parent.whatsapp_phone) inheritedWhatsapp = String(parent.whatsapp_phone);
      if (!body?.modules && parent.modules_json) inheritedModules = normalizeModules(parent.modules_json);

      if (!rawSeries) {
        const totalRows = await sql`SELECT COUNT(*)::int AS cnt FROM tenants WHERE owner_group_id = ${ownerGroupId}`;
        const nextIdx = Number(totalRows[0]?.cnt || 1) + 1;
        invoiceSeries = `B${String(nextIdx).padStart(3, '0')}`;
      }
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
        tagline, logo_url, banner_url, whatsapp_phone, seo_title, seo_description, og_image_url,
        owner_group_id, invoice_series, max_branches, subscription_ends_at, monthly_fee, updated_at
      )
      VALUES (
        ${tenantId}, ${slug}, ${shopName}, ${city}, ${plan}, TRUE, ${JSON.stringify(inheritedModules)}::jsonb,
        ${inheritedTagline}, ${inheritedLogo}, ${ogImageUrl}, ${inheritedWhatsapp}, ${seoTitle}, ${seoDescription}, ${ogImageUrl},
        ${ownerGroupId}, ${invoiceSeries}, ${finalMaxBranches}, ${subscriptionEndsAt}, ${monthlyFee}, NOW()
      )
    `;
    if (!isLinkedBranch) {
      await sql`
        INSERT INTO users (id, tenant_id, name, email, password_hash, role)
        VALUES (${userId}, ${tenantId}, ${ownerName}, ${email}, ${hashPassword(password)}, 'owner')
      `;
    }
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
          modules: inheritedModules,
          tagline: inheritedTagline,
          logo_url: inheritedLogo,
          og_image_url: ogImageUrl,
          seo_title: seoTitle,
          seo_description: seoDescription,
          whatsapp_phone: inheritedWhatsapp,
          owner_group_id: ownerGroupId,
          invoice_series: invoiceSeries,
          max_branches: finalMaxBranches,
          owner_name: ownerName,
          owner_email: email,
        },
        credentials: {
          email: isLinkedBranch ? '(Mismo acceso de la sede principal)' : email,
          password: isLinkedBranch ? '(Misma contraseña)' : password,
          publicPath: `/b/${slug}`,
          isLinkedBranch,
          invoiceSeries,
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
    if (typeof body?.max_branches === 'number' || typeof body?.max_branches === 'string') {
      const nextMax = Math.min(20, Math.max(1, Math.floor(Number(body.max_branches) || 1)));
      const tRows = await sql`SELECT id, owner_group_id FROM tenants WHERE id = ${id} LIMIT 1`;
      if (!tRows.length) {
        return NextResponse.json({ error: 'Barbería no encontrada.' }, { status: 404 });
      }
      const grp = String(tRows[0].owner_group_id || '').trim();
      if (grp) {
        const cntRows = await sql`SELECT COUNT(*)::int AS cnt FROM tenants WHERE owner_group_id = ${grp} AND is_active = TRUE`;
        const activeCnt = Number(cntRows[0]?.cnt || 1);
        if (nextMax < activeCnt) {
          return NextResponse.json(
            {
              error: `No puedes bajar el cupo a ${nextMax} porque este cliente tiene ${activeCnt} sedes activas. Suspende o elimina una sede primero.`,
            },
            { status: 400 }
          );
        }
        await sql`UPDATE tenants SET max_branches = ${nextMax}, updated_at = NOW() WHERE owner_group_id = ${grp}`;
      } else {
        await sql`UPDATE tenants SET max_branches = ${nextMax}, updated_at = NOW() WHERE id = ${id}`;
      }
    }
    if (typeof body?.invoice_series === 'string') {
      const cleanSeries = body.invoice_series.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
      if (cleanSeries.length >= 2) {
        await sql`UPDATE tenants SET invoice_series = ${cleanSeries}, updated_at = NOW() WHERE id = ${id}`;
      }
    }
    if (typeof body?.subscription_ends_at === 'string' || typeof body?.monthly_fee === 'number' || typeof body?.monthly_fee === 'string') {
      const tRows = await sql`SELECT id, owner_group_id, subscription_ends_at, monthly_fee FROM tenants WHERE id = ${id} LIMIT 1`;
      if (tRows.length) {
        const nextEnds =
          typeof body?.subscription_ends_at === 'string'
            ? body.subscription_ends_at.trim().slice(0, 10)
            : String(tRows[0].subscription_ends_at || '');
        const nextFee =
          typeof body?.monthly_fee === 'number' || typeof body?.monthly_fee === 'string'
            ? Math.max(0, Number(body.monthly_fee) || 0)
            : Number(tRows[0].monthly_fee || 0);
        const grp = String(tRows[0].owner_group_id || '').trim();
        if (grp) {
          await sql`
            UPDATE tenants
            SET subscription_ends_at = ${nextEnds}, monthly_fee = ${nextFee}, updated_at = NOW()
            WHERE owner_group_id = ${grp}
          `;
        } else {
          await sql`
            UPDATE tenants
            SET subscription_ends_at = ${nextEnds}, monthly_fee = ${nextFee}, updated_at = NOW()
            WHERE id = ${id}
          `;
        }
      }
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
      const cleanSeries = String(p.invoiceSeries ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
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
          invoice_series = COALESCE(NULLIF(${cleanSeries.length >= 2 ? cleanSeries : ''}, ''), invoice_series),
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
