import { Router } from 'express';
import { readUsers, updateUsers } from '../repository/userRepository.js';
import {
  hashPassword,
  normalizeAnswer,
  sanitizeUser,
  validateCreateUserPayload,
  validateUpdateUserPayload
} from '../services/authService.js';
import {
  destroyUserSessions,
  getSession,
  getTokenFromRequest
} from '../services/sessionService.js';

const router = Router();

// Obtiene el usuario autenticado a partir del token Bearer enviado en la petición
function getRequester(req, users) {
  const token = getTokenFromRequest(req);
  const session = getSession(token);
  if (!session) return null;
  return users.find((u) => String(u.id) === String(session.userId)) || null;
}

// US-03: Consultar listado de usuarios (y filtrar con ?q=texto por ID, nombre o correo)
router.get('/', async (req, res, next) => {
  try {
    const users = await readUsers();
    const query = String(req.query.q ?? '').trim().toLowerCase();

    const filtered = query
      ? users.filter(
          (u) =>
            String(u.id) === query ||
            u.nombre.toLowerCase().includes(query) ||
            u.correo.toLowerCase().includes(query)
        )
      : users;

    // sanitizeUser elimina passwordHash y respuestaSecretaHash, y entrega rol y fechas
    return res.status(200).json(filtered.map(sanitizeUser));
  } catch (error) {
    next(error);
  }
});

// US-03: Consultar detalle de un usuario específico por ID
router.get('/:id', async (req, res, next) => {
  try {
    const users = await readUsers();
    const user = users.find((u) => String(u.id) === String(req.params.id));

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Usuario no encontrado.'
      });
    }

    return res.status(200).json(sanitizeUser(user));
  } catch (error) {
    next(error);
  }
});

// US-02: Registrar usuario guardando contraseña, respuesta secreta con hash y rol
router.post('/', async (req, res, next) => {
  try {
    const { errors, cleanData } = validateCreateUserPayload(req.body);
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: errors.join(' ')
      });
    }

    const newUser = await updateUsers((users) => {
      const exists = users.some((u) => u.correo.toLowerCase() === cleanData.correo);
      if (exists) return null;

      const nextId =
        users.length > 0 ? Math.max(...users.map((u) => Number(u.id) || 0)) + 1 : 1;
      const now = new Date().toISOString();

      const user = {
        id: nextId,
        nombre: cleanData.nombre,
        correo: cleanData.correo,
        rol: cleanData.rol,
        passwordHash: hashPassword(cleanData.password),
        preguntaSecreta: cleanData.preguntaSecreta,
        respuestaSecretaHash: hashPassword(normalizeAnswer(cleanData.respuestaSecreta)),
        createdAt: now,
        updatedAt: now
      };

      users.push(user);
      return user;
    });

    if (!newUser) {
      return res.status(409).json({
        success: false,
        message: 'El correo electrónico ya está registrado.'
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Usuario registrado correctamente.',
      user: sanitizeUser(newUser)
    });
  } catch (error) {
    next(error);
  }
});

// US-04: Actualizar usuario (admin edita a cualquiera; usuario normal solo su propia cuenta)
router.put('/:id', async (req, res, next) => {
  try {
    const { errors, cleanData } = validateUpdateUserPayload(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ success: false, message: errors.join(' ') });
    }

    const result = await updateUsers((users) => {
      const requester = getRequester(req, users);
      if (!requester) return { status: 401 };

      const user = users.find((u) => String(u.id) === String(req.params.id));
      if (!user) return { status: 404 };

      const isAdmin = requester.rol === 'admin';
      if (!isAdmin && String(requester.id) !== String(user.id)) {
        return { status: 403 };
      }

      const duplicated = users.some(
        (u) => u !== user && u.correo.toLowerCase() === cleanData.correo
      );
      if (duplicated) return { status: 409 };

      // Si cambia la pregunta, la respuesta vieja ya no tiene sentido
      if (cleanData.preguntaSecreta !== user.preguntaSecreta && !cleanData.respuestaSecreta) {
        return { status: 400 };
      }

      user.nombre = cleanData.nombre;
      user.correo = cleanData.correo;
      user.preguntaSecreta = cleanData.preguntaSecreta;

      // Solo un administrador puede asignar o cambiar el rol
      if (isAdmin) {
        user.rol = cleanData.rol;
      }

      if (cleanData.password) user.passwordHash = hashPassword(cleanData.password);
      if (cleanData.respuestaSecreta) {
        user.respuestaSecretaHash = hashPassword(normalizeAnswer(cleanData.respuestaSecreta));
      }
      user.updatedAt = new Date().toISOString();

      return { status: 200, user };
    });

    const messages = {
      401: 'Inicia sesión para editar usuarios.',
      403: 'No tienes permisos para editar otros usuarios.',
      404: 'Usuario no encontrado.',
      409: 'El correo electrónico ya está registrado.',
      400: 'Si cambias la pregunta secreta, debes escribir también la nueva respuesta.'
    };
    if (result.status !== 200) {
      return res.status(result.status).json({ success: false, message: messages[result.status] });
    }

    return res.status(200).json({
      success: true,
      message: 'Usuario actualizado correctamente.',
      user: sanitizeUser(result.user)
    });
  } catch (error) {
    next(error);
  }
});

// US-05: Eliminar usuario (solo permitido para administradores y no sobre sí mismos)
router.delete('/:id', async (req, res, next) => {
  try {
    const result = await updateUsers((users) => {
      const requester = getRequester(req, users);
      if (!requester) return { status: 401 };
      if (requester.rol !== 'admin') return { status: 403 };

      const index = users.findIndex((u) => String(u.id) === String(req.params.id));
      if (index === -1) return { status: 404 };

      if (String(requester.id) === String(users[index].id)) {
        return { status: 400 };
      }

      const [removed] = users.splice(index, 1);
      return { status: 200, removed };
    });

    const messages = {
      401: 'Inicia sesión para eliminar usuarios.',
      403: 'Solo un administrador puede eliminar usuarios.',
      400: 'No puedes eliminar tu propia cuenta activa.',
      404: 'Usuario no encontrado.'
    };
    if (result.status !== 200) {
      return res.status(result.status).json({ success: false, message: messages[result.status] });
    }

    destroyUserSessions(result.removed.id);
    return res.status(200).json({ success: true, message: 'Usuario eliminado correctamente.' });
  } catch (error) {
    next(error);
  }
});

export default router;