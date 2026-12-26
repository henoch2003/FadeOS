import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { getServerSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

/**
 * Las tarjetas físicas NFC son emitidas, grabadas, pausadas, rotadas y eliminadas
 * exclusivamente desde /superadmin para evitar que clientes registren tarjetas
 * no autorizadas. Desde el panel de la barbería solo se permite asignar una
 * tarjeta oficial ya emitida a un barbero del equipo para auditoría.
 */
export async function POST() {
  return NextResponse.json(
    { error: 'Solo el administrador de FadeOS (SuperAdmin) puede emitir nuevas tarjetas NFC físicas.' },
    { status: 403 }
  );
}

export async function PATCH(req: Request) {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!hasDatabase()) return NextResponse.json({ error: 'Base de datos no configurada.' }, { status: 503 });

  const body = await req.json();
  const id = String(body?.id || '').trim();
  if (!id) return NextResponse.json({ error: 'ID requerido.' }, { status: 400 });

  if (typeof body?.barberId !== 'string') {
    return NextResponse.json(
      { error: 'Solo puedes asignar el barbero responsable. Para otros cambios contacta a soporte FadeOS.' },
      { status: 403 }
    );
  }

  const sql = await ensureDbReady();
  const rawBarberId = body.barberId.trim();
  let barberId = '';
  let barberName = 'Caja / Recepción';
  if (rawBarberId) {
    const bRows = await sql`
      SELECT id, name FROM barbers
      WHERE id = ${rawBarberId} AND tenant_id = ${session.tenantId}
      LIMIT 1
    `;
    if (bRows.length) {
      barberId = String(bRows[0].id);
      barberName = String(bRows[0].name);
    }
  }
  await sql`
    UPDATE loyalty_nfc_cards
    SET barber_id = ${barberId}, barber_name = ${barberName}
    WHERE id = ${id} AND tenant_id = ${session.tenantId}
  `;

  return NextResponse.json({ ok: true, barberId, barberName });
}

export async function DELETE() {
  return NextResponse.json(
    { error: 'Solo el administrador de FadeOS (SuperAdmin) puede eliminar tarjetas NFC físicas.' },
    { status: 403 }
  );
}
