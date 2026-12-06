import { env } from '../config/env.js';
import { generateAnswer } from './llm.service.js';

const FOLLOW_UP_WORDS = /\b(it|its|that|this|those|these|they|them|their|he|she|his|her|former|latter|same)\b/i;
const FOLLOW_UP_STARTS = /^(and|also|so|but|then|what about|how about|why|how so)\b/i;

// Short questions with a pronoun, or that start like a continuation, are likely follow-ups
function looksLikeFollowUp(question) {
  return question.length < 80 && (FOLLOW_UP_WORDS.test(question) || FOLLOW_UP_STARTS.test(question));
}

export async function standaloneQuestion(question, history) {
  if (!env.REWRITE_FOLLOWUPS || history.length === 0 || !looksLikeFollowUp(question)) {
    return question;
  }

  const transcript = history
    .slice(-4)
    .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content.slice(0, 500)}`)
    .join('\n');

  const messages = [
    {
      role: 'system',
      content:
        'Rewrite the last question so it can be understood without the conversation. ' +
        'Replace pronouns and references such as "that" or "it" using the conversation. ' +
        'Reply with the rewritten question only. ' +
        'If it is already self-contained, repeat it unchanged.',
    },
    { role: 'user', content: `Conversation:\n${transcript}\n\nLast question: ${question}` },
  ];

  try {
    const { answer } = await generateAnswer(messages, { temperature: 0, maxTokens: 80 });
    const rewritten = answer.split('\n')[0].trim();
    return rewritten && rewritten.length <= 300 ? rewritten : question;
  } catch (err) {
    // The rewrite is a bonus. Never let it block the real answer.
    console.warn('Could not rewrite the question, using it as typed:', err.message);
    return question;
  }
}