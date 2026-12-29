import { createServer } from 'node:http';
import { connect } from '@nats-io/transport-node';
import { Pool } from 'pg';

const port = Number(process.env.PORT);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('Set PORT to an integer between 1 and 65535');
}
const { TODOS_PATH } = process.env;
if (!TODOS_PATH?.startsWith('/')) throw new Error('Set TODOS_PATH to a local URL path');
const maxLength = Number(process.env.TODO_MAX_LENGTH);
const maxBodyLength = Number(process.env.MAX_BODY_LENGTH);
if (!Number.isSafeInteger(maxLength) || maxLength < 1 ||
    !Number.isSafeInteger(maxBodyLength) || maxBodyLength < 1) {
  throw new Error('Set TODO_MAX_LENGTH and MAX_BODY_LENGTH to positive integers');
}

let healthy = true;
const db = new Pool({ connectionTimeoutMillis: 1500 });
db.on('error', error => console.error(error));
await db.query(`
  CREATE TABLE IF NOT EXISTS todos (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    text text NOT NULL
  )
`);

await db.query('ALTER TABLE todos ADD COLUMN IF NOT EXISTS done boolean NOT NULL DEFAULT false');

const nats = await connect({
  servers: 'nats://nats:4222',
  waitOnFirstConnect: true,
  maxReconnectAttempts: -1,
});

function publish(subject, todo) {
  try {
    nats.publish(subject, JSON.stringify(todo));
  } catch (error) {
    console.error('Could not publish todo event', error);
  }
}

async function readBody(request, send) {
  if (request.headers['content-type']?.split(';')[0] !== 'application/json') {
    return send(415, { error: 'Expected application/json' });
  }

  let body = '';
  request.setEncoding('utf8');
  try {
    for await (const chunk of request) {
      body += chunk;
      if (body.length > maxBodyLength) return send(413, { error: 'Request too large' });
    }
  } catch (error) {
    console.error(error);
    return send(400, { error: 'Incomplete request' });
  }

  try {
    const data = JSON.parse(body);
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return send(400, { error: 'Expected a JSON object' });
    }
    return data;
  } catch {
    return send(400, { error: 'Invalid JSON' });
  }
}

createServer(async (request, response) => {
  const path = request.url.split('?')[0];
  const id = path.startsWith(`${TODOS_PATH}/`) ? path.slice(TODOS_PATH.length + 1) : null;
  const entry = { method: request.method, path };

  function send(status, data) {
    if (path === TODOS_PATH || id !== null) {
      console.log(JSON.stringify({ ...entry, status, error: data.error }));
    }
    response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    response.end(JSON.stringify(data));
  }

  if (!healthy) return send(503, { error: 'Todo backend is unhealthy' });
  if (request.method === 'POST' && request.url === '/break') {
    if (request.headers['sec-fetch-site'] !== 'same-origin') {
      return send(403, { error: 'Use the local Todo page' });
    }
    healthy = false;
    return send(200, { status: 'unhealthy' });
  }
  if (request.method === 'GET' && request.url === '/healthz') {
    return send(200, { status: 'ok' });
  }
  const readiness = request.method === 'GET' && request.url === '/readyz';
  if (id !== null) {
    if (!/^[1-9]\d{0,18}$/.test(id) || BigInt(id) > 9223372036854775807n) {
      return send(404, { error: 'Todo not found' });
    }
    if (request.method !== 'PUT') {
      response.setHeader('Allow', 'PUT');
      return send(405, { error: 'Method not allowed' });
    }
  } else if (!readiness && path !== TODOS_PATH) {
    return send(404, { error: 'Not found' });
  } else if (request.method !== 'GET' && request.method !== 'POST') {
    response.setHeader('Allow', 'GET, POST');
    return send(405, { error: 'Method not allowed' });
  }

  try {
    if (readiness) {
      await db.query('SELECT 1');
      return send(200, { status: 'ready' });
    }
    if (request.method === 'GET') {
      const result = await db.query('SELECT id, text, done FROM todos ORDER BY id');
      return send(200, result.rows);
    }
    const body = await readBody(request, send);
    if (!body) return;
    if (id !== null) {
      if (typeof body.done !== 'boolean') return send(400, { error: 'Expected a boolean done field' });
      const result = await db.query(
        'UPDATE todos SET done = $1 WHERE id = $2 AND done <> $1 RETURNING id, text, done',
        [body.done, id]
      );
      if (result.rowCount) {
        publish('todos.updated', result.rows[0]);
        return send(200, result.rows[0]);
      }
      const current = await db.query('SELECT id, text, done FROM todos WHERE id = $1', [id]);
      if (!current.rowCount) return send(404, { error: 'Todo not found' });
      return send(200, current.rows[0]);
    }

    const { text } = body;
    if (typeof text === 'string') entry.text = text;
    if (typeof text !== 'string' || !text.trim() || text.includes('\0') || text.length > maxLength) {
      return send(400, { error: `Enter a todo of 1 to ${maxLength} characters` });
    }
    const result = await db.query(
      'INSERT INTO todos (text) VALUES ($1) RETURNING id, text, done', [text.trim()]
    );
    publish('todos.created', result.rows[0]);
    send(201, result.rows[0]);
  } catch (error) {
    console.error(error);
    send(503, { error: 'Todo database unavailable' });
  }
}).listen(port);
