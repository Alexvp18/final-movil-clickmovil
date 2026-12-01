// ─────────────────────────────────────────────────────────────
//  Perfil: datos del usuario, estado de sincronización y cierre de sesión
// ─────────────────────────────────────────────────────────────
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '@/components/ui/AppButton';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { API_URL } from '@/data/api/httpClient';
import { colors, font, formatoFecha, formatoSoles, radius, shadow } from '@/config/theme';
import { useAuth } from '@/presentation/context/AuthContext';
import { useSync } from '@/presentation/context/SyncContext';
import { useToast } from '@/presentation/context/ToastContext';
import { usePedidos } from '@/presentation/hooks/usePedidos';
import { confirmar } from '@/presentation/utils/dialogo';

export default function PerfilScreen() {
  const { usuario, modo, cerrarSesion } = useAuth();
  const { online, nubeDisponible, sincronizando, pendientes, ultimaSync, error, sincronizarAhora } = useSync();
  const { pedidos } = usePedidos();
  const { mostrar } = useToast();
  const [saliendo, setSaliendo] = useState(false);

  const resumen = useMemo(
    () => ({
      entregados: pedidos.filter((p) => p.estado === 'entregado').length,
      ventas: pedidos.filter((p) => p.estado !== 'cancelado').reduce((a, p) => a + p.total, 0),
    }),
    [pedidos],
  );

  const salir = async () => {
    const extra = pendientes ? `\n\nTienes ${pendientes} pedido(s) sin sincronizar; seguirán guardados en este teléfono.` : '';
    if (!(await confirmar('Cerrar sesión', `¿Seguro que quieres salir?${extra}`, 'Cerrar sesión', true))) return;
    setSaliendo(true);
    try {
      await cerrarSesion();
      mostrar('Sesión cerrada correctamente.', 'info');
    } catch (e) {
      mostrar((e as Error).message, 'error');
      setSaliendo(false);
    }
  };

  const sincronizar = async () => {
    const r = await sincronizarAhora();
    if (r) mostrar(`Sincronización completa: ${r.subidos} subidos, ${r.eliminados} eliminados.`, r.errores ? 'error' : 'exito');
  };

  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader titulo="Mi perfil" subtitulo="Cuenta y sincronización">
        <View style={styles.perfil}>
          <View style={styles.avatar}>
            <Text style={styles.avatarLetra}>{usuario?.nombre[0]?.toUpperCase()}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.nombre}>{usuario?.nombre}</Text>
            <Text style={styles.email}>{usuario?.email}</Text>
          </View>
        </View>
      </ScreenHeader>

      <ScrollView contentContainerStyle={styles.contenido}>
        <View style={styles.statsFila}>
          <MiniStat valor={String(pedidos.length)} label="Pedidos" />
          <MiniStat valor={String(resumen.entregados)} label="Entregados" />
          <MiniStat valor={formatoSoles(resumen.ventas).replace('.00', '')} label="Ventas" />
        </View>

        <Tarjeta titulo="Sincronización" icono="cloud-outline">
          <Fila icono={online ? 'wifi' : 'wifi-outline'} label="Conexión" valor={online ? 'En línea' : 'Sin conexión'} color={online ? colors.success : colors.warning} />
          <Fila icono="flame-outline" label="Firebase" valor={nubeDisponible ? 'Configurado' : 'No configurado (.env)'} color={nubeDisponible ? colors.success : colors.textMuted} />
          <Fila icono="cloud-upload-outline" label="Pendientes" valor={String(pendientes)} color={pendientes ? colors.warning : colors.success} />
          <Fila icono="time-outline" label="Última sincronización" valor={ultimaSync ? formatoFecha(ultimaSync) : '—'} />
          {error && <Text style={styles.error}>{error}</Text>}
          <AppButton
            titulo="Sincronizar ahora"
            icono="sync"
            variante="secundario"
            cargando={sincronizando}
            disabled={!online || !nubeDisponible}
            onPress={sincronizar}
            style={{ marginTop: 12 }}
          />
        </Tarjeta>

        <Tarjeta titulo="Cuenta" icono="person-outline">
          <Fila icono="mail-outline" label="Correo" valor={usuario?.email ?? ''} />
          <Fila icono="shield-checkmark-outline" label="Autenticación" valor={modo === 'firebase' ? 'Firebase Auth' : 'Local (SQLite)'} />
          <Fila icono="finger-print-outline" label="ID de usuario" valor={`${usuario?.uid.slice(0, 12)}…`} />
        </Tarjeta>

        <Tarjeta titulo="Acerca de" icono="information-circle-outline">
          <Fila icono="phone-portrait-outline" label="Versión" valor={Constants.expoConfig?.version ?? '1.0.0'} />
          <Fila icono="server-outline" label="API REST" valor={API_URL.replace('https://', '')} />
          <Fila icono="save-outline" label="Base local" valor="SQLite · clickmovil.db" />
        </Tarjeta>

        <AppButton titulo="Cerrar sesión" icono="log-out-outline" variante="peligro" cargando={saliendo} onPress={salir} />
      </ScrollView>
    </View>
  );
}

function MiniStat({ valor, label }: { valor: string; label: string }) {
  return (
    <View style={styles.miniStat}>
      <Text style={styles.miniValor} numberOfLines={1} adjustsFontSizeToFit>
        {valor}
      </Text>
      <Text style={font.small}>{label}</Text>
    </View>
  );
}

function Tarjeta({ titulo, icono, children }: { titulo: string; icono: keyof typeof Ionicons.glyphMap; children: React.ReactNode }) {
  return (
    <View style={styles.tarjeta}>
      <View style={styles.tarjetaCab}>
        <Ionicons name={icono} size={18} color={colors.primary} />
        <Text style={font.h3}>{titulo}</Text>
      </View>
      {children}
    </View>
  );
}

function Fila({ icono, label, valor, color }: { icono: keyof typeof Ionicons.glyphMap; label: string; valor: string; color?: string }) {
  return (
    <View style={styles.fila}>
      <Ionicons name={icono} size={16} color={colors.textMuted} />
      <Text style={styles.filaLabel}>{label}</Text>
      <Text style={[styles.filaValor, color ? { color } : null]} numberOfLines={1}>
        {valor}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  perfil: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 18 },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetra: { fontSize: 26, fontWeight: '800', color: colors.primary },
  nombre: { color: '#fff', fontSize: 18, fontWeight: '800' },
  email: { color: 'rgba(255,255,255,0.75)', fontSize: 13, marginTop: 2 },
  contenido: { padding: 20, gap: 16, paddingBottom: 40, width: '100%', maxWidth: 720, alignSelf: 'center' },
  statsFila: { flexDirection: 'row', gap: 10 },
  miniStat: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.lg, padding: 14, alignItems: 'center', ...shadow },
  miniValor: { fontSize: 18, fontWeight: '800', color: colors.primary },
  tarjeta: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 16, ...shadow },
  tarjetaCab: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: colors.background },
  filaLabel: { flex: 1, fontSize: 14, color: colors.textSoft },
  filaValor: { fontSize: 14, fontWeight: '700', color: colors.text, maxWidth: '55%' },
  error: { color: colors.danger, fontSize: 12, fontWeight: '600', marginTop: 8 },
});
