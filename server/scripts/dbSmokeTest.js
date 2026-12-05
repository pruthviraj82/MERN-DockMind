import { connectDB, disconnectDB } from '../src/config/db.js';
import { User, Conversation, Message } from '../src/models/index.js';

await connectDB();

const email = `smoke-${Date.now()}@example.com`;
const user = await User.create({ email, name: 'Smoke Test', passwordHash: 'not-a-real-hash' });
console.log('1. user created:', user.id);

try {
  await User.create({ email, passwordHash: 'x' });
  console.log('2. FAIL: duplicate email was accepted');
} catch (err) {
  console.log('2. duplicate email rejected, error code:', err.code);
}

const plain = await User.findById(user.id);
console.log('3. passwordHash hidden by default:', plain.passwordHash === undefined);

const withHash = await User.findById(user.id).select('+passwordHash');
console.log('4. passwordHash when asked for:', withHash.passwordHash);

const conversation = await Conversation.create({ userId: user._id, title: 'Smoke chat' });
await Message.create({ conversationId: conversation._id, role: 'user', content: 'Hello' });
console.log('5. conversation and message created');

await Message.deleteMany({ conversationId: conversation._id });
await Conversation.deleteOne({ _id: conversation._id });
await User.deleteOne({ _id: user._id });
console.log('6. cleaned up');

await disconnectDB();