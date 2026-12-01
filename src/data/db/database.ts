// ─────────────────────────────────────────────────────────────
//  Base de datos local SQLite (expo-sqlite)
//  Permite usar la app sin conexión: los pedidos se guardan aquí
//  primero y luego se sincronizan con Firebase.
// ─────────────────────────────────────────────────────────────
import * as SQLite from 'expo-sqlite';

const DB_NAME = 'clickmovil.db';
const DB_VERSION = 1;

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function migrar(db: SQLite.SQLiteDatabase) {
  const fila = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const versionActual = fila?.user_version ?? 0;
  if (versionActual >= DB_VERSION) return;

  await db.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS pedidos (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL,
      cliente TEXT NOT NULL,
      telefono TEXT NOT NULL,
      direccion TEXT NOT NULL DEFAULT '',
      notas TEXT NOT NULL DEFAULT '',
      items TEXT NOT NULL,
      total REAL NOT NULL,
      estado TEXT NOT NULL,
      comprobante_uri TEXT,
      comprobante_url TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      sync_status TEXT NOT NULL DEFAULT 'pendiente',
      sync_error TEXT,
      eliminado INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS idx_pedidos_user ON pedidos (user_id, eliminado, updated_at);

    CREATE TABLE IF NOT EXISTS productos_cache (
      id INTEGER PRIMARY KEY NOT NULL,
      data TEXT NOT NULL,
      orden INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS usuarios_locales (
      email TEXT PRIMARY KEY NOT NULL,
      uid TEXT NOT NULL,
      nombre TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    PRAGMA user_version = ${DB_VERSION};
  `);
}

/** Devuelve la conexión única (singleton) a la base de datos, ya migrada. */
export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await migrar(db);
      return db;
    })().catch((e) => {
      dbPromise = null;
      throw e;
    });
  }
  return dbPromise;
}
