import { readFile, rename, stat, writeFile } from 'node:fs/promises';

const file = process.env.PHOTO_FILE;
if (!file) throw new Error('Set PHOTO_FILE');
const source = new URL(process.env.PHOTO_URL);
const lifetime = Number(process.env.PHOTO_CACHE_MS);
const timeout = Number(process.env.PHOTO_TIMEOUT_MS);
if (!Number.isSafeInteger(lifetime) || lifetime < 1 || !Number.isSafeInteger(timeout) || timeout < 1) {
  throw new Error('Set PHOTO_CACHE_MS and PHOTO_TIMEOUT_MS to positive integers');
}

let pending;

async function loadPhoto() {
  const cached = await stat(file).catch(error => {
    if (error.code !== 'ENOENT') throw error;
  });
  if (cached && Date.now() - cached.mtimeMs < lifetime) {
    return readFile(file);
  }

  const url = new URL(source);
  url.searchParams.set('random', Date.now());
  const response = await fetch(url, { signal: AbortSignal.timeout(timeout) });
  if (!response.ok || response.headers.get('content-type') !== 'image/jpeg') {
    throw new Error(`Expected a JPEG, got ${response.status} ${response.headers.get('content-type')}`);
  }
  const photo = Buffer.from(await response.arrayBuffer());
  await writeFile(`${file}.tmp`, photo);
  await rename(`${file}.tmp`, file);
  return photo;
}

export function getPhoto() {
  pending ??= loadPhoto().finally(() => {
    pending = undefined;
  });
  return pending;
}
