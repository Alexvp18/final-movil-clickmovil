import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AuthLayout } from '@/components/AuthLayout';
import { AppButton } from '@/components/ui/AppButton';
import { AppInput } from '@/components/ui/AppInput';
import { colors } from '@/config/theme';
import { useAuth } from '@/presentation/context/AuthContext';
import { useToast } from '@/presentation/context/ToastContext';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginScreen() {
  const { iniciarSesion, recuperarClave } = useAuth();
  const { mostrar } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errores, setErrores] = useState<{ email?: string; password?: string }>({});
  const [cargando, setCargando] = useState(false);

  const validar = () => {
    const e: typeof errores = {};
    if (!EMAIL_RE.test(email.trim())) e.email = 'Ingresa un correo válido.';
    if (password.length < 6) e.password = 'La contraseña tiene al menos 6 caracteres.';
    setErrores(e);
    return !Object.keys(e).length;
  };

  const entrar = async () => {
    if (!validar()) return;
    setCargando(true);
    try {
      await iniciarSesion(email, password);
      mostrar('¡Bienvenido de vuelta!', 'exito');
    } catch (e) {
      mostrar((e as Error).message, 'error');
    } finally {
      setCargando(false);
    }
  };

  const olvido = async () => {
    if (!EMAIL_RE.test(email.trim())) {
      setErrores({ email: 'Escribe tu correo para enviarte el enlace.' });
      return;
    }
    try {
      mostrar(await recuperarClave(email), 'info');
    } catch (e) {
      mostrar((e as Error).message, 'error');
    }
  };

  return (
    <AuthLayout titulo="Iniciar sesión" subtitulo="Ingresa con tu cuenta de vendedor">
      <AppInput
        label="Correo electrónico"
        icono="mail-outline"
        placeholder="vendedor@clickmovil.pe"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        value={email}
        onChangeText={setEmail}
        error={errores.email}
      />
      <AppInput
        label="Contraseña"
        icono="lock-closed-outline"
        placeholder="••••••••"
        esClave
        autoCapitalize="none"
        value={password}
        onChangeText={setPassword}
        error={errores.password}
        onSubmitEditing={entrar}
      />
      <Pressable onPress={olvido} style={styles.olvido} hitSlop={8}>
        <Text style={styles.link}>¿Olvidaste tu contraseña?</Text>
      </Pressable>

      <AppButton titulo="Ingresar" icono="log-in-outline" cargando={cargando} onPress={entrar} />

      <View style={styles.pie}>
        <Text style={styles.pieTexto}>¿No tienes cuenta?</Text>
        <Pressable onPress={() => router.push('/registro')} hitSlop={8}>
          <Text style={styles.link}>Regístrate</Text>
        </Pressable>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  olvido: { alignSelf: 'flex-end', marginTop: -4, marginBottom: 18 },
  link: { color: colors.primary, fontWeight: '700', fontSize: 13 },
  pie: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 18 },
  pieTexto: { color: colors.textSoft, fontSize: 13 },
});
