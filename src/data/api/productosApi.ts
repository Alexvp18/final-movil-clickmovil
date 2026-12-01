// ─────────────────────────────────────────────────────────────
//  API REST de productos (DummyJSON) + caché en SQLite para uso offline
// ─────────────────────────────────────────────────────────────
import { getDb } from '@/data/db/database';
import { Producto } from '@/domain/entities/Producto';
import { http } from './httpClient';

interface ProductoDto {
  id: number;
  title: string;
  description: string;
  category: string;
  price: number;
  discountPercentage?: number;
  rating?: number;
  stock?: number;
  brand?: string;
  thumbnail: string;
  images?: string[];
}

interface ListaDto {
  products: ProductoDto[];
}

/** Tipo de cambio referencial USD → PEN para mostrar precios en soles. */
const TIPO_CAMBIO = 3.75;

const CATEGORIAS_API = ['smartphones', 'tablets', 'mobile-accessories'];

const NOMBRE_CATEGORIA: Record<string, string> = {
  smartphones: 'Smartphones',
  tablets: 'Tablets',
  'mobile-accessories': 'Accesorios',
};

const aProducto = (p: ProductoDto): Producto => ({
  id: p.id,
  nombre: p.title,
  marca: p.brand ?? 'Genérico',
  categoria: NOMBRE_CATEGORIA[p.category] ?? p.category,
  descripcion: p.description,
  precio: Math.round(p.price * TIPO_CAMBIO * 100) / 100,
  descuento: Math.round(p.discountPercentage ?? 0),
  rating: p.rating ?? 0,
  stock: p.stock ?? 0,
  imagen: p.images?.[0] ?? p.thumbnail,
  galeria: p.images?.length ? p.images : [p.thumbnail],
});

export const productosApi = {
  /** GET a la API REST: smartphones, tablets y accesorios. */
  async obtenerProductos(): Promise<Producto[]> {
    const respuestas = await Promise.all(
      CATEGORIAS_API.map((c) => http<ListaDto>(`/products/category/${c}?limit=0`)),
    );
    const productos = respuestas.flatMap((r) => r.products.map(aProducto));
    await guardarCache(productos);
    return productos;
  },

  /** Productos guardados la última vez que hubo conexión. */
  async obtenerCache(): Promise<Producto[]> {
    const db = await getDb();
    const filas = await db.getAllAsync<{ data: string }>(
      'SELECT data FROM productos_cache ORDER BY orden ASC',
    );
    return filas.map((f) => JSON.parse(f.data) as Producto);
  },
};

async function guardarCache(productos: Producto[]) {
  const db = await getDb();
  const ahora = Date.now();
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM productos_cache');
    for (const [i, p] of productos.entries()) {
      await db.runAsync(
        'INSERT INTO productos_cache (id, data, orden, updated_at) VALUES (?, ?, ?, ?)',
        p.id,
        JSON.stringify(p),
        i,
        ahora,
      );
    }
  });
}
