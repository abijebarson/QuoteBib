// IndexedDB utility for persisting manuscript PDFs across browser refreshes
const DB_NAME = 'QuoteBibManuscriptDB';
const DB_VERSION = 1;
const STORE_NAME = 'manuscripts';

function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = (event) => resolve(event.target.result);
    request.onerror = (event) => reject(event.target.error);
  });
}

/**
 * Save PDF data (Blob / File / ArrayBuffer) associated with a project ID
 */
export async function saveManuscriptPdf(projectId, fileOrBuffer, fileName = 'manuscript.pdf') {
  try {
    const db = await openDB();
    let buffer;
    if (fileOrBuffer instanceof Blob || fileOrBuffer instanceof File) {
      buffer = await fileOrBuffer.arrayBuffer();
    } else if (fileOrBuffer instanceof ArrayBuffer) {
      buffer = fileOrBuffer;
    } else {
      throw new Error('Unsupported buffer format');
    }

    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const record = {
        id: projectId || 'default_project',
        data: buffer,
        name: fileName || fileOrBuffer.name || 'manuscript.pdf',
        size: buffer.byteLength,
        updatedAt: Date.now()
      };

      const request = store.put(record);
      request.onsuccess = () => resolve(record);
      request.onerror = (e) => reject(e.target.error);
    });
  } catch (err) {
    console.error('Failed to save PDF to IndexedDB:', err);
    throw err;
  }
}

/**
 * Load stored PDF for a project
 */
export async function loadManuscriptPdf(projectId) {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const request = store.get(projectId || 'default_project');

      request.onsuccess = (e) => {
        const record = e.target.result;
        if (record && record.data) {
          resolve({
            data: record.data,
            name: record.name,
            updatedAt: record.updatedAt
          });
        } else {
          resolve(null);
        }
      };
      request.onerror = (e) => reject(e.target.error);
    });
  } catch (err) {
    console.error('Failed to load PDF from IndexedDB:', err);
    return null;
  }
}

/**
 * Delete stored PDF for a project
 */
export async function deleteManuscriptPdf(projectId) {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const request = store.delete(projectId || 'default_project');

      request.onsuccess = () => resolve(true);
      request.onerror = (e) => reject(e.target.error);
    });
  } catch (err) {
    console.error('Failed to delete PDF from IndexedDB:', err);
    return false;
  }
}
