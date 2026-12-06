import { answerQuestion, prepare, saidUnknown, UNKNOWN_ANSWER } from '../services/rag.service.js';
import { ensureLlmConfigured, streamAnswer } from '../services/llm.service.js';
import { keepAlive, openSse, sendEvent } from '../utils/sse.js';
import { HttpError } from '../utils/httpError.js';

export async function chat(req, res) {
  const { question, topK, history } = req.body;
  const result = await answerQuestion({ userId: req.user.id, question, history, topK });
  res.json(result);
}

export async function chatStream(req, res) {
  const { question, topK, history } = req.body;

  // Everything that can fail with a normal HTTP error happens before the stream opens
  ensureLlmConfigured();
  const prepared = await prepare({ userId: req.user.id, question, history, topK });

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
    if (prepared.unknown) {
      sendEvent(res, 'token', { content: UNKNOWN_ANSWER });
      sendEvent(res, 'sources', { sources: [] });
      sendEvent(res, 'done', { model: null, usage: null });
      return;
    }

    let fullAnswer = '';
    let meta = { model: null, usage: null };

    for await (const part of streamAnswer(prepared.messages, { signal: controller.signal })) {
      if (part.type === 'token') {
        fullAnswer += part.content;
        sendEvent(res, 'token', { content: part.content });
      } else {
        meta = { model: part.model, usage: part.usage };
      }
    }

    sendEvent(res, 'sources', { sources: saidUnknown(fullAnswer) ? [] : prepared.sources });
    sendEvent(res, 'done', meta);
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