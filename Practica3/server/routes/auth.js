import { Router } from 'express';
import { readUsers, updateUsers } from '../repository/userRepository.js';
import {
  hashPassword,
  normalizeAnswer,
  sanitizeUser,
  verifyPassword
} from '../services/authService.js';
import {
  createSession,
  destroySession,
  destroyUserSessions,
  getSession,
  getTokenFromRequest
} from '../services/sessionService.js';
import {
  clearFailures,
  createResetToken,
  deleteResetToken,
  getResetToken,
  isLocked,
  registerFailure
} from '../services/recoveryService.js';    

const router = Router();
const INVALID_MESSAGE = 'Correo o contraseña incorrectos.';
// Hash falso: así tarda lo mismo si el usuario no existe y no se puede adivinar qué correos están registrados
const DUMMY_HASH = hashPassword('contraseña-falsa');

// US-06: Login
router.post('/login', async (req, res, next) => {
  try {
    const identificador = String(req.body?.identificador ?? '').trim().toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!identificador || !password) {
      return res.status(400).json({ success: false, message: 'Ingresa tu correo y tu contraseña.' });
    }

    const users = await readUsers();
    const user = users.find((u) => u.correo.toLowerCase() === identificador);
    const isValid = verifyPassword(password, user ? user.passwordHash : DUMMY_HASH);

    // Mensaje genérico: no revela si falló el correo o la contraseña
    if (!user || !isValid) {
      return res.status(401).json({ success: false, message: INVALID_MESSAGE });
    }

    return res.status(200).json({
      success: true,
      message: 'Inicio de sesión correcto.',
      token: createSession(user.id),
      user: sanitizeUser(user)
    });
  } catch (error) {
    next(error);
  }
});

// Restaura la sesión al recargar la página
router.get('/me', async (req, res, next) => {
  try {
    const token = getTokenFromRequest(req);
    const session = getSession(token);
    if (!session) {
      return res.status(401).json({ success: false, message: 'Sesión no válida.' });
    }

    const users = await readUsers();
    const user = users.find((u) => String(u.id) === String(session.userId));
    if (!user) {
      destroySession(token); // el usuario fue eliminado
      return res.status(401).json({ success: false, message: 'Sesión no válida.' });
    }
    return res.status(200).json(sanitizeUser(user));
  } catch (error) {
    next(error);
  }
});

// Logout: destruye la sesión en el servidor
router.post('/logout', (req, res) => {
  const token = getTokenFromRequest(req);
  if (token) destroySession(token);
  return res.status(200).json({ success: true, message: 'Sesión cerrada.' });
});
const normalizeId = (value) => String(value ?? '').trim().toLowerCase();

// US-07, paso 1: devuelve SOLO la pregunta secreta (nunca la respuesta ni su hash)
router.post('/recover/question', async (req, res, next) => {
  try {
    const identificador = normalizeId(req.body?.identificador);
    if (!identificador) {
      return res.status(400).json({ success: false, message: 'Escribe tu correo electrónico.' });
    }

    const users = await readUsers();
    const user = users.find((u) => u.correo.toLowerCase() === identificador);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'No encontramos una cuenta con ese correo.'
      });
    }
    return res.status(200).json({ preguntaSecreta: user.preguntaSecreta });
  } catch (error) {
    next(error);
  }
});

// US-07, paso 2: valida la respuesta contra el hash y entrega un permiso temporal
router.post('/recover/verify', async (req, res, next) => {
  try {
    const identificador = normalizeId(req.body?.identificador);
    const respuesta = normalizeAnswer(req.body?.respuestaSecreta);
    if (!identificador || !respuesta) {
      return res.status(400).json({ success: false, message: 'Escribe tu respuesta secreta.' });
    }

    if (isLocked(identificador)) {
      return res.status(429).json({
        success: false,
        message: 'Demasiados intentos fallidos. Intenta de nuevo en unos minutos.'
      });
    }

    const users = await readUsers();
    const user = users.find((u) => u.correo.toLowerCase() === identificador);
    const isValid = verifyPassword(respuesta, user ? user.respuestaSecretaHash : DUMMY_HASH);

    if (!user || !isValid) {
      if (user) registerFailure(identificador);
      return res.status(401).json({ success: false, message: 'La respuesta secreta es incorrecta.' });
    }

    clearFailures(identificador);
    return res.status(200).json({ success: true, resetToken: createResetToken(user.id) });
  } catch (error) {
    next(error);
  }
});

// US-07, paso 3: guarda la nueva contraseña (hasheada) usando el permiso temporal
router.post('/recover/reset', async (req, res, next) => {
  try {
    const resetToken = String(req.body?.resetToken ?? '');
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    const entry = getResetToken(resetToken);
    if (!entry) {
      return res.status(401).json({
        success: false,
        message: 'El permiso para cambiar la contraseña expiró. Vuelve a empezar.'
      });
    }
    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'La contraseña debe tener al menos 8 caracteres.'
      });
    }

    const updated = await updateUsers((users) => {
      const user = users.find((u) => String(u.id) === String(entry.userId));
      if (!user) return null;
      user.passwordHash = hashPassword(password);
      return user;
    });

    deleteResetToken(resetToken); // se usa una sola vez
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Usuario no encontrado.' });
    }

    destroyUserSessions(updated.id); // cierra las sesiones abiertas con la clave anterior
    return res.status(200).json({
      success: true,
      message: 'Contraseña actualizada. Ya puedes iniciar sesión.'
    });
  } catch (error) {
    next(error);
  }
});

export default router;