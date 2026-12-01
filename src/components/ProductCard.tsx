import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import React from 'react';
import { Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, formatoSoles, radius, shadow } from '@/config/theme';
import { Producto } from '@/domain/entities/Producto';

interface ProductCardProps {
  producto: Producto;
  ancho: number;
  onPress: () => void;
  onAgregar: () => void;
}

/** Tarjeta del catálogo con imagen de la API, precio en soles y acción rápida. */
export function ProductCard({ producto, ancho, onPress, onAgregar }: ProductCardProps) {
  const precioAntes = producto.descuento
    ? producto.precio / (1 - producto.descuento / 100)
    : null;

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.85} style={[styles.card, { width: ancho }]}>
      <View style={styles.imagenCaja}>
        <Image source={{ uri: producto.imagen }} style={styles.imagen} contentFit="contain" transition={250} />
        {producto.descuento > 0 && (
          <View style={styles.descuento}>
            <Text style={styles.descuentoTexto}>-{producto.descuento}%</Text>
          </View>
        )}
      </View>
      <Text style={styles.marca}>{producto.marca.toUpperCase()}</Text>
      <Text style={styles.nombre} numberOfLines={2}>
        {producto.nombre}
      </Text>
      <View style={styles.rating}>
        <Ionicons name="star" size={12} color="#F59E0B" />
        <Text style={styles.ratingTexto}>{producto.rating.toFixed(1)}</Text>
        <Text style={styles.stock}>· {producto.stock} en stock</Text>
      </View>
      <View style={styles.pie}>
        <View style={{ flex: 1 }}>
          {precioAntes && (
            <Text style={styles.antes} numberOfLines={1}>
              {formatoSoles(precioAntes)}
            </Text>
          )}
          <Text style={styles.precio} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
            {formatoSoles(producto.precio)}
          </Text>
        </View>
        <Pressable onPress={onAgregar} style={styles.btnAgregar} accessibilityLabel={`Crear pedido con ${producto.nombre}`} hitSlop={6}>
          <Ionicons name="bag-add" size={18} color="#fff" />
        </Pressable>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 12,
    marginBottom: 14,
    ...shadow,
  },
  imagenCaja: {
    height: 130,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
    marginBottom: 10,
    overflow: 'hidden',
  },
  imagen: { width: '100%', height: '100%' },
  descuento: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: colors.accentWarm,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  descuentoTexto: { color: '#fff', fontSize: 11, fontWeight: '800' },
  marca: { fontSize: 10, fontWeight: '800', color: colors.textMuted, letterSpacing: 1.1 },
  nombre: { fontSize: 14, fontWeight: '700', color: colors.text, marginTop: 3, minHeight: 36, lineHeight: 18 },
  rating: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 4 },
  ratingTexto: { fontSize: 11, fontWeight: '700', color: colors.textSoft },
  stock: { fontSize: 11, color: colors.textMuted },
  pie: { flexDirection: 'row', alignItems: 'flex-end', marginTop: 8, gap: 6 },
  antes: { fontSize: 11, color: colors.textMuted, textDecorationLine: 'line-through' },
  precio: { fontSize: 15, fontWeight: '800', color: colors.primary },
  btnAgregar: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
