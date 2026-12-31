import { connect } from '@nats-io/transport-node';

const { WEBHOOK_URL } = process.env;
const logOnly = process.env.LOG_ONLY === 'true';
if (!logOnly && (!URL.canParse(WEBHOOK_URL) || !['https:', 'http:'].includes(new URL(WEBHOOK_URL).protocol))) {
  throw new Error('Set WEBHOOK_URL to an HTTP or HTTPS endpoint');
}

const nats = await connect({
  servers: 'nats://nats:4222',
  waitOnFirstConnect: true,
  maxReconnectAttempts: -1,
});
const events = nats.subscribe('todos.*', { queue: 'broadcaster' });
await nats.flush();
console.log('Subscribed to todos.*');

process.on('SIGTERM', () => nats.drain());

for await (const event of events) {
  try {
    const { id, text, done } = event.json();
    const action = event.subject === 'todos.created' ? 'created' : done ? 'completed' : 'reopened';
    const message = `Todo #${id} ${action}: ${text}`;
    if (logOnly) {
      console.log(message);
      continue;
    }
    const response = await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user: 'bot', message }),
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    });
    await response.body?.cancel();
    if (!response.ok) {
      console.error(`Webhook returned HTTP ${response.status} for todo #${id}`);
      continue;
    }
    console.log(`Sent ${action} notification for todo #${id}`);
  } catch (error) {
    console.error('Could not forward todo event', error.name);
  }
}
