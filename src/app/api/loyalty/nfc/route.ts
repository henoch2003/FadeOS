import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Las tarjetas físicas NFC son emitidas, grabadas, pausadas, rotadas y eliminadas
 * exclusivamente desde /superadmin y están asignadas únicamente a Caja / Recepción.
 */
export async function POST() {
  return NextResponse.json(
    { error: 'Solo el administrador de FadeOS (SuperAdmin) puede emitir tarjetas NFC físicas.' },
    { status: 403 }
  );
}

export async function PATCH() {
  return NextResponse.json(
    { error: 'Las tarjetas NFC físicas son gestionadas exclusivamente por SuperAdmin para Caja / Recepción.' },
    { status: 403 }
  );
}

export async function DELETE() {
  return NextResponse.json(
    { error: 'Solo el administrador de FadeOS (SuperAdmin) puede eliminar tarjetas NFC físicas.' },
    { status: 403 }
  );
}
