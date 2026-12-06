import { useAuth } from '../auth/auth-context.js';
import ChatPanel from '../components/ChatPanel.jsx';
import ConversationList from '../components/ConversationList.jsx';
import DocumentsPanel from '../components/DocumentsPanel.jsx';
import { useChat } from '../hooks/useChat.js';
import { useDocuments } from '../hooks/useDocuments.js';

export default function HomePage() {
  const { user, logout } = useAuth();
  const docs = useDocuments();
  const chat = useChat();

  return (
    <div className="shell">
      <header className="topbar">
        <strong>DocuMind</strong>
        <span className="muted">{user.name}</span>
        <button className="link-button" onClick={logout}>
          Log out
        </button>
      </header>

      <aside className="sidebar">
        <ConversationList
          conversations={chat.conversations}
          activeId={chat.activeId}
          onSelect={chat.select}
          onNew={chat.newChat}
          onRename={chat.rename}
          onRemove={chat.remove}
        />
        <DocumentsPanel
          documents={docs.documents}
          uploads={docs.uploads}
          loading={docs.loading}
          error={docs.error}
          onUpload={docs.upload}
          onRemove={docs.remove}
          onDismissUpload={docs.dismissUpload}
          onRetry={docs.reload}
        />
      </aside>

      <main className="main">
        <ChatPanel
          messages={chat.messages}
          streaming={chat.streaming}
          loadingMessages={chat.loadingMessages}
          error={chat.error}
          canAsk={docs.readyCount > 0}
          onSend={chat.send}
          onStop={chat.stop}
        />
      </main>
    </div>
  );
}