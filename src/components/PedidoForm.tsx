// ─────────────────────────────────────────────────────────────
//  Formulario de pedido reutilizado por "Nuevo pedido" y "Editar pedido"
//  Campos: cliente, teléfono, dirección, productos (cantidad/precio),
//  estado, notas y comprobante (foto desde cámara o galería).
// ─────────────────────────────────────────────────────────────
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, font, formatoSoles, radius, shadow } from '@/config/theme';
import { calcularTotal, ESTADOS_PEDIDO, PedidoInput, PedidoItem } from '@/domain/entities/Pedido';
import { Producto } from '@/domain/entities/Producto';
import { useToast } from '@/presentation/context/ToastContext';
import { ProductoPicker } from './ProductoPicker';
import { AppButton } from './ui/AppButton';
import { AppInput } from './ui/AppInput';

interface PedidoFormProps {
  inicial: PedidoInput;
  textoGuardar: string;
  onGuardar: (datos: PedidoInput) => Promise<void>;
}

type Errores = Partial<Record<'cliente' | 'telefono' | 'items', string>>;

function validar(d: PedidoInput): Errores {
  const e: Errores = {};
  if (d.cliente.trim().length < 3) e.cliente = 'Ingresa el nombre del cliente (mín. 3 letras).';
  if (!/^9\d{8}$/.test(d.telefono.trim())) e.telefono = 'Celular de 9 dígitos que empiece con 9.';
  if (!d.items.length) e.items = 'Agrega al menos un producto al pedido.';
  return e;
}

export function PedidoForm({ inicial, textoGuardar, onGuardar }: PedidoFormProps) {
  const insets = useSafeAreaInsets();
  const { mostrar } = useToast();
  const [datos, setDatos] = useState<PedidoInput>(inicial);
  const [errores, setErrores] = useState<Errores>({});
  const [intentado, setIntentado] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [pickerVisible, setPickerVisible] = useState(false);

  const actualizar = <K extends keyof PedidoInput>(campo: K, valor: PedidoInput[K]) => {
    const nuevo = { ...datos, [campo]: valor };
    setDatos(nuevo);
    if (intentado) setErrores(validar(nuevo));
  };

  const agregarProducto = (p: Producto) => {
    const existe = datos.items.find((i) => i.productoId === p.id);
    const items: PedidoItem[] = existe
      ? datos.items.map((i) => (i.productoId === p.id ? { ...i, cantidad: i.cantidad + 1 } : i))
      : [
          ...datos.items,
          { productoId: p.id, nombre: p.nombre, marca: p.marca, imagen: p.imagen, precio: p.precio, cantidad: 1 },
        ];
    actualizar('items', items);
    setPickerVisible(false);
    mostrar(`${p.nombre} agregado`, 'exito');
  };

  const cambiarCantidad = (productoId: number, delta: number) => {
    const items = datos.items
      .map((i) => (i.productoId === productoId ? { ...i, cantidad: i.cantidad + delta } : i))
      .filter((i) => i.cantidad > 0);
    actualizar('items', items);
  };

  const elegirImagen = async (origen: 'camara' | 'galeria') => {
    try {
      if (origen === 'camara') {
        const permiso = await ImagePicker.requestCameraPermissionsAsync();
        if (!permiso.granted) return mostrar('Necesitamos permiso para usar la cámara.', 'error');
      }
      const opciones: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.6, allowsEditing: true };
      const res =
        origen === 'camara'
          ? await ImagePicker.launchCameraAsync(opciones)
          : await ImagePicker.launchImageLibraryAsync(opciones);
      if (!res.canceled && res.assets[0]) actualizar('comprobanteUri', res.assets[0].uri);
    } catch {
      mostrar(
        origen === 'camara' ? 'La cámara no está disponible en este dispositivo.' : 'No se pudo abrir la galería.',
        'error',
      );
    }
  };

  const guardar = async () => {
    setIntentado(true);
    const e = validar(datos);
    setErrores(e);
    if (Object.keys(e).length) {
      mostrar('Revisa los campos marcados en rojo.', 'error');
      return;
    }
    setGuardando(true);
    try {
      await onGuardar(datos);
    } catch (err) {
      mostrar((err as Error).message ?? 'No se pudo guardar el pedido.', 'error');
    } finally {
      setGuardando(false);
    }
  };

  const total = calcularTotal(datos.items);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
        {/* ── Cliente ── */}
        <Seccion icono="person-outline" titulo="Datos del cliente">
          <AppInput
            label="Nombre del cliente"
            icono="person-outline"
            placeholder="Ej. María López"
            value={datos.cliente}
            onChangeText={(t) => actualizar('cliente', t)}
            error={errores.cliente}
            autoCapitalize="words"
          />
          <AppInput
            label="Celular"
            icono="call-outline"
            placeholder="9XXXXXXXX"
            keyboardType="phone-pad"
            maxLength={9}
            value={datos.telefono}
            onChangeText={(t) => actualizar('telefono', t.replace(/\D/g, ''))}
            error={errores.telefono}
          />
          <AppInput
            label="Dirección de entrega (opcional)"
            icono="location-outline"
            placeholder="Av. Ejemplo 123, Lima"
            value={datos.direccion}
            onChangeText={(t) => actualizar('direccion', t)}
          />
        </Seccion>

        {/* ── Productos ── */}
        <Seccion icono="phone-portrait-outline" titulo="Productos">
          {datos.items.map((it) => (
            <View key={it.productoId} style={styles.item}>
              <Image source={{ uri: it.imagen }} style={styles.itemImg} contentFit="contain" />
              <View style={{ flex: 1 }}>
                <Text style={styles.itemNombre} numberOfLines={1}>
                  {it.nombre}
                </Text>
                <Text style={styles.itemPrecio}>
                  {formatoSoles(it.precio)} c/u · <Text style={{ fontWeight: '800' }}>{formatoSoles(it.precio * it.cantidad)}</Text>
                </Text>
              </View>
              <View style={styles.stepper}>
                <Pressable onPress={() => cambiarCantidad(it.productoId, -1)} style={styles.stepBtn} accessibilityLabel="Restar">
                  <Ionicons name={it.cantidad === 1 ? 'trash-outline' : 'remove'} size={16} color={colors.primary} />
                </Pressable>
                <Text style={styles.cantidad}>{it.cantidad}</Text>
                <Pressable onPress={() => cambiarCantidad(it.productoId, 1)} style={styles.stepBtn} accessibilityLabel="Sumar">
                  <Ionicons name="add" size={16} color={colors.primary} />
                </Pressable>
              </View>
            </View>
          ))}
          {errores.items && <Text style={styles.error}>{errores.items}</Text>}
          <AppButton
            titulo="Agregar producto del catálogo"
            icono="add-circle-outline"
            variante="secundario"
            onPress={() => setPickerVisible(true)}
          />
        </Seccion>

        {/* ── Estado ── */}
        <Seccion icono="flag-outline" titulo="Estado del pedido">
          <View style={styles.chips}>
            {ESTADOS_PEDIDO.map((e) => {
              const activo = datos.estado === e.id;
              return (
                <Pressable
                  key={e.id}
                  onPress={() => actualizar('estado', e.id)}
                  style={[styles.chip, activo && { backgroundColor: e.bg, borderColor: e.color }]}
                >
                  <Ionicons name={e.icon} size={14} color={activo ? e.color : colors.textMuted} />
                  <Text style={[styles.chipTexto, activo && { color: e.color }]}>{e.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </Seccion>

        {/* ── Comprobante ── */}
        <Seccion icono="receipt-outline" titulo="Comprobante o foto del producto">
          {datos.comprobanteUri ? (
            <View>
              <Image source={{ uri: datos.comprobanteUri }} style={styles.comprobante} contentFit="cover" />
              <Pressable onPress={() => actualizar('comprobanteUri', null)} style={styles.quitar}>
                <Ionicons name="close" size={18} color="#fff" />
              </Pressable>
            </View>
          ) : (
            <Text style={[font.small, { marginBottom: 10 }]}>
              Se guarda en el teléfono y se sube a Firebase Storage al sincronizar.
            </Text>
          )}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <AppButton titulo="Cámara" icono="camera-outline" variante="outline" compacto style={{ flex: 1 }} onPress={() => elegirImagen('camara')} />
            <AppButton titulo="Galería" icono="images-outline" variante="outline" compacto style={{ flex: 1 }} onPress={() => elegirImagen('galeria')} />
          </View>
        </Seccion>

        {/* ── Notas ── */}
        <Seccion icono="create-outline" titulo="Notas">
          <AppInput
            label="Observaciones (opcional)"
            placeholder="Color, capacidad, forma de pago…"
            multiline
            value={datos.notas}
            onChangeText={(t) => actualizar('notas', t)}
          />
        </Seccion>
      </ScrollView>

      {/* ── Barra inferior con total ── */}
      <View style={[styles.barra, { paddingBottom: insets.bottom + 12 }]}>
        <View>
          <Text style={font.small}>Total del pedido</Text>
          <Text style={styles.total}>{formatoSoles(total)}</Text>
        </View>
        <AppButton titulo={textoGuardar} icono="save-outline" cargando={guardando} onPress={guardar} style={{ flex: 1, marginLeft: 16 }} />
      </View>

      <ProductoPicker
        visible={pickerVisible}
        seleccionados={datos.items.map((i) => i.productoId)}
        onCerrar={() => setPickerVisible(false)}
        onElegir={agregarProducto}
      />
    </KeyboardAvoidingView>
  );
}

function Seccion({
  icono,
  titulo,
  children,
}: {
  icono: keyof typeof Ionicons.glyphMap;
  titulo: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.seccion}>
      <View style={styles.seccionCab}>
        <View style={styles.seccionIcono}>
          <Ionicons name={icono} size={16} color={colors.primary} />
        </View>
        <Text style={font.h3}>{titulo}</Text>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 20, paddingBottom: 40, gap: 16, width: '100%', maxWidth: 720, alignSelf: 'center' },
  seccion: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 16, ...shadow },
  seccionCab: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14 },
  seccionIcono: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    marginBottom: 8,
  },
  itemImg: { width: 48, height: 48, borderRadius: radius.sm, backgroundColor: colors.surfaceMuted },
  itemNombre: { fontSize: 14, fontWeight: '700', color: colors.text },
  itemPrecio: { fontSize: 12, color: colors.textSoft, marginTop: 2 },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.pill,
    padding: 3,
  },
  stepBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cantidad: { minWidth: 28, textAlign: 'center', fontWeight: '800', color: colors.primary },
  error: { color: colors.danger, fontSize: 12, fontWeight: '600', marginBottom: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  chipTexto: { fontSize: 13, fontWeight: '700', color: colors.textSoft },
  comprobante: { width: '100%', height: 190, borderRadius: radius.md, marginBottom: 12 },
  quitar: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(15,23,42,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  barra: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  total: { fontSize: 20, fontWeight: '800', color: colors.text },
});
