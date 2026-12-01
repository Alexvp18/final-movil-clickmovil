import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableOpacityProps,
  ViewStyle,
} from 'react-native';
import { colors, radius } from '@/config/theme';

type Variante = 'primario' | 'secundario' | 'outline' | 'fantasma' | 'peligro';

interface AppButtonProps extends Omit<TouchableOpacityProps, 'style'> {
  titulo: string;
  variante?: Variante;
  icono?: keyof typeof Ionicons.glyphMap;
  cargando?: boolean;
  compacto?: boolean;
  style?: ViewStyle;
}

const PALETA: Record<Variante, { bg: string; fg: string; borde: string }> = {
  primario: { bg: colors.primary, fg: colors.textOnPrimary, borde: colors.primary },
  secundario: { bg: colors.primarySoft, fg: colors.primary, borde: colors.primarySoft },
  outline: { bg: 'transparent', fg: colors.primary, borde: colors.primary },
  fantasma: { bg: 'transparent', fg: colors.textSoft, borde: 'transparent' },
  peligro: { bg: colors.dangerSoft, fg: colors.danger, borde: colors.dangerSoft },
};

/** Botón reutilizable con variantes, ícono y estado de carga. */
export function AppButton({
  titulo,
  variante = 'primario',
  icono,
  cargando = false,
  compacto = false,
  disabled,
  style,
  ...rest
}: AppButtonProps) {
  const p = PALETA[variante];
  const deshabilitado = disabled || cargando;
  return (
    <TouchableOpacity
      accessibilityRole="button"
      activeOpacity={0.8}
      disabled={deshabilitado}
      style={[
        styles.base,
        compacto && styles.compacto,
        { backgroundColor: p.bg, borderColor: p.borde },
        deshabilitado && { opacity: 0.55 },
        style,
      ]}
      {...rest}
    >
      {cargando ? (
        <ActivityIndicator color={p.fg} />
      ) : (
        <>
          {icono && <Ionicons name={icono} size={compacto ? 16 : 19} color={p.fg} />}
          <Text style={[styles.texto, compacto && { fontSize: 13 }, { color: p.fg }]}>{titulo}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 52,
    borderRadius: radius.md,
    borderWidth: 1.5,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  compacto: { minHeight: 40, paddingHorizontal: 14 },
  texto: { fontSize: 15, fontWeight: '700', letterSpacing: 0.2 },
});
