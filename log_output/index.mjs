import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const { MESSAGE } = process.env;
if (!MESSAGE) throw new Error('Set MESSAGE');

createServer(async (request, response) => {
  if (request.method === 'GET' && request.url === '/') {
    response.writeHead(200, { 'Content-Type': 'text/plain' });
    response.end('OK\n');
    return;
  }

  if (request.method !== 'GET' || request.url !== '/status') {
    response.writeHead(404);
    response.end();
    return;
  }

  try {
    const info = await readFile('/config/information.txt', 'utf8');
    const status = await readFile('/status/current.txt', 'utf8');
    const result = await fetch('http://ping-pong/count', { signal: AbortSignal.timeout(3000) });
    if (!result.ok) throw new Error(`Ping-pong returned HTTP ${result.status}`);
    const count = await result.text();
    response.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.write(`file content: ${info.trimEnd()}\nenv variable: MESSAGE=${MESSAGE}\n`);
    response.end(`${status}Ping / Pongs: ${count}\n`);
  } catch (error) {
    console.error(error);
    response.writeHead(503);
    response.end('Status unavailable\n');
  }
}).listen(3000);
