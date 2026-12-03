import { Router } from 'express';
import { readUsers, updateUsers } from '../repository/userRepository.js';
import {
  hashPassword,
  sanitizeUser,
  validateCreateUserPayload
} from '../services/authService.js';

const router = Router();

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

    // El listado solo lleva datos básicos
    return res.status(200).json(
      filtered.map(({ id, nombre, correo }) => ({ id, nombre, correo }))
    );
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

// US-02: Registrar usuario guardando contraseña y respuesta secreta con hash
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
        respuestaSecretaHash: hashPassword(cleanData.respuestaSecreta.toLowerCase())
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

export default router;