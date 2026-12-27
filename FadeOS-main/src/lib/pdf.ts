import type { Invoice } from '@/types/barberflow';

function sanitizePdfText(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/[^\x20-\x7E]/g, ' ');
}

export function downloadInvoicePdf(invoice: Invoice, businessName: string, address: string) {
  const lines = [
    { text: businessName.toUpperCase(), size: 18, y: 760, bold: true },
    { text: 'BARBERFLOW SAAS - COMPROBANTE DE FACTURACION', size: 10, y: 740, bold: false },
    { text: address, size: 9, y: 724, bold: false },
    { text: '-----------------------------------------------------------------------', size: 10, y: 704, bold: false },
    { text: `FACTURA Nro: ${invoice.number}`, size: 13, y: 682, bold: true },
    { text: `Fecha de emision: ${invoice.date}`, size: 10, y: 662, bold: false },
    { text: `Estado: ${invoice.status.toUpperCase()}`, size: 10, y: 646, bold: false },
    { text: `Metodo de pago: ${invoice.paymentMethod}`, size: 10, y: 630, bold: false },
    { text: `Cliente: ${invoice.clientName}`, size: 11, y: 604, bold: true },
    { text: '-----------------------------------------------------------------------', size: 10, y: 584, bold: false },
    { text: 'DESCRIPCION DEL SERVICIO / PRODUCTO                             IMPORTE', size: 10, y: 564, bold: true },
    { text: `${invoice.concept.slice(0, 48).padEnd(50, ' ')}        S/ ${invoice.amount.toFixed(2)}`, size: 10, y: 540, bold: false },
    { text: '-----------------------------------------------------------------------', size: 10, y: 516, bold: false },
    { text: `SUBTOTAL:                                                 S/ ${(invoice.amount / 1.18).toFixed(2)}`, size: 10, y: 494, bold: false },
    { text: `IGV (18%):                                                S/ ${(invoice.amount - invoice.amount / 1.18).toFixed(2)}`, size: 10, y: 478, bold: false },
    { text: `TOTAL A PAGAR:                                            S/ ${invoice.amount.toFixed(2)}`, size: 13, y: 454, bold: true },
    { text: 'Gracias por confiar en nosotros. Generado con BarberFlow OS.', size: 9, y: 400, bold: false },
  ];

  const streamOps = lines
    .map((l) => `BT /${l.bold ? 'F2' : 'F1'} ${l.size} Tf 50 ${l.y} Td (${sanitizePdfText(l.text)}) Tj ET`)
    .join('\n');

  const objects: string[] = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >> endobj',
    `4 0 obj << /Length ${streamOps.length} >> stream\n${streamOps}\nendstream endobj`,
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Courier >> endobj',
    '6 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold >> endobj',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj + '\n';
  }
  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  const blob = new Blob([pdf], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${invoice.number}-${invoice.clientName.replace(/\s+/g, '_')}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
