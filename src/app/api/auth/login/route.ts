import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { setSessionCookie, signSession, verifyPassword } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body?.email || '').trim().toLowerCase();
    const password = String(body?.password || '');
    const provider = String(body?.provider || 'credentials');

    if (!hasDatabase()) {
      const token = signSession({
        userId: 'u-demo',
        tenantId: 't1',
        name: provider === 'google' ? 'Administrador (Google)' : 'Administrador',
        email: email || 'admin@barberflow.pe',
        role: 'owner',
      });
      setSessionCookie(token);
      return NextResponse.json({ ok: true, mode: 'demo-no-db', user: { name: 'Administrador', email: email || 'admin@barberflow.pe', role: 'owner', tenantId: 't1' } });
    }

    const sql = await ensureDbReady();
    if (provider === 'google') {
      const rows = await sql`SELECT id, tenant_id, name, email, role FROM users LIMIT 1`;
      const u = rows[0];
      if (!u) return NextResponse.json({ error: 'No hay usuarios registrados.' }, { status: 404 });
      const token = signSession({ userId: u.id, tenantId: u.tenant_id, name: u.name, email: u.email, role: u.role });
      setSessionCookie(token);
      return NextResponse.json({ ok: true, user: { name: u.name, email: u.email, role: u.role, tenantId: u.tenant_id } });
    }

    if (!email || !password) {
      return NextResponse.json({ error: 'Ingresa tu correo y contraseña.' }, { status: 400 });
    }
    const rows = await sql`SELECT id, tenant_id, name, email, password_hash, role FROM users WHERE LOWER(email) = ${email} LIMIT 1`;
    const u = rows[0];
    if (!u || !verifyPassword(password, u.password_hash)) {
      return NextResponse.json({ error: 'Correo o contraseña incorrectos.' }, { status: 401 });
    }

    const token = signSession({ userId: u.id, tenantId: u.tenant_id, name: u.name, email: u.email, role: u.role });
    setSessionCookie(token);
    return NextResponse.json({ ok: true, user: { name: u.name, email: u.email, role: u.role, tenantId: u.tenant_id } });
  } catch (err) {
    console.error('[auth/login]', err);
    return NextResponse.json({ error: 'Error al iniciar sesión.' }, { status: 500 });
  }
}
