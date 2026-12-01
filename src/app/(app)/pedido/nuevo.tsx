import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo } from 'react';
import { View } from 'react-native';
import { PedidoForm } from '@/components/PedidoForm';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { pedidosRepository } from '@/data/repositories/pedidosRepository';
import { PedidoInput } from '@/domain/entities/Pedido';
import { useAuth } from '@/presentation/context/AuthContext';
import { useProductos } from '@/presentation/context/ProductosContext';
import { useSync } from '@/presentation/context/SyncContext';
import { useToast } from '@/presentation/context/ToastContext';

export default function NuevoPedidoScreen() {
  const { productoId } = useLocalSearchParams<{ productoId?: string }>();
  const { usuario } = useAuth();
  const { productos } = useProductos();
  const { notificarCambio, online, nubeDisponible } = useSync();
  const { mostrar } = useToast();

  // Si se llegó desde el catálogo, el producto ya viene agregado
  const inicial = useMemo<PedidoInput>(() => {
    const p = productos.find((x) => String(x.id) === productoId);
    return {
      cliente: '',
      telefono: '',
      direccion: '',
      notas: '',
      estado: 'pendiente',
      comprobanteUri: null,
      items: p ? [{ productoId: p.id, nombre: p.nombre, marca: p.marca, imagen: p.imagen, precio: p.precio, cantidad: 1 }] : [],
    };
    // Solo se calcula al abrir la pantalla
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const guardar = async (datos: PedidoInput) => {
    const pedido = await pedidosRepository.crear(usuario!.uid, datos);
    notificarCambio();
    mostrar(
      online && nubeDisponible
        ? 'Pedido registrado. Sincronizando con la nube…'
        : 'Pedido guardado en el teléfono. Se sincronizará al tener conexión.',
      'exito',
    );
    router.replace(`/pedido/${pedido.id}`);
  };

  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader titulo="Nuevo pedido" subtitulo="Se guarda primero en el teléfono (SQLite)" atras />
      <PedidoForm inicial={inicial} textoGuardar="Registrar pedido" onGuardar={guardar} />
    </View>
  );
}
