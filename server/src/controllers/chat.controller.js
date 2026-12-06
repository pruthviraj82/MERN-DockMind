import { answerQuestion, prepare, saidUnknown, UNKNOWN_ANSWER } from '../services/rag.service.js';
import { ensureLlmConfigured, streamAnswer } from '../services/llm.service.js';
import {
  getOwnedConversation,
  loadHistory,
  saveExchange,
} from '../services/conversation.service.js';
import { keepAlive, openSse, sendEvent } from '../utils/sse.js';
import { HttpError } from '../utils/httpError.js';

// Finds the chat the user named (404 if it is not theirs) and its recent messages
async function loadConversation(userId, conversationId) {
  if (!conversationId) return { conversation: null, history: [] };

  const conversation = await getOwnedConversation(userId, conversationId);
  const history = await loadHistory(conversation._id);
  return { conversation, history };
}

export async function chat(req, res) {
  const { question, topK, conversationId } = req.body;
  const userId = req.user.id;

  const { conversation, history } = await loadConversation(userId, conversationId);
  const result = await answerQuestion({ userId, question, history, topK });

  const saved = await saveExchange({
    userId,
    conversation,
    question,
    answer: result.answer,
    sources: result.sources,
  });

  res.json({
    ...result,
    conversationId: saved.id,
    conversationTitle: saved.title,
    isNewConversation: !conversation,
  });
}

export async function chatStream(req, res) {
  const { question, topK, conversationId } = req.body;
  const userId = req.user.id;

  // Everything that can fail with a normal HTTP error happens before the stream opens
  ensureLlmConfigured();
  const { conversation, history } = await loadConversation(userId, conversationId);
  const prepared = await prepare({ userId, question, history, topK });

  // If the browser closes the connection early, stop paying for the AI answer
  const controller = new AbortController();
  res.on('close', () => {
    if (!res.writableEnded) {
      console.log('Client disconnected, stopping the AI stream');
      controller.abort();
    }
  });

  openSse(res);
  const stopKeepAlive = keepAlive(res);

  try {
    let answer = UNKNOWN_ANSWER;
    let sources = [];
    let meta = { model: null, usage: null };

    if (prepared.unknown) {
      sendEvent(res, 'token', { content: UNKNOWN_ANSWER });
    } else {
      answer = '';
      for await (const part of streamAnswer(prepared.messages, { signal: controller.signal })) {
        if (part.type === 'token') {
          answer += part.content;
          sendEvent(res, 'token', { content: part.content });
        } else {
          meta = { model: part.model, usage: part.usage };
        }
      }

      if (controller.signal.aborted) return; // the browser left: save nothing
      sources = saidUnknown(answer) ? [] : prepared.sources;
    }

    sendEvent(res, 'sources', { sources });

    const saved = await saveExchange({ userId, conversation, question, answer, sources });

    sendEvent(res, 'done', {
      ...meta,
      conversationId: saved.id,
      conversationTitle: saved.title,
      isNewConversation: !conversation,
      rewrittenQuestion: prepared.rewrittenQuestion,
    });
  } catch (err) {
    if (!controller.signal.aborted) {
      console.error('Streaming failed:', err.message);
      const message =
        err instanceof HttpError ? err.message : 'Something went wrong while answering';
      sendEvent(res, 'error', { message });
    }
  } finally {
    stopKeepAlive();
    res.end();
  }
}