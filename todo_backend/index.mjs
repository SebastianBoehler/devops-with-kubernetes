import { createServer } from 'node:http';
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

async function readTodo(request, send, entry) {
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

  let text;
  try {
    text = JSON.parse(body)?.text;
  } catch {
    return send(400, { error: 'Invalid JSON' });
  }
  if (typeof text === 'string') entry.text = text;
  if (typeof text !== 'string' || !text.trim() || text.includes('\0') || text.length > maxLength) {
    return send(400, { error: `Enter a todo of 1 to ${maxLength} characters` });
  }
  return text.trim();
}

createServer(async (request, response) => {
  const entry = { method: request.method, path: TODOS_PATH };

  function send(status, data) {
    if (request.url === TODOS_PATH) {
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
  if (!readiness && request.url !== TODOS_PATH) return send(404, { error: 'Not found' });
  if (request.method !== 'GET' && request.method !== 'POST') {
    response.setHeader('Allow', 'GET, POST');
    return send(405, { error: 'Method not allowed' });
  }

  try {
    if (readiness) {
      await db.query('SELECT 1');
      return send(200, { status: 'ready' });
    }
    if (request.method === 'GET') {
      const result = await db.query('SELECT text FROM todos ORDER BY id');
      return send(200, result.rows);
    }
    const text = await readTodo(request, send, entry);
    if (!text) return;
    const result = await db.query('INSERT INTO todos (text) VALUES ($1) RETURNING text', [text]);
    send(201, result.rows[0]);
  } catch (error) {
    console.error(error);
    send(503, { error: 'Todo database unavailable' });
  }
}).listen(port);
