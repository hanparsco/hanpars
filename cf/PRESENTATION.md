# HANPARS canonical presentation

Production is published by Cloudflare Workers Builds from `hanparsco/hanpars`, branch `main`, using `pnpm build` and then `wrangler deploy`. News-bot commits use this same pipeline. Manual Worker uploads must not be treated as the permanent source: an automatic news build replaces them.

The approved compact Nano Banana 3 presentation now belongs to this repository. `cf/worker.js` applies the additive visual layer to the freshly built homepages without replacing their text or news content. Raw reviewed CSS, scripts and decorative markup live in `cf/presentation/`. The generator produces `cf/presentation.generated.js` during every build; that file is not edited or committed separately.

All 56 approved images are stored under `public/images/hero/nb3-530a2e3a/`. The content-versioned URLs avoid reusing older browser-cached artwork. The existing image helper remains available for previously shared unversioned URLs, but current homepage artwork has no dependency on it.

The first slide is readiness-gated as well as later slides. Failed renditions receive at most two alternate-size retries; broken image elements are hidden, drawable neighbours are retained while targets load, and reconnection permits a fresh attempt. Desktop/mobile dwell remains 6000/7000ms. Deliberate initial-image failure, unavailable products and slow-target tests passed in Chromium and WebKit.

Only the five FDF landing routes receive `fdf.css`. Their original photograph, text, CTA and catalogue markup remain unchanged; the image uses a bounded 5:4 frame and contain so the left-hand medicine box is no longer clipped. Other product pages are not modified.

`approved-lock.json` records the approved CSS/script and image hashes. Build checks verify these files and that the native carousel still matches the integration in all five languages. Live checks verify nineteen slides with VASOSERC first, aligned 1600×1000 masks, the mobile-menu containment fix, three faded service-card backgrounds, and all image hashes.

For an intentional future redesign, update the raw files, review the images and responsive result, create a new media-prefix version if artwork changes, and explicitly update the lock. Do not silently regenerate the lock during a build. An unexpected native-carousel or presentation change must fail the build rather than publish an older design. The existing news schedules and content remain unchanged.
