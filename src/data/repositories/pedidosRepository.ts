// ─────────────────────────────────────────────────────────────
//  Repositorio de pedidos sobre SQLite (CRUD local + soporte de sync)
// ─────────────────────────────────────────────────────────────
import * as Crypto from 'expo-crypto';
import { firebaseHabilitado } from '@/config/firebase';
import { getDb } from '@/data/db/database';
import { calcularTotal, EstadoSync, Pedido, PedidoInput } from '@/domain/entities/Pedido';

interface PedidoRow {
  id: string;
  user_id: string;
  cliente: string;
  telefono: string;
  direccion: string;
  notas: string;
  items: string;
  total: number;
  estado: string;
  comprobante_uri: string | null;
  comprobante_url: string | null;
  created_at: number;
  updated_at: number;
  sync_status: string;
  sync_error: string | null;
  eliminado: number;
}

const aPedido = (r: PedidoRow): Pedido => ({
  id: r.id,
  userId: r.user_id,
  cliente: r.cliente,
  telefono: r.telefono,
  direccion: r.direccion,
  notas: r.notas,
  items: JSON.parse(r.items),
  total: r.total,
  estado: r.estado as Pedido['estado'],
  comprobanteUri: r.comprobante_uri,
  comprobanteUrl: r.comprobante_url,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
  syncStatus: r.sync_status as EstadoSync,
  syncError: r.sync_error,
  eliminado: r.eliminado === 1,
});

export const pedidosRepository = {
  /** Historial de pedidos del usuario (sin los eliminados). */
  async listar(userId: string): Promise<Pedido[]> {
    const db = await getDb();
    const filas = await db.getAllAsync<PedidoRow>(
      'SELECT * FROM pedidos WHERE user_id = ? AND eliminado = 0 ORDER BY updated_at DESC',
      userId,
    );
    return filas.map(aPedido);
  },

  async obtener(id: string): Promise<Pedido | null> {
    const db = await getDb();
    const fila = await db.getFirstAsync<PedidoRow>('SELECT * FROM pedidos WHERE id = ?', id);
    return fila ? aPedido(fila) : null;
  },

  async crear(userId: string, datos: PedidoInput): Promise<Pedido> {
    const db = await getDb();
    const ahora = Date.now();
    const id = Crypto.randomUUID();
    await db.runAsync(
      `INSERT INTO pedidos (id, user_id, cliente, telefono, direccion, notas, items, total, estado,
         comprobante_uri, comprobante_url, created_at, updated_at, sync_status, eliminado)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, 'pendiente', 0)`,
      id,
      userId,
      datos.cliente.trim(),
      datos.telefono.trim(),
      datos.direccion.trim(),
      datos.notas.trim(),
      JSON.stringify(datos.items),
      calcularTotal(datos.items),
      datos.estado,
      datos.comprobanteUri,
      ahora,
      ahora,
    );
    return (await this.obtener(id))!;
  },

  async actualizar(id: string, datos: PedidoInput): Promise<Pedido> {
    const db = await getDb();
    const actual = await this.obtener(id);
    if (!actual) throw new Error('El pedido ya no existe.');
    // Si cambió la imagen del comprobante, se vuelve a subir en la próxima sincronización
    const mismaImagen =
      datos.comprobanteUri === actual.comprobanteUri || datos.comprobanteUri === actual.comprobanteUrl;
    const comprobanteUrl = mismaImagen ? actual.comprobanteUrl : null;
    await db.runAsync(
      `UPDATE pedidos SET cliente = ?, telefono = ?, direccion = ?, notas = ?, items = ?, total = ?,
         estado = ?, comprobante_uri = ?, comprobante_url = ?, updated_at = ?,
         sync_status = 'pendiente', sync_error = NULL
       WHERE id = ?`,
      datos.cliente.trim(),
      datos.telefono.trim(),
      datos.direccion.trim(),
      datos.notas.trim(),
      JSON.stringify(datos.items),
      calcularTotal(datos.items),
      datos.estado,
      datos.comprobanteUri,
      comprobanteUrl,
      Date.now(),
      id,
    );
    return (await this.obtener(id))!;
  },

  async cambiarEstado(id: string, estado: Pedido['estado']) {
    const db = await getDb();
    await db.runAsync(
      `UPDATE pedidos SET estado = ?, updated_at = ?, sync_status = 'pendiente', sync_error = NULL WHERE id = ?`,
      estado,
      Date.now(),
      id,
    );
  },

  /** Borrado lógico: se marca y la sincronización lo elimina de la nube y luego lo purga. */
  async eliminar(id: string) {
    // Sin nube configurada no hay nada que propagar: se borra directamente
    if (!firebaseHabilitado) return this.purgar(id);
    const db = await getDb();
    await db.runAsync(
      `UPDATE pedidos SET eliminado = 1, updated_at = ?, sync_status = 'pendiente', sync_error = NULL WHERE id = ?`,
      Date.now(),
      id,
    );
  },

  async purgar(id: string) {
    const db = await getDb();
    await db.runAsync('DELETE FROM pedidos WHERE id = ?', id);
  },

  /** Pedidos que aún no llegan a la nube (incluye eliminados y fallidos). */
  async pendientesDeSync(userId: string): Promise<Pedido[]> {
    const db = await getDb();
    const filas = await db.getAllAsync<PedidoRow>(
      `SELECT * FROM pedidos WHERE user_id = ? AND sync_status != 'sincronizado' ORDER BY updated_at ASC`,
      userId,
    );
    return filas.map(aPedido);
  },

  async contarPendientes(userId: string): Promise<number> {
    const db = await getDb();
    const fila = await db.getFirstAsync<{ n: number }>(
      `SELECT COUNT(*) AS n FROM pedidos WHERE user_id = ? AND sync_status != 'sincronizado'`,
      userId,
    );
    return fila?.n ?? 0;
  },

  /**
   * Marca como sincronizado solo si el pedido no cambió mientras se subía
   * (compara updated_at), así no se pierden ediciones hechas durante la sync.
   */
  async marcarSincronizado(id: string, updatedAt: number, comprobanteUrl: string | null) {
    const db = await getDb();
    await db.runAsync(
      `UPDATE pedidos SET sync_status = 'sincronizado', sync_error = NULL, comprobante_url = ?
       WHERE id = ? AND updated_at = ?`,
      comprobanteUrl,
      id,
      updatedAt,
    );
  },

  async marcarError(id: string, mensaje: string) {
    const db = await getDb();
    await db.runAsync(`UPDATE pedidos SET sync_status = 'error', sync_error = ? WHERE id = ?`, mensaje, id);
  },

  /**
   * Inserta/actualiza un pedido descargado de la nube. Nunca pisa cambios
   * locales pendientes de subir (evita conflictos y duplicados).
   */
  async guardarRemoto(p: Pedido) {
    const db = await getDb();
    const local = await this.obtener(p.id);
    if (local && (local.syncStatus !== 'sincronizado' || local.updatedAt >= p.updatedAt)) return;
    await db.runAsync(
      `INSERT OR REPLACE INTO pedidos (id, user_id, cliente, telefono, direccion, notas, items, total, estado,
         comprobante_uri, comprobante_url, created_at, updated_at, sync_status, sync_error, eliminado)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'sincronizado', NULL, 0)`,
      p.id,
      p.userId,
      p.cliente,
      p.telefono,
      p.direccion,
      p.notas,
      JSON.stringify(p.items),
      p.total,
      p.estado,
      local?.comprobanteUri ?? p.comprobanteUrl,
      p.comprobanteUrl,
      p.createdAt,
      p.updatedAt,
    );
  },

  /** Quita localmente los pedidos sincronizados que ya no existen en la nube. */
  async eliminarAusentes(userId: string, idsRemotos: Set<string>) {
    const db = await getDb();
    const filas = await db.getAllAsync<{ id: string }>(
      `SELECT id FROM pedidos WHERE user_id = ? AND sync_status = 'sincronizado'`,
      userId,
    );
    for (const { id } of filas) {
      if (!idsRemotos.has(id)) await this.purgar(id);
    }
  },
};
