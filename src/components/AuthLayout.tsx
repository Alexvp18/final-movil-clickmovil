// Contenedor visual compartido por Login y Registro
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, gradients, radius, shadow } from '@/config/theme';
import { useAuth } from '@/presentation/context/AuthContext';

export function AuthLayout({
  titulo,
  subtitulo,
  children,
}: {
  titulo: string;
  subtitulo: string;
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const { modo } = useAuth();

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: insets.bottom + 24 }}
        keyboardShouldPersistTaps="handled"
      >
        <LinearGradient colors={gradients.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.hero, { paddingTop: insets.top + 28 }]}>
          <View style={styles.burbuja1} />
          <View style={styles.burbuja2} />
          <View style={styles.logoCaja}>
            <Image source={require('../../assets/logo.png')} style={styles.logo} contentFit="contain" />
          </View>
          <Text style={styles.lema}>Gestión de pedidos para tu tienda de celulares</Text>
          <View style={styles.features}>
            {[
              { i: 'cloud-offline-outline', t: 'Offline' },
              { i: 'sync-outline', t: 'Sincroniza' },
              { i: 'shield-checkmark-outline', t: 'Seguro' },
            ].map((f) => (
              <View key={f.t} style={styles.feature}>
                <Ionicons name={f.i as keyof typeof Ionicons.glyphMap} size={14} color="#fff" />
                <Text style={styles.featureTexto}>{f.t}</Text>
              </View>
            ))}
          </View>
        </LinearGradient>

        <View style={styles.card}>
          <Text style={styles.titulo}>{titulo}</Text>
          <Text style={styles.subtitulo}>{subtitulo}</Text>
          {children}
        </View>

        <View style={styles.modo}>
          <Ionicons
            name={modo === 'firebase' ? 'flame' : 'phone-portrait-outline'}
            size={14}
            color={modo === 'firebase' ? colors.accentWarm : colors.textMuted}
          />
          <Text style={styles.modoTexto}>
            {modo === 'firebase' ? 'Conectado a Firebase Authentication' : 'Modo local (configura Firebase en .env)'}
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  hero: {
    paddingHorizontal: 24,
    paddingBottom: 70,
    alignItems: 'center',
    overflow: 'hidden',
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
  },
  burbuja1: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(0,194,255,0.18)',
    top: -60,
    right: -50,
  },
  burbuja2: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(255,255,255,0.07)',
    bottom: -30,
    left: -40,
  },
  logoCaja: { backgroundColor: '#fff', borderRadius: 26, paddingHorizontal: 22, paddingVertical: 12, ...shadow },
  logo: { width: 120, height: 90 },
  lema: { color: 'rgba(255,255,255,0.9)', fontSize: 14, marginTop: 16, textAlign: 'center', fontWeight: '600' },
  features: { flexDirection: 'row', gap: 8, marginTop: 14 },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  featureTexto: { color: '#fff', fontSize: 12, fontWeight: '700' },
  card: {
    backgroundColor: colors.surface,
    marginHorizontal: 20,
    marginTop: -46,
    borderRadius: 24,
    padding: 22,
    width: '90%',
    maxWidth: 460,
    alignSelf: 'center',
    ...shadow,
  },
  titulo: { fontSize: 24, fontWeight: '800', color: colors.text },
  subtitulo: { fontSize: 14, color: colors.textSoft, marginTop: 4, marginBottom: 20 },
  modo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 20 },
  modoTexto: { fontSize: 12, color: colors.textMuted, fontWeight: '600' },
});
