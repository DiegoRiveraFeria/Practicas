const API_BASE_URL = 'http://localhost:3001';

async function request(path, options) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, options);
  } catch {
    throw new Error('No fue posible conectar con el servidor.');
  }

  const data = await response.json();

  if (!response.ok) {
    const error = new Error(data.message || 'No se pudo completar la solicitud.');
    error.status = response.status;
    throw error;
  }

  return data;
}

export const createUserRequest = (user) =>
  request('/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(user)
  });

export const getUsersRequest = (query = '') =>
  request(`/users?q=${encodeURIComponent(query)}`);

export const getUserRequest = (id) => request(`/users/${encodeURIComponent(id)}`);
