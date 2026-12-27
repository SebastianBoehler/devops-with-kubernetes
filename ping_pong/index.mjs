import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';

const file = '/counter/requests.txt';

function saveCount(count) {
  writeFileSync(`${file}.tmp`, String(count));
  renameSync(`${file}.tmp`, file);
}

if (!existsSync(file)) saveCount(0);
let count = Number(readFileSync(file, 'utf8'));
if (!Number.isSafeInteger(count) || count < 0) {
  throw new Error('Invalid stored ping count');
}

createServer((request, response) => {
  if (request.url !== '/pingpong') {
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
    saveCount(count + 1);
  } catch (error) {
    console.error(error);
    response.writeHead(500);
    response.end('Could not save ping count\n');
    return;
  }

  response.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  response.end(`pong ${count}\n`);
  count += 1;
}).listen(3000);
