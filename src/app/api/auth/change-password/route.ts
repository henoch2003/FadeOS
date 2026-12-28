import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { getServerSession, hashPassword, verifyPassword } from '@/lib/auth';
import { checkRateLimit } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const session = getServerSession();
  if (!session) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const rl = checkRateLimit(req, 'change-password', 10, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Demasiados intentos. Espera ${rl.retryAfterSec} segundos.` },
      { status: 429 }
    );
  }

  if (!hasDatabase()) {
    return NextResponse.json({ error: 'Base de datos no configurada.' }, { status: 503 });
  }

  try {
    const body = await req.json();
    const currentPassword = String(body?.currentPassword || '');
    const newPassword = String(body?.newPassword || '');

    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { error: 'Ingresa tu contraseña actual y la nueva contraseña.' },
        { status: 400 }
      );
    }
    if (newPassword.length < 6 || newPassword.length > 128) {
      return NextResponse.json(
        { error: 'La nueva contraseña debe tener entre 6 y 128 caracteres.' },
        { status: 400 }
      );
    }
    if (currentPassword === newPassword) {
      return NextResponse.json(
        { error: 'La nueva contraseña debe ser diferente a la actual.' },
        { status: 400 }
      );
    }

    const sql = await ensureDbReady();
    const rows = await sql`
      SELECT id, password_hash
      FROM users
      WHERE id = ${session.userId} AND tenant_id = ${session.tenantId}
      LIMIT 1
    `;
    const u = rows[0];
    if (!u || !verifyPassword(currentPassword, String(u.password_hash || ''))) {
      return NextResponse.json({ error: 'La contraseña actual es incorrecta.' }, { status: 401 });
    }

    await sql`
      UPDATE users
      SET password_hash = ${hashPassword(newPassword)}
      WHERE id = ${session.userId} AND tenant_id = ${session.tenantId}
    `;

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[api/auth/change-password]', err);
    return NextResponse.json(
      { error: 'No se pudo actualizar la contraseña. Intenta nuevamente.' },
      { status: 500 }
    );
  }
}
