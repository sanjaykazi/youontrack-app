export type ThemeMode = 'light' | 'dark' | 'system';

const KEY = 'youontrack:theme';

export function getTheme(): ThemeMode {
  try { return (localStorage.getItem(KEY) as ThemeMode) || 'system'; } catch { return 'system'; }
}

export function setTheme(mode: ThemeMode) {
  try { localStorage.setItem(KEY, mode); } catch {}
  applyTheme(mode);
}

export function applyTheme(mode: ThemeMode) {
  const root = document.documentElement;
  const effective = mode === 'system' ? prefersDark() ? 'dark' : 'light' : mode;
  if (effective === 'dark') root.classList.add('dark'); else root.classList.remove('dark');
}

export function initTheme() {
  const mode = getTheme();
  applyTheme(mode);
  // React to OS changes when in system mode
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  const handler = () => { if (getTheme() === 'system') applyTheme('system'); };
  try { mq.addEventListener('change', handler); } catch { mq.addListener(handler); }
}

function prefersDark() { return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches; }