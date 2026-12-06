import { useState } from 'react';

export default function ConversationItem({ conversation, active, onSelect, onRename, onRemove }) {
  const [mode, setMode] = useState('view'); // 'view', 'rename' or 'delete'
  const [title, setTitle] = useState(conversation.title);
  const [error, setError] = useState('');

  function startRename() {
    setTitle(conversation.title);
    setError('');
    setMode('rename');
  }

  async function save(event) {
    event.preventDefault();
    const clean = title.trim();
    if (!clean || clean === conversation.title) {
      setMode('view');
      return;
    }
    try {
      await onRename(conversation.id, clean);
      setMode('view');
    } catch (err) {
      setError(err.message);
    }
  }

  async function confirmDelete() {
    try {
      await onRemove(conversation.id);
    } catch (err) {
      setError(err.message);
      setMode('view');
    }
  }

  return (
    <li className="chat-item">
      {mode === 'rename' ? (
        <form className="chat-edit" onSubmit={save}>
          <input
            aria-label="Chat title"
            value={title}
            maxLength={120}
            autoFocus
            onChange={(e) => setTitle(e.target.value)}
          />
          <button className="small-btn" type="submit">
            Save
          </button>
          <button className="small-btn" type="button" onClick={() => setMode('view')}>
            Cancel
          </button>
        </form>
      ) : (
        <>
          <button
            className="chat-link"
            aria-current={active ? 'true' : undefined}
            title={conversation.title}
            onClick={() => onSelect(conversation.id)}
          >
            {conversation.title}
          </button>

          {mode === 'delete' ? (
            <div className="chat-actions">
              Delete this chat?
              <button className="small-btn danger" onClick={confirmDelete}>
                Yes
              </button>
              <button className="small-btn" onClick={() => setMode('view')}>
                No
              </button>
            </div>
          ) : (
            <div className="chat-actions">
              <button className="small-btn" onClick={startRename}>
                Rename
              </button>
              <button className="small-btn" onClick={() => setMode('delete')}>
                Delete
              </button>
            </div>
          )}
        </>
      )}
      {error && (
        <p className="inline-error" role="alert">
          {error}
        </p>
      )}
    </li>
  );
}