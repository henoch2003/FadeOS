'use client';

import React, { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import { X, Upload, Download, FileSpreadsheet, CheckCircle2, AlertCircle } from 'lucide-react';

export type ImportMode = 'products' | 'services';

export interface ImportedProductRow {
  name: string;
  category: string;
  price: number;
  stock: number;
  description: string;
  tag: string;
  imageUrl: string;
  active: boolean;
}

export interface ImportedServiceRow {
  name: string;
  category: string;
  price: number;
  durationMin: number;
  description: string;
  imageUrl: string;
  popular: boolean;
  active: boolean;
}

function normalizeHeader(raw: string): string {
  return String(raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function parseBool(val: unknown, defaultVal: boolean): boolean {
  if (val === undefined || val === null || String(val).trim() === '') return defaultVal;
  const s = String(val).trim().toLowerCase();
  if (s === 'no' || s === 'false' || s === '0' || s === 'oculto' || s === 'inactivo') return false;
  if (s === 'si' || s === 'sí' || s === 'true' || s === '1' || s === 'visible' || s === 'activo') return true;
  return defaultVal;
}

function parseNum(val: unknown, fallback: number): number {
  if (val === undefined || val === null || String(val).trim() === '') return fallback;
  const cleaned = String(val).replace(/[^\d.,-]/g, '').replace(',', '.');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : fallback;
}

export function downloadExcelTemplate(mode: ImportMode) {
  const wb = XLSX.utils.book_new();

  if (mode === 'products') {
    const rows = [
      {
        Nombre: 'Aceite de Argán 50ml',
        Categoria: 'Cabello',
        Precio: 45,
        Stock: 20,
        Descripcion: 'Hidratación profunda y brillo natural sin grasa.',
        Etiqueta: 'Nuevo',
        ImagenURL: '',
        Activo: 'SI',
      },
      {
        Nombre: 'Esmalte Semipermanente Gel',
        Categoria: 'Manicure y Pedicure',
        Precio: 28,
        Stock: 35,
        Descripcion: 'Larga duración hasta 21 días, secado UV/LED.',
        Etiqueta: 'Top Ventas',
        ImagenURL: '',
        Activo: 'SI',
      },
      {
        Nombre: 'Serum Facial Vitamina C',
        Categoria: 'Faciales',
        Precio: 65,
        Stock: 12,
        Descripcion: '',
        Etiqueta: '',
        ImagenURL: '',
        Activo: 'SI',
      },
    ];
    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = [
      { wch: 28 },
      { wch: 22 },
      { wch: 12 },
      { wch: 10 },
      { wch: 40 },
      { wch: 16 },
      { wch: 36 },
      { wch: 10 },
    ];
    XLSX.utils.book_append_sheet(wb, ws, 'Productos');

    const guide = [
      { Columna: 'Nombre', Obligatorio: 'SI', Descripcion: 'Nombre del producto (las filas sin nombre se omiten).' },
      { Columna: 'Categoria', Obligatorio: 'NO', Descripcion: 'Categoría o sección (ej. Cabello, Faciales, Barba, Accesorios). Si se deja vacío usa "General".' },
      { Columna: 'Precio', Obligatorio: 'NO', Descripcion: 'Precio en S/ (solo número, ej. 45 o 29.90).' },
      { Columna: 'Stock', Obligatorio: 'NO', Descripcion: 'Unidades disponibles (número entero, por defecto 0).' },
      { Columna: 'Descripcion', Obligatorio: 'NO', Descripcion: 'Descripción opcional. Si queda vacía no se muestra texto extra.' },
      { Columna: 'Etiqueta', Obligatorio: 'NO', Descripcion: 'Badge opcional (ej. Nuevo, Top Ventas, Oferta).' },
      { Columna: 'ImagenURL', Obligatorio: 'NO', Descripcion: 'Enlace directo https://... de la imagen del producto (opcional).' },
      { Columna: 'Activo', Obligatorio: 'NO', Descripcion: 'SI para mostrarlo en tienda, NO para dejarlo oculto (por defecto SI).' },
    ];
    const wsGuide = XLSX.utils.json_to_sheet(guide);
    wsGuide['!cols'] = [{ wch: 16 }, { wch: 14 }, { wch: 70 }];
    XLSX.utils.book_append_sheet(wb, wsGuide, 'Instrucciones');

    XLSX.writeFile(wb, 'Plantilla-Productos-FadeOS.xlsx');
  } else {
    const rows = [
      {
        Nombre: 'Gel',
        Seccion: 'Manicure y Pedicure',
        Precio: 20,
        Minutos: 35,
        Descripcion: '',
        ImagenURL: '',
        Popular: 'NO',
        Activo: 'SI',
      },
      {
        Nombre: 'Lifting Coreano',
        Seccion: 'Pestañas y Cejas',
        Precio: 70,
        Minutos: 50,
        Descripcion: 'Realce natural de pestañas con keratina.',
        ImagenURL: '',
        Popular: 'SI',
        Activo: 'SI',
      },
      {
        Nombre: 'Tinte',
        Seccion: 'Cabello',
        Precio: 0,
        Minutos: 60,
        Descripcion: '',
        ImagenURL: '',
        Popular: 'NO',
        Activo: 'SI',
      },
    ];
    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = [
      { wch: 28 },
      { wch: 24 },
      { wch: 12 },
      { wch: 10 },
      { wch: 40 },
      { wch: 36 },
      { wch: 10 },
      { wch: 10 },
    ];
    XLSX.utils.book_append_sheet(wb, ws, 'Servicios');

    const guide = [
      { Columna: 'Nombre', Obligatorio: 'SI', Descripcion: 'Nombre del servicio (las filas sin nombre se omiten).' },
      { Columna: 'Seccion', Obligatorio: 'NO', Descripcion: 'Sección del catálogo (ej. Manicure y Pedicure, Faciales, Cabello, Cortes).' },
      { Columna: 'Precio', Obligatorio: 'NO', Descripcion: 'Precio en S/. Pon 0 si quieres que diga "A consultar".' },
      { Columna: 'Minutos', Obligatorio: 'NO', Descripcion: 'Duración estimada en minutos (por defecto 30).' },
      { Columna: 'Descripcion', Obligatorio: 'NO', Descripcion: 'Descripción opcional. Si queda vacía no se muestra nada.' },
      { Columna: 'ImagenURL', Obligatorio: 'NO', Descripcion: 'Enlace directo https://... de la foto (opcional).' },
      { Columna: 'Popular', Obligatorio: 'NO', Descripcion: 'SI para destacarlo como "Más pedido", NO por defecto.' },
      { Columna: 'Activo', Obligatorio: 'NO', Descripcion: 'SI para mostrarlo en el catálogo, NO para ocultarlo (por defecto SI).' },
    ];
    const wsGuide = XLSX.utils.json_to_sheet(guide);
    wsGuide['!cols'] = [{ wch: 16 }, { wch: 14 }, { wch: 70 }];
    XLSX.utils.book_append_sheet(wb, wsGuide, 'Instrucciones');

    XLSX.writeFile(wb, 'Plantilla-Servicios-FadeOS.xlsx');
  }
}

interface ExcelBulkImportModalProps {
  mode: ImportMode;
  tenantId: string;
  onClose: () => void;
  onImported: (createdItems: Record<string, unknown>[], count: number) => void;
}

export default function ExcelBulkImportModal({
  mode,
  tenantId,
  onClose,
  onImported,
}: ExcelBulkImportModalProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [fileName, setFileName] = useState('');
  const [productRows, setProductRows] = useState<ImportedProductRow[]>([]);
  const [serviceRows, setServiceRows] = useState<ImportedServiceRow[]>([]);
  const [skippedCount, setSkippedCount] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isProducts = mode === 'products';
  const parsedCount = isProducts ? productRows.length : serviceRows.length;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg('');
    setSkippedCount(0);
    setProductRows([]);
    setServiceRows([]);

    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = ev.target?.result;
        if (!data) {
          setErrorMsg('No se pudo leer el archivo seleccionado.');
          return;
        }
        const wb = XLSX.read(data, { type: 'array' });
        const firstSheetName = wb.SheetNames[0];
        if (!firstSheetName) {
          setErrorMsg('El archivo no contiene hojas de cálculo.');
          return;
        }
        const sheet = wb.Sheets[firstSheetName];
        const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
        if (!rawRows.length) {
          setErrorMsg('La primera hoja del archivo está vacía.');
          return;
        }

        let skipped = 0;
        if (isProducts) {
          const parsed: ImportedProductRow[] = [];
          for (let i = 0; i < rawRows.length; i++) {
            const raw = rawRows[i];
            const map: Record<string, unknown> = {};
            const keys = Object.keys(raw);
            for (let k = 0; k < keys.length; k++) {
              map[normalizeHeader(keys[k])] = raw[keys[k]];
            }
            const name = String(map.nombre || map.producto || map.name || map.titulo || '').trim();
            if (!name) {
              skipped++;
              continue;
            }
            const category = String(map.categoria || map.seccion || map.category || 'General').trim() || 'General';
            const price = Math.max(0, parseNum(map.precio || map.precios || map.price || map.valor, 0));
            const stock = Math.max(0, Math.trunc(parseNum(map.stock || map.cantidad || map.inventario, 0)));
            const description = String(map.descripcion || map.detalle || map.description || '').trim();
            const tag = String(map.etiqueta || map.tag || map.badge || '').trim();
            const imageUrl = String(map.imagenurl || map.imagen || map.foto || map.urlimagen || map.imageurl || '').trim();
            const active = parseBool(map.activo !== undefined ? map.activo : map.visible, true);

            parsed.push({ name, category, price, stock, description, tag, imageUrl, active });
          }
          if (!parsed.length) {
            setErrorMsg('No se encontraron filas válidas. Asegúrate de usar la columna "Nombre".');
            return;
          }
          setProductRows(parsed.slice(0, 500));
          setSkippedCount(skipped);
        } else {
          const parsed: ImportedServiceRow[] = [];
          for (let i = 0; i < rawRows.length; i++) {
            const raw = rawRows[i];
            const map: Record<string, unknown> = {};
            const keys = Object.keys(raw);
            for (let k = 0; k < keys.length; k++) {
              map[normalizeHeader(keys[k])] = raw[keys[k]];
            }
            const name = String(map.nombre || map.servicio || map.name || map.titulo || '').trim();
            if (!name) {
              skipped++;
              continue;
            }
            const category = String(map.seccion || map.categoria || map.category || 'Servicios').trim() || 'Servicios';
            const price = Math.max(0, parseNum(map.precio || map.precios || map.price || map.valor, 0));
            const durationMin = Math.max(5, Math.trunc(parseNum(map.minutos || map.duracion || map.durationmin || map.tiempo, 30)));
            const description = String(map.descripcion || map.detalle || map.description || '').trim();
            const imageUrl = String(map.imagenurl || map.imagen || map.foto || map.urlimagen || map.imageurl || '').trim();
            const popular = parseBool(map.popular !== undefined ? map.popular : map.destacado, false);
            const active = parseBool(map.activo !== undefined ? map.activo : map.visible, true);

            parsed.push({ name, category, price, durationMin, description, imageUrl, popular, active });
          }
          if (!parsed.length) {
            setErrorMsg('No se encontraron filas válidas. Asegúrate de usar la columna "Nombre".');
            return;
          }
          setServiceRows(parsed.slice(0, 500));
          setSkippedCount(skipped);
        }
      } catch (err) {
        console.error('[ExcelBulkImportModal parse]', err);
        setErrorMsg('No se pudo procesar el archivo. Verifica que sea un Excel (.xlsx, .xls) o CSV válido.');
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleConfirmImport = async () => {
    if (!parsedCount || submitting) return;
    setSubmitting(true);
    setErrorMsg('');
    try {
      const endpoint = isProducts ? '/api/products' : '/api/services';
      const items = isProducts ? productRows : serviceRows;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'bulk_import',
          tenantId,
          items,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data?.error || `Error al importar (${res.status}).`);
        setSubmitting(false);
        return;
      }
      onImported(Array.isArray(data.items) ? data.items : [], Number(data.count) || items.length);
      onClose();
    } catch {
      setErrorMsg('Error de conexión al guardar la importación.');
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-2xl border border-[#27272A] bg-[#18181B] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#27272A] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                {isProducts ? 'Importar Productos por Excel' : 'Importar Servicios por Excel'}
              </h3>
              <p className="text-xs text-zinc-400">
                Descarga la plantilla oficial, llénala en Excel y súbela para cargar todo en segundos.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-zinc-400 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Paso 1: Descargar plantilla */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#27272A] bg-[#121215] p-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-yellow-400">Paso 1</p>
              <p className="mt-0.5 text-sm font-semibold text-white">Descarga la plantilla Excel (.xlsx)</p>
              <p className="text-xs text-zinc-400">
                Incluye columnas listas, filas de ejemplo y una hoja de instrucciones.
              </p>
            </div>
            <button
              type="button"
              onClick={() => downloadExcelTemplate(mode)}
              className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 px-4 py-2 text-xs font-bold text-emerald-300 cursor-pointer"
            >
              <Download className="h-4 w-4" />
              Descargar Plantilla (.xlsx)
            </button>
          </div>

          {/* Paso 2: Subir archivo */}
          <div className="rounded-xl border border-dashed border-[#3F3F46] bg-[#121215] p-5 text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-yellow-400">Paso 2</p>
            <p className="mt-1 text-sm font-semibold text-white">Sube tu archivo Excel o CSV</p>
            <p className="mt-0.5 text-xs text-zinc-400">Formatos soportados: .xlsx, .xls, .csv (hasta 500 filas por carga)</p>
            <input
              ref={fileRef}
              type="file"
              accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
              onChange={handleFileChange}
              className="hidden"
            />
            <div className="mt-4 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-lg bg-[#EAB308] hover:bg-[#FACC15] px-4 py-2 text-xs font-bold text-zinc-950 cursor-pointer"
              >
                <Upload className="h-4 w-4" />
                {fileName ? 'Cambiar archivo' : 'Seleccionar archivo Excel'}
              </button>
              {fileName && (
                <span className="text-xs font-medium text-zinc-300 truncate max-w-[260px]">
                  {fileName}
                </span>
              )}
            </div>
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Vista previa */}
          {parsedCount > 0 && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>
                    {parsedCount} {isProducts ? 'productos' : 'servicios'} listos para importar
                  </span>
                </div>
                {skippedCount > 0 && (
                  <span className="text-xs text-amber-400">
                    {skippedCount} fila(s) omitida(s) por no tener nombre
                  </span>
                )}
              </div>

              <div className="max-h-60 overflow-auto rounded-xl border border-[#27272A]">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-[#121215] text-zinc-400 border-b border-[#27272A]">
                    <tr>
                      <th className="px-3 py-2">#</th>
                      <th className="px-3 py-2">Nombre</th>
                      <th className="px-3 py-2">{isProducts ? 'Categoría' : 'Sección'}</th>
                      <th className="px-3 py-2">Precio</th>
                      <th className="px-3 py-2">{isProducts ? 'Stock' : 'Min'}</th>
                      <th className="px-3 py-2">Foto</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#27272A] text-zinc-200">
                    {isProducts
                      ? productRows.slice(0, 50).map((r, idx) => (
                          <tr key={idx} className="hover:bg-white/[0.02]">
                            <td className="px-3 py-2 text-zinc-500">{idx + 1}</td>
                            <td className="px-3 py-2 font-semibold text-white">{r.name}</td>
                            <td className="px-3 py-2">{r.category}</td>
                            <td className="px-3 py-2 text-yellow-400">S/ {r.price.toFixed(2)}</td>
                            <td className="px-3 py-2">{r.stock}</td>
                            <td className="px-3 py-2">{r.imageUrl ? 'Sí' : '—'}</td>
                          </tr>
                        ))
                      : serviceRows.slice(0, 50).map((r, idx) => (
                          <tr key={idx} className="hover:bg-white/[0.02]">
                            <td className="px-3 py-2 text-zinc-500">{idx + 1}</td>
                            <td className="px-3 py-2 font-semibold text-white">{r.name}</td>
                            <td className="px-3 py-2">{r.category}</td>
                            <td className="px-3 py-2 text-yellow-400">
                              {r.price > 0 ? `S/ ${r.price.toFixed(2)}` : 'A consultar'}
                            </td>
                            <td className="px-3 py-2">{r.durationMin} min</td>
                            <td className="px-3 py-2">{r.imageUrl ? 'Sí' : '—'}</td>
                          </tr>
                        ))}
                  </tbody>
                </table>
                {parsedCount > 50 && (
                  <p className="bg-[#121215] px-3 py-2 text-center text-[11px] text-zinc-400">
                    Mostrando los primeros 50 de {parsedCount} registros...
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 border-t border-[#27272A] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#27272A] px-4 py-2 text-xs text-zinc-300 hover:text-white cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={!parsedCount || submitting}
            onClick={handleConfirmImport}
            className="rounded-lg bg-[#EAB308] hover:bg-[#FACC15] disabled:opacity-40 disabled:cursor-not-allowed px-4 py-2 text-xs font-bold text-zinc-950 cursor-pointer"
          >
            {submitting
              ? 'Importando...'
              : `Importar ${parsedCount || ''} ${isProducts ? 'productos' : 'servicios'}`}
          </button>
        </div>
      </div>
    </div>
  );
}
