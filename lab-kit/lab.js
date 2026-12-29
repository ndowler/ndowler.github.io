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
  let topInView = true;
  addEventListener('DOMContentLoaded', () => {
    const start = document.createElement('i');
    start.style.cssText = 'position:absolute;width:1px;height:1px';
    document.querySelector('main').prepend(start);
    new IntersectionObserver(([entry]) => { topInView = entry.isIntersecting; }).observe(start);
    new ResizeObserver(() => tell({ height: Math.ceil(document.body.getBoundingClientRect().height) })).observe(document.body);
  });

  // When a press swaps the screen, the second half of a double-click would land on whatever took the button's place.
  let pressed;
  addEventListener('click', (event) => {
    if (event.detail > 1 && pressed && !pressed.isConnected) return event.stopImmediatePropagation();
    pressed = event.target.closest('button');
  }, true);

  window.lab = {
    // Markup for "1 of 3", with a bar per step.
    steps: (now, of) => `<p class="steps">${Array.from({ length: of }, (_, i) => `<i class="${i < now ? 'on' : ''}"></i>`).join('')}<span>Step ${now} of ${of}</span></p>`,
    // Call after swapping a whole view: focuses its heading and, if the top has scrolled away, brings it back.
    top(heading) {
      heading?.focus({ preventScroll: true });
      if (topInView) return;
      if (embedded) tell({ top: true });
      else (document.querySelector('main') ?? document.body).scrollIntoView({ block: 'start' });
    },
    // Scrolls something new into view. The site's frame needs a moment to grow around it first.
    show: (el, block = 'nearest') => setTimeout(() => el.scrollIntoView({ block, behavior: 'smooth' }), embedded ? 120 : 0),
  };
})();
