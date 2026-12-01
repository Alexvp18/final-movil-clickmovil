import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router/js-tabs';
import React from 'react';
import { ColorValue, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/config/theme';
import { useSync } from '@/presentation/context/SyncContext';

type Icono = keyof typeof Ionicons.glyphMap;

const icono = (activo: Icono, inactivo: Icono) => {
  function TabIcon({ focused, color }: { focused: boolean; color: ColorValue }) {
    return <Ionicons name={focused ? activo : inactivo} size={23} color={color as string} />;
  }
  return TabIcon;
};

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { pendientes: totalPendientes, nubeDisponible } = useSync();
  const pendientes = nubeDisponible ? totalPendientes : 0;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
        tabBarStyle: {
          height: (Platform.OS === 'web' ? 68 : 62) + insets.bottom,
          paddingTop: 6,
          paddingBottom: Platform.OS === 'web' ? 10 : insets.bottom + 6,
          borderTopColor: colors.border,
          backgroundColor: colors.surface,
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Catálogo', tabBarIcon: icono('storefront', 'storefront-outline') }} />
      <Tabs.Screen
        name="pedidos"
        options={{
          title: 'Pedidos',
          tabBarIcon: icono('receipt', 'receipt-outline'),
          tabBarBadge: pendientes > 0 ? pendientes : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.accentWarm, fontSize: 10 },
        }}
      />
      <Tabs.Screen name="perfil" options={{ title: 'Perfil', tabBarIcon: icono('person-circle', 'person-circle-outline') }} />
    </Tabs>
  );
}
