import { createServer } from 'node:http';

let count = 0;

createServer((request, response) => {
  if (request.url !== '/pingpong' && request.url !== '/count') {
    response.writeHead(404);
    response.end();
    return;
  }
  if (request.method !== 'GET') {
    response.writeHead(405, { Allow: 'GET' });
    response.end();
    return;
  }

  response.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  if (request.url === '/count') {
    response.end(String(count));
    return;
  }

  response.end(`pong ${count}\n`);
  count += 1;
}).listen(3000);
