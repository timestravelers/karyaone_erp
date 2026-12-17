import { apiRequest } from './api.js';

const BG_KEY = 'erp_bg_theme';

export const BG_THEMES = [
  { id: 'slate', label: 'Slate Classic', icon: '' },
  { id: 'ocean', label: 'Ocean Blue', icon: '' },
  { id: 'emerald', label: 'Emerald', icon: '' },
  { id: 'indigo', label: 'Indigo Pro', icon: '' },
  { id: 'warm', label: 'Warm Sand', icon: '' },
  { id: 'midnight', label: 'Midnight', icon: '' }
];

export function applyTheme(theme, bg = null) {
  const normalized = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', normalized);
  const bgVal = bg || localStorage.getItem(BG_KEY) || 'slate';
  document.documentElement.setAttribute('data-bg', bgVal);
  return { theme: normalized, bg: bgVal };
}

export function setBackgroundTheme(bgId) {
  localStorage.setItem(BG_KEY, bgId);
  document.documentElement.setAttribute('data-bg', bgId);
  return bgId;
}

export async function toggleUserTheme(currentTheme) {
  const next = currentTheme === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  try {
    await apiRequest('/api/v1/auth/theme', { method: 'PATCH', body: { theme: next } });
  } catch (_) {}
  return next;
}
