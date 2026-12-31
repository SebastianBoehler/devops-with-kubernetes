import { createServer } from 'node:http';

const { GREETING } = process.env;
if (!GREETING) throw new Error('Set GREETING');

createServer((request, response) => {
  if (request.method !== 'GET' || request.url !== '/') {
    response.writeHead(404);
    response.end();
    return;
  }
  response.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  response.end(GREETING);
}).listen(3000);
