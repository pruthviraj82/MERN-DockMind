import { useState } from 'react';

const STATUS_LABEL = { ready: 'Ready', processing: 'Processing…', failed: 'Failed' };

export default function DocumentItem({ doc, onRemove }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleRemove() {
    setBusy(true);
    setError('');
    try {
      await onRemove(doc.id);
    } catch (err) {
      setError(err.message);
      setBusy(false);
      setConfirming(false);
    }
  }

  return (
    <li className="doc">
      <div className="doc-name">{doc.fileName}</div>
      <div className="doc-meta">
        {doc.pages} pages · {doc.chunkCount} chunks · {new Date(doc.createdAt).toLocaleDateString()}
      </div>

      <div className="doc-row">
        <span className={`badge ${doc.status}`}>{STATUS_LABEL[doc.status] ?? doc.status}</span>

        {confirming ? (
          <span>
            Delete?{' '}
            <button className="small-btn danger" onClick={handleRemove} disabled={busy}>
              {busy ? 'Deleting…' : 'Yes'}
            </button>{' '}
            <button className="small-btn" onClick={() => setConfirming(false)} disabled={busy}>
              No
            </button>
          </span>
        ) : (
          <button className="small-btn" onClick={() => setConfirming(true)}>
            Delete
          </button>
        )}
      </div>

      {doc.status === 'failed' && (
        <p className="inline-error">Processing failed. Delete it and upload the PDF again.</p>
      )}
      {error && (
        <p className="inline-error" role="alert">
          {error}
        </p>
      )}
    </li>
  );
}