// Usage: node scripts/streamTest.js "<token>" "your question"
// Usage: node scripts/streamTest.js "<token>" "your question" ["<conversationId>"]
const [token, question, conversationId] = process.argv.slice(2);

if (!token || !question) {
  console.log('Usage: node scripts/streamTest.js "<token>" "your question"');
  process.exit(1);
}

const startedAt = Date.now();
const response = await fetch('http://localhost:5000/api/chat/stream', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ question, ...(conversationId && { conversationId }) }),
});

if (!response.ok) {
  console.log(response.status, await response.text());
  process.exit(1);
}

const decoder = new TextDecoder();
let buffer = '';
let firstTokenAt = null;

for await (const chunk of response.body) {
  buffer += decoder.decode(chunk, { stream: true });

  // A message ends with a blank line, so split on that and keep the unfinished rest
  const frames = buffer.split('\n\n');
  buffer = frames.pop();

  for (const frame of frames) {
    const event = /^event: (.+)$/m.exec(frame)?.[1];
    const data = /^data: (.+)$/m.exec(frame)?.[1];
    if (!event) continue; // keep-alive comment

    const payload = JSON.parse(data);
    if (event === 'token') {
      firstTokenAt ??= Date.now();
      process.stdout.write(payload.content);
    } else {
      console.log(`\n[${event}]`, JSON.stringify(payload));
    }
  }
}

const first = firstTokenAt ? firstTokenAt - startedAt : null;
console.log(`\nfirst word after ${first} ms, finished after ${Date.now() - startedAt} ms`);