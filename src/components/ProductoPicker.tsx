// Modal para elegir productos del catálogo (API REST) al armar un pedido
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import React, { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, formatoSoles, radius } from '@/config/theme';
import { Producto } from '@/domain/entities/Producto';
import { useProductos } from '@/presentation/context/ProductosContext';
import { ErrorView, LoadingView } from './ui/Estados';

interface Props {
  visible: boolean;
  seleccionados: number[];
  onCerrar: () => void;
  onElegir: (p: Producto) => void;
}

export function ProductoPicker({ visible, seleccionados, onCerrar, onElegir }: Props) {
  const insets = useSafeAreaInsets();
  const { productos, cargando, error, recargar } = useProductos();
  const [busqueda, setBusqueda] = useState('');

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return productos.filter(
      (p) => !q || p.nombre.toLowerCase().includes(q) || p.marca.toLowerCase().includes(q),
    );
  }, [productos, busqueda]);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onCerrar}>
      <View style={styles.fondo}>
        <View style={[styles.hoja, { paddingBottom: insets.bottom + 12 }]}>
          <View style={styles.asa} />
          <View style={styles.cabecera}>
            <Text style={styles.titulo}>Agregar producto</Text>
            <Pressable onPress={onCerrar} hitSlop={10} accessibilityLabel="Cerrar">
              <Ionicons name="close" size={24} color={colors.textSoft} />
            </Pressable>
          </View>
          <View style={styles.buscador}>
            <Ionicons name="search" size={18} color={colors.textMuted} />
            <TextInput
              value={busqueda}
              onChangeText={setBusqueda}
              placeholder="Buscar modelo o marca…"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { outlineStyle: 'none' } as object]}
            />
          </View>

          {cargando && !productos.length ? (
            <LoadingView mensaje="Cargando catálogo…" />
          ) : error && !productos.length ? (
            <ErrorView mensaje={error} onReintentar={recargar} />
          ) : (
            <FlatList
              data={filtrados}
              keyExtractor={(p) => String(p.id)}
              contentContainerStyle={{ paddingBottom: 12 }}
              renderItem={({ item }) => {
                const ya = seleccionados.includes(item.id);
                return (
                  <TouchableOpacity onPress={() => onElegir(item)} activeOpacity={0.7} style={styles.fila}>
                    <Image source={{ uri: item.imagen }} style={styles.img} contentFit="contain" />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.nombre} numberOfLines={1}>
                        {item.nombre}
                      </Text>
                      <Text style={styles.sub}>
                        {item.marca} · {item.categoria}
                      </Text>
                      <Text style={styles.precio}>{formatoSoles(item.precio)}</Text>
                    </View>
                    <Ionicons
                      name={ya ? 'checkmark-circle' : 'add-circle'}
                      size={28}
                      color={ya ? colors.success : colors.primary}
                    />
                  </TouchableOpacity>
                );
              }}
            />
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: 'rgba(6,26,74,0.45)', justifyContent: 'flex-end' },
  hoja: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: '85%',
    minHeight: '60%',
    paddingHorizontal: 18,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  asa: { width: 44, height: 5, borderRadius: 3, backgroundColor: colors.border, alignSelf: 'center', marginTop: 10 },
  cabecera: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 14 },
  titulo: { fontSize: 18, fontWeight: '800', color: colors.text },
  buscador: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.background,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    height: 46,
    marginBottom: 10,
  },
  input: { flex: 1, fontSize: 14, color: colors.text },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 6, borderRadius: radius.md },
  img: { width: 56, height: 56, borderRadius: radius.sm, backgroundColor: colors.surfaceMuted },
  nombre: { fontSize: 14, fontWeight: '700', color: colors.text },
  sub: { fontSize: 12, color: colors.textMuted },
  precio: { fontSize: 13, fontWeight: '800', color: colors.primary, marginTop: 2 },
});
