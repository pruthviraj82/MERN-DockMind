import * as conversations from '../services/conversation.service.js';

const toDto = (c) => ({
  id: c.id,
  title: c.title,
  createdAt: c.createdAt,
  updatedAt: c.updatedAt,
});

const toMessageDto = (m) => ({
  id: m.id,
  role: m.role,
  content: m.content,
  sources: m.sources,
  createdAt: m.createdAt,
});

export async function list(req, res) {
  const items = await conversations.listConversations(req.user.id);
  res.json(items.map(toDto));
}

export async function create(req, res) {
  const conversation = await conversations.createConversation(req.user.id, req.body.title);
  res.status(201).json(toDto(conversation));
}

export async function rename(req, res) {
  const conversation = await conversations.renameConversation(
    req.user.id,
    req.params.id,
    req.body.title
  );
  res.json(toDto(conversation));
}

export async function remove(req, res) {
  await conversations.deleteConversation(req.user.id, req.params.id);
  res.status(204).end();
}

export async function messages(req, res) {
  const items = await conversations.listMessages(req.user.id, req.params.id);
  res.json(items.map(toMessageDto));
}