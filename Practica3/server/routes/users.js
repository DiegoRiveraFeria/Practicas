import { Router } from 'express';
import { readUsers, updateUsers } from '../repository/userRepository.js';
import {
  hashPassword,
  normalizeAnswer,
  sanitizeUser,
  validateCreateUserPayload,
  validateUpdateUserPayload
} from '../services/authService.js';

const router = Router();

// consultar listado de usuarios (y filtrar con ?q=texto por ID, nombre o correo)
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

    // El listado solo lleva datos básicos
    return res.status(200).json(
      filtered.map(({ id, nombre, correo }) => ({ id, nombre, correo }))
    );
  } catch (error) {
    next(error);
  }
});

//consultar detalle de un usuario específico por ID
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

//registrar usuario guardando contraseña y respuesta secreta con hash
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

      const user = {
        id: nextId,
        nombre: cleanData.nombre,
        correo: cleanData.correo,
        passwordHash: hashPassword(cleanData.password),
        preguntaSecreta: cleanData.preguntaSecreta,
        respuestaSecretaHash: hashPassword(normalizeAnswer(cleanData.respuestaSecreta))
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
});//actualizar usuario (si no mandan contraseña/respuesta, se conservan los hashes)
router.put('/:id', async (req, res, next) => {
  try {
    const { errors, cleanData } = validateUpdateUserPayload(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ success: false, message: errors.join(' ') });
    }

    const result = await updateUsers((users) => {
      const user = users.find((u) => String(u.id) === String(req.params.id));
      if (!user) return { status: 404 };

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
      if (cleanData.password) user.passwordHash = hashPassword(cleanData.password);
      if (cleanData.respuestaSecreta) {
        user.respuestaSecretaHash = hashPassword(normalizeAnswer(cleanData.respuestaSecreta));
      }
      return { status: 200, user };
    });

    const messages = {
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

// Eliminar usuario
router.delete('/:id', async (req, res, next) => {
  try {
    const removed = await updateUsers((users) => {
      const index = users.findIndex((u) => String(u.id) === String(req.params.id));
      if (index === -1) return null;
      return users.splice(index, 1)[0];
    });

    if (!removed) {
      return res.status(404).json({ success: false, message: 'Usuario no encontrado.' });
    }
    return res.status(200).json({ success: true, message: 'Usuario eliminado correctamente.' });
  } catch (error) {
    next(error);
  }
});
export default router;