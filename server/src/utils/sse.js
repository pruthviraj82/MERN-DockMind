export function openSse(res) {
  res.status(200).set({
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no', // tells proxies such as nginx not to hold the stream back
  });
  res.flushHeaders();
}

export function sendEvent(res, event, data) {
  if (res.writableEnded || res.destroyed) return;
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

// A comment line every 15 seconds stops proxies from closing a quiet connection
export function keepAlive(res, everyMs = 15_000) {
  const timer = setInterval(() => {
    if (!res.writableEnded) res.write(': keep-alive\n\n');
  }, everyMs);
  return () => clearInterval(timer);
}