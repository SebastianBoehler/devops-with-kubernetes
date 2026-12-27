import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

createServer(async (request, response) => {
  if (request.method !== 'GET' || request.url !== '/status') {
    response.writeHead(404);
    response.end();
    return;
  }

  try {
    const status = await readFile('/status/current.txt', 'utf8');
    const count = await readFile('/counter/requests.txt', 'utf8');
    response.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end(`${status}Ping / Pongs: ${count}\n`);
  } catch (error) {
    console.error(error);
    response.writeHead(error.code === 'ENOENT' ? 503 : 500);
    response.end('Status unavailable\n');
  }
}).listen(3000);
