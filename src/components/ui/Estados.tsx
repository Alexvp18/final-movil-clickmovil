// Vistas reutilizables de carga, error y lista vacía
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors, font } from '@/config/theme';
import { AppButton } from './AppButton';

export function LoadingView({ mensaje = 'Cargando…' }: { mensaje?: string }) {
  return (
    <View style={styles.centro}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={[font.body, { marginTop: 12 }]}>{mensaje}</Text>
    </View>
  );
}

export function ErrorView({ mensaje, onReintentar }: { mensaje: string; onReintentar?: () => void }) {
  return (
    <View style={styles.centro}>
      <View style={[styles.circulo, { backgroundColor: colors.dangerSoft }]}>
        <Ionicons name="cloud-offline-outline" size={34} color={colors.danger} />
      </View>
      <Text style={styles.titulo}>Algo salió mal</Text>
      <Text style={styles.texto}>{mensaje}</Text>
      {onReintentar && (
        <AppButton titulo="Reintentar" icono="refresh" variante="secundario" compacto onPress={onReintentar} />
      )}
    </View>
  );
}

export function EmptyState({
  icono,
  titulo,
  texto,
  accion,
}: {
  icono: keyof typeof Ionicons.glyphMap;
  titulo: string;
  texto: string;
  accion?: React.ReactNode;
}) {
  return (
    <View style={styles.centro}>
      <View style={styles.circulo}>
        <Ionicons name={icono} size={34} color={colors.primary} />
      </View>
      <Text style={styles.titulo}>{titulo}</Text>
      <Text style={styles.texto}>{texto}</Text>
      {accion}
    </View>
  );
}

const styles = StyleSheet.create({
  centro: { alignItems: 'center', justifyContent: 'center', padding: 32, gap: 6, flexGrow: 1 },
  circulo: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  titulo: { ...font.h3, textAlign: 'center' },
  texto: { ...font.body, textAlign: 'center', marginBottom: 12, maxWidth: 300 },
});
