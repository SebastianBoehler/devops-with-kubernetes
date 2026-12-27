import { readFile, rename, stat, writeFile } from 'node:fs/promises';

const file = '/photos/current.jpg';
const lifetime = 10 * 60 * 1000;
let pending;

async function loadPhoto() {
  const cached = await stat(file).catch(error => {
    if (error.code !== 'ENOENT') throw error;
  });
  if (cached && Date.now() - cached.mtimeMs < lifetime) {
    return readFile(file);
  }

  const response = await fetch(`https://picsum.photos/1200/640?random=${Date.now()}`, {
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok || response.headers.get('content-type') !== 'image/jpeg') {
    throw new Error(`Expected a JPEG from Picsum, got ${response.status} ${response.headers.get('content-type')}`);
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
