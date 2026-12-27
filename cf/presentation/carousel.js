(() => {
  'use strict';

  const mobile = window.matchMedia('(max-width: 860px)');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const fineHover = window.matchMedia('(hover: hover) and (pointer: fine)');
  const listen = (query, callback) => {
    if (query.addEventListener) query.addEventListener('change', callback);
    else if (query.addListener) query.addListener(callback);
  };

  document.querySelectorAll('[data-hero-slides]').forEach(carousel => {
    if (carousel.dataset.hanparsCarouselReady) return;
    const images = Array.from(carousel.querySelectorAll('.hs-slide'));
    const dots = Array.from(carousel.querySelectorAll('[data-hs-dot]'));
    if (!images.length) return;
    carousel.dataset.hanparsCarouselReady = 'true';

    const hero = carousel.closest('.hero-grid') || carousel;
    const normalize = index => (index % images.length + images.length) % images.length;
    const dwell = () => mobile.matches ? 7000 : 6000;
    const inViewport = () => {
      const rect = hero.getBoundingClientRect();
      return rect.bottom > 0 && rect.right > 0 &&
        rect.top < window.innerHeight && rect.left < window.innerWidth;
    };
    let current = Math.max(0, images.findIndex(image => image.classList.contains('is-active')));
    let timer = null;
    let pending = null;
    let visible = inViewport();
    let hovering = false;
    let focusVisible = false;
    let keyboard = false;
    let touching = false;
    let touch = null;
    let lastTouch = -Infinity;
    const activeTouches = new Set();
    const paused = () => document.hidden || !visible || reduced.matches ||
      hovering || focusVisible || touching;

    const drawable = image => image.complete && image.naturalWidth > 10 && /\.webp(?:\?|$)/.test(image.currentSrc || image.src);
    const imageState = (image, ready) => {
      image.dataset.hanparsImageState = ready ? 'ready' : 'loading';
      image.style.visibility = ready ? '' : 'hidden';
    };
    function retryImage(image) {
      const retries = Number(image.dataset.hanparsImageRetries || 0);
      if (retries >= 2 || navigator.onLine === false) return false;
      const source = image.currentSrc || image.src;
      if (!/\/images\/hero\/nb3-[^/]+\/.+\.webp(?:\?|$)/.test(source)) return false;
      const alternate = new URL(source, location.href);
      alternate.pathname = alternate.pathname.replace(/-(900|1600)\.webp$/, (_, size) =>
        '-' + (size === '900' ? '1600' : '900') + '.webp');
      alternate.searchParams.set('hp-retry', String(retries + 1));
      image.dataset.hanparsImageRetries = String(retries + 1);
      imageState(image, false);
      image.removeAttribute('srcset');
      image.src = alternate.href;
      return true;
    }
    images.forEach((image, index) => {
      imageState(image, drawable(image));
      image.addEventListener('load', () => imageState(image, drawable(image)));
      image.addEventListener('error', () => {
        imageState(image, false);
        // A failed initial image or a resize-selected rendition must never expose
        // the browser's broken-image icon. Keep a drawable neighbour while retrying.
        if (image.classList.contains('is-active') && !pending) {
          const fallback = images.findIndex((candidate, position) => position !== index && drawable(candidate));
          if (fallback >= 0) apply(fallback);
          navigate(index, true);
        }
      });
    });

    function clearTimer() {
      if (timer !== null) window.clearTimeout(timer);
      timer = null;
    }

    function cancelPending() {
      const previous = pending;
      pending = null; // Async load/decode completions may no longer commit.
      if (previous && previous.cancel) previous.cancel();
      clearTimer();
    }

    function schedule() {
      clearTimer();
      if (pending) {
        const request = pending;
        // The SAME timer is a readiness watchdog, never a second autoplay loop.
        timer = window.setTimeout(() => {
          timer = null;
          if (pending === request) failed(request);
        }, Math.max(0, request.deadline - Date.now()));
      } else if (!paused() && images.length > 1) {
        timer = window.setTimeout(() => {
          timer = null;
          navigate(current + 1, false, 1);
        }, dwell());
      }
    }

    function reconcile() {
      if (paused() && pending && !pending.manual) cancelPending();
      schedule();
    }

    function load(image) {
      // Promote only the target and its next neighbour, retaining original URLs.
      image.loading = 'eager';
      if (image.dataset.srcset) {
        image.srcset = image.dataset.srcset;
        delete image.dataset.srcset;
      }
      if (image.dataset.src) {
        image.src = image.dataset.src;
        delete image.dataset.src;
      }
    }

    function prepare(image, done) {
      let settled = false;
      let decoding = false;
      const cleanup = () => {
        image.removeEventListener('load', check);
        image.removeEventListener('error', error);
      };
      const finish = ok => {
        if (settled) return;
        settled = true;
        cleanup();
        done(ok);
      };
      const error = () => { if (!retryImage(image)) finish(false); };
      function check() {
        if (settled || decoding || !image.complete) return;
        if (!image.naturalWidth) return error();
        if (typeof image.decode !== 'function') return finish(true);
        decoding = true;
        // Some browsers reject decode() for an otherwise drawable loaded image.
        const drawable = () => finish(image.complete && image.naturalWidth > 0);
        try { Promise.resolve(image.decode()).then(drawable, drawable); }
        catch (_) { drawable(); }
      }
      image.addEventListener('load', check);
      image.addEventListener('error', error);
      load(image);
      // Assign the cancellation hook before any cached image can complete.
      Promise.resolve().then(check);
      return () => { settled = true; cleanup(); };
    }

    function apply(index) {
      current = index;
      images.forEach((image, position) => {
        const active = position === current;
        image.classList.toggle('is-active', active);
        if (active) image.removeAttribute('aria-hidden');
        else image.setAttribute('aria-hidden', 'true');
      });
      dots.forEach((dot, position) => {
        const active = position === current;
        dot.classList.toggle('is-active', active);
        if (active) dot.setAttribute('aria-current', 'true');
        else dot.removeAttribute('aria-current');
      });
    }

    function failed(request) {
      if (pending !== request) return;
      cancelPending();
      if (request.attempts + 1 < images.length) {
        navigate(request.index + request.direction, request.manual,
          request.direction, request.attempts + 1);
      } else {
        // All candidates failed: retain the current image and retry next dwell.
        schedule();
      }
    }

    function navigate(index, manual, direction = 1, attempts = 0) {
      cancelPending();
      if (!manual && paused()) return schedule();
      index = normalize(index);
      if (index === current && images[index].complete && images[index].naturalWidth > 0) {
        return schedule();
      }
      const request = { index, manual, direction, attempts, cancel: null, deadline: Date.now() + 8000 };
      pending = request;
      request.cancel = prepare(images[index], ok => {
        if (pending !== request) return;
        if (!ok) return failed(request);
        pending = null;
        clearTimer();
        apply(index); // Existing theme observer sees the original is-active classes.
        load(images[normalize(index + 1)]);
        schedule();
      });
      schedule();
    }

    dots.forEach((dot, index) => dot.addEventListener('click', () => {
      if (index < images.length) navigate(index, true);
    }));

    function updateFocus() {
      const active = document.activeElement;
      let next = keyboard && !!active && hero.contains(active);
      if (next) {
        try { next = active.matches(':focus-visible'); }
        catch (_) { /* Keyboard intent is the fallback on older browsers. */ }
      }
      if (focusVisible !== next) {
        focusVisible = next;
        reconcile();
      }
    }
    document.addEventListener('keydown', event => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      keyboard = true;
      updateFocus();
    }, true);
    const pointerIntent = () => { keyboard = false; updateFocus(); };
    document.addEventListener('PointerEvent' in window ? 'pointerdown' : 'mousedown', pointerIntent, true);
    hero.addEventListener('focusin', () => Promise.resolve().then(updateFocus));
    hero.addEventListener('focusout', () => Promise.resolve().then(updateFocus));

    const enter = event => {
      if (mobile.matches || !fineHover.matches || Date.now() - lastTouch < 1500 ||
          (event.pointerType && event.pointerType !== 'mouse')) return;
      hovering = true;
      reconcile();
    };
    const leave = () => { hovering = false; reconcile(); };
    hero.addEventListener('PointerEvent' in window ? 'pointerenter' : 'mouseenter', enter);
    hero.addEventListener('PointerEvent' in window ? 'pointerleave' : 'mouseleave', leave);

    // Only this native surface handles swipes. Supplemental hero swipe excludes it.
    carousel.addEventListener('touchstart', event => {
      const first = event.touches[0];
      touch = event.touches.length === 1 ?
        { x: first.clientX, y: first.clientY, id: first.identifier } : null;
    }, { passive: true });
    carousel.addEventListener('touchend', event => {
      if (!touch) return;
      const end = Array.from(event.changedTouches).find(item => item.identifier === touch.id);
      if (!end) return;
      const dx = end.clientX - touch.x;
      const dy = end.clientY - touch.y;
      touch = null;
      if (event.touches.length || Math.abs(dx) <= 40 || Math.abs(dx) <= Math.abs(dy) * 1.2) return;
      const direction = (dx < 0) !== (document.dir === 'rtl') ? 1 : -1;
      navigate((pending ? pending.index : current) + direction, true, direction);
    }, { passive: true });
    hero.addEventListener('touchstart', event => {
      lastTouch = Date.now();
      Array.from(event.changedTouches).forEach(item => activeTouches.add(item.identifier));
      touching = activeTouches.size > 0;
      hovering = false;
      pointerIntent();
      reconcile();
    }, { passive: true });
    const endTouch = event => {
      lastTouch = Date.now();
      Array.from(event.changedTouches).forEach(item => activeTouches.delete(item.identifier));
      touching = activeTouches.size > 0;
      if (!touching || event.type === 'touchcancel') touch = null;
      reconcile();
    };
    hero.addEventListener('touchend', endTouch, { passive: true });
    hero.addEventListener('touchcancel', endTouch, { passive: true });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        touch = null;
        activeTouches.clear();
        touching = false;
        hovering = false;
      }
      reconcile();
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries => {
        const entry = entries[entries.length - 1];
        const next = entry.isIntersecting && entry.intersectionRatio > 0;
        if (visible !== next) { visible = next; reconcile(); }
      }, { threshold: [0, 0.001] }).observe(hero);
    } else {
      const updateVisibility = () => {
        const next = inViewport();
        if (visible !== next) { visible = next; reconcile(); }
      };
      window.addEventListener('scroll', updateVisibility, { passive: true });
      window.addEventListener('resize', updateVisibility, { passive: true });
    }
    listen(reduced, reconcile);
    listen(fineHover, () => {
      if (!fineHover.matches) hovering = false;
      reconcile();
    });
    const updateTiming = () => {
      carousel.dataset.hanparsAutoplayMs = String(dwell());
      if (mobile.matches) hovering = false;
      reconcile();
    };
    listen(mobile, updateTiming);

    window.addEventListener('online', () => {
      images.forEach(image => { delete image.dataset.hanparsImageRetries; });
      if (!drawable(images[current])) navigate(current, true);
      else reconcile();
    });
    apply(current);
    // Validate the first image too; previously only later slides were readiness-gated.
    navigate(current, true);
    if (images.length > 1) load(images[normalize(current + 1)]);
    updateTiming();
  });
})();
