import { createServer } from 'node:http';
import { Pool } from 'pg';

const db = new Pool({ connectionTimeoutMillis: 1500 });
db.on('error', error => console.error(error));
let initialized;

async function initializeCounter() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS counter (
      id integer PRIMARY KEY CHECK (id = 1),
      value bigint NOT NULL
    )
  `);
  await db.query('INSERT INTO counter (id, value) VALUES (1, 0) ON CONFLICT DO NOTHING');
}

createServer(async (request, response) => {
  if (request.url !== '/' && request.url !== '/count') {
    response.writeHead(404);
    response.end();
    return;
  }
  if (request.method !== 'GET') {
    response.writeHead(405, { Allow: 'GET' });
    response.end();
    return;
  }

  try {
    initialized ??= initializeCounter().catch(error => {
      initialized = undefined;
      throw error;
    });
    await initialized;
    const ping = request.url === '/';
    const result = await db.query(ping
      ? 'UPDATE counter SET value = value + 1 WHERE id = 1 RETURNING value - 1 AS count'
      : 'SELECT value AS count FROM counter WHERE id = 1');
    const { count } = result.rows[0];
    response.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end(ping ? `pong ${count}\n` : count);
  } catch (error) {
    console.error(error);
    response.writeHead(503);
    response.end('Counter unavailable\n');
  }
}).listen(3000);
