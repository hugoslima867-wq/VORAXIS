import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { Ficha } from '@/types';

const DB_NAME = 'voraxis-db';
const DB_VERSION = 1;

interface VoraxisDB extends DBSchema {
  fichas: {
    key: string;
    value: Ficha;
    indexes: {
      'by-user': string;
      'by-dimensao': string;
    };
  };
  pending_ops: {
    key: string;
    value: {
      id: string;
      type: 'upsert' | 'delete';
      ficha_id: string;
      payload?: Ficha;
      timestamp: number;
    };
  };
}

let dbInstance: IDBPDatabase<VoraxisDB> | null = null;

export async function getDB(): Promise<IDBPDatabase<VoraxisDB>> {
  if (dbInstance) return dbInstance;

  dbInstance = await openDB<VoraxisDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      // Store de fichas
      const fichaStore = db.createObjectStore('fichas', { keyPath: 'id' });
      fichaStore.createIndex('by-user', 'user_id');
      fichaStore.createIndex('by-dimensao', 'dimensao');

      // Store de operações pendentes para sync
      db.createObjectStore('pending_ops', { keyPath: 'id' });
    },
  });

  return dbInstance;
}

// ── Fichas ──────────────────────────────────────────────────

export async function localGetFichasByUser(userId: string): Promise<Ficha[]> {
  const db = await getDB();
  const fichas = await db.getAllFromIndex('fichas', 'by-user', userId);
  return fichas.filter((f) => !f._deleted);
}

export async function localGetFicha(id: string): Promise<Ficha | undefined> {
  const db = await getDB();
  return db.get('fichas', id);
}

export async function localUpsertFicha(ficha: Ficha): Promise<void> {
  const db = await getDB();
  await db.put('fichas', ficha);
}

export async function localDeleteFicha(id: string): Promise<void> {
  const db = await getDB();
  const ficha = await db.get('fichas', id);
  if (ficha) {
    await db.put('fichas', { ...ficha, _deleted: true, _dirty: true });
  }
}

export async function localHardDeleteFicha(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('fichas', id);
}

export async function localGetDirtyFichas(userId: string): Promise<Ficha[]> {
  const db = await getDB();
  const all = await db.getAllFromIndex('fichas', 'by-user', userId);
  return all.filter((f) => f._dirty);
}

// ── Pending ops ──────────────────────────────────────────────

export async function addPendingOp(
  type: 'upsert' | 'delete',
  fichaId: string,
  payload?: Ficha
): Promise<void> {
  const db = await getDB();
  await db.put('pending_ops', {
    id: `${type}-${fichaId}`,
    type,
    ficha_id: fichaId,
    payload,
    timestamp: Date.now(),
  });
}

export async function getPendingOps() {
  const db = await getDB();
  return db.getAll('pending_ops');
}

export async function removePendingOp(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('pending_ops', id);
}

export async function clearAllPendingOps(): Promise<void> {
  const db = await getDB();
  await db.clear('pending_ops');
}
