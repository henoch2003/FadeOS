import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { getServerSession, hashPassword, isOwnerSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const AVATAR_PALETTES = [
  'bg-amber-500/20 text-amber-300 border-amber-500/40',
  'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  'bg-sky-500/20 text-sky-300 border-sky-500/40',
  'bg-purple-500/20 text-purple-300 border-purple-500/40',
  'bg-rose-500/20 text-rose-300 border-rose-500/40',
];

function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'BR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

export async function POST(req: Request) {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!isOwnerSession(session)) {
    return NextResponse.json({ error: 'Solo el dueño puede agregar barberos.' }, { status: 403 });
  }
  try {
    const body = await req.json();
    const tenantId = session.tenantId;
    const name = String(body.name || '').trim().slice(0, 80);
    if (!name) {
      return NextResponse.json({ error: 'El nombre del barbero es obligatorio.' }, { status: 400 });
    }
    const specialty = String(body.specialty || 'Barbero profesional').trim().slice(0, 120);
    const commissionPct = Math.max(0, Math.min(100, Number(body.commissionPct ?? 45) || 0));
    const shift = String(body.shift || '09:00 - 19:00').trim().slice(0, 40);
    const checkIn = String(body.checkIn || '09:00').trim().slice(0, 10);
    const imageUrl = String(body.imageUrl || '').trim();
    const initials = computeInitials(name);
    const avatarBg = String(body.avatarBg || AVATAR_PALETTES[Math.floor(Math.random() * AVATAR_PALETTES.length)]);
    const id = `b-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;

    const accountEmail = String(body.accountEmail || '').trim().toLowerCase();
    const accountPassword = String(body.accountPassword || '');
    if (accountEmail && accountPassword.length < 6) {
      return NextResponse.json(
        { error: 'La contraseña de acceso del barbero debe tener al menos 6 caracteres.' },
        { status: 400 }
      );
    }

    if (hasDatabase()) {
      const sql = await ensureDbReady();
      if (accountEmail) {
        const dup = await sql`SELECT id FROM users WHERE LOWER(email) = ${accountEmail} LIMIT 1`;
        if (dup.length) {
          return NextResponse.json({ error: 'Ese correo ya está registrado en otra cuenta.' }, { status: 409 });
        }
      }

      await sql`
        INSERT INTO barbers (
          id, tenant_id, name, initials, specialty, rating, reviews,
          bookings_today, revenue_today, commission_pct, status, check_in,
          shift, attendance, commission_paid, avatar_bg, image_url
        )
        VALUES (
          ${id}, ${tenantId}, ${name}, ${initials}, ${specialty}, 5.0, 0,
          0, 0, ${commissionPct}, 'Disponible', ${checkIn},
          ${shift}, 'Presente', FALSE, ${avatarBg}, ${imageUrl}
        )
      `;

      if (accountEmail && accountPassword) {
        const uid = `u-barber-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
        await sql`
          INSERT INTO users (id, tenant_id, name, email, password_hash, role, barber_id)
          VALUES (${uid}, ${tenantId}, ${name}, ${accountEmail}, ${hashPassword(accountPassword)}, 'barber', ${id})
        `;
      }
    }

    return NextResponse.json(
      {
        ok: true,
        barber: {
          id,
          name,
          initials,
          specialty,
          rating: 5.0,
          reviews: 0,
          bookingsToday: 0,
          revenueToday: 0,
          commissionPct,
          status: 'Disponible',
          checkIn,
          shift,
          attendance: 'Presente',
          commissionPaid: false,
          avatarBg,
          imageUrl,
          accountEmail: accountEmail || '',
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('[api/barbers POST]', err);
    return NextResponse.json({ error: 'No se pudo crear el barbero.' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  try {
    const body = await req.json();
    const tenantId = session.tenantId;
    const id = String(body.id || '').trim();
    if (!id) return NextResponse.json({ error: 'ID de barbero requerido.' }, { status: 400 });

    const role = String(session.role || 'owner').toLowerCase();

    // Barbers can only toggle their own status (Disponible / Ocupado)
    if (role === 'barber') {
      if (!session.barberId || session.barberId !== id) {
        return NextResponse.json({ error: 'Solo puedes actualizar tu propio estado.' }, { status: 403 });
      }
      const nextStatus = body.status === 'Ocupado' ? 'Ocupado' : 'Disponible';
      if (hasDatabase()) {
        const sql = await ensureDbReady();
        await sql`UPDATE barbers SET status = ${nextStatus} WHERE id = ${id} AND tenant_id = ${tenantId}`;
      }
      return NextResponse.json({ ok: true, id, status: nextStatus });
    }

    // Reception can only update status / attendance
    if (!isOwnerSession(session)) {
      if (hasDatabase()) {
        const sql = await ensureDbReady();
        await sql`
          UPDATE barbers SET
            status = COALESCE(${body.status ?? null}, status),
            attendance = COALESCE(${body.attendance ?? null}, attendance)
          WHERE id = ${id} AND tenant_id = ${tenantId}
        `;
      }
      return NextResponse.json({ ok: true, id });
    }

    // Owner full edit + optional account create/update
    const nextName = typeof body.name === 'string' && body.name.trim() ? body.name.trim().slice(0, 80) : null;
    const nextInitials = nextName ? computeInitials(nextName) : null;
    const nextSpecialty = typeof body.specialty === 'string' ? body.specialty.trim().slice(0, 120) : null;
    const nextCommission = typeof body.commissionPct === 'number' ? Math.max(0, Math.min(100, body.commissionPct)) : null;
    const nextShift = typeof body.shift === 'string' ? body.shift.trim().slice(0, 40) : null;
    const nextCheckIn = typeof body.checkIn === 'string' ? body.checkIn.trim().slice(0, 10) : null;
    const nextImageUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : null;

    const accountEmail = typeof body.accountEmail === 'string' ? body.accountEmail.trim().toLowerCase() : '';
    const accountPassword = typeof body.accountPassword === 'string' ? body.accountPassword : '';

    if (hasDatabase()) {
      const sql = await ensureDbReady();
      await sql`
        UPDATE barbers SET
          name = COALESCE(${nextName}, name),
          initials = COALESCE(${nextInitials}, initials),
          specialty = COALESCE(${nextSpecialty}, specialty),
          commission_pct = COALESCE(${nextCommission}, commission_pct),
          shift = COALESCE(${nextShift}, shift),
          check_in = COALESCE(${nextCheckIn}, check_in),
          image_url = COALESCE(${nextImageUrl}, image_url),
          status = COALESCE(${body.status ?? null}, status),
          attendance = COALESCE(${body.attendance ?? null}, attendance),
          commission_paid = COALESCE(${typeof body.commissionPaid === 'boolean' ? body.commissionPaid : null}, commission_paid)
        WHERE id = ${id} AND tenant_id = ${tenantId}
      `;

      // Sync or create linked barber login account if email/password provided
      if (accountEmail || accountPassword) {
        const existingUser = await sql`
          SELECT id, email FROM users WHERE tenant_id = ${tenantId} AND barber_id = ${id} AND role = 'barber' LIMIT 1
        `;
        if (existingUser.length) {
          if (accountEmail && accountEmail !== String(existingUser[0].email).toLowerCase()) {
            const dup = await sql`SELECT id FROM users WHERE LOWER(email) = ${accountEmail} AND id <> ${existingUser[0].id} LIMIT 1`;
            if (dup.length) {
              return NextResponse.json({ error: 'Ese correo ya está en uso por otra cuenta.' }, { status: 409 });
            }
          }
          if (accountPassword && accountPassword.length < 6) {
            return NextResponse.json({ error: 'La contraseña debe tener al menos 6 caracteres.' }, { status: 400 });
          }
          await sql`
            UPDATE users SET
              name = COALESCE(${nextName}, name),
              email = COALESCE(${accountEmail || null}, email),
              password_hash = COALESCE(${accountPassword ? hashPassword(accountPassword) : null}, password_hash)
            WHERE id = ${existingUser[0].id} AND tenant_id = ${tenantId}
          `;
        } else if (accountEmail) {
          if (accountPassword.length < 6) {
            return NextResponse.json(
              { error: 'Ingresa una contraseña de al menos 6 caracteres para crear el acceso del barbero.' },
              { status: 400 }
            );
          }
          const dup = await sql`SELECT id FROM users WHERE LOWER(email) = ${accountEmail} LIMIT 1`;
          if (dup.length) {
            return NextResponse.json({ error: 'Ese correo ya está registrado en otra cuenta.' }, { status: 409 });
          }
          const bRow = await sql`SELECT name FROM barbers WHERE id = ${id} AND tenant_id = ${tenantId} LIMIT 1`;
          const uid = `u-barber-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
          await sql`
            INSERT INTO users (id, tenant_id, name, email, password_hash, role, barber_id)
            VALUES (${uid}, ${tenantId}, ${nextName || String(bRow[0]?.name || 'Barbero')}, ${accountEmail}, ${hashPassword(accountPassword)}, 'barber', ${id})
          `;
        }
      }
    }

    return NextResponse.json({ ok: true, id, initials: nextInitials || undefined });
  } catch (err) {
    console.error('[api/barbers PATCH]', err);
    return NextResponse.json({ error: 'No se pudo actualizar el barbero.' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!isOwnerSession(session)) {
    return NextResponse.json({ error: 'Solo el dueño puede eliminar barberos.' }, { status: 403 });
  }
  try {
    const url = new URL(req.url);
    const id = url.searchParams.get('id')?.trim() || '';
    if (!id) return NextResponse.json({ error: 'ID de barbero requerido.' }, { status: 400 });
    if (hasDatabase()) {
      const sql = await ensureDbReady();
      await sql`DELETE FROM users WHERE tenant_id = ${session.tenantId} AND barber_id = ${id} AND role = 'barber'`;
      await sql`DELETE FROM barbers WHERE id = ${id} AND tenant_id = ${session.tenantId}`;
    }
    return NextResponse.json({ ok: true, id });
  } catch (err) {
    console.error('[api/barbers DELETE]', err);
    return NextResponse.json({ error: 'No se pudo eliminar el barbero.' }, { status: 500 });
  }
}
