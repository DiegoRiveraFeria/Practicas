# Práctica 3 - Gestión de usuarios (Vite Vanilla + Express)

Avance: US-01, US-02 y US-03.

## Cómo ejecutarlo (dos terminales)

Backend (http://localhost:3001):

    cd server
    npm install
    npm start

Frontend (http://localhost:5173):

    cd client
    npm install
    npm run dev

## API

| Método | Ruta | Descripción | Códigos |
|---|---|---|---|
| GET | /health | Prueba del servidor | 200 |
| POST | /users | Registrar usuario | 201, 400, 409 |
| GET | /users?q=texto | Listado y búsqueda por ID, nombre o correo | 200 |
| GET | /users/:id | Detalle | 200, 404 |

Los datos se guardan en `server/data/users.json`. La contraseña y la respuesta secreta
se guardan con hash `scrypt` y salt. La respuesta se normaliza a minúsculas y sin
espacios en los extremos antes del hash.
