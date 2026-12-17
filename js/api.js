import { handleDemoRequest, buildDemoBackupBlob, buildDemoCsvBlob, resetDemoStore } from './demoBackend.js';

const TOKEN_KEY = 'karyaone_demo_session_token';
const DB_KEY = 'karyaone_demo_selected_database';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export function getSelectedDatabase() {
  return localStorage.getItem(DB_KEY) || 'karyaone_demo';
}

export function setSelectedDatabase(dbName) {
  if (dbName) localStorage.setItem(DB_KEY, dbName);
  else localStorage.removeItem(DB_KEY);
}

export function resetAllDemoData() {
  resetDemoStore();
  setToken('');
}

export { buildDemoBackupBlob, buildDemoCsvBlob };

export async function apiRequest(path, { method = 'GET', body = null } = {}) {
  return handleDemoRequest(path, { method, body }, getToken());
}
