// ─────────────────────────────────────────────────────────────
//  Detalle del pedido: datos, productos, comprobante, estado y acciones
// ─────────────────────────────────────────────────────────────
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '@/components/ui/AppButton';
import { EstadoBadge, SyncBadge } from '@/components/ui/Badges';
import { EmptyState, LoadingView } from '@/components/ui/Estados';
import { HeaderIconButton, ScreenHeader } from '@/components/ui/ScreenHeader';
import { colors, font, formatoFecha, formatoSoles, radius, shadow } from '@/config/theme';
import { pedidosRepository } from '@/data/repositories/pedidosRepository';
import { EstadoPedido, ESTADOS_PEDIDO } from '@/domain/entities/Pedido';
import { useSync } from '@/presentation/context/SyncContext';
import { useToast } from '@/presentation/context/ToastContext';
import { usePedido } from '@/presentation/hooks/usePedidos';
import { confirmar } from '@/presentation/utils/dialogo';

export default function DetallePedidoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { pedido, cargando } = usePedido(id);
  const { notificarCambio } = useSync();
  const { mostrar } = useToast();
  const [eliminando, setEliminando] = useState(false);

  if (cargando) return <LoadingView />;
  if (!pedido) {
    return (
      <View style={{ flex: 1 }}>
        <ScreenHeader titulo="Pedido" atras />
        <EmptyState icono="alert-circle-outline" titulo="Pedido no encontrado" texto="Puede que haya sido eliminado." />
      </View>
    );
  }

  const cambiarEstado = async (estado: EstadoPedido) => {
    if (estado === pedido.estado) return;
    await pedidosRepository.cambiarEstado(pedido.id, estado);
    notificarCambio();
    mostrar(`Estado actualizado a "${ESTADOS_PEDIDO.find((e) => e.id === estado)?.label}".`, 'exito');
  };

  const eliminar = async () => {
    const ok = await confirmar(
      'Eliminar pedido',
      `Se eliminará el pedido de ${pedido.cliente} (${formatoSoles(pedido.total)}) del teléfono y de la nube.`,
      'Eliminar',
      true,
    );
    if (!ok) return;
    setEliminando(true);
    await pedidosRepository.eliminar(pedido.id);
    notificarCambio();
    mostrar('Pedido eliminado.', 'info');
    if (router.canGoBack()) router.back();
    else router.replace('/pedidos');
  };

  const imagenComprobante = pedido.comprobanteUri ?? pedido.comprobanteUrl;
  const unidades = pedido.items.reduce((a, i) => a + i.cantidad, 0);

  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader
        titulo={pedido.cliente}
        subtitulo={`Pedido #${pedido.id.slice(0, 8).toUpperCase()}`}
        atras
        derecha={<HeaderIconButton icono="create-outline" label="Editar" onPress={() => router.push(`/pedido/editar/${pedido.id}`)} />}
      >
        <View style={styles.resumen}>
          <View>
            <Text style={styles.resumenLabel}>Total</Text>
            <Text style={styles.resumenTotal}>{formatoSoles(pedido.total)}</Text>
            <Text style={styles.resumenLabel}>{unidades} unidad(es)</Text>
          </View>
          <EstadoBadge estado={pedido.estado} grande />
        </View>
      </ScreenHeader>

      <ScrollView contentContainerStyle={styles.contenido}>
        {/* ── Sincronización ── */}
        <View style={[styles.tarjeta, styles.syncFila]}>
          <SyncBadge estado={pedido.syncStatus} conTexto />
          <Text style={[font.small, { flex: 1, textAlign: 'right' }]}>Actualizado {formatoFecha(pedido.updatedAt)}</Text>
        </View>
        {pedido.syncError && <Text style={styles.syncError}>{pedido.syncError}</Text>}

        {/* ── Cliente ── */}
        <View style={styles.tarjeta}>
          <Text style={styles.titulo}>Cliente</Text>
          <Dato icono="person-outline" texto={pedido.cliente} />
          <Dato icono="call-outline" texto={pedido.telefono} />
          {!!pedido.direccion && <Dato icono="location-outline" texto={pedido.direccion} />}
          <Dato icono="calendar-outline" texto={`Registrado ${formatoFecha(pedido.createdAt)}`} />
          <View style={styles.contacto}>
            <AppButton titulo="Llamar" icono="call" variante="secundario" compacto style={{ flex: 1 }} onPress={() => Linking.openURL(`tel:${pedido.telefono}`)} />
            <AppButton
              titulo="WhatsApp"
              icono="logo-whatsapp"
              variante="secundario"
              compacto
              style={{ flex: 1 }}
              onPress={() =>
                Linking.openURL(
                  `https://wa.me/51${pedido.telefono}?text=${encodeURIComponent(`Hola ${pedido.cliente}, te escribimos de ClickMóvil sobre tu pedido.`)}`,
                )
              }
            />
          </View>
        </View>

        {/* ── Productos ── */}
        <View style={styles.tarjeta}>
          <Text style={styles.titulo}>Productos</Text>
          {pedido.items.map((it) => (
            <View key={it.productoId} style={styles.item}>
              <Image source={{ uri: it.imagen }} style={styles.itemImg} contentFit="contain" />
              <View style={{ flex: 1 }}>
                <Text style={styles.itemNombre}>{it.nombre}</Text>
                <Text style={font.small}>
                  {it.marca} · {it.cantidad} × {formatoSoles(it.precio)}
                </Text>
              </View>
              <Text style={styles.itemTotal}>{formatoSoles(it.precio * it.cantidad)}</Text>
            </View>
          ))}
          <View style={styles.totalFila}>
            <Text style={font.h3}>Total</Text>
            <Text style={styles.total}>{formatoSoles(pedido.total)}</Text>
          </View>
        </View>

        {/* ── Cambiar estado ── */}
        <View style={styles.tarjeta}>
          <Text style={styles.titulo}>Actualizar estado</Text>
          <View style={styles.chips}>
            {ESTADOS_PEDIDO.map((e) => {
              const activo = pedido.estado === e.id;
              return (
                <Pressable key={e.id} onPress={() => cambiarEstado(e.id)} style={[styles.chip, activo && { backgroundColor: e.bg, borderColor: e.color }]}>
                  <Ionicons name={e.icon} size={14} color={activo ? e.color : colors.textMuted} />
                  <Text style={[styles.chipTexto, activo && { color: e.color }]}>{e.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* ── Comprobante ── */}
        {imagenComprobante && (
          <View style={styles.tarjeta}>
            <Text style={styles.titulo}>Comprobante</Text>
            <Image source={{ uri: imagenComprobante }} style={styles.comprobante} contentFit="cover" />
            <Text style={font.small}>
              {pedido.comprobanteUrl ? '✓ Guardado en Firebase Storage' : 'Guardado en el teléfono · se subirá al sincronizar'}
            </Text>
          </View>
        )}

        {!!pedido.notas && (
          <View style={styles.tarjeta}>
            <Text style={styles.titulo}>Notas</Text>
            <Text style={font.body}>{pedido.notas}</Text>
          </View>
        )}

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <AppButton titulo="Editar" icono="create-outline" variante="outline" style={{ flex: 1 }} onPress={() => router.push(`/pedido/editar/${pedido.id}`)} />
          <AppButton titulo="Eliminar" icono="trash-outline" variante="peligro" style={{ flex: 1 }} cargando={eliminando} onPress={eliminar} />
        </View>
      </ScrollView>
    </View>
  );
}

function Dato({ icono, texto }: { icono: keyof typeof Ionicons.glyphMap; texto: string }) {
  return (
    <View style={styles.dato}>
      <Ionicons name={icono} size={16} color={colors.primary} />
      <Text style={styles.datoTexto}>{texto}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  resumen: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 18,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: radius.lg,
    padding: 14,
  },
  resumenLabel: { color: 'rgba(255,255,255,0.75)', fontSize: 12, fontWeight: '600' },
  resumenTotal: { color: '#fff', fontSize: 26, fontWeight: '800', marginVertical: 2 },
  contenido: { padding: 20, gap: 14, paddingBottom: 40, width: '100%', maxWidth: 720, alignSelf: 'center' },
  tarjeta: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 16, ...shadow },
  syncFila: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  syncError: { color: colors.danger, fontSize: 12, fontWeight: '600', marginTop: -6, paddingHorizontal: 4 },
  titulo: { ...font.h3, marginBottom: 10 },
  dato: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 5 },
  datoTexto: { fontSize: 14, color: colors.text, flex: 1 },
  contacto: { flexDirection: 'row', gap: 10, marginTop: 10 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.background },
  itemImg: { width: 52, height: 52, borderRadius: radius.sm, backgroundColor: colors.surfaceMuted },
  itemNombre: { fontSize: 14, fontWeight: '700', color: colors.text },
  itemTotal: { fontSize: 14, fontWeight: '800', color: colors.text },
  totalFila: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 },
  total: { fontSize: 20, fontWeight: '800', color: colors.primary },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  chipTexto: { fontSize: 13, fontWeight: '700', color: colors.textSoft },
  comprobante: { width: '100%', height: 220, borderRadius: radius.md, marginBottom: 8, backgroundColor: colors.surfaceMuted },
});
