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
  return publicUser;
}

// Valida los campos obligatorios para registrar un usuario (US-02)
export function validateCreateUserPayload(payload) {
  const errors = [];

  if (!payload || typeof payload !== 'object') {
    return { errors: ['El cuerpo de la solicitud no es válido.'], cleanData: {} };
  }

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
      respuestaSecreta
    }
  };
}