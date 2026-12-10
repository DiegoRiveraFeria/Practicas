import crypto from 'node:crypto';

const KEY_LENGTH = 64;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const derivedKey = crypto.scryptSync(password, salt, KEY_LENGTH).toString('hex');
  return `${salt}:${derivedKey}`;
}

// Elimina ambos hashes antes de devolver datos al cliente (US-03)
export function sanitizeUser(user) {
  const { passwordHash, respuestaSecretaHash, ...publicUser } = user;
  return {
    ...publicUser,
    rol: user.rol === 'admin' ? 'admin' : 'usuario'
  };
}

export function verificarPSWD(password, stored) {
  const [salt, key] = String(stored).split(':');
  if (!salt || !key) return false;
  const expected = Buffer.from(key, 'hex');
  const actual = crypto.scryptSync(password, salt, KEY_LENGTH);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

// Misma normalización al guardar y al comparar la respuesta secreta
export const normalizeAnswer = (answer) =>
  String(answer ?? '').trim().toLowerCase().replace(/\s+/g, ' ');

// Actualización: la contraseña y la respuesta son opcionales (US-04)
export function validateUpdateUserPayload(payload) {
  const errors = [];
  if (!payload || typeof payload !== 'object') {
    return { errors: ['El cuerpo de la solicitud no es válido.'], cleanData: {} };
  }

  const rawRol = String(payload.rol ?? '').trim().toLowerCase();
  const rol = rawRol === 'admin' ? 'admin' : 'usuario';
  const nombre = String(payload.nombre ?? '').trim();
  const correo = String(payload.correo ?? '').trim().toLowerCase();
  const password = typeof payload.password === 'string' ? payload.password : '';
  const preguntaSecreta = String(payload.preguntaSecreta ?? '').trim();
  const respuestaSecreta = String(payload.respuestaSecreta ?? '').trim();

  if (!nombre) errors.push('El nombre es obligatorio.');
  if (!correo || !EMAIL_REGEX.test(correo)) errors.push('Ingresa un correo electrónico válido.');
  if (password && password.length < 8) errors.push('La nueva contraseña debe tener al menos 8 caracteres.');
  if (!preguntaSecreta) errors.push('La pregunta secreta es obligatoria.');
  if (!respuestaSecreta) errors.push('La respuesta secreta es obligatoria.');
  return {
    errors,
    cleanData: { nombre, correo, password, preguntaSecreta, respuestaSecreta, rol }
  };
}

// Valida los campos obligatorios para registrar un usuario (US-02)
export function validateCreateUserPayload(payload) {
  const errors = [];

  if (!payload || typeof payload !== 'object') {
    return { errors: ['El cuerpo de la solicitud no es válido.'], cleanData: {} };
  }

  const rawRol = String(payload.rol ?? '').trim().toLowerCase();
  const rol = rawRol === 'admin' ? 'admin' : 'usuario';
  const nombre = String(payload.nombre ?? payload.name ?? '').trim();
  const correo = String(payload.correo ?? payload.email ?? '').trim().toLowerCase();
  const password = typeof payload.password === 'string' ? payload.password : '';
  const preguntaSecreta = String(payload.preguntaSecreta ?? '').trim();
  const respuestaSecreta = String(payload.respuestaSecreta ?? '').trim();

  if (!nombre) {
    errors.push('El nombre es obligatorio.');
  }

  if (!correo || !EMAIL_REGEX.test(correo)) {
    errors.push('Ingresa un correo electrónico válido.');
  }

  if (!password || password.length < 8) {
    errors.push('La contraseña es obligatoria y debe tener al menos 8 caracteres.');
  }

  if (!preguntaSecreta) {
    errors.push('La pregunta secreta es obligatoria.');
  }

  if (!respuestaSecreta) {
    errors.push('La respuesta secreta es obligatoria.');
  }

  return {
    errors,
    cleanData: {
      nombre,
      correo,
      password,
      preguntaSecreta,
      respuestaSecreta,
      rol
    }
  };
}

export const verifyPassword = verificarPSWD;