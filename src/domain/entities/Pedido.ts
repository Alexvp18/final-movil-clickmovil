import { colors } from '@/config/theme';

export type EstadoPedido = 'pendiente' | 'en_proceso' | 'enviado' | 'entregado' | 'cancelado';

/** Estado de sincronización de un pedido local con la nube. */
export type EstadoSync = 'pendiente' | 'sincronizado' | 'error';

export interface PedidoItem {
  productoId: number;
  nombre: string;
  marca: string;
  imagen: string;
  precio: number;
  cantidad: number;
}

export interface Pedido {
  id: string;
  userId: string;
  cliente: string;
  telefono: string;
  direccion: string;
  notas: string;
  items: PedidoItem[];
  total: number;
  estado: EstadoPedido;
  /** URI local de la imagen del comprobante (cámara / galería) */
  comprobanteUri: string | null;
  /** URL pública en Firebase Storage una vez subido */
  comprobanteUrl: string | null;
  createdAt: number;
  updatedAt: number;
  syncStatus: EstadoSync;
  syncError: string | null;
  eliminado: boolean;
}

/** Datos que el usuario llena en el formulario. */
export type PedidoInput = Pick<
  Pedido,
  'cliente' | 'telefono' | 'direccion' | 'notas' | 'items' | 'estado' | 'comprobanteUri'
>;

export const ESTADOS_PEDIDO: {
  id: EstadoPedido;
  label: string;
  color: string;
  bg: string;
  icon: 'time-outline' | 'construct-outline' | 'car-outline' | 'checkmark-done-outline' | 'close-circle-outline';
}[] = [
  { id: 'pendiente', label: 'Pendiente', color: colors.warning, bg: colors.warningSoft, icon: 'time-outline' },
  { id: 'en_proceso', label: 'En proceso', color: colors.info, bg: colors.infoSoft, icon: 'construct-outline' },
  { id: 'enviado', label: 'Enviado', color: colors.purple, bg: colors.purpleSoft, icon: 'car-outline' },
  { id: 'entregado', label: 'Entregado', color: colors.success, bg: colors.successSoft, icon: 'checkmark-done-outline' },
  { id: 'cancelado', label: 'Cancelado', color: colors.danger, bg: colors.dangerSoft, icon: 'close-circle-outline' },
];

export const infoEstado = (estado: EstadoPedido) =>
  ESTADOS_PEDIDO.find((e) => e.id === estado) ?? ESTADOS_PEDIDO[0];

export const calcularTotal = (items: PedidoItem[]) =>
  Math.round(items.reduce((acc, it) => acc + it.precio * it.cantidad, 0) * 100) / 100;
