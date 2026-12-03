import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const USERS_PATH = fileURLToPath(new URL('../data/users.json', import.meta.url));
let writeQueue = Promise.resolve();

const serialize = (task) => {
  const run = writeQueue.then(task);
  writeQueue = run.catch(() => {});
  return run;
};

export async function ensureUsersFile() {
  try {
    await fs.mkdir(path.dirname(USERS_PATH), { recursive: true });
    await fs.access(USERS_PATH);
    const content = await fs.readFile(USERS_PATH, 'utf-8');
    if (!content.trim()) {
      await fs.writeFile(USERS_PATH, '[]', 'utf-8');
    }
  } catch (error) {
    if (error.code === 'ENOENT') {
      await fs.writeFile(USERS_PATH, '[]', 'utf-8');
    } else {
      throw error;
    }
  }
}

export async function readUsers() {
  await ensureUsersFile();
  const raw = await fs.readFile(USERS_PATH, 'utf-8');
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? parsed : [];
}

export function writeUsers(users) {
  return serialize(async () => {
    await ensureUsersFile();
    await fs.writeFile(USERS_PATH, JSON.stringify(users, null, 2), 'utf-8');
  });
}