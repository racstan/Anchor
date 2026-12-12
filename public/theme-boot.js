// Runs before the app paints, from index.html. Keep in step with src/lib/theme.ts (choices)
// and the --canvas tokens in src/App.css.
try {
  const stored = localStorage.getItem('anchor-theme-v1')
  const choice = stored === 'light' || stored === 'dark' || stored === 'dusk' ? stored : 'system'
  const theme = choice === 'system'
    ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    : choice
  const canvas = { light: '#f6f4ef', dark: '#0d1016', dusk: '#15131c' }
  document.documentElement.dataset.theme = theme
  document.documentElement.style.colorScheme = theme === 'light' ? 'light' : 'dark'
  document.querySelector('meta[name="theme-color"]').setAttribute('content', canvas[theme])
} catch {
  // Theme preference is optional before the app loads.
}
