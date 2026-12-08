const KEY = 'session_token';

export function getToken() {
  try { return sessionStorage.getItem(KEY); } catch { return null; }
}
export function setToken(token) {
  try { sessionStorage.setItem(KEY, token); } catch { /* sin almacenamiento */ }
}
export function clearToken() {
  try { sessionStorage.removeItem(KEY); } catch { /* sin almacenamiento */ }
}