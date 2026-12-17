import { openDB } from "idb";

const database = openDB("bark-decoder", 1, {
  upgrade(db) {
    if (!db.objectStoreNames.contains("blobs")) db.createObjectStore("blobs");
  },
});

export async function putBlob(id: string, blob: Blob): Promise<void> {
  const db = await database;
  await db.put("blobs", blob, id);
}

export async function getBlob(id: string): Promise<Blob | undefined> {
  const db = await database;
  return db.get("blobs", id);
}

export async function deleteBlob(id: string): Promise<void> {
  const db = await database;
  await db.delete("blobs", id);
}
