export interface TenantModules {
  perfilComercial: boolean;
  reservas: boolean;
  catalogo: boolean;
  tienda: boolean;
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
  equipo: true,
  facturacion: true,
  clientes: true,
  agenteIa: false,
  marketing: false,
};

export const MODULE_ITEMS: Array<{ key: keyof TenantModules; label: string; group: 'Público' | 'Gestión' | 'PRO' }> = [
  { key: 'perfilComercial', label: 'Perfil Comercial', group: 'Público' },
  { key: 'reservas', label: 'Sistema de Reservas', group: 'Público' },
  { key: 'catalogo', label: 'Catálogo de Cortes', group: 'Público' },
  { key: 'tienda', label: 'Tienda Online', group: 'Público' },
  { key: 'equipo', label: 'Equipo y Comisiones', group: 'Gestión' },
  { key: 'facturacion', label: 'Facturación PDF', group: 'Gestión' },
  { key: 'clientes', label: 'CRM Clientes', group: 'Gestión' },
  { key: 'agenteIa', label: 'Agente IA', group: 'PRO' },
  { key: 'marketing', label: 'Marketing', group: 'PRO' },
];

export function normalizeModules(raw: unknown): TenantModules {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    perfilComercial: typeof obj.perfilComercial === 'boolean' ? obj.perfilComercial : true,
    reservas: typeof obj.reservas === 'boolean' ? obj.reservas : true,
    catalogo: typeof obj.catalogo === 'boolean' ? obj.catalogo : true,
    tienda: typeof obj.tienda === 'boolean' ? obj.tienda : true,
    equipo: typeof obj.equipo === 'boolean' ? obj.equipo : true,
    facturacion: typeof obj.facturacion === 'boolean' ? obj.facturacion : true,
    clientes: typeof obj.clientes === 'boolean' ? obj.clientes : true,
    agenteIa: typeof obj.agenteIa === 'boolean' ? obj.agenteIa : true,
    marketing: typeof obj.marketing === 'boolean' ? obj.marketing : true,
  };
}
