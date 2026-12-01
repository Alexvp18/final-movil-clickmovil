// ─────────────────────────────────────────────────────────────
//  Toasts: feedback visual no intrusivo (éxito, error, info)
// ─────────────────────────────────────────────────────────────
import { Ionicons } from '@expo/vector-icons';
import React, { createContext, PropsWithChildren, useCallback, useContext, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, shadow } from '@/config/theme';

type TipoToast = 'exito' | 'error' | 'info';

interface ToastContextValue {
  mostrar: (mensaje: string, tipo?: TipoToast) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const ESTILO: Record<TipoToast, { icon: keyof typeof Ionicons.glyphMap; color: string }> = {
  exito: { icon: 'checkmark-circle', color: colors.success },
  error: { icon: 'alert-circle', color: colors.danger },
  info: { icon: 'information-circle', color: colors.primary },
};

export function ToastProvider({ children }: PropsWithChildren) {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<{ mensaje: string; tipo: TipoToast } | null>(null);
  const [opacidad] = useState(() => new Animated.Value(0));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const mostrar = useCallback(
    (mensaje: string, tipo: TipoToast = 'info') => {
      if (timer.current) clearTimeout(timer.current);
      setToast({ mensaje, tipo });
      Animated.timing(opacidad, { toValue: 1, duration: 180, useNativeDriver: true }).start();
      timer.current = setTimeout(() => {
        Animated.timing(opacidad, { toValue: 0, duration: 220, useNativeDriver: true }).start(() =>
          setToast(null),
        );
      }, 3200);
    },
    [opacidad],
  );

  return (
    <ToastContext.Provider value={{ mostrar }}>
      {children}
      {toast && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.toast,
            { top: insets.top + 10, opacity: opacidad, borderLeftColor: ESTILO[toast.tipo].color },
          ]}
        >
          <Ionicons name={ESTILO[toast.tipo].icon} size={22} color={ESTILO[toast.tipo].color} />
          <View style={{ flex: 1 }}>
            <Text style={styles.texto}>{toast.mensaje}</Text>
          </View>
        </Animated.View>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast debe usarse dentro de ToastProvider');
  return ctx;
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: 16,
    right: 16,
    maxWidth: 520,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderLeftWidth: 4,
    zIndex: 999,
    ...shadow,
  },
  texto: { color: colors.text, fontSize: 14, fontWeight: '600' },
});
