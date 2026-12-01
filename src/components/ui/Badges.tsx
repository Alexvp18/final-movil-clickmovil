import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '@/config/theme';
import { EstadoPedido, EstadoSync, infoEstado } from '@/domain/entities/Pedido';

/** Chip de color según el estado del pedido. */
export function EstadoBadge({ estado, grande }: { estado: EstadoPedido; grande?: boolean }) {
  const e = infoEstado(estado);
  return (
    <View style={[styles.chip, { backgroundColor: e.bg }, grande && styles.grande]}>
      <Ionicons name={e.icon} size={grande ? 15 : 12} color={e.color} />
      <Text style={[styles.texto, { color: e.color }, grande && { fontSize: 13 }]}>{e.label}</Text>
    </View>
  );
}

const SYNC = {
  sincronizado: { icon: 'cloud-done-outline', color: colors.success, label: 'En la nube' },
  pendiente: { icon: 'cloud-upload-outline', color: colors.warning, label: 'Pendiente' },
  error: { icon: 'cloud-offline-outline', color: colors.danger, label: 'Error de sync' },
} as const;

/** Indicador del estado de sincronización con Firebase. */
export function SyncBadge({ estado, conTexto }: { estado: EstadoSync; conTexto?: boolean }) {
  const s = SYNC[estado];
  return (
    <View style={styles.sync} accessibilityLabel={s.label}>
      <Ionicons name={s.icon} size={15} color={s.color} />
      {conTexto && <Text style={[styles.syncTexto, { color: s.color }]}>{s.label}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  grande: { paddingHorizontal: 12, paddingVertical: 6 },
  texto: { fontSize: 11, fontWeight: '800' },
  sync: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  syncTexto: { fontSize: 12, fontWeight: '700' },
});
