// Hooks de lectura de pedidos desde SQLite (se recargan tras cada cambio o sync)
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { pedidosRepository } from '@/data/repositories/pedidosRepository';
import { Pedido } from '@/domain/entities/Pedido';
import { useAuth } from '@/presentation/context/AuthContext';
import { useSync } from '@/presentation/context/SyncContext';

export function usePedidos() {
  const { usuario } = useAuth();
  const { version } = useSync();
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!usuario) return;
      let activo = true;
      pedidosRepository
        .listar(usuario.uid)
        .then((lista) => {
          if (!activo) return;
          setPedidos(lista);
          setError(null);
        })
        .catch((e) => activo && setError((e as Error).message))
        .finally(() => activo && setCargando(false));
      return () => {
        activo = false;
      };
      // version fuerza la recarga cuando cambian los datos
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [usuario, version]),
  );

  return { pedidos, cargando, error };
}

export function usePedido(id: string | undefined) {
  const { version } = useSync();
  const [pedido, setPedido] = useState<Pedido | null>(null);
  const [cargando, setCargando] = useState(true);

  useFocusEffect(
    useCallback(() => {
      if (!id) return;
      let activo = true;
      pedidosRepository
        .obtener(id)
        .then((p) => activo && setPedido(p))
        .finally(() => activo && setCargando(false));
      return () => {
        activo = false;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id, version]),
  );

  return { pedido, cargando };
}
