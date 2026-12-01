import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { colors, font, radius } from '@/config/theme';

interface AppInputProps extends TextInputProps {
  label: string;
  icono?: keyof typeof Ionicons.glyphMap;
  /** Mensaje de validación; si existe el campo se marca en rojo */
  error?: string | null;
  /** Muestra el botón de ojo para ver/ocultar la contraseña */
  esClave?: boolean;
}

/** Campo de texto reutilizable con label, ícono, error y modo contraseña. */
export function AppInput({ label, icono, error, esClave, multiline, style, ...rest }: AppInputProps) {
  const [enfocado, setEnfocado] = useState(false);
  const [oculto, setOculto] = useState(true);

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label.toUpperCase()}</Text>
      <View
        style={[
          styles.caja,
          multiline && styles.cajaMulti,
          enfocado && styles.cajaFoco,
          !!error && styles.cajaError,
        ]}
      >
        {icono && (
          <Ionicons
            name={icono}
            size={18}
            color={error ? colors.danger : enfocado ? colors.primary : colors.textMuted}
            style={multiline ? { marginTop: 2 } : undefined}
          />
        )}
        <TextInput
          placeholderTextColor={colors.textMuted}
          style={[styles.input, multiline && styles.inputMulti, style]}
          secureTextEntry={esClave && oculto}
          multiline={multiline}
          onFocus={() => setEnfocado(true)}
          onBlur={() => setEnfocado(false)}
          {...rest}
        />
        {esClave && (
          <Pressable onPress={() => setOculto((v) => !v)} hitSlop={10} accessibilityLabel="Mostrar contraseña">
            <Ionicons name={oculto ? 'eye-outline' : 'eye-off-outline'} size={20} color={colors.textMuted} />
          </Pressable>
        )}
      </View>
      {!!error && (
        <View style={styles.errorFila}>
          <Ionicons name="alert-circle" size={14} color={colors.danger} />
          <Text style={styles.errorTexto}>{error}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: 14 },
  label: { ...font.label, marginBottom: 6, marginLeft: 2 },
  caja: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: 14,
    minHeight: 52,
  },
  cajaMulti: { alignItems: 'flex-start', paddingVertical: 12, minHeight: 92 },
  cajaFoco: { borderColor: colors.primary, backgroundColor: '#FBFCFF' },
  cajaError: { borderColor: colors.danger, backgroundColor: '#FFF7F7' },
  input: { flex: 1, fontSize: 15, color: colors.text, paddingVertical: 12, outlineStyle: 'none' } as object,
  inputMulti: { textAlignVertical: 'top', minHeight: 64, paddingVertical: 0 },
  errorFila: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 5, marginLeft: 2 },
  errorTexto: { color: colors.danger, fontSize: 12, fontWeight: '600' },
});
