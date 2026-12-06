import { useCallback, useEffect, useRef, useState } from 'react';
import { streamChat } from '../api/chat.js';
import * as conversationsApi from '../api/conversations.js';

export function useChat() {
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [streaming, setStreaming] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [error, setError] = useState('');

  const abortRef = useRef(null);
  const loadToken = useRef(0); // ignores slow replies from a chat we already left
  const nextKey = useRef(0);

  const refreshConversations = useCallback(async () => {
    try {
      setConversations(await conversationsApi.listConversations());
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    refreshConversations();
  }, [refreshConversations]);

  const stop = useCallback(() => abortRef.current?.abort(), []);

  const newChat = useCallback(() => {
    abortRef.current?.abort();
    loadToken.current++;
    setActiveId(null);
    setMessages([]);
    setError('');
    setLoadingMessages(false);
  }, []);

  const select = useCallback(async (id) => {
    abortRef.current?.abort();
    const token = ++loadToken.current;
    setActiveId(id);
    setMessages([]);
    setError('');
    setLoadingMessages(true);

    try {
      const list = await conversationsApi.listMessages(id);
      if (token === loadToken.current) setMessages(list);
    } catch (err) {
      if (token === loadToken.current) setError(err.message);
    } finally {
      if (token === loadToken.current) setLoadingMessages(false);
    }
  }, []);

  const send = useCallback(
    async (question) => {
      if (streaming) return;

      const controller = new AbortController();
      abortRef.current = controller;
      setError('');
      setStreaming(true);

      const userKey = `local-${nextKey.current++}`;
      const botKey = `local-${nextKey.current++}`;

      setMessages((prev) => [
        ...prev,
        { id: userKey, role: 'user', content: question, sources: [] },
        { id: botKey, role: 'assistant', content: '', sources: [], streaming: true },
      ]);

      const updateBot = (change) =>
        setMessages((prev) =>
          prev.map((m) => (m.id === botKey ? { ...m, ...change(m) } : m))
        );

      try {
        await streamChat(
          { question, ...(activeId && { conversationId: activeId }) },
          controller.signal,
          (event, data) => {
            if (event === 'token') {
              updateBot((m) => ({ content: m.content + data.content }));
            } else if (event === 'sources') {
              updateBot(() => ({ sources: data.sources }));
            } else if (event === 'done') {
              updateBot(() => ({ streaming: false, rewrittenQuestion: data.rewrittenQuestion }));
              setActiveId(data.conversationId);
            } else if (event === 'error') {
              updateBot(() => ({ streaming: false, failed: true, error: data.message }));
            }
          }
        );
        await refreshConversations();
      } catch (err) {
        if (err.name === 'AbortError') {
          updateBot(() => ({ streaming: false, stopped: true }));
        } else {
          // Failed before any answer started (for example a rate limit or a missing key)
          setMessages((prev) => prev.filter((m) => m.id !== botKey));
          setError(err.message);
        }
      } finally {
        // If the connection ended without a "done" message, do not leave a spinner behind
        updateBot((m) =>
          m.streaming ? { streaming: false, failed: true, error: 'The connection ended early.' } : {}
        );
        setStreaming(false);
        abortRef.current = null;
      }
    },
    [activeId, streaming, refreshConversations]
  );

  const rename = useCallback(
    async (id, title) => {
      await conversationsApi.renameConversation(id, title);
      await refreshConversations();
    },
    [refreshConversations]
  );

  const remove = useCallback(
    async (id) => {
      await conversationsApi.deleteConversation(id);
      if (id === activeId) newChat();
      await refreshConversations();
    },
    [activeId, newChat, refreshConversations]
  );

  return {
    conversations,
    activeId,
    messages,
    streaming,
    loadingMessages,
    error,
    send,
    stop,
    select,
    newChat,
    rename,
    remove,
  };
}