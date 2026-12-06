export default function MessageBubble({ message }) {
  const isUser = message.role === 'user';

  return (
    <article className={`bubble ${isUser ? 'user' : 'bot'}`}>
      {/* React escapes this text, so a PDF or a user cannot inject HTML */}
      <div className="bubble-text">
        {message.content}
        {message.streaming && (
          <span className="cursor" aria-hidden="true">
            ▍
          </span>
        )}
      </div>

      {message.stopped && <p className="bubble-note">Stopped.</p>}
      {message.failed && (
        <p className="inline-error" role="alert">
          {message.error}
        </p>
      )}
      {message.rewrittenQuestion && (
        <p className="bubble-note">Searched for: “{message.rewrittenQuestion}”</p>
      )}

      {message.sources?.length > 0 && (
        <details className="sources">
          <summary>Sources ({message.sources.length})</summary>
          <ol>
            {message.sources.map((source, i) => (
              <li key={`${source.documentId}-${source.chunkIndex}`}>
                <strong>[{i + 1}]</strong> {source.documentName}
                {source.page ? `, page ${source.page}` : ''}
                <span className="match"> · {Math.round(source.score * 100)}% match</span>
                {source.excerpt && <div className="excerpt">{source.excerpt}…</div>}
              </li>
            ))}
          </ol>
        </details>
      )}
    </article>
  );
}