import { getToken } from './session.js';

const API_BASE_URL = 'http://localhost:3001';

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error('No fue posible conectar con el servidor.');
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.message || 'Ocurrió un error en la solicitud.');
    error.status = response.status;
    throw error;
  }

  return data;
}

// --- CRUD de Usuarios  ---
export const getUsersRequest = (query = '') => {
  const params = query ? `?q=${encodeURIComponent(query)}` : '';
  return request(`/users${params}`);
};
export const getUserRequest = (id) => request(`/users/${id}`);

export const getUserByIdRequest = (id) => request(`/users/${id}`);

export const createUserRequest = (user) =>
  request('/users', {
    method: 'POST',
    body: JSON.stringify(user),
  });

export const updateUserRequest = (id, user) =>
  request(`/users/${id}`, {
    method: 'PUT',
    body: JSON.stringify(user),
  });

export const deleteUserRequest = (id) =>
  request(`/users/${id}`, {
    method: 'DELETE',
  });

// --- Autenticación ---
export const loginRequest = (credentials) =>
  request('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });

export const meRequest = () => request('/auth/me');

export const logoutRequest = () =>
  request('/auth/logout', {
    method: 'POST',
  });
  const postJson = (path, body) =>
  request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

export const recoverQuestionRequest = (identificador) =>
  request('/auth/recover/question', {
    method: 'POST',
    body: JSON.stringify({ identificador }),
  });

export const recoverVerifyRequest = (payload) =>
  request('/auth/recover/verify', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const recoverResetRequest = (payload) =>
  request('/auth/recover/reset', {
    method: 'POST',
    body: JSON.stringify(payload),
  });