import { NextResponse } from 'next/server';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import { getServerSession, isOwnerSession } from '@/lib/auth';
import { dispatchN8nEvent } from '@/lib/n8n';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const session = getServerSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!isOwnerSession(session)) return NextResponse.json({ error: 'Acceso restringido al dueño.' }, { status: 403 });
  const body = await req.json();
  const tenantId = session.tenantId;
  let tenantSlug = 'royal-cut';

  if (hasDatabase()) {
    const sql = await ensureDbReady();
    const tRows = await sql`SELECT slug FROM tenants WHERE id = ${tenantId} LIMIT 1`;
    if (tRows[0]?.slug) tenantSlug = tRows[0].slug;
    const lunchEnabled = body.lunchEnabled !== false;
    const lunchStart = String(body.lunchStart || '13:00');
    const lunchEnd = String(body.lunchEnd || '14:00');
    await sql`
      INSERT INTO agent_configs (tenant_id, business_name, description, address, open_time, close_time, lunch_enabled, lunch_start, lunch_end, tone, welcome_message, capabilities_json, updated_at)
      VALUES (
        ${tenantId},
        ${String(body.businessName || 'BarberFlow')},
        ${String(body.description || '')},
        ${String(body.address || '')},
        ${String(body.openTime || '09:00')},
        ${String(body.closeTime || '20:00')},
        ${lunchEnabled},
        ${lunchStart},
        ${lunchEnd},
        ${String(body.tone || 'Amigable')},
        ${String(body.welcomeMessage || '')},
        ${JSON.stringify(body.capabilities || {})}::jsonb,
        NOW()
      )
      ON CONFLICT (tenant_id) DO UPDATE SET
        business_name = EXCLUDED.business_name,
        description = EXCLUDED.description,
        address = EXCLUDED.address,
        open_time = EXCLUDED.open_time,
        close_time = EXCLUDED.close_time,
        lunch_enabled = EXCLUDED.lunch_enabled,
        lunch_start = EXCLUDED.lunch_start,
        lunch_end = EXCLUDED.lunch_end,
        tone = EXCLUDED.tone,
        welcome_message = EXCLUDED.welcome_message,
        capabilities_json = EXCLUDED.capabilities_json,
        updated_at = NOW()
    `;
  }

  await dispatchN8nEvent('agent.updated', tenantSlug, { agentConfig: body });
  return NextResponse.json({ ok: true, tenantSlug });
}
