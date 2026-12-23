const open = () => new Promise((res, rej) => {
  const r = indexedDB.open('certisafe', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('drafts', { keyPath: 'id' });
  r.onsuccess = () => res(r.result);
  r.onerror = () => rej(r.error);
});
async function run(mode, work) {
  const db = await open();
  return new Promise((res, rej) => {
    const tx = db.transaction('drafts', mode);
    const req = work(tx.objectStore('drafts'));
    tx.oncomplete = () => res(req.result);
    tx.onerror = tx.onabort = () => rej(tx.error);
  });
}
export const saveDraft = (d) => run('readwrite', (s) => s.put(d));
export const getDraft = (id) => run('readonly', (s) => s.get(id));
export const removeDraft = (id) => run('readwrite', (s) => s.delete(id));
export const listDrafts = async (userId) => (await run('readonly', (s) => s.getAll())).filter((d) => d.userId === userId);
export const clearDrafts = async (userId) => Promise.all((await listDrafts(userId)).map((d) => removeDraft(d.id)));
