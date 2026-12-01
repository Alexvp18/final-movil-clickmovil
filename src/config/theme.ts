// ─────────────────────────────────────────────────────────────
//  Sistema de diseño ClickMóvil — colores, espaciado y tipografía
//  Todos los componentes y pantallas leen de aquí para mantener
//  consistencia visual en toda la app.
// ─────────────────────────────────────────────────────────────
import { Platform } from 'react-native';

export const colors = {
  primary: '#0449C4',
  primaryDark: '#032F80',
  primaryDeep: '#061A4A',
  primarySoft: '#E8EFFD',
  accent: '#00C2FF',
  accentWarm: '#FF7A1A',
  accentWarmSoft: '#FFF1E6',

  background: '#F4F6FB',
  surface: '#FFFFFF',
  surfaceMuted: '#F8FAFD',
  border: '#E3E8F2',

  text: '#0F172A',
  textSoft: '#475569',
  textMuted: '#94A3B8',
  textOnPrimary: '#FFFFFF',

  success: '#16A34A',
  successSoft: '#DCFCE7',
  warning: '#D97706',
  warningSoft: '#FEF3C7',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  info: '#0284C7',
  infoSoft: '#E0F2FE',
  purple: '#7C3AED',
  purpleSoft: '#EDE9FE',
};

export const gradients = {
  hero: ['#061A4A', '#0449C4', '#1E6BFF'] as const,
  promo: ['#FF7A1A', '#FF3D71'] as const,
  cool: ['#0449C4', '#00C2FF'] as const,
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 };

export const radius = { sm: 8, md: 12, lg: 16, xl: 22, pill: 999 };

export const font = {
  h1: { fontSize: 26, fontWeight: '800' as const, color: colors.text },
  h2: { fontSize: 20, fontWeight: '800' as const, color: colors.text },
  h3: { fontSize: 16, fontWeight: '700' as const, color: colors.text },
  body: { fontSize: 14, color: colors.textSoft },
  small: { fontSize: 12, color: colors.textMuted },
  label: {
    fontSize: 11,
    fontWeight: '700' as const,
    color: colors.textMuted,
    letterSpacing: 0.8,
  },
};

export const shadow = Platform.select({
  web: { boxShadow: '0 6px 20px rgba(15, 23, 42, 0.08)' },
  default: {
    shadowColor: '#0F172A',
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
}) as object;

export const formatoSoles = (monto: number) =>
  `S/ ${monto.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const formatoFecha = (ms: number) =>
  new Date(ms).toLocaleString('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
