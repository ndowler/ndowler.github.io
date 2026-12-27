// Load in <head>, before the body paints. Handles the theme and, when a demo is embedded, its height.
// ?embed=1 hides the page header, intro and footer. ?theme=dark|light overrides the system theme.
(() => {
  const root = document.documentElement;
  const params = new URLSearchParams(location.search);
  const system = matchMedia('(prefers-color-scheme: dark)');
  const embedded = params.has('embed');
  let theme = params.get('theme');

  const paint = () => root.classList.toggle('dark', theme ? theme === 'dark' : system.matches);
  const tell = (message) => embedded && parent !== window && parent.postMessage({ lab: true, ...message }, '*');

  paint();
  system.addEventListener('change', paint);
  root.classList.toggle('embed', embedded);
  addEventListener('message', ({ data }) => {
    if (data?.lab && (data.theme === 'dark' || data.theme === 'light')) {
      theme = data.theme;
      paint();
    }
  });
  addEventListener('DOMContentLoaded', () => {
    new ResizeObserver(() => tell({ height: Math.ceil(document.body.getBoundingClientRect().height) })).observe(document.body);
  });

  // Call after swapping a whole view: focuses its heading and brings the top of the demo back on screen.
  window.lab = {
    top(heading) {
      heading?.focus({ preventScroll: true });
      if (embedded) tell({ top: true });
      else (document.querySelector('main') ?? document.body).scrollIntoView({ block: 'start' });
    },
  };
})();
