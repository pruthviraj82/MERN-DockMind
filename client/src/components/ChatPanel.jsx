import { useEffect, useRef, useState } from 'react';
import MessageBubble from './MessageBubble.jsx';

export default function ChatPanel({
  messages,
  streaming,
  loadingMessages,
  error,
  canAsk,
  onSend,
  onStop,
}) {
  const [text, setText] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages]);

  function submit(event) {
    event.preventDefault();
    const question = text.trim();
    if (!question || streaming || !canAsk) return;
    setText('');
    onSend(question);
  }

  function handleKeyDown(event) {
    // Enter sends, Shift+Enter makes a new line
    if (event.key === 'Enter' && !event.shiftKey) submit(event);
  }

  return (
    <div className="chat-panel">
      <div className="messages" role="log" aria-label="Conversation">
        {loadingMessages && <p className="muted">Loading messages…</p>}

        {!loadingMessages && messages.length === 0 && (
          <div className="empty-chat">
            <h1>Ask your documents</h1>
            <p>
              {canAsk
                ? 'Type a question below. Answers come only from your PDFs, with sources.'
                : 'Upload a PDF in the sidebar first. It must show Ready before you can ask.'}
            </p>
          </div>
        )}

        {messages.map((message) => (
          <MessageBubble key={message.id} message={message} />
        ))}
        <div ref={endRef} />
      </div>

      {error && (
        <p className="error chat-error" role="alert">
          {error}
        </p>
      )}

      <form className="composer" onSubmit={submit}>
        <textarea
          aria-label="Your question"
          rows={2}
          maxLength={1000}
          placeholder={canAsk ? 'Ask a question about your documents…' : 'Upload a PDF to start'}
          value={text}
          disabled={!canAsk}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        {streaming ? (
          <button type="button" className="stop" onClick={onStop}>
            Stop
          </button>
        ) : (
          <button type="submit" disabled={!canAsk || !text.trim()}>
            Send
          </button>
        )}
      </form>
    </div>
  );
}