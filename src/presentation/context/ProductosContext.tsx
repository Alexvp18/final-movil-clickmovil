// ─────────────────────────────────────────────────────────────
//  Catálogo de productos compartido (API REST + caché SQLite)
//  Estados: cargando, error, datos en caché (offline) y recarga.
// ─────────────────────────────────────────────────────────────
import React, { createContext, PropsWithChildren, useCallback, useContext, useEffect, useState } from 'react';
import { productosApi } from '@/data/api/productosApi';
import { Producto } from '@/domain/entities/Producto';

interface ProductosContextValue {
  productos: Producto[];
  cargando: boolean;
  error: string | null;
  /** true si se muestran datos guardados porque la API no respondió */
  desdeCache: boolean;
  recargar: () => Promise<void>;
}

const ProductosContext = createContext<ProductosContextValue | undefined>(undefined);

export function ProductosProvider({ children }: PropsWithChildren) {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [desdeCache, setDesdeCache] = useState(false);

  const recargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      setProductos(await productosApi.obtenerProductos());
      setDesdeCache(false);
    } catch (e) {
      const cache = await productosApi.obtenerCache().catch(() => []);
      if (cache.length) {
        setProductos(cache);
        setDesdeCache(true);
      } else {
        setError((e as Error).message);
      }
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    // Primero muestra la caché (arranque instantáneo) y luego consulta la API
    productosApi
      .obtenerCache()
      .then((cache) => cache.length && setProductos(cache))
      .catch(() => undefined)
      .finally(() => void recargar());
  }, [recargar]);

  return (
    <ProductosContext.Provider value={{ productos, cargando, error, desdeCache, recargar }}>
      {children}
    </ProductosContext.Provider>
  );
}

export function useProductos() {
  const ctx = useContext(ProductosContext);
  if (!ctx) throw new Error('useProductos debe usarse dentro de ProductosProvider');
  return ctx;
}
