import ConversationItem from './ConversationItem.jsx';

export default function ConversationList({
  conversations,
  activeId,
  onSelect,
  onNew,
  onRename,
  onRemove,
}) {
  return (
    <section className="chats" aria-labelledby="chats-title">
      <div className="chats-head">
        <h2 id="chats-title">Chats</h2>
        <button className="small-btn" onClick={onNew}>
          New chat
        </button>
      </div>

      {conversations.length === 0 ? (
        <p className="muted">No chats yet. Ask your first question.</p>
      ) : (
        <ul className="chat-list">
          {conversations.map((conversation) => (
            <ConversationItem
              key={conversation.id}
              conversation={conversation}
              active={conversation.id === activeId}
              onSelect={onSelect}
              onRename={onRename}
              onRemove={onRemove}
            />
          ))}
        </ul>
      )}
    </section>
  );
}