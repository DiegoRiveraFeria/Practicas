import express from 'express';
import cors from 'cors';
import router from './routes/users.js';
import authRouter from './routes/auth.js';
import { ensureUsersFile } from './repository/userRepository.js';

const app = express();
const PORT = process.env.PORT || 3001;

// middelewares
app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

// Endpoint de salud/prueba
app.get('/health', (req, res) => {
  res.status(200).json({ ok: true, message: 'Servidor activo' });
});

// Rutas del CRUD de usuarios 
app.use('/users', router);
app.use('/auth', authRouter);
// Manejador global de errores para que nunca se caiga el servidor
app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status || 500;
  res.status(status).json({
    success: false,
    message: status < 500 ? 'La petición no es válida.' : 'Error interno del servidor.'
  });
});

// Crea users.json si no existe, antes de recibir peticiones
try {
  await ensureUsersFile();
} catch (error) {
  console.error('No se pudo preparar users.json:', error);
}

app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}/health`);
});