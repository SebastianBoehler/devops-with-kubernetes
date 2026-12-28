import { createServer } from 'node:http';

const todos = [];

createServer(async (request, response) => {
  function send(status, data) {
    response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    response.end(JSON.stringify(data));
  }

  if (request.url !== '/todos') return send(404, { error: 'Not found' });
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
      if (body.length > 4096) return send(413, { error: 'Request too large' });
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
  if (typeof text !== 'string' || !text.trim() || text.length > 140) {
    return send(400, { error: 'Enter a todo of 1 to 140 characters' });
  }

  const todo = { text: text.trim() };
  todos.push(todo);
  send(201, todo);
}).listen(3000);
