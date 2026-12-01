/** Producto del catálogo, obtenido desde la API REST. */
export interface Producto {
  id: number;
  nombre: string;
  marca: string;
  categoria: string;
  descripcion: string;
  /** Precio en soles (S/) */
  precio: number;
  /** Porcentaje de descuento informado por la API */
  descuento: number;
  rating: number;
  stock: number;
  imagen: string;
  galeria: string[];
}
