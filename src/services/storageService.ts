// ─────────────────────────────────────────────────────────────
//  Firebase Storage: subida de comprobantes / fotos de pedidos
// ─────────────────────────────────────────────────────────────
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { storage } from '@/config/firebase';

const rutaComprobante = (uid: string, pedidoId: string) => `comprobantes/${uid}/${pedidoId}.jpg`;

export const storageService = {
  disponible: () => storage !== null,

  /** Sube la imagen local y devuelve su URL de descarga. */
  async subirComprobante(uid: string, pedidoId: string, uriLocal: string): Promise<string> {
    if (!storage) throw new Error('Firebase Storage no está configurado.');
    const blob = await (await fetch(uriLocal)).blob();
    const destino = ref(storage, rutaComprobante(uid, pedidoId));
    await uploadBytes(destino, blob, { contentType: blob.type || 'image/jpeg' });
    return getDownloadURL(destino);
  },

  async eliminarComprobante(uid: string, pedidoId: string) {
    if (!storage) return;
    try {
      await deleteObject(ref(storage, rutaComprobante(uid, pedidoId)));
    } catch {
      // Si no existía el archivo no es un error para el usuario.
    }
  },
};
