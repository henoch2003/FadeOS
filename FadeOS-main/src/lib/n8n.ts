import crypto from 'node:crypto';

export type BarberFlowEvent =
  | 'booking.created'
  | 'booking.status_changed'
  | 'order.created'
  | 'invoice.created'
  | 'agent.updated'
  | 'campaign.triggered';

export function verifyN8nInboundSecret(req: Request): boolean {
  const expected = String(process.env.N8N_WEBHOOK_SECRET || '').trim();
  if (!expected) return false;
  const given = String(req.headers.get('x-barberflow-secret') || '').trim();
  if (!given) return false;
  const a = Buffer.from(given, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function dispatchN8nEvent(
  event: BarberFlowEvent,
  tenantSlug: string,
  payload: Record<string, unknown>
): Promise<{ ok: boolean; skipped?: boolean; status?: number }> {
  const rawUrl = String(process.env.N8N_WEBHOOK_URL || '').trim();
  if (!rawUrl) return { ok: false, skipped: true };

  let url: string;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.hostname !== 'localhost' && parsed.hostname !== '127.0.0.1') {
      return { ok: false, skipped: true };
    }
    url = parsed.toString();
  } catch {
    return { ok: false, skipped: true };
  }

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const secret = String(process.env.N8N_WEBHOOK_SECRET || '').trim();
  if (secret) headers['x-barberflow-secret'] = secret;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        event,
        tenant: tenantSlug,
        timestamp: new Date().toISOString(),
        data: payload,
      }),
      signal: controller.signal,
    });
    return { ok: res.ok, status: res.status };
  } catch {
    return { ok: false };
  } finally {
    clearTimeout(timer);
  }
}
