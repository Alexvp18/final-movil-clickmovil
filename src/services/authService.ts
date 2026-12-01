// ─────────────────────────────────────────────────────────────
//  Servicio de autenticación
//  · Con Firebase configurado → Firebase Authentication (email/contraseña)
//  · Sin .env de Firebase     → modo local (SQLite + hash SHA-256) para
//    poder desarrollar y probar sin conexión.
// ─────────────────────────────────────────────────────────────
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { auth, firebaseHabilitado } from '@/config/firebase';
import { getDb } from '@/data/db/database';
import { Usuario } from '@/domain/entities/Usuario';

export type ModoAuth = 'firebase' | 'local';
export const modoAuth: ModoAuth = firebaseHabilitado ? 'firebase' : 'local';

const CLAVE_SESION_LOCAL = 'clickmovil.sesionLocal';

const aUsuario = (u: User): Usuario => ({
  uid: u.uid,
  email: u.email ?? '',
  nombre: u.displayName || (u.email ?? 'Usuario').split('@')[0],
});

/** Traduce los códigos de error de Firebase a mensajes claros en español. */
export function mensajeError(e: unknown): string {
  const code = (e as { code?: string })?.code ?? '';
  const mapa: Record<string, string> = {
    'auth/invalid-email': 'El correo no tiene un formato válido.',
    'auth/invalid-credential': 'Correo o contraseña incorrectos.',
    'auth/wrong-password': 'Correo o contraseña incorrectos.',
    'auth/user-not-found': 'No existe una cuenta con ese correo.',
    'auth/email-already-in-use': 'Ese correo ya está registrado.',
    'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
    'auth/too-many-requests': 'Demasiados intentos. Espera un momento e inténtalo de nuevo.',
    'auth/network-request-failed': 'Sin conexión. Revisa tu internet e inténtalo de nuevo.',
  };
  return mapa[code] ?? (e as Error)?.message ?? 'Ocurrió un error inesperado.';
}

const hash = (email: string, password: string) =>
  Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${email}:${password}`);

async function sembrarUsuarioDemo() {
  const db = await getDb();
  const existe = await db.getFirstAsync('SELECT email FROM usuarios_locales WHERE email = ?', 'admin@edu.pe');
  if (!existe) {
    await db.runAsync(
      'INSERT INTO usuarios_locales (email, uid, nombre, password_hash, created_at) VALUES (?, ?, ?, ?, ?)',
      'admin@edu.pe',
      'local-admin',
      'Administrador',
      await hash('admin@edu.pe', 'admin123'),
      Date.now(),
    );
  }
}

export const authService = {
  /** Escucha cambios de sesión. Devuelve la función para dejar de escuchar. */
  observarSesion(callback: (u: Usuario | null) => void): () => void {
    if (auth) {
      return onAuthStateChanged(auth, (u) => callback(u ? aUsuario(u) : null));
    }
    let activo = true;
    (async () => {
      await sembrarUsuarioDemo();
      const guardado = await AsyncStorage.getItem(CLAVE_SESION_LOCAL);
      if (activo) callback(guardado ? (JSON.parse(guardado) as Usuario) : null);
    })().catch(() => activo && callback(null));
    return () => {
      activo = false;
    };
  },

  async iniciarSesion(email: string, password: string): Promise<Usuario> {
    const correo = email.trim().toLowerCase();
    if (auth) {
      const cred = await signInWithEmailAndPassword(auth, correo, password);
      return aUsuario(cred.user);
    }
    const db = await getDb();
    const fila = await db.getFirstAsync<{ uid: string; nombre: string; password_hash: string }>(
      'SELECT uid, nombre, password_hash FROM usuarios_locales WHERE email = ?',
      correo,
    );
    if (!fila || fila.password_hash !== (await hash(correo, password))) {
      throw new Error('Correo o contraseña incorrectos.');
    }
    const usuario: Usuario = { uid: fila.uid, nombre: fila.nombre, email: correo };
    await AsyncStorage.setItem(CLAVE_SESION_LOCAL, JSON.stringify(usuario));
    return usuario;
  },

  async registrar(nombre: string, email: string, password: string): Promise<Usuario> {
    const correo = email.trim().toLowerCase();
    if (auth) {
      const cred = await createUserWithEmailAndPassword(auth, correo, password);
      await updateProfile(cred.user, { displayName: nombre.trim() });
      return { ...aUsuario(cred.user), nombre: nombre.trim() };
    }
    const db = await getDb();
    const existe = await db.getFirstAsync('SELECT email FROM usuarios_locales WHERE email = ?', correo);
    if (existe) throw new Error('Ese correo ya está registrado.');
    const usuario: Usuario = { uid: `local-${Crypto.randomUUID()}`, nombre: nombre.trim(), email: correo };
    await db.runAsync(
      'INSERT INTO usuarios_locales (email, uid, nombre, password_hash, created_at) VALUES (?, ?, ?, ?, ?)',
      correo,
      usuario.uid,
      usuario.nombre,
      await hash(correo, password),
      Date.now(),
    );
    await AsyncStorage.setItem(CLAVE_SESION_LOCAL, JSON.stringify(usuario));
    return usuario;
  },

  async recuperarClave(email: string): Promise<string> {
    if (auth) {
      await sendPasswordResetEmail(auth, email.trim().toLowerCase());
      return 'Te enviamos un correo para restablecer tu contraseña.';
    }
    return 'En modo local no se envían correos. Usuario de prueba: admin@edu.pe / admin123.';
  },

  async cerrarSesion() {
    if (auth) await signOut(auth);
    await AsyncStorage.removeItem(CLAVE_SESION_LOCAL);
  },
};
