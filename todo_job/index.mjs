const { WIKIPEDIA_URL, USER_AGENT, TODO_BACKEND_URL, TODOS_PATH } = process.env;
const random = new URL(WIKIPEDIA_URL);
const todos = new URL(TODOS_PATH, TODO_BACKEND_URL);
const maxLength = Number(process.env.TODO_MAX_LENGTH);
if (!Number.isSafeInteger(maxLength) || maxLength < 1) {
  throw new Error('Set TODO_MAX_LENGTH to a positive integer');
}

async function readingTask() {
  for (let attempt = 0; attempt < 3; attempt++) {
    const response = await fetch(random, {
      redirect: 'manual',
      headers: { 'User-Agent': USER_AGENT },
    });
    const location = response.headers.get('location');
    await response.body?.cancel();
    if (response.status < 300 || response.status >= 400 || !location) {
      throw new Error(`Expected a Wikipedia redirect, got HTTP ${response.status}`);
    }

    const article = new URL(location, random);
    if (article.origin !== random.origin || article.href === random.href) {
      throw new Error('Unexpected Wikipedia redirect');
    }
    const text = `Read ${article.href}`;
    if (text.length <= maxLength) return text;
  }
  throw new Error('Wikipedia URLs exceeded the todo length limit');
}

const text = await readingTask();
const result = await fetch(todos, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ text }),
});
if (result.status !== 201) throw new Error(`Todo backend returned HTTP ${result.status}`);
console.log(text);
