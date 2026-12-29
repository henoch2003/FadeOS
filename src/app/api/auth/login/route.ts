import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { setSessionCookie, signSession, verifyPassword } from '@/lib/auth';
import { checkRateLimit } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const rl = checkRateLimit(req, 'auth-login', 10, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Demasiados intentos de inicio de sesión. Espera ${rl.retryAfterSec} segundos.` },
      { status: 429 }
    );
  }
  try {
    const body = await req.json();
    const email = String(body?.email || '').trim().toLowerCase();
    const password = String(body?.password || '');

    if (!email || !password) {
      return NextResponse.json({ error: 'Ingresa tu correo y contraseña.' }, { status: 400 });
    }

    if (!hasDatabase()) {
      return NextResponse.json({ error: 'Base de datos no configurada.' }, { status: 503 });
    }

    const sql = await ensureDbReady();
    const rows = await sql`
      SELECT
        u.id,
        u.tenant_id,
        u.name,
        u.email,
        u.password_hash,
        u.role,
        COALESCE(u.barber_id, '') AS barber_id,
        COALESCE(u.must_change_password, FALSE) AS must_change_password,
        t.is_active
      FROM users u
      JOIN tenants t ON t.id = u.tenant_id
      WHERE LOWER(u.email) = ${email}
      LIMIT 1
    `;
    const u = rows[0];
    if (!u || !verifyPassword(password, u.password_hash)) {
      return NextResponse.json({ error: 'Correo o contraseña incorrectos.' }, { status: 401 });
    }
    if (u.is_active === false) {
      return NextResponse.json(
        { error: 'Esta barbería se encuentra suspendida. Contacta al administrador.' },
        { status: 403 }
      );
    }

    const mustChangePassword = Boolean(u.must_change_password);
    const token = signSession({
      userId: u.id,
      tenantId: u.tenant_id,
      name: u.name,
      email: u.email,
      role: u.role,
      barberId: String(u.barber_id || ''),
    });
    setSessionCookie(token);
    return NextResponse.json({
      ok: true,
      user: {
        name: u.name,
        email: u.email,
        role: u.role,
        barberId: String(u.barber_id || ''),
        tenantId: u.tenant_id,
        mustChangePassword,
      },
    });
  } catch (err) {
    console.error('[auth/login]', err);
    return NextResponse.json({ error: 'Error interno al iniciar sesión. Intenta nuevamente.' }, { status: 500 });
  }
}
