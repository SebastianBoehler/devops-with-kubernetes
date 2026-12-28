import { createServer } from 'node:http';

const port = Number(process.env.PORT);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('Set PORT to an integer between 1 and 65535');
}
const { TODOS_PATH } = process.env;
if (!TODOS_PATH?.startsWith('/')) throw new Error('Set TODOS_PATH to a local URL path');
const maxLength = Number(process.env.TODO_MAX_LENGTH);
const maxBodyLength = Number(process.env.MAX_BODY_LENGTH);
if (!Number.isSafeInteger(maxLength) || maxLength < 1 ||
    !Number.isSafeInteger(maxBodyLength) || maxBodyLength < 1) {
  throw new Error('Set TODO_MAX_LENGTH and MAX_BODY_LENGTH to positive integers');
}

const todos = [];

createServer(async (request, response) => {
  function send(status, data) {
    response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    response.end(JSON.stringify(data));
  }

  if (request.url !== TODOS_PATH) return send(404, { error: 'Not found' });
  if (request.method === 'GET') return send(200, todos);
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'GET, POST');
    return send(405, { error: 'Method not allowed' });
  }

  if (request.headers['content-type']?.split(';')[0] !== 'application/json') {
    return send(415, { error: 'Expected application/json' });
  }

  let body = '';
  request.setEncoding('utf8');
  try {
    for await (const chunk of request) {
      body += chunk;
      if (body.length > maxBodyLength) return send(413, { error: 'Request too large' });
    }
  } catch (error) {
    console.error(error);
    return send(400, { error: 'Incomplete request' });
  }

  let text;
  try {
    text = JSON.parse(body)?.text;
  } catch {
    return send(400, { error: 'Invalid JSON' });
  }
  if (typeof text !== 'string' || !text.trim() || text.length > maxLength) {
    return send(400, { error: `Enter a todo of 1 to ${maxLength} characters` });
  }

  const todo = { text: text.trim() };
  todos.push(todo);
  send(201, todo);
}).listen(port);
