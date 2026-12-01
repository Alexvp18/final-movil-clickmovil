// ─────────────────────────────────────────────────────────────
//  Listado / historial de pedidos del usuario (desde SQLite)
// ─────────────────────────────────────────────────────────────
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { ConnectionBanner } from '@/components/ConnectionBanner';
import { PedidoCard } from '@/components/PedidoCard';
import { AppButton } from '@/components/ui/AppButton';
import { EmptyState, ErrorView, LoadingView } from '@/components/ui/Estados';
import { HeaderIconButton, ScreenHeader } from '@/components/ui/ScreenHeader';
import { colors, radius, shadow } from '@/config/theme';
import { EstadoPedido, ESTADOS_PEDIDO } from '@/domain/entities/Pedido';
import { useSync } from '@/presentation/context/SyncContext';
import { useToast } from '@/presentation/context/ToastContext';
import { usePedidos } from '@/presentation/hooks/usePedidos';

export default function PedidosScreen() {
  const { pedidos, cargando, error } = usePedidos();
  const { sincronizando, sincronizarAhora, online, nubeDisponible } = useSync();
  const { mostrar } = useToast();
  const [filtro, setFiltro] = useState<EstadoPedido | 'todos'>('todos');
  const [busqueda, setBusqueda] = useState('');

  const visibles = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return pedidos.filter(
      (p) =>
        (filtro === 'todos' || p.estado === filtro) &&
        (!q || p.cliente.toLowerCase().includes(q) || p.telefono.includes(q)),
    );
  }, [pedidos, filtro, busqueda]);

  const sincronizar = async () => {
    if (!nubeDisponible) return mostrar('Configura Firebase en el archivo .env para sincronizar.', 'info');
    if (!online) return mostrar('Sin conexión: los pedidos quedan guardados en el teléfono.', 'info');
    const r = await sincronizarAhora();
    if (r) mostrar(`Sincronizado: ${r.subidos} subidos, ${r.descargados} en la nube.`, r.errores ? 'error' : 'exito');
  };

  const conteo = (e: EstadoPedido | 'todos') => (e === 'todos' ? pedidos.length : pedidos.filter((p) => p.estado === e).length);

  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader
        titulo="Mis pedidos"
        subtitulo={`${pedidos.length} registrados · historial personal`}
        derecha={<HeaderIconButton icono="sync" label="Sincronizar" onPress={sincronizar} />}
      >
        <View style={styles.buscador}>
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <TextInput
            value={busqueda}
            onChangeText={setBusqueda}
            placeholder="Buscar por cliente o celular…"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { outlineStyle: 'none' } as object]}
          />
        </View>
      </ScreenHeader>

      <FlatList
        data={visibles}
        keyExtractor={(p) => p.id}
        contentContainerStyle={styles.lista}
        refreshControl={<RefreshControl refreshing={sincronizando} onRefresh={sincronizar} tintColor={colors.primary} />}
        ListHeaderComponent={
          <View>
            <ConnectionBanner />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              {[{ id: 'todos' as const, label: 'Todos', color: colors.primary, bg: colors.primarySoft }, ...ESTADOS_PEDIDO].map((e) => {
                const activo = filtro === e.id;
                return (
                  <Pressable
                    key={e.id}
                    onPress={() => setFiltro(e.id)}
                    style={[styles.chip, activo && { backgroundColor: e.bg, borderColor: e.color }]}
                  >
                    <Text style={[styles.chipTexto, activo && { color: e.color }]}>{e.label}</Text>
                    <View style={[styles.contador, activo && { backgroundColor: e.color }]}>
                      <Text style={[styles.contadorTexto, activo && { color: '#fff' }]}>{conteo(e.id)}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.item}>
            <PedidoCard pedido={item} onPress={() => router.push(`/pedido/${item.id}`)} />
          </View>
        )}
        ListEmptyComponent={
          cargando ? (
            <LoadingView mensaje="Leyendo pedidos guardados…" />
          ) : error ? (
            <ErrorView mensaje={error} />
          ) : (
            <EmptyState
              icono="receipt-outline"
              titulo={pedidos.length ? 'Sin coincidencias' : 'Aún no tienes pedidos'}
              texto={
                pedidos.length
                  ? 'Prueba con otro filtro o búsqueda.'
                  : 'Registra tu primer pedido. Funciona incluso sin internet.'
              }
              accion={!pedidos.length && <AppButton titulo="Nuevo pedido" icono="add" onPress={() => router.push('/pedido/nuevo')} />}
            />
          )
        }
      />

      <Pressable onPress={() => router.push('/pedido/nuevo')} style={styles.fab} accessibilityLabel="Nuevo pedido">
        <Ionicons name="add" size={26} color="#fff" />
        <Text style={styles.fabTexto}>Nuevo</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  buscador: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fff',
    borderRadius: radius.md,
    paddingHorizontal: 14,
    height: 46,
    marginTop: 16,
  },
  input: { flex: 1, fontSize: 14, color: colors.text },
  lista: { paddingBottom: 110, width: '100%', maxWidth: 760, alignSelf: 'center', flexGrow: 1 },
  chips: { paddingHorizontal: 20, gap: 8, paddingVertical: 14 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 14,
    paddingRight: 6,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  chipTexto: { fontSize: 13, fontWeight: '700', color: colors.textSoft },
  contador: { minWidth: 22, height: 22, borderRadius: 11, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  contadorTexto: { fontSize: 11, fontWeight: '800', color: colors.textSoft },
  item: { paddingHorizontal: 20 },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    paddingLeft: 16,
    paddingRight: 20,
    height: 54,
    borderRadius: 27,
    ...shadow,
  },
  fabTexto: { color: '#fff', fontWeight: '800', fontSize: 15 },
});
