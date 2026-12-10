export type AppTheme = 'light' | 'dark' | 'system';

export const DAISY_UI_THEMES: { value: AppTheme; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export const initializeAppTheme = () => {
  const savedTheme = (localStorage.getItem('app-theme') as AppTheme) || 'dark';
  applyAppTheme(savedTheme);

  // Listen for system theme changes
  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  const handleSystemThemeChange = () => {
    const currentTheme = localStorage.getItem('app-theme') as AppTheme;
    if (currentTheme === 'system') {
      applyAppTheme('system');
    }
  };

  mediaQuery.addEventListener('change', handleSystemThemeChange);
  
  return () => {
    mediaQuery.removeEventListener('change', handleSystemThemeChange);
  };
};

export const applyAppTheme = (theme: AppTheme) => {
  const html = document.documentElement;
  
  if (theme === 'system') {
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    html.setAttribute('data-theme', systemPrefersDark ? 'dark' : 'light');
  } else {
    html.setAttribute('data-theme', theme);
  }
};
