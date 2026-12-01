import { Stack } from 'expo-router';
import React from 'react';
import { colors } from '@/config/theme';

/** Rutas privadas: solo accesibles con sesión iniciada (ver Stack.Protected en el layout raíz). */
export default function AppLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="pedido/nuevo" options={{ animation: 'slide_from_bottom' }} />
      <Stack.Screen name="pedido/[id]" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="pedido/editar/[id]" options={{ animation: 'slide_from_right' }} />
    </Stack>
  );
}
