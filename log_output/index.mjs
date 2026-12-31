import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const { MESSAGE, GREETER_URL } = process.env;
if (!MESSAGE) throw new Error('Set MESSAGE');

async function getText(url, timeout = 3000) {
  const result = await fetch(url, { signal: AbortSignal.timeout(timeout) });
  if (!result.ok) throw new Error(`${url} returned HTTP ${result.status}`);
  return result.text();
}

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
    const [info, status, count, greeting] = await Promise.all([
      readFile('/config/information.txt', 'utf8'),
      readFile('/status/current.txt', 'utf8'),
      getText('http://ping-pong.exercises.svc.cluster.local/count', 30000),
      GREETER_URL && getText(GREETER_URL),
    ]);
    response.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.write(`file content: ${info.trimEnd()}\nenv variable: MESSAGE=${MESSAGE}\n`);
    response.write(`${status}Ping / Pongs: ${count}\n`);
    if (GREETER_URL) response.write(`Greeting: ${greeting}\n`);
    response.end();
  } catch (error) {
    console.error(error);
    response.writeHead(503);
    response.end('Status unavailable\n');
  }
}).listen(3000);
