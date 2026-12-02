(() => {
  let saved;
  try { saved = localStorage.getItem('pandaguin-theme'); } catch {}
  const dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.dataset.theme = ['light', 'dark'].includes(saved) ? saved : dark ? 'dark' : 'light';
})();
