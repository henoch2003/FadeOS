export interface TenantModules {
  perfilComercial: boolean;
  reservas: boolean;
  catalogo: boolean;
  tienda: boolean;
  fidelizacion: boolean;
  resenas: boolean;
  equipo: boolean;
  facturacion: boolean;
  clientes: boolean;
  agenteIa: boolean;
  marketing: boolean;
}

export const DEFAULT_MODULES: TenantModules = {
  perfilComercial: true,
  reservas: true,
  catalogo: true,
  tienda: true,
  fidelizacion: true,
  resenas: true,
  equipo: true,
  facturacion: true,
  clientes: true,
  agenteIa: true,
  marketing: true,
};

export const BASIC_MODULES: TenantModules = {
  perfilComercial: true,
  reservas: true,
  catalogo: true,
  tienda: false,
  fidelizacion: true,
  resenas: true,
  equipo: true,
  facturacion: true,
  clientes: true,
  agenteIa: false,
  marketing: false,
};

export const MODULE_ITEMS: Array<{
  key: keyof TenantModules;
  label: string;
  description: string;
  group: 'publico' | 'gestion';
}> = [
  { key: 'perfilComercial', label: 'Perfil Comercial', description: 'Link público de barbería con redes', group: 'publico' },
  { key: 'reservas', label: 'Sistema de Reservas', description: 'Flujo animado de citas online', group: 'publico' },
  { key: 'catalogo', label: 'Catálogo de Cortes', description: 'Servicios con fotos y precios', group: 'publico' },
  { key: 'tienda', label: 'Tienda Online', description: 'Productos de barbería con carrito', group: 'publico' },
  { key: 'fidelizacion', label: 'Fidelización (Sellos + NFC)', description: 'Tarjeta digital de sellos, QR y NFC', group: 'publico' },
  { key: 'resenas', label: 'Reseñas Google', description: 'Estrellas 4-5★ a Google Maps + alertas privadas', group: 'publico' },
  { key: 'equipo', label: 'Equipo y Comisiones', description: 'Barberos, asistencia y pagos', group: 'gestion' },
  { key: 'facturacion', label: 'Facturación PDF', description: 'Comprobantes y control de caja', group: 'gestion' },
  { key: 'clientes', label: 'CRM Clientes', description: 'Historial y seguimiento', group: 'gestion' },
  { key: 'agenteIa', label: 'Agente IA', description: 'Automatización WhatsApp + n8n', group: 'gestion' },
  { key: 'marketing', label: 'Marketing', description: 'Campañas y cupones', group: 'gestion' },
];

export function normalizeModules(raw: unknown): TenantModules {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    perfilComercial: obj.perfilComercial !== false,
    reservas: obj.reservas !== false,
    catalogo: obj.catalogo !== false,
    tienda: obj.tienda !== false,
    fidelizacion: obj.fidelizacion !== false,
    resenas: obj.resenas !== false,
    equipo: obj.equipo !== false,
    facturacion: obj.facturacion !== false,
    clientes: obj.clientes !== false,
    agenteIa: obj.agenteIa !== false,
    marketing: obj.marketing !== false,
  };
}
