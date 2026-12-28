# HANPARS website

Canonical source: [`hanparsco/hanpars`](https://github.com/hanparsco/hanpars), branch `main`. Production: https://hanpars.com.

Astro **5.13.2** builds static pages into `dist/`. Cloudflare Workers Builds publishes `cf/worker.js` with the `ASSETS` binding serving that directory. The Worker applies the approved presentation at response time, handles redirects and adds response headers. Uploading `dist/` alone loses that presentation. GitHub Actions checks the source and waits for Cloudflare's published commit; its deploy job is not the production publisher.

The site has **five languages**: English `/`, Persian `/fa`, Chinese `/zh`, Turkish `/tr`, and Russian `/ru`. Production has **nineteen slides**, ordered **p19, p01–p18**, with **VASOSERC first**. All **56 approved images** are tracked under `public/images/hero/nb3-530a2e3a/` and served at `/images/hero/nb3-530a2e3a/`.

The medicine catalogue has two routing policies, defined in `src/data/medicines.ts`: HANPARS's own/imported range has one page per medicine (all presentations in one table) in each of the five languages; other reference medicines have one English `/fdf/<ingredient>` page with all presentations and names in the other four languages. `MedicinePage.astro` renders the grouped pages; `ProductPage.astro` renders the own-range pages. Both use the same exact-identity resolver and section-text guard. The Worker permanently redirects removed presentation URLs, including old language-prefixed addresses, to the grouped English page. Do not recreate the obsolete multilingual reference-product pages during recovery.

API substance detail pages exist in **English and Chinese only**. `src/data/api-lang.ts` defines their addresses and link-language hints. Persian, Turkish and Russian lists remain localized but link to English API pages; old detail URLs in those languages redirect by 301 to English. Five-language own-range FDF pages use that same helper for their exact API destinations. Do not restore the intentionally removed API detail route generators or confuse localized lists with localized detail pages.

## Local checks and build

Use Node **22** (observed in the recovery environment: **v22.23.4**) and the pinned **pnpm 11.25.0**. Keep `pnpm-lock.yaml` unchanged during recovery.

```bash
node --version
npx -y pnpm@11.25.0 install --frozen-lockfile
npx -y pnpm@11.25.0 check
npx -y pnpm@11.25.0 check:catalog
NODE_OPTIONS=--max-old-space-size=6144 npx -y pnpm@11.25.0 build
npx -y pnpm@11.25.0 check:presentation
NODE_OPTIONS=--max-old-space-size=8192 node scripts/seo-audit.mjs dist --strict
```

`check:catalog` checks exact forward/reverse identities, reviewed label sections and a fixture proving SEO relinking preserves exact-identity links. These are mandatory leading `build` guards. After Astro and its SEO transform, the build also verifies all 81 audited exact associations on their current canonical routes: grouped reference medicines in English, own-range presentations in all five languages. Reverse API links preserve that same routing policy. The presentation gate checks `cf/presentation/approved-lock.json` against all **65 locked files**: nine presentation sources and 56 images. It generates the ignored `cf/presentation.generated.js` and checks all five homepage integrations. Do not edit the generated file or regenerate the approved lock to bypass a failure. See [presentation ownership](cf/PRESENTATION.md).

`npx -y pnpm@11.25.0 dev` starts the Astro development server on port 3000. Astro dev/preview does not exercise the Worker's response-time layer. Use the isolated Wrangler procedure in [REBUILD-GUIDE.md](REBUILD-GUIDE.md) for a production-shaped restore and local presentation checks.

## Production publishing

Cloudflare Workers Builds uses the connected `hanparsco/hanpars` **main** branch. Its established commands are:

```bash
# Cloudflare build command
npx -y pnpm@11.25.0 install --frozen-lockfile && NODE_OPTIONS=--max-old-space-size=6144 npx -y pnpm@11.25.0 build
# Cloudflare deploy command — production only, NOT part of a restore drill
git rev-parse HEAD > dist/build-id.txt && npx wrangler deploy
```

The full verification gates above remain required before accepting a recovery. The shorter publisher build command does not replace the check and SEO gates. Confirm `/build-id.txt` equals the intended full commit and run the presentation check against the intended origin after an authorized production publication.

`wrangler.jsonc` declares `ASSETS` and `HERO_IMAGES`; the latter refers to the account-side helper Worker `hanpars-hero-assets`. Approved versioned artwork uses `ASSETS` directly. Older unversioned hero URLs can use the helper, with a source-controlled image fallback. Cloudflare bindings, secrets, domain routes and account configuration require separate account-side recovery. Do not change DNS for a local restore or follow obsolete GitHub Pages instructions.

## Recovery snapshots

The daily backup workflow keeps the Drive-compatible `backup-latest/hanpars-com-backup-latest.zip` and adds a new timestamp/full-commit versioned release on every successful run. Versioned snapshots are never overwritten or deleted by the workflow. This policy does not itself enable provider-enforced WORM: ordinary GitHub tags/releases can be changed by authorized actors unless provider protections are separately enabled.

Create a local snapshot from a committed ref, outside the working tree:

```bash
python3 scripts/create-recovery-snapshot.py --help
mkdir -p /tmp/hanpars-recovery
python3 scripts/create-recovery-snapshot.py --ref HEAD --output-dir /tmp/hanpars-recovery
python3 -B -m unittest discover -s tests -p 'test_recovery_snapshot.py' -v
```

`HEAD` includes committed files only, not current edits. The tool uses `git archive`, records the full commit, time and toolchain, and includes a per-file SHA256/byte-length manifest plus a ZIP checksum sidecar. It rejects existing output names. Source snapshots do not contain dependency/build directories, `.git`, environment files or account secrets. They are not backups of external provider state. Full verification, isolated restore and rollback procedures are in [REBUILD-GUIDE.md](REBUILD-GUIDE.md).

## Content and integrations

Content and source data live in `src/data/`; data/news scripts and preserved inputs live in `scripts/`. Public images, fonts and logos are tracked in `public/`. Contact-form configuration is in `src/data/site.ts`; the optional build variable `PUBLIC_WEB3FORMS_KEY` is public client configuration, not a private secret. Existing news/data workflows and `tools/drive-backup.gs` have separate ownership and schedules.
