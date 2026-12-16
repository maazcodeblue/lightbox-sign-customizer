const databaseName = 'signmakerz-lightbox';
const storeName = 'drafts';
const draftKey = 'latest';

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function runDraftTransaction(mode, run) {
  const database = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(storeName, mode);
      const request = run(transaction.objectStore(storeName));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error ?? request.error);
    });
  } finally {
    database.close();
  }
}

export async function readDesignDraft() {
  const draft = await runDraftTransaction('readonly', store => store.get(draftKey));
  return draft?.version === 1 ? draft : null;
}

export function writeDesignDraft(draft) {
  return runDraftTransaction('readwrite', store => store.put({ ...draft, version: 1 }, draftKey));
}
