import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { PedidoForm } from '@/components/PedidoForm';
import { EmptyState, LoadingView } from '@/components/ui/Estados';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { pedidosRepository } from '@/data/repositories/pedidosRepository';
import { PedidoInput } from '@/domain/entities/Pedido';
import { useSync } from '@/presentation/context/SyncContext';
import { useToast } from '@/presentation/context/ToastContext';
import { usePedido } from '@/presentation/hooks/usePedidos';

export default function EditarPedidoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { pedido, cargando } = usePedido(id);
  const { notificarCambio } = useSync();
  const { mostrar } = useToast();

  const guardar = async (datos: PedidoInput) => {
    await pedidosRepository.actualizar(id, datos);
    notificarCambio();
    mostrar('Cambios guardados.', 'exito');
    if (router.canGoBack()) router.back();
    else router.replace(`/pedido/${id}`);
  };

  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader titulo="Editar pedido" subtitulo={pedido?.cliente} atras />
      {cargando ? (
        <LoadingView />
      ) : !pedido ? (
        <EmptyState icono="alert-circle-outline" titulo="Pedido no encontrado" texto="Puede que haya sido eliminado." />
      ) : (
        <PedidoForm
          key={pedido.id}
          inicial={{
            cliente: pedido.cliente,
            telefono: pedido.telefono,
            direccion: pedido.direccion,
            notas: pedido.notas,
            items: pedido.items,
            estado: pedido.estado,
            comprobanteUri: pedido.comprobanteUri ?? pedido.comprobanteUrl,
          }}
          textoGuardar="Guardar cambios"
          onGuardar={guardar}
        />
      )}
    </View>
  );
}
