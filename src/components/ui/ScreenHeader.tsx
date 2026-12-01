import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, gradients } from '@/config/theme';

interface ScreenHeaderProps {
  titulo: string;
  subtitulo?: string;
  /** Muestra la flecha para volver */
  atras?: boolean;
  derecha?: React.ReactNode;
  children?: React.ReactNode;
}

/** Encabezado con degradado de marca, usado en todas las pantallas internas. */
export function ScreenHeader({ titulo, subtitulo, atras, derecha, children }: ScreenHeaderProps) {
  const insets = useSafeAreaInsets();
  return (
    <LinearGradient
      colors={gradients.hero}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.header, { paddingTop: insets.top + 12 }]}
    >
      <View style={styles.fila}>
        {atras && (
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            style={styles.btnIcono}
            accessibilityLabel="Volver"
          >
            <Ionicons name="chevron-back" size={22} color="#fff" />
          </Pressable>
        )}
        <View style={{ flex: 1 }}>
          <Text style={styles.titulo} numberOfLines={1}>
            {titulo}
          </Text>
          {subtitulo && <Text style={styles.subtitulo}>{subtitulo}</Text>}
        </View>
        {derecha}
      </View>
      {children}
    </LinearGradient>
  );
}

export function HeaderIconButton({
  icono,
  onPress,
  label,
}: {
  icono: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  label: string;
}) {
  return (
    <Pressable onPress={onPress} style={styles.btnIcono} accessibilityLabel={label}>
      <Ionicons name={icono} size={20} color="#fff" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingBottom: 22,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  titulo: { color: colors.textOnPrimary, fontSize: 22, fontWeight: '800' },
  subtitulo: { color: 'rgba(255,255,255,0.75)', fontSize: 13, marginTop: 2 },
  btnIcono: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
