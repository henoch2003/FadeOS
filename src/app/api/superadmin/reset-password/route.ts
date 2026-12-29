import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { hashPassword } from '@/lib/auth';
import { verifySuperAdmin } from '@/lib/superadmin';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const auth = verifySuperAdmin(req);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!hasDatabase()) return NextResponse.json({ error: 'Base de datos no configurada.' }, { status: 503 });

  try {
    const body = await req.json();
    const tenantId = String(body?.tenantId || '').trim();
    const customPassword = typeof body?.customPassword === 'string' ? body.customPassword.trim() : '';

    if (!tenantId) {
      return NextResponse.json({ error: 'ID de barbería/negocio requerido.' }, { status: 400 });
    }

    const sql = await ensureDbReady();
    const tRows = await sql`
      SELECT id, name, slug
      FROM tenants
      WHERE id = ${tenantId}
      LIMIT 1
    `;
    if (!tRows.length) {
      return NextResponse.json({ error: 'Negocio no encontrado.' }, { status: 404 });
    }

    const uRows = await sql`
      SELECT id, name, email, role
      FROM users
      WHERE tenant_id = ${tenantId}
      ORDER BY CASE WHEN role = 'owner' THEN 0 ELSE 1 END, created_at ASC
      LIMIT 1
    `;
    if (!uRows.length) {
      return NextResponse.json(
        { error: 'Este negocio no tiene un usuario administrador propio (puede ser una sede vinculada).' },
        { status: 404 }
      );
    }

    const owner = uRows[0];
    const defaultByName = String(owner.name || '').trim() || String(owner.email || '').split('@')[0] || 'fadeos123';
    const tempPassword = customPassword || defaultByName;

    if (tempPassword.length < 3) {
      return NextResponse.json(
        { error: 'La contraseña temporal debe tener al menos 3 caracteres.' },
        { status: 400 }
      );
    }

    await sql`
      UPDATE users
      SET password_hash = ${hashPassword(tempPassword)},
          must_change_password = TRUE
      WHERE id = ${owner.id}
    `;

    return NextResponse.json({
      ok: true,
      tenantName: String(tRows[0].name || ''),
      ownerName: String(owner.name || ''),
      ownerEmail: String(owner.email || ''),
      tempPassword,
      mustChangePassword: true,
    });
  } catch (err) {
    console.error('[superadmin/reset-password POST]', err);
    return NextResponse.json(
      { error: 'No se pudo restablecer la contraseña.' },
      { status: 500 }
    );
  }
}
