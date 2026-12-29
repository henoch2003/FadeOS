import { NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import { ensureDbReady, hasDatabase } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = getServerSession();
  if (!session) return NextResponse.json({ authenticated: false }, { status: 401 });

  let mustChangePassword = false;
  if (!session.impersonated && hasDatabase() && session.userId && !session.userId.startsWith('superadmin-')) {
    try {
      const sql = await ensureDbReady();
      const rows = await sql`
        SELECT COALESCE(must_change_password, FALSE) AS must_change_password
        FROM users
        WHERE id = ${session.userId}
        LIMIT 1
      `;
      mustChangePassword = Boolean(rows[0]?.must_change_password);
    } catch {
      mustChangePassword = false;
    }
  }

  return NextResponse.json({
    authenticated: true,
    user: {
      ...session,
      mustChangePassword,
    },
  });
}
