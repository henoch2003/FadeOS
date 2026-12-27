import crypto from 'node:crypto';
import { checkRateLimit } from '@/lib/rateLimit';

export function verifySuperAdmin(
  req: Request
): { ok: true } | { ok: false; status: number; error: string } {
  const expected = process.env.SUPERADMIN_KEY?.trim();
  if (!expected || expected.length < 8) {
    return {
      ok: false,
      status: 503,
      error: 'Configura la variable SUPERADMIN_KEY (mín. 8 caracteres) en Vercel.',
    };
  }
  const provided = req.headers.get('x-superadmin-key')?.trim() || '';
  if (!provided) {
    return { ok: false, status: 401, error: 'Clave maestra requerida.' };
  }
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    const rl = checkRateLimit(req, 'superadmin-auth-fail', 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      return { ok: false, status: 429, error: `Demasiados intentos fallidos. Espera ${rl.retryAfterSec} segundos.` };
    }
    return { ok: false, status: 401, error: 'Clave maestra incorrecta.' };
  }
  return { ok: true };
}
