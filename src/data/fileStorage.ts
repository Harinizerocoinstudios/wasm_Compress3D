import { openDB } from 'idb';

const DB_NAME = 'uploadedFilesDB';
const STORE_NAME = 'files';

export const initDB = async () => {
  return openDB(DB_NAME, 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'name' });
      }
    },
  });
};

export const saveFile = async (file: File) => {
  const db = await initDB();
  const reader = new FileReader();
  return new Promise<void>((resolve, reject) => {
    reader.onload = async () => {
      await db.put(STORE_NAME, {
        name: file.webkitRelativePath || file.name,
        data: reader.result,
        type: file.type,
      });
      resolve();
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export const getAllFiles = async () => {
  const db = await initDB();
  return db.getAll(STORE_NAME);
};

export const clearFiles = async () => {
  const db = await initDB();
  return db.clear(STORE_NAME);
};