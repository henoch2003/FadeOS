'use client';

import React from 'react';
import { Download, Printer } from 'lucide-react';

export default function PrintBoletaButton() {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => window.print()}
        className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-950 px-4 py-2 text-xs font-bold text-white hover:bg-zinc-800 cursor-pointer"
      >
        <Download className="h-3.5 w-3.5" />
        Descargar PDF / Imprimir
      </button>
      <button
        type="button"
        onClick={() => window.print()}
        title="Imprimir ticket"
        className="inline-flex items-center justify-center rounded-xl border border-zinc-300 bg-white p-2 text-zinc-800 hover:bg-zinc-100 cursor-pointer"
      >
        <Printer className="h-4 w-4" />
      </button>
    </div>
  );
}
