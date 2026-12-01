// ─────────────────────────────────────────────────────────────
//  Sincronización SQLite → Firebase Firestore (+ Storage y API REST)
//
//  Estrategia "offline first":
//   1. Todo cambio se guarda primero en SQLite con sync_status='pendiente'.
//   2. Al detectar conexión se suben los pendientes a Firestore usando el
//      UUID local como ID del documento → setDoc es idempotente, por lo que
//      reintentar NUNCA crea duplicados.
//   3. Se descargan los pedidos del usuario desde Firestore para mantener el
//      historial al día entre dispositivos.
// ─────────────────────────────────────────────────────────────
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { firestore } from '@/config/firebase';
import { pedidosApi } from '@/data/api/pedidosApi';
import { pedidosRepository } from '@/data/repositories/pedidosRepository';
import { Pedido } from '@/domain/entities/Pedido';
import { storageService } from './storageService';

export interface ResultadoSync {
  subidos: number;
  eliminados: number;
  descargados: number;
  errores: number;
}

const coleccionPedidos = (uid: string) => collection(firestore!, 'usuarios', uid, 'pedidos');

function conTimeout<T>(promesa: Promise<T>, ms = 15000): Promise<T> {
  return Promise.race([
    promesa,
    new Promise<T>((_, rej) => setTimeout(() => rej(new Error('Tiempo de espera agotado.')), ms)),
  ]);
}

let enCurso: Promise<ResultadoSync> | null = null;

export const syncService = {
  disponible: () => firestore !== null,

  /** Ejecuta una sincronización. Si ya hay una en curso, reutiliza la misma promesa. */
  sincronizar(uid: string): Promise<ResultadoSync> {
    if (!enCurso) {
      enCurso = ejecutar(uid).finally(() => {
        enCurso = null;
      });
    }
    return enCurso;
  },
};

async function ejecutar(uid: string): Promise<ResultadoSync> {
  const r: ResultadoSync = { subidos: 0, eliminados: 0, descargados: 0, errores: 0 };
  if (!firestore) return r;

  // 1) Subir cambios locales pendientes
  const pendientes = await pedidosRepository.pendientesDeSync(uid);
  for (const p of pendientes) {
    try {
      if (p.eliminado) {
        await conTimeout(deleteDoc(doc(coleccionPedidos(uid), p.id)));
        await storageService.eliminarComprobante(uid, p.id);
        await pedidosRepository.purgar(p.id);
        r.eliminados++;
        continue;
      }
      await subirPedido(uid, p);
      r.subidos++;
    } catch (e) {
      r.errores++;
      await pedidosRepository.marcarError(p.id, (e as Error).message ?? 'Error al sincronizar');
    }
  }

  // 2) Descargar el historial remoto del usuario
  const snap = await conTimeout(getDocs(coleccionPedidos(uid)));
  const idsRemotos = new Set<string>();
  for (const d of snap.docs) {
    idsRemotos.add(d.id);
    const data = d.data();
    await pedidosRepository.guardarRemoto({
      id: d.id,
      userId: uid,
      cliente: data.cliente ?? '',
      telefono: data.telefono ?? '',
      direccion: data.direccion ?? '',
      notas: data.notas ?? '',
      items: data.items ?? [],
      total: data.total ?? 0,
      estado: data.estado ?? 'pendiente',
      comprobanteUri: null,
      comprobanteUrl: data.comprobanteUrl ?? null,
      createdAt: data.createdAt ?? Date.now(),
      updatedAt: data.updatedAt ?? Date.now(),
      syncStatus: 'sincronizado',
      syncError: null,
      eliminado: false,
    });
    r.descargados++;
  }
  await pedidosRepository.eliminarAusentes(uid, idsRemotos);
  return r;
}

async function subirPedido(uid: string, p: Pedido) {
  // a) Comprobante → Firebase Storage (solo si es nuevo o cambió)
  const esLocal = !!p.comprobanteUri && !/^https?:/.test(p.comprobanteUri);
  let comprobanteUrl = p.comprobanteUrl ?? (p.comprobanteUri && !esLocal ? p.comprobanteUri : null);
  if (!p.comprobanteUri) comprobanteUrl = null;
  let errorComprobante: string | null = null;
  if (esLocal && !comprobanteUrl && storageService.disponible()) {
    try {
      comprobanteUrl = await conTimeout(
        storageService.subirComprobante(uid, p.id, p.comprobanteUri!),
        30000,
      );
    } catch (e) {
      errorComprobante = `Pedido sincronizado, pero el comprobante no se pudo subir: ${(e as Error).message}`;
    }
  }

  // b) Documento en Firestore (ID = UUID local → sin duplicados)
  await conTimeout(
    setDoc(
      doc(coleccionPedidos(uid), p.id),
      {
        userId: uid,
        cliente: p.cliente,
        telefono: p.telefono,
        direccion: p.direccion,
        notas: p.notas,
        items: p.items,
        total: p.total,
        estado: p.estado,
        comprobanteUrl: comprobanteUrl ?? null,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
        sincronizadoEn: serverTimestamp(),
      },
      { merge: true },
    ),
  );

  // c) Registro en la API REST (servicio simulado). No bloquea la sync si falla.
  pedidosApi.enviarPedido(p).catch(() => undefined);

  if (errorComprobante) {
    await pedidosRepository.marcarError(p.id, errorComprobante);
  } else {
    await pedidosRepository.marcarSincronizado(p.id, p.updatedAt, comprobanteUrl ?? null);
  }
}
