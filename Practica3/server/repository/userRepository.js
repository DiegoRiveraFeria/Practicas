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
  // Si el archivo está dañado lanzamos error, para no sobrescribir los datos
  if (!Array.isArray(parsed)) {
    throw new Error('users.json no contiene un arreglo de usuarios.');
  }
  return parsed;
}

// Leer, modificar y guardar ocurre dentro de la misma cola,
// así dos peticiones simultáneas no se pisan entre sí.
export function updateUsers(change) {
  return serialize(async () => {
    const users = await readUsers();
    const result = await change(users);
    // Escritura atómica: primero un temporal y después se renombra
    const tmpPath = `${USERS_PATH}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(users, null, 2), 'utf-8');
    await fs.rename(tmpPath, USERS_PATH);
    return result;
  });
}
