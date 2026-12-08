import crypto from 'node:crypto';

const RESET_TTL_MS = 5 * 60 * 1000;   // el permiso para cambiar la contraseña dura 5 min
const MAX_ATTEMPTS = 5;               // intentos fallidos permitidos
const LOCK_MS = 15 * 60 * 1000;       // bloqueo tras agotar los intentos

const resetTokens = new Map();
const attempts = new Map(); // correo -> { count, lockedUntil }

export function createResetToken(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  resetTokens.set(token, { userId, expiresAt: Date.now() + RESET_TTL_MS });
  return token;
}

export function getResetToken(token) {
  const entry = resetTokens.get(token);
  if (!entry) return null;
  if (entry.expiresAt < Date.now()) {
    resetTokens.delete(token);
    return null;
  }
  return entry;
}

export const deleteResetToken = (token) => resetTokens.delete(token);

export function isLocked(key) {
  const entry = attempts.get(key);
  if (!entry || !entry.lockedUntil) return false;
  if (entry.lockedUntil > Date.now()) return true;
  attempts.delete(key); // el bloqueo ya venció
  return false;
}

export function registerFailure(key) {
  const entry = attempts.get(key) ?? { count: 0, lockedUntil: 0 };
  entry.count += 1;
  if (entry.count >= MAX_ATTEMPTS) {
    entry.lockedUntil = Date.now() + LOCK_MS;
    entry.count = 0;
  }
  attempts.set(key, entry);
}

export const clearFailures = (key) => attempts.delete(key);