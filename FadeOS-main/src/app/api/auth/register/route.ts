import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function POST() {
  return NextResponse.json(
    { error: 'El registro público está desactivado. Solicita tu cuenta al administrador del sistema.' },
    { status: 403 }
  );
}
