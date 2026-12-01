import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, formatoFecha, formatoSoles, radius, shadow } from '@/config/theme';
import { Pedido } from '@/domain/entities/Pedido';
import { EstadoBadge, SyncBadge } from './ui/Badges';

/** Tarjeta resumen de un pedido en el listado. */
export function PedidoCard({ pedido, onPress }: { pedido: Pedido; onPress: () => void }) {
  const unidades = pedido.items.reduce((a, it) => a + it.cantidad, 0);
  const portada = pedido.items[0]?.imagen;

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.85} style={styles.card}>
      <View style={styles.miniatura}>
        {portada ? (
          <Image source={{ uri: portada }} style={styles.imagen} contentFit="contain" />
        ) : (
          <Ionicons name="cube-outline" size={26} color={colors.primary} />
        )}
        {pedido.items.length > 1 && (
          <View style={styles.mas}>
            <Text style={styles.masTexto}>+{pedido.items.length - 1}</Text>
          </View>
        )}
      </View>

      <View style={{ flex: 1, gap: 4 }}>
        <View style={styles.filaTop}>
          <Text style={styles.cliente} numberOfLines={1}>
            {pedido.cliente}
          </Text>
          <SyncBadge estado={pedido.syncStatus} />
        </View>
        <Text style={styles.detalle} numberOfLines={1}>
          {unidades} unid. · {pedido.items.map((i) => i.nombre).join(', ')}
        </Text>
        <View style={styles.filaBottom}>
          <EstadoBadge estado={pedido.estado} />
          <Text style={styles.total}>{formatoSoles(pedido.total)}</Text>
        </View>
        <Text style={styles.fecha}>{formatoFecha(pedido.createdAt)}</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 12,
    marginBottom: 12,
    ...shadow,
  },
  miniatura: {
    width: 74,
    height: 74,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  imagen: { width: '100%', height: '100%' },
  mas: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  masTexto: { color: '#fff', fontSize: 10, fontWeight: '800' },
  filaTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  cliente: { flex: 1, fontSize: 15, fontWeight: '800', color: colors.text },
  detalle: { fontSize: 12, color: colors.textSoft },
  filaBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 },
  total: { fontSize: 15, fontWeight: '800', color: colors.primary },
  fecha: { fontSize: 11, color: colors.textMuted },
});
