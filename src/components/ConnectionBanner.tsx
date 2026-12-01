import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { colors, radius } from '@/config/theme';
import { useSync } from '@/presentation/context/SyncContext';

/** Aviso del estado de conexión / sincronización. Solo se muestra cuando aporta información. */
export function ConnectionBanner() {
  const { online, nubeDisponible, sincronizando, pendientes, error, sincronizarAhora } = useSync();

  let icono: keyof typeof Ionicons.glyphMap;
  let texto: string;
  let color: string;
  let bg: string;

  if (!online) {
    icono = 'cloud-offline-outline';
    texto = `Sin conexión · trabajando offline${pendientes ? ` (${pendientes} por sincronizar)` : ''}`;
    color = colors.warning;
    bg = colors.warningSoft;
  } else if (sincronizando) {
    icono = 'sync';
    texto = 'Sincronizando pedidos con la nube…';
    color = colors.info;
    bg = colors.infoSoft;
  } else if (error) {
    icono = 'alert-circle-outline';
    texto = `${error} Toca para reintentar.`;
    color = colors.danger;
    bg = colors.dangerSoft;
  } else if (pendientes && nubeDisponible) {
    icono = 'cloud-upload-outline';
    texto = `${pendientes} pedido(s) por sincronizar · toca para enviar`;
    color = colors.warning;
    bg = colors.warningSoft;
  } else {
    return null;
  }

  return (
    <Pressable
      onPress={() => void sincronizarAhora()}
      disabled={!online || sincronizando}
      style={[styles.banner, { backgroundColor: bg }]}
    >
      {sincronizando ? <ActivityIndicator size="small" color={color} /> : <Ionicons name={icono} size={18} color={color} />}
      <Text style={[styles.texto, { color }]}>{texto}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.md,
    marginHorizontal: 20,
    marginTop: 14,
  },
  texto: { flex: 1, fontSize: 13, fontWeight: '700' },
});
