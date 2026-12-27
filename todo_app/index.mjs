import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { getPhoto } from './photo.mjs';

const port = Number(process.env.PORT);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('Set PORT to an integer between 1 and 65535');
}

const page = await readFile(new URL('./index.html', import.meta.url));

const server = createServer(async (request, response) => {
  if (request.method === 'GET' && request.url === '/') {
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    response.end(page);
    return;
  }

  if (request.method === 'GET' && request.url === '/photo.jpg') {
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

server.listen(port, '0.0.0.0', () => {
  console.log(`Server started in port ${port}`);
});
