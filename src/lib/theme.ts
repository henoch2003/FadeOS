export type ThemePresetId = 'oro-negro' | 'barber-pro' | 'barber-king';

export interface TenantTheme {
  preset: ThemePresetId;
  accentColor: string;
  bgColor: string;
  bgImageUrl: string;
  bgBlur: number; // 0 - 32 px
  bgOverlay: number; // 25 - 92 %
  textColor: string;
  surfaceMode: 'dark' | 'light';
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
      accentColor: '#38BDF8',
      bgColor: '#060B14',
      bgImageUrl: '',
      bgBlur: 16,
      bgOverlay: 74,
      textColor: '#F1F5F9',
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
  const surfaceMode = obj.surfaceMode === 'light' || obj.surfaceMode === 'dark'
    ? obj.surfaceMode
    : base.surfaceMode;
  const bgBlur = Math.min(32, Math.max(0, Number.isFinite(Number(obj.bgBlur)) ? Number(obj.bgBlur) : base.bgBlur));
  const bgOverlay = Math.min(94, Math.max(20, Number.isFinite(Number(obj.bgOverlay)) ? Number(obj.bgOverlay) : base.bgOverlay));

  return {
    preset,
    accentColor: cleanHex(obj.accentColor, base.accentColor),
    bgColor: cleanHex(obj.bgColor, base.bgColor),
    bgImageUrl: String(obj.bgImageUrl || '').trim(),
    bgBlur,
    bgOverlay,
    textColor: surfaceMode === 'light' ? '#0F172A' : '#F7F3E8',
    surfaceMode,
  };
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : '#070709';
  const r = parseInt(clean.slice(1, 3), 16);
  const g = parseInt(clean.slice(3, 5), 16);
  const b = parseInt(clean.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
