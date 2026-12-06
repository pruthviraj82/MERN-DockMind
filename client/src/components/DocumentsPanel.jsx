import { useState } from 'react';
import DocumentItem from './DocumentItem.jsx';

const MAX_MB = Number(import.meta.env.VITE_MAX_UPLOAD_MB ?? 10);

export default function DocumentsPanel({
  documents,
  uploads,
  loading,
  error,
  onUpload,
  onRemove,
  onDismissUpload,
  onRetry,
}) {
  const [dragging, setDragging] = useState(false);
  const [notice, setNotice] = useState('');

  function handleFiles(fileList) {
    const files = Array.from(fileList);
    const valid = files.filter(
      (file) => file.name.toLowerCase().endsWith('.pdf') && file.size <= MAX_MB * 1024 * 1024
    );

    const skipped = files.length - valid.length;
    setNotice(skipped > 0 ? `${skipped} file(s) skipped: only PDFs up to ${MAX_MB} MB are accepted.` : '');

    if (valid.length > 0) onUpload(valid);
  }

  const isEmpty = !loading && !error && documents.length === 0 && uploads.length === 0;

  return (
    <section className="docs" aria-labelledby="docs-title">
      <h2 id="docs-title">Documents</h2>

      <label
        className={`dropzone${dragging ? ' dragging' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
      >
        <input
          type="file"
          accept=".pdf,application/pdf"
          multiple
          className="sr-only"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = ''; // lets the user pick the same file again later
          }}
        />
        <strong>Drop PDFs here</strong>
        <span>or click to choose files (up to {MAX_MB} MB each)</span>
      </label>

      {notice && <p className="inline-error">{notice}</p>}

      {loading && <p className="muted">Loading…</p>}

      {error && (
        <p className="error" role="alert">
          {error}{' '}
          <button className="small-btn" onClick={() => onRetry()}>
            Retry
          </button>
        </p>
      )}

      {isEmpty && <p className="muted">No documents yet. Upload a PDF to begin.</p>}

      <ul className="doc-list">
        {uploads.map((upload) => (
          <li className="doc" key={`upload-${upload.id}`}>
            <div className="doc-name">{upload.name}</div>
            {upload.status === 'uploading' ? (
              <div className="doc-meta" role="status">
                Uploading and processing… this can take a minute.
              </div>
            ) : (
              <>
                <p className="inline-error" role="alert">
                  {upload.message}
                </p>
                <button className="small-btn" onClick={() => onDismissUpload(upload.id)}>
                  Dismiss
                </button>
              </>
            )}
          </li>
        ))}

        {documents.map((doc) => (
          <DocumentItem key={doc.id} doc={doc} onRemove={onRemove} />
        ))}
      </ul>
    </section>
  );
}