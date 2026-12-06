import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { Conversation, Message } from '../models/index.js';
import { HttpError } from '../utils/httpError.js';

// Every lookup filters by userId, so one user can never reach another's chats
export async function getOwnedConversation(userId, id) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, 'Conversation not found');

  const conversation = await Conversation.findOne({ _id: id, userId });
  if (!conversation) throw new HttpError(404, 'Conversation not found');
  return conversation;
}

const titleFromQuestion = (question) =>
  question.length > 50 ? `${question.slice(0, 50)}...` : question;

export function listConversations(userId) {
  return Conversation.find({ userId }).sort({ updatedAt: -1 });
}

export function createConversation(userId, title = 'New Chat') {
  return Conversation.create({ userId, title });
}

export async function renameConversation(userId, id, title) {
  const conversation = await getOwnedConversation(userId, id);
  conversation.title = title;
  await conversation.save();
  return conversation;
}

export async function deleteConversation(userId, id) {
  const conversation = await getOwnedConversation(userId, id);
  await Message.deleteMany({ conversationId: conversation._id }); // messages first
  await conversation.deleteOne();
}

export async function listMessages(userId, id) {
  const conversation = await getOwnedConversation(userId, id);
  return Message.find({ conversationId: conversation._id }).sort({ createdAt: 1, _id: 1 });
}

// The last few messages, oldest first, as { role, content }
export async function loadHistory(conversationId) {
  if (env.HISTORY_MESSAGES === 0) return [];

  const recent = await Message.find({ conversationId })
    .sort({ createdAt: -1, _id: -1 })
    .limit(env.HISTORY_MESSAGES)
    .select('role content')
    .lean();

  return recent.reverse();
}

// Saves one finished turn. Creates the conversation first if this is the first question.
export async function saveExchange({ userId, conversation, question, answer, sources }) {
  const target = conversation ?? (await createConversation(userId, titleFromQuestion(question)));

  await Message.insertMany([
    { conversationId: target._id, role: 'user', content: question },
    { conversationId: target._id, role: 'assistant', content: answer, sources },
  ]);

  // Bump the time so the sidebar order follows your latest activity
  await Conversation.updateOne({ _id: target._id }, { $set: { updatedAt: new Date() } });
  return target;
}