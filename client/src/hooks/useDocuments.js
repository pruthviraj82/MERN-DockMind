import { useCallback, useEffect, useRef, useState } from 'react';
import * as documentsApi from '../api/documents.js';

const POLL_MS = 3000;

export function useDocuments() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [uploads, setUploads] = useState([]); // files being sent right now, or that failed
  const nextUploadId = useRef(0);

  const reload = useCallback(async (signal) => {
    try {
      const list = await documentsApi.listDocuments(signal);
      setDocuments(list);
      setError('');
    } catch (err) {
      if (err.name !== 'AbortError') setError(err.message);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  // Load the list once when the screen opens
  useEffect(() => {
    const controller = new AbortController();
    reload(controller.signal);
    return () => controller.abort();
  }, [reload]);

  // While any document is still processing, check again every few seconds
  const hasProcessing = documents.some((doc) => doc.status === 'processing');
  useEffect(() => {
    if (!hasProcessing) return;
    const timer = setTimeout(() => reload(), POLL_MS);
    return () => clearTimeout(timer);
  }, [hasProcessing, documents, reload]);

  // Sends the files one after another, each with its own row
  const upload = useCallback(
    async (files) => {
      for (const file of files) {
        const id = nextUploadId.current++;
        setUploads((prev) => [...prev, { id, name: file.name, status: 'uploading', message: '' }]);

        try {
          await documentsApi.uploadDocument(file);
          setUploads((prev) => prev.filter((u) => u.id !== id));
        } catch (err) {
          setUploads((prev) =>
            prev.map((u) => (u.id === id ? { ...u, status: 'error', message: err.message } : u))
          );
        }
        await reload(); // success or failure, the server's list is the truth
      }
    },
    [reload]
  );

  const dismissUpload = useCallback((id) => {
    setUploads((prev) => prev.filter((u) => u.id !== id));
  }, []);

  const remove = useCallback(async (id) => {
    await documentsApi.deleteDocument(id);
    setDocuments((prev) => prev.filter((doc) => doc.id !== id));
  }, []);

  const readyCount = documents.filter((doc) => doc.status === 'ready').length;

  return { documents, uploads, loading, error, readyCount, upload, remove, dismissUpload, reload };
}
