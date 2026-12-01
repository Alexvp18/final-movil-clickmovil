// ─────────────────────────────────────────────────────────────
//  API REST de pedidos (servicio simulado DummyJSON /carts)
//  Se usa durante la sincronización para registrar el pedido en el
//  backend REST; la fuente de verdad en la nube es Firestore.
// ─────────────────────────────────────────────────────────────
import { Pedido } from '@/domain/entities/Pedido';
import { http } from './httpClient';

interface CartDto {
  id: number;
  total: number;
  totalProducts: number;
}

export const pedidosApi = {
  async enviarPedido(pedido: Pedido): Promise<CartDto> {
    return http<CartDto>('/carts/add', {
      method: 'POST',
      body: JSON.stringify({
        userId: 1,
        products: pedido.items.map((it) => ({ id: it.productoId, quantity: it.cantidad })),
      }),
    });
  },
};
