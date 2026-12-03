import express from 'express';
import cors from 'cors';
import router from './routes/users.js';

const app = express();
const PORT = process.env.PORT || 3001;

// middelewares
app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

// Endpoint de salud/prueba -- no se si esta bien 
app.get('/health', (req, res) => {
  res.status(200).json({ ok: true, message: 'Servidor activo' });
});

// Rutas del CRUD de usuarios 
app.use('/users', router);

// Manejador global de errores para que nunca se caiga el servidor
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({
    success: false,
    message: 'Error interno del servidor.'
  });
});

app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}/health`);
});