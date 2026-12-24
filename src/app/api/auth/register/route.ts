import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { hashPassword, setSessionCookie, signSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = String(body?.name || '').trim().slice(0, 80);
    const shopName = String(body?.shopName || '').trim().slice(0, 80);
    const email = String(body?.email || '').trim().toLowerCase();
    const password = String(body?.password || '');

    if (!name || !shopName || !email || password.length < 6) {
      return NextResponse.json({ error: 'Completa todos los campos (contraseña mín. 6 caracteres).' }, { status: 400 });
    }

    const tenantId = `t-${Date.now()}`;
    const slug = shopName.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || tenantId;
    const userId = `u-${Date.now()}`;

    if (hasDatabase()) {
      const sql = await ensureDbReady();
      const exists = await sql`SELECT id FROM users WHERE LOWER(email) = ${email} LIMIT 1`;
      if (exists.length) {
        return NextResponse.json({ error: 'Ese correo ya está registrado.' }, { status: 409 });
      }
      await sql`INSERT INTO tenants (id, slug, name, city, plan) VALUES (${tenantId}, ${slug}, ${shopName}, 'Lima, Perú', 'PRO')`;
      await sql`
        INSERT INTO users (id, tenant_id, name, email, password_hash, role)
        VALUES (${userId}, ${tenantId}, ${name}, ${email}, ${hashPassword(password)}, 'owner')
      `;
      await sql`
        INSERT INTO agent_configs (tenant_id, business_name, description, address, open_time, close_time, tone, welcome_message)
        VALUES (${tenantId}, ${shopName}, 'Barbería profesional gestionada con BarberFlow.', 'Lima, Perú', '09:00', '20:00', 'Amigable', '¡Hola! Bienvenido a {{nombre_negocio}} 💈 ¿Deseas agendar un turno?')
      `;
    }

    const token = signSession({ userId, tenantId, name, email, role: 'owner' });
    setSessionCookie(token);
    return NextResponse.json({ ok: true, user: { name, email, role: 'owner', tenantId }, tenant: { id: tenantId, slug, name: shopName, city: 'Lima, Perú', plan: 'PRO' } }, { status: 201 });
  } catch (err) {
    console.error('[auth/register]', err);
    return NextResponse.json({ error: 'No se pudo crear la cuenta.' }, { status: 500 });
  }
}
