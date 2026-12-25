// Runs before the first paint: light or dark from ?scheme= (a page that frames this
// one can also use #dark or #light), the last choice, or the system. What was chosen
// (<html data-chosen>) stays when the system changes.
(() => {
  const root = document.documentElement;
  let mode = new URLSearchParams(location.search).get('scheme') ?? /^#(dark|light)$/.exec(location.hash)?.[1];
  try { mode ??= localStorage.getItem('mondograph-demo-scheme'); } catch { /* storage is off */ }
  if (mode) root.dataset.chosen = '';
  mode ??= matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  root.dataset.theme = mode === 'dark' ? 'dark' : 'light';
  // The page around this one may say it before the demo has started.
  if (parent !== window) addEventListener('message', (e) => { if (e.source === parent && /^(dark|light)$/.test(e.data?.scheme)) root.dataset.theme = e.data.scheme; });
})();
