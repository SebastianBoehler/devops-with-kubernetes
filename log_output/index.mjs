import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';

const id = randomUUID();

function status() {
  return `${new Date().toISOString()}: ${id}`;
}

function logOutput() {
  console.log(status());
}

logOutput();
setInterval(logOutput, 5000);

createServer((request, response) => {
  if (request.method !== 'GET' || request.url !== '/status') {
    response.writeHead(404);
    response.end();
    return;
  }

  response.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  response.end(`${status()}\n`);
}).listen(3000);
