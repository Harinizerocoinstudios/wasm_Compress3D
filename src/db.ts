import { openDB, type IDBPDatabase } from 'idb';

const DB_NAME = '3D_Models_DB';
const STORE_NAME = 'models';

// Exporting as 'ModelEntry' so the other files can find it
export interface ModelEntry {
  id?: number;      // Optional because IDB generates this
  name: string;
  size: string;
  format: string;
  type: string;
  data: Blob;       // The actual 3D file binary
}

export const initDB = async (): Promise<IDBPDatabase> => {
  return openDB(DB_NAME, 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        // We use 'id' as the auto-incrementing key now for easier lookups
        db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
      }
    },
  });
};

export const saveFile = async (model: Omit<ModelEntry, 'id'>): Promise<void> => {
  const db = await initDB();
  await db.put(STORE_NAME, model);
};

export const getAllFiles = async (): Promise<ModelEntry[]> => {
  const db = await initDB();
  return db.getAll(STORE_NAME);
};