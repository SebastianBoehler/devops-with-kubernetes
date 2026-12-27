import { randomUUID } from 'node:crypto';
import { renameSync, writeFileSync } from 'node:fs';

const id = randomUUID();
const file = '/status/current.txt';

function writeStatus() {
  const line = `${new Date().toISOString()}: ${id}`;
  writeFileSync(`${file}.tmp`, `${line}\n`);
  renameSync(`${file}.tmp`, file);
  console.log(line);
}

writeStatus();
setInterval(writeStatus, 5000);
