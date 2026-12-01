import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AuthLayout } from '@/components/AuthLayout';
import { AppButton } from '@/components/ui/AppButton';
import { AppInput } from '@/components/ui/AppInput';
import { colors } from '@/config/theme';
import { useAuth } from '@/presentation/context/AuthContext';
import { useToast } from '@/presentation/context/ToastContext';

type Campos = 'nombre' | 'email' | 'password' | 'confirmar';

export default function RegistroScreen() {
  const { registrar } = useAuth();
  const { mostrar } = useToast();
  const [form, setForm] = useState<Record<Campos, string>>({ nombre: '', email: '', password: '', confirmar: '' });
  const [errores, setErrores] = useState<Partial<Record<Campos, string>>>({});
  const [cargando, setCargando] = useState(false);

  const set = (campo: Campos) => (valor: string) => setForm((f) => ({ ...f, [campo]: valor }));

  const validar = () => {
    const e: Partial<Record<Campos, string>> = {};
    if (form.nombre.trim().length < 3) e.nombre = 'Ingresa tu nombre completo.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = 'Ingresa un correo válido.';
    if (form.password.length < 6) e.password = 'Mínimo 6 caracteres.';
    if (form.confirmar !== form.password) e.confirmar = 'Las contraseñas no coinciden.';
    setErrores(e);
    return !Object.keys(e).length;
  };

  const crearCuenta = async () => {
    if (!validar()) return;
    setCargando(true);
    try {
      await registrar(form.nombre, form.email, form.password);
      mostrar('Cuenta creada. ¡Bienvenido a ClickMóvil!', 'exito');
    } catch (e) {
      mostrar((e as Error).message, 'error');
    } finally {
      setCargando(false);
    }
  };

  return (
    <AuthLayout titulo="Crear cuenta" subtitulo="Regístrate para gestionar tus pedidos">
      <AppInput label="Nombre completo" icono="person-outline" placeholder="Tu nombre" autoCapitalize="words" value={form.nombre} onChangeText={set('nombre')} error={errores.nombre} />
      <AppInput label="Correo electrónico" icono="mail-outline" placeholder="tucorreo@dominio.com" keyboardType="email-address" autoCapitalize="none" value={form.email} onChangeText={set('email')} error={errores.email} />
      <AppInput label="Contraseña" icono="lock-closed-outline" placeholder="Mínimo 6 caracteres" esClave autoCapitalize="none" value={form.password} onChangeText={set('password')} error={errores.password} />
      <AppInput label="Confirmar contraseña" icono="lock-closed-outline" placeholder="Repite la contraseña" esClave autoCapitalize="none" value={form.confirmar} onChangeText={set('confirmar')} error={errores.confirmar} onSubmitEditing={crearCuenta} />

      <AppButton titulo="Crear cuenta" icono="person-add-outline" cargando={cargando} onPress={crearCuenta} style={{ marginTop: 6 }} />

      <View style={styles.pie}>
        <Text style={styles.pieTexto}>¿Ya tienes cuenta?</Text>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/login'))} hitSlop={8}>
          <Text style={styles.link}>Inicia sesión</Text>
        </Pressable>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  link: { color: colors.primary, fontWeight: '700', fontSize: 13 },
  pie: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 18 },
  pieTexto: { color: colors.textSoft, fontSize: 13 },
});
