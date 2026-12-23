import { readonly, ref } from 'vue';

/** The appearance chosen on this device. "system" follows the device setting and stores nothing. */
export type ThemePreference = 'system' | 'light' | 'dark';
const KEY = 'demp:theme';

function readThemePreference(): ThemePreference {
  try {
    const stored = localStorage.getItem(KEY);
    return stored === 'light' || stored === 'dark' ? stored : 'system';
  } catch { return 'system'; }
}

/** tokens.css reads data-theme; the browser's own bar takes the resulting page color. index.html owns the system colors. */
function applyTheme(theme: ThemePreference) {
  if (theme === 'system') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    meta.dataset.system ??= meta.content;
    meta.content = theme === 'system' ? meta.dataset.system : getComputedStyle(document.documentElement).backgroundColor;
  }
}

export function useThemePreference() {
  const theme = ref(readThemePreference());
  applyTheme(theme.value);
  function chooseTheme(next: ThemePreference) {
    theme.value = next;
    applyTheme(next);
    try {
      if (next === 'system') localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, next);
    } catch { /* storage blocked: the choice still applies until the page is reloaded */ }
  }
  return { theme: readonly(theme), chooseTheme };
}
