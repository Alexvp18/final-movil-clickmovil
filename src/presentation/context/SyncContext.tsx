// ─────────────────────────────────────────────────────────────
//  Contexto de sincronización
//  · Detecta la conexión con NetInfo.
//  · Al volver internet (o tras guardar un cambio) sube los pedidos
//    pendientes de SQLite a Firebase automáticamente.
//  · Expone "version" para que las listas se recarguen tras cada sync.
// ─────────────────────────────────────────────────────────────
import NetInfo from '@react-native-community/netinfo';
import React, {
  createContext,
  PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { pedidosRepository } from '@/data/repositories/pedidosRepository';
import { ResultadoSync, syncService } from '@/services/syncService';
import { useAuth } from './AuthContext';

interface SyncContextValue {
  online: boolean;
  /** true si Firebase está configurado y se puede sincronizar */
  nubeDisponible: boolean;
  sincronizando: boolean;
  pendientes: number;
  ultimaSync: number | null;
  error: string | null;
  /** Se incrementa cada vez que cambian los datos locales */
  version: number;
  sincronizarAhora: () => Promise<ResultadoSync | null>;
  /** Llamar después de crear/editar/eliminar un pedido */
  notificarCambio: () => void;
}

const SyncContext = createContext<SyncContextValue | undefined>(undefined);

export function SyncProvider({ children }: PropsWithChildren) {
  const { usuario } = useAuth();
  const [online, setOnline] = useState(true);
  const [sincronizando, setSincronizando] = useState(false);
  const [pendientes, setPendientes] = useState(0);
  const [ultimaSync, setUltimaSync] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const onlineRef = useRef(true);

  const nubeDisponible = syncService.disponible();
  const uid = usuario?.uid;

  const actualizarPendientes = useCallback(async () => {
    if (!uid) return setPendientes(0);
    setPendientes(await pedidosRepository.contarPendientes(uid));
  }, [uid]);

  const sincronizarAhora = useCallback(async (): Promise<ResultadoSync | null> => {
    if (!uid || !nubeDisponible || !onlineRef.current) {
      await actualizarPendientes();
      return null;
    }
    setSincronizando(true);
    setError(null);
    try {
      const r = await syncService.sincronizar(uid);
      setUltimaSync(Date.now());
      if (r.errores) setError(`${r.errores} pedido(s) no se pudieron sincronizar.`);
      return r;
    } catch (e) {
      setError((e as Error).message ?? 'Error de sincronización');
      return null;
    } finally {
      setSincronizando(false);
      setVersion((v) => v + 1);
      await actualizarPendientes();
    }
  }, [uid, nubeDisponible, actualizarPendientes]);

  const notificarCambio = useCallback(() => {
    setVersion((v) => v + 1);
    void sincronizarAhora();
  }, [sincronizarAhora]);

  // Escucha de conectividad: al recuperar internet → sincroniza automáticamente
  useEffect(() => {
    return NetInfo.addEventListener((state) => {
      const ahoraOnline = state.isConnected !== false && state.isInternetReachable !== false;
      const volvio = ahoraOnline && !onlineRef.current;
      onlineRef.current = ahoraOnline;
      setOnline(ahoraOnline);
      if (volvio) void sincronizarAhora();
    });
  }, [sincronizarAhora]);

  // Al iniciar sesión: sincroniza (sube pendientes y descarga el historial)
  useEffect(() => {
    const t = setTimeout(() => {
      if (uid) void sincronizarAhora();
      else {
        setPendientes(0);
        setUltimaSync(null);
        setError(null);
      }
    }, 0);
    return () => clearTimeout(t);
  }, [uid, sincronizarAhora]);

  return (
    <SyncContext.Provider
      value={{
        online,
        nubeDisponible,
        sincronizando,
        pendientes,
        ultimaSync,
        error,
        version,
        sincronizarAhora,
        notificarCambio,
      }}
    >
      {children}
    </SyncContext.Provider>
  );
}

export function useSync() {
  const ctx = useContext(SyncContext);
  if (!ctx) throw new Error('useSync debe usarse dentro de SyncProvider');
  return ctx;
}
