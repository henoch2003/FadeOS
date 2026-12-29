export type ThemePresetId = 'oro-negro' | 'barber-pro' | 'barber-king' | 'mono-blanco' | 'noir-plata';

export type BusinessType = 'barberia' | 'spa' | 'salon';

export type PanelPaletteId =
  | 'oro-grafito'
  | 'carmesi-onix'
  | 'blanco-oro'
  | 'marfil-barber'
  | 'arena-espresso'
  | 'salvia-lino'
  | 'rosa-cuarzo'
  | 'jade-obsidiana'
  | 'lavanda-noche';

export interface PanelPaletteMeta {
  id: PanelPaletteId;
  category: 'barberia' | 'spa';
  mode: 'dark' | 'light';
  name: string;
  subtitle: string;
  accent: string;
  accentHover: string;
  accentSoft: string;
  accentBorder: string;
  accentText: string;
  textOnAccent: string;
  bg: string;
  sidebar: string;
  card: string;
  border: string;
}

export const PANEL_PALETTES: Record<PanelPaletteId, PanelPaletteMeta> = {
  // === BARBERÍA (2 Oscuras + 3 Claras) ===
  'oro-grafito': {
    id: 'oro-grafito',
    category: 'barberia',
    mode: 'dark',
    name: 'Oro & Grafito',
    subtitle: 'Oscura · Negro mate con acento dorado',
    accent: '#EAB308',
    accentHover: '#FACC15',
    accentSoft: 'rgba(234, 179, 8, 0.15)',
    accentBorder: 'rgba(234, 179, 8, 0.35)',
    accentText: '#FACC15',
    textOnAccent: '#09090B',
    bg: '#0B0B0D',
    sidebar: '#121215',
    card: '#18181B',
    border: '#27272A',
  },
  'carmesi-onix': {
    id: 'carmesi-onix',
    category: 'barberia',
    mode: 'dark',
    name: 'Carmesí & Ónix',
    subtitle: 'Oscura · Rojo barbería clásica sobre negro',
    accent: '#EF4444',
    accentHover: '#F87171',
    accentSoft: 'rgba(239, 68, 68, 0.16)',
    accentBorder: 'rgba(239, 68, 68, 0.40)',
    accentText: '#F87171',
    textOnAccent: '#FFFFFF',
    bg: '#0D0809',
    sidebar: '#150D0F',
    card: '#1D1316',
    border: '#342026',
  },
  'blanco-oro': {
    id: 'blanco-oro',
    category: 'barberia',
    mode: 'light',
    name: 'Blanco & Oro Real',
    subtitle: 'Clara · Blanco cálido con detalles dorados',
    accent: '#CA8A04',
    accentHover: '#A16207',
    accentSoft: 'rgba(202, 138, 4, 0.12)',
    accentBorder: 'rgba(202, 138, 4, 0.38)',
    accentText: '#A16207',
    textOnAccent: '#FFFFFF',
    bg: '#F7F5F0',
    sidebar: '#EFECE4',
    card: '#FFFFFF',
    border: '#E2DDD1',
  },
  'marfil-barber': {
    id: 'marfil-barber',
    category: 'barberia',
    mode: 'light',
    name: 'Marfil & Azul Barber',
    subtitle: 'Clara · Estilo clásico limpio con azul real',
    accent: '#1D4ED8',
    accentHover: '#1E40AF',
    accentSoft: 'rgba(29, 78, 216, 0.10)',
    accentBorder: 'rgba(29, 78, 216, 0.32)',
    accentText: '#1D4ED8',
    textOnAccent: '#FFFFFF',
    bg: '#F4F6FA',
    sidebar: '#E9EEF6',
    card: '#FFFFFF',
    border: '#D7E0EE',
  },
  'arena-espresso': {
    id: 'arena-espresso',
    category: 'barberia',
    mode: 'light',
    name: 'Arena & Espresso',
    subtitle: 'Clara · Tonos crema y cobre vintage',
    accent: '#B45309',
    accentHover: '#92400E',
    accentSoft: 'rgba(180, 83, 9, 0.11)',
    accentBorder: 'rgba(180, 83, 9, 0.34)',
    accentText: '#B45309',
    textOnAccent: '#FFFFFF',
    bg: '#FAF6F0',
    sidebar: '#F2E9DD',
    card: '#FFFFFF',
    border: '#E5D8C7',
  },

  // === SPA & ESTÉTICA (2 Claras + 2 Oscuras) ===
  'salvia-lino': {
    id: 'salvia-lino',
    category: 'spa',
    mode: 'light',
    name: 'Salvia & Lino',
    subtitle: 'Clara · Verde botánico relajante y limpio',
    accent: '#059669',
    accentHover: '#047857',
    accentSoft: 'rgba(5, 150, 105, 0.11)',
    accentBorder: 'rgba(5, 150, 105, 0.34)',
    accentText: '#047857',
    textOnAccent: '#FFFFFF',
    bg: '#F3F8F5',
    sidebar: '#E7F1EC',
    card: '#FFFFFF',
    border: '#D2E4DB',
  },
  'rosa-cuarzo': {
    id: 'rosa-cuarzo',
    category: 'spa',
    mode: 'light',
    name: 'Rosa Cuarzo & Perla',
    subtitle: 'Clara · Estética suave con acento rosa',
    accent: '#DB2777',
    accentHover: '#BE185D',
    accentSoft: 'rgba(219, 39, 119, 0.10)',
    accentBorder: 'rgba(219, 39, 119, 0.32)',
    accentText: '#BE185D',
    textOnAccent: '#FFFFFF',
    bg: '#FDF6F9',
    sidebar: '#F8EAF0',
    card: '#FFFFFF',
    border: '#EED6E1',
  },
  'jade-obsidiana': {
    id: 'jade-obsidiana',
    category: 'spa',
    mode: 'dark',
    name: 'Jade & Obsidiana',
    subtitle: 'Oscura · Spa nocturno verde jade elegante',
    accent: '#14B8A6',
    accentHover: '#2DD4BF',
    accentSoft: 'rgba(20, 184, 166, 0.16)',
    accentBorder: 'rgba(20, 184, 166, 0.38)',
    accentText: '#2DD4BF',
    textOnAccent: '#042F2E',
    bg: '#071110',
    sidebar: '#0C1A19',
    card: '#112422',
    border: '#1E3A37',
  },
  'lavanda-noche': {
    id: 'lavanda-noche',
    category: 'spa',
    mode: 'dark',
    name: 'Lavanda & Noche',
    subtitle: 'Oscura · Estética premium tonos lavanda',
    accent: '#A855F7',
    accentHover: '#C084FC',
    accentSoft: 'rgba(168, 85, 247, 0.16)',
    accentBorder: 'rgba(168, 85, 247, 0.38)',
    accentText: '#C084FC',
    textOnAccent: '#FFFFFF',
    bg: '#0D0914',
    sidebar: '#140E1F',
    card: '#1C152A',
    border: '#2F2445',
  },
};

export interface TenantTheme {
  preset: ThemePresetId;
  panelPalette: PanelPaletteId;
  accentColor: string;
  bgColor: string;
  bgImageUrl: string;
  bgBlur: number; // 0 - 32 px
  bgOverlay: number; // 25 - 92 %
  textColor: string;
  surfaceMode: 'dark' | 'light';
  businessType?: BusinessType;
  cardSubtitle?: string;
  cardBio?: string;
}

export interface ThemePresetMeta {
  id: ThemePresetId;
  name: string;
  subtitle: string;
  theme: TenantTheme;
}

export const THEME_PRESETS: Record<ThemePresetId, ThemePresetMeta> = {
  'oro-negro': {
    id: 'oro-negro',
    name: 'Royal Cut · Negro & Oro',
    subtitle: 'Lujo oscuro mate con bordes y acentos dorados',
    theme: {
      preset: 'oro-negro',
      panelPalette: 'oro-grafito',
      accentColor: '#D9AA4F',
      bgColor: '#070709',
      bgImageUrl: '',
      bgBlur: 16,
      bgOverlay: 74,
      textColor: '#F7F3E8',
      surfaceMode: 'dark',
    },
  },
  'barber-pro': {
    id: 'barber-pro',
    name: 'Barber Pro · Blanco Tricolor',
    subtitle: 'Estilo clásico mate claro con detalles azul y rojo',
    theme: {
      preset: 'barber-pro',
      panelPalette: 'marfil-barber',
      accentColor: '#1E3A8A',
      bgColor: '#F2F3F7',
      bgImageUrl: '',
      bgBlur: 16,
      bgOverlay: 78,
      textColor: '#0F172A',
      surfaceMode: 'light',
    },
  },
  'barber-king': {
    id: 'barber-king',
    name: 'Barber King · Azul Neón',
    subtitle: 'Negro nocturno mate con brillo y bordes azul neón',
    theme: {
      preset: 'barber-king',
      panelPalette: 'oro-grafito',
      accentColor: '#38BDF8',
      bgColor: '#060B14',
      bgImageUrl: '',
      bgBlur: 16,
      bgOverlay: 74,
      textColor: '#F1F5F9',
      surfaceMode: 'dark',
    },
  },
  'mono-blanco': {
    id: 'mono-blanco',
    name: 'Minimalista · Blanco & Negro',
    subtitle: 'Fondo blanco puro con íconos negros y botones limpios',
    theme: {
      preset: 'mono-blanco',
      panelPalette: 'blanco-oro',
      accentColor: '#09090B',
      bgColor: '#FFFFFF',
      bgImageUrl: '',
      bgBlur: 12,
      bgOverlay: 84,
      textColor: '#09090B',
      surfaceMode: 'light',
    },
  },
  'noir-plata': {
    id: 'noir-plata',
    name: 'Noir Plata · Negro & Blanco',
    subtitle: 'Negro elegante con franjas plata y botones con borde luminoso',
    theme: {
      preset: 'noir-plata',
      panelPalette: 'oro-grafito',
      accentColor: '#F4F4F5',
      bgColor: '#060608',
      bgImageUrl: '',
      bgBlur: 16,
      bgOverlay: 76,
      textColor: '#FFFFFF',
      surfaceMode: 'dark',
    },
  },
};

export const DEFAULT_THEME: TenantTheme = THEME_PRESETS['oro-negro'].theme;

function cleanHex(val: unknown, fallback: string): string {
  const s = String(val || '').trim();
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s : fallback;
}

export function normalizeTheme(raw: unknown): TenantTheme {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const presetRaw = String(obj.preset || 'oro-negro') as ThemePresetId;
  const preset: ThemePresetId =
    presetRaw in THEME_PRESETS ? presetRaw : 'oro-negro';
  const base = THEME_PRESETS[preset].theme;
  const palRaw = String(obj.panelPalette || 'oro-grafito') as PanelPaletteId;
  const panelPalette: PanelPaletteId =
    palRaw in PANEL_PALETTES ? palRaw : 'oro-grafito';
  const surfaceMode = obj.surfaceMode === 'light' || obj.surfaceMode === 'dark'
    ? obj.surfaceMode
    : base.surfaceMode;
  const bgBlur = Math.min(32, Math.max(0, Number.isFinite(Number(obj.bgBlur)) ? Number(obj.bgBlur) : base.bgBlur));
  const bgOverlay = Math.min(94, Math.max(20, Number.isFinite(Number(obj.bgOverlay)) ? Number(obj.bgOverlay) : base.bgOverlay));

  return {
    preset,
    panelPalette,
    accentColor: cleanHex(obj.accentColor, base.accentColor),
    bgColor: cleanHex(obj.bgColor, base.bgColor),
    bgImageUrl: String(obj.bgImageUrl || '').trim(),
    bgBlur,
    bgOverlay,
    textColor: surfaceMode === 'light' ? '#0F172A' : '#F7F3E8',
    surfaceMode,
    businessType:
      obj.businessType === 'spa' || obj.businessType === 'salon' || obj.businessType === 'barberia'
        ? obj.businessType
        : 'barberia',
    cardSubtitle: String(obj.cardSubtitle || '').trim().slice(0, 80),
    cardBio: String(obj.cardBio || '').trim().slice(0, 180),
  };
}

export interface BusinessCopy {
  type: BusinessType;
  label: string;
  sidebarLabel: string;
  staffSingular: string;
  staffPlural: string;
  chosenStaff: string;
  chooseStaff: string;
  anyStaff: string;
  defaultSubtitle: string;
  defaultBio: string;
  bookSubtitle: string;
  storeSubtitle: string;
}

export function getBusinessCopy(input?: BusinessType | TenantTheme | null): BusinessCopy {
  const bt: BusinessType =
    typeof input === 'string'
      ? input
      : input && typeof input === 'object' && (input.businessType === 'spa' || input.businessType === 'salon')
        ? input.businessType
        : 'barberia';

  if (bt === 'spa') {
    return {
      type: 'spa',
      label: 'Spa & Estética',
      sidebarLabel: 'Mi Spa & Estética',
      staffSingular: 'Especialista',
      staffPlural: 'Especialistas',
      chosenStaff: 'Especialista elegida',
      chooseStaff: 'Elige tu especialista',
      anyStaff: 'Cualquier especialista',
      defaultSubtitle: 'BELLEZA · SPA · BIENESTAR',
      defaultBio: 'Salón de belleza y spa profesional.',
      bookSubtitle: 'Agenda tu cita fácilmente',
      storeSubtitle: 'Tratamientos, cremas y productos',
    };
  }
  if (bt === 'salon') {
    return {
      type: 'salon',
      label: 'Salón de Belleza',
      sidebarLabel: 'Mi Salón',
      staffSingular: 'Estilista',
      staffPlural: 'Estilistas',
      chosenStaff: 'Estilista elegido',
      chooseStaff: 'Elige tu estilista',
      anyStaff: 'Cualquier estilista',
      defaultSubtitle: 'CABELLO · ESTILO · BELLEZA',
      defaultBio: 'Salón de belleza profesional.',
      bookSubtitle: 'Agenda tu cita fácilmente',
      storeSubtitle: 'Productos de cuidado y belleza',
    };
  }
  return {
    type: 'barberia',
    label: 'Barbería',
    sidebarLabel: 'Mi Barbería',
    staffSingular: 'Barbero',
    staffPlural: 'Barberos',
    chosenStaff: 'Barbero elegido',
    chooseStaff: 'Elige tu barbero',
    anyStaff: 'Cualquier barbero',
    defaultSubtitle: 'CORTE · BARBA · ESTILO',
    defaultBio: 'Barbería profesional.',
    bookSubtitle: 'Agenda tu corte fácilmente',
    storeSubtitle: 'Pomadas, aceites y productos',
  };
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : '#070709';
  const r = parseInt(clean.slice(1, 3), 16);
  const g = parseInt(clean.slice(3, 5), 16);
  const b = parseInt(clean.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
