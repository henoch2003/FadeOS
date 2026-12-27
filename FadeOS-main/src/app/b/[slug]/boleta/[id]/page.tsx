import React from 'react';
import Link from 'next/link';
import { ensureDbReady, hasDatabase } from '@/lib/db';
import PrintBoletaButton from './PrintBoletaButton';

export const dynamic = 'force-dynamic';

export default async function PublicBoletaPage({
  params,
}: {
  params: { slug: string; id: string };
}) {
  const slug = String(params?.slug || '').toLowerCase();
  const id = String(params?.id || '').trim();

  if (!hasDatabase() || !slug || !id) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-100 p-6 text-center text-zinc-900">
        <div className="max-w-sm rounded-2xl border border-zinc-300 bg-white p-6 shadow-sm">
          <h1 className="text-base font-extrabold">Comprobante no disponible</h1>
          <p className="mt-2 text-xs text-zinc-600">Verifica el enlace enviado por la barbería.</p>
        </div>
      </div>
    );
  }

  const sql = await ensureDbReady();
  const rows = await sql`
    SELECT
      i.id, i.number, i.client_name, i.invoice_date, i.amount, i.status, i.payment_method, i.concept,
      t.name AS shop_name, t.city AS shop_city, t.logo_url AS shop_logo, t.slug AS shop_slug,
      a.address AS shop_address
    FROM invoices i
    JOIN tenants t ON t.id = i.tenant_id
    LEFT JOIN agent_configs a ON a.tenant_id = t.id
    WHERE i.id = ${id} AND LOWER(t.slug) = ${slug}
    LIMIT 1
  `;

  if (!rows.length) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-100 p-6 text-center text-zinc-900">
        <div className="max-w-sm rounded-2xl border border-zinc-300 bg-white p-6 shadow-sm">
          <h1 className="text-base font-extrabold">Comprobante no encontrado</h1>
          <p className="mt-2 text-xs text-zinc-600">Este comprobante no existe o fue eliminado.</p>
          <Link
            href={`/b/${slug}`}
            className="mt-4 inline-block rounded-xl bg-zinc-950 px-4 py-2 text-xs font-bold text-white"
          >
            Volver al perfil
          </Link>
        </div>
      </div>
    );
  }

  const inv = rows[0];
  const amount = Number(inv.amount || 0);
  const subtotal = amount / 1.18;
  const igv = amount - subtotal;
  const shopName = String(inv.shop_name || 'FadeOS');
  const address = String(inv.shop_address || inv.shop_city || 'Perú');
  const logoUrl = String(inv.shop_logo || '');
  const initials = shopName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  const rawParts = String(inv.concept || 'Servicios de Barbería')
    .split(/\s*\+\s*/)
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div className="min-h-screen bg-zinc-100 px-4 py-6 text-black">
      <style>{`
        @media print {
          body { background: #FFFFFF !important; }
          .no-print { display: none !important; }
          .voucher-card { box-shadow: none !important; border: 0 !important; margin: 0 auto !important; }
        }
      `}</style>

      <div className="no-print mx-auto mb-4 flex max-w-sm flex-wrap items-center justify-between gap-2">
        <Link
          href={`/b/${slug}`}
          className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50"
        >
          ← {shopName}
        </Link>
        <PrintBoletaButton />
      </div>

      <div className="voucher-card mx-auto max-w-sm rounded-2xl border border-dashed border-zinc-400 bg-white p-6 font-mono text-black shadow-lg">
        <div className="text-center">
          {logoUrl ? (
            <img
              src={logoUrl}
              alt={shopName}
              className="mx-auto mb-2 h-14 w-14 rounded-xl border-2 border-black object-cover grayscale contrast-125"
            />
          ) : (
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-xl border-2 border-black text-base font-black">
              {initials || 'FO'}
            </div>
          )}
          <h1 className="text-base font-black uppercase tracking-wide">{shopName}</h1>
          <p className="mt-0.5 text-[11px] text-zinc-700">{address}</p>
        </div>

        <div className="my-3 border-t border-dashed border-black" />
        <div className="text-center">
          <p className="text-xs font-black tracking-wider">COMPROBANTE DE PAGO</p>
          <p className="text-sm font-black">{String(inv.number)}</p>
        </div>
        <div className="my-3 border-t border-dashed border-black" />

        <div className="space-y-1 text-xs">
          <div className="flex justify-between">
            <span>Fecha:</span>
            <strong>{String(inv.invoice_date)}</strong>
          </div>
          <div className="flex justify-between">
            <span>Cliente:</span>
            <strong>{String(inv.client_name)}</strong>
          </div>
          <div className="flex justify-between">
            <span>Método de pago:</span>
            <strong>{String(inv.payment_method)}</strong>
          </div>
          <div className="flex justify-between">
            <span>Estado:</span>
            <strong>{String(inv.status).toUpperCase()}</strong>
          </div>
        </div>

        <div className="my-3 border-t border-black" />

        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-black text-left text-[10px] uppercase">
              <th className="py-1">Descripción</th>
              <th className="py-1 text-right">Importe</th>
            </tr>
          </thead>
          <tbody>
            {rawParts.map((part, idx) => {
              const isStore = /^tienda:/i.test(part);
              const isSrv = /^servicio:/i.test(part);
              const cleanLabel = part.replace(/^(servicio|tienda):\s*/i, '');
              const prefix = isStore ? '[TIENDA]' : isSrv ? '[SERVICIO]' : '[ITEM]';
              return (
                <tr key={idx}>
                  <td className="py-1.5 pr-2">
                    <strong>{prefix}</strong> {cleanLabel}
                  </td>
                  <td className="py-1.5 text-right whitespace-nowrap">
                    {rawParts.length === 1 ? `S/ ${amount.toFixed(2)}` : 'Incl.'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="my-3 border-t border-dashed border-black" />

        <div className="space-y-1 text-xs">
          <div className="flex justify-between">
            <span>OP. GRAVADA:</span>
            <span>S/ {subtotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span>IGV (18%):</span>
            <span>S/ {igv.toFixed(2)}</span>
          </div>
          <div className="mt-2 flex justify-between border-t-2 border-black pt-2 text-base font-black">
            <span>TOTAL:</span>
            <span>S/ {amount.toFixed(2)}</span>
          </div>
        </div>

        <div className="my-4 border-t border-dashed border-black" />
        <p className="text-center text-[11px] leading-relaxed text-zinc-700">
          Gracias por tu preferencia.
          <br />
          Comprobante digital emitido por {shopName}.
        </p>
      </div>
    </div>
  );
}
