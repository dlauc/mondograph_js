// Runs before the first paint: light or dark from ?scheme=, the last choice, or the system.
(() => {
  let mode = new URLSearchParams(location.search).get('scheme');
  try { mode ??= localStorage.getItem('mondograph-demo-scheme'); } catch { /* storage is off */ }
  mode ??= matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.dataset.theme = mode === 'dark' ? 'dark' : 'light';
})();
