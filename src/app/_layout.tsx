// ─────────────────────────────────────────────────────────────
//  Layout raíz: proveedores globales + rutas protegidas
//  · Sin sesión → solo se puede ver /login y /registro
//  · Con sesión → solo se puede ver la app (pestañas y pedidos)
// ─────────────────────────────────────────────────────────────
import 'react-native-reanimated';
import { Image } from 'expo-image';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { colors } from '@/config/theme';
import { AuthProvider, useAuth } from '@/presentation/context/AuthContext';
import { ProductosProvider } from '@/presentation/context/ProductosContext';
import { SyncProvider } from '@/presentation/context/SyncContext';
import { ToastProvider } from '@/presentation/context/ToastContext';

function RootNavigator() {
  const { usuario, cargando } = useAuth();

  if (cargando) {
    return (
      <View style={styles.splash}>
        <Image source={require('../../assets/logo.png')} style={styles.logo} contentFit="contain" />
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Protected guard={!!usuario}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={!usuario}>
        <Stack.Screen name="login" />
        <Stack.Screen name="registro" options={{ animation: 'slide_from_right' }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ToastProvider>
        <AuthProvider>
          <ProductosProvider>
            <SyncProvider>
              <StatusBar style="light" />
              <RootNavigator />
            </SyncProvider>
          </ProductosProvider>
        </AuthProvider>
      </ToastProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splash: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, gap: 24 },
  logo: { width: 180, height: 135 },
});
