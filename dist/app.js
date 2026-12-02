(() => {
  const root = document.documentElement;
  const button = document.querySelector('.theme-toggle');
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const paint = () => {
    const dark = root.dataset.theme === 'dark';
    button.setAttribute('aria-label', `Switch to ${dark ? 'light' : 'dark'} mode`);
    button.setAttribute('aria-pressed', String(dark));
    button.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
    document.querySelector('meta[name="theme-color"]').content = dark ? '#111714' : '#f6f8f6';
  };
  button.hidden = false;
  button.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('pandaguin-theme', root.dataset.theme); } catch {}
    paint();
  });
  media.addEventListener('change', event => {
    let saved;
    try { saved = localStorage.getItem('pandaguin-theme'); } catch {}
    if (!['light', 'dark'].includes(saved)) {
      root.dataset.theme = event.matches ? 'dark' : 'light';
      paint();
    }
  });
  window.addEventListener('storage', event => {
    if (event.key === 'pandaguin-theme') {
      root.dataset.theme = ['light', 'dark'].includes(event.newValue) ? event.newValue : media.matches ? 'dark' : 'light';
      paint();
    }
  });
  paint();
})();
