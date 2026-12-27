(() => {
  const body = document.body;
  const slides = document.querySelector('[data-hero-slides]');
  if (!body.hasAttribute('data-hanpars-fullscreen') || !slides) return;
  const images = Array.from(slides.querySelectorAll('.hs-slide'));
  const dots = Array.from(slides.querySelectorAll('[data-hs-dot]'));
  const lightSlides = new Set([1, 3, 4, 8, 9, 10, 11, 13, 15, 16, 17, 18]);
  const updateTheme = () => {
    const index = images.findIndex(image => image.classList.contains('is-active'));
    body.dataset.hanparsSlideTheme = lightSlides.has(index + 1) ? 'light' : 'dark';
  };
  images.forEach(image => { image.sizes = '100vw'; });
  updateTheme();
  new MutationObserver(updateTheme).observe(slides, {
    subtree: true,
    attributes: true,
    attributeFilter: ['class']
  });
  // Background artwork cannot obstruct text selection or links. Swipe is handled
  // on the full-screen opening and invokes the existing, accessible dot controls.
  const opening = slides.closest('.hero-grid');
  let start = null;
  opening.addEventListener('touchstart', event => {
    start = null;
    if (event.target.closest('[data-hero-slides], a, button, summary, input, select, textarea')) return;
    const touch = event.touches[0];
    start = { x: touch.clientX, y: touch.clientY };
  }, { passive: true });
  opening.addEventListener('touchend', event => {
    if (!start) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    start = null;
    if (Math.abs(dx) <= 40 || Math.abs(dx) <= Math.abs(dy) * 1.2) return;
    const current = images.findIndex(image => image.classList.contains('is-active'));
    const direction = (dx < 0) !== (document.dir === 'rtl') ? 1 : -1;
    dots[(current + direction + dots.length) % dots.length]?.click();
  }, { passive: true });
  opening.addEventListener('touchcancel', () => { start = null; }, { passive: true });
})();

if (new URLSearchParams(window.location.search).get("product") === "vasoserc") {
  document.querySelector('[data-hs-dot="0"]')?.click();
}
