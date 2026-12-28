import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { getPhoto } from './photo.mjs';

const port = Number(process.env.PORT);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('Set PORT to an integer between 1 and 65535');
}

const { TODOS_PATH, PHOTO_PATH } = process.env;
for (const path of [TODOS_PATH, PHOTO_PATH]) {
  if (!/^\/[a-zA-Z0-9_-][a-zA-Z0-9._/-]*$/.test(path)) {
    throw new Error('Set TODOS_PATH and PHOTO_PATH to local URL paths');
  }
}
const maxLength = Number(process.env.TODO_MAX_LENGTH);
if (!Number.isSafeInteger(maxLength) || maxLength < 1) {
  throw new Error('Set TODO_MAX_LENGTH to a positive integer');
}

const template = await readFile(new URL('./index.html', import.meta.url), 'utf8');
const page = template.replace('{{todosPath}}', TODOS_PATH)
  .replace('{{photoPath}}', PHOTO_PATH)
  .replace('{{maxLength}}', maxLength);

const server = createServer(async (request, response) => {
  if (request.method === 'GET' && request.url === '/') {
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    response.end(page);
    return;
  }

  if (request.method === 'GET' && request.url === PHOTO_PATH) {
    try {
      const photo = await getPhoto();
      response.writeHead(200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'no-store' });
      response.end(photo);
    } catch (error) {
      console.error(error);
      response.writeHead(503);
      response.end('Photo unavailable\n');
    }
    return;
  }

  response.writeHead(404);
  response.end();
});

server.listen(port, () => {
  console.log(`Server started in port ${port}`);
});
