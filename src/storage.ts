import type { Pose } from './pose';
export interface Saved { name: string; pose: Pose; left: boolean; view?: import('./Capture').View }

function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    const open = indexedDB.open('hand-studio', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('poses', { keyPath: 'name' });
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction('poses', mode);
      const req = fn(tx.objectStore('poses'));
      tx.oncomplete = () => { resolve(req.result); open.result.close(); };
      tx.onerror = () => reject(tx.error);
    };
  });
}
export const listPoses = () => run<Saved[]>('readonly', s => s.getAll());
export const savePose = (p: Saved) => run('readwrite', s => s.put(p));
export const deletePose = (name: string) => run('readwrite', s => s.delete(name));
