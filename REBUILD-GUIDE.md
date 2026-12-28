# hanpars.com source recovery and isolated rebuild

Canonical source is [`hanparsco/hanpars`](https://github.com/hanparsco/hanpars), branch **main**. This guide includes the grouped-medicine architecture introduced in `223987eead54d56f4c171152f6608ea91f05c06a` and the English/Chinese API-page policy introduced in `3092801675f5142de0b751220df771988d406c5f`, integrated with the four P1 audit repairs. A recovery archive's own `hanpars/RECOVERY-MANIFEST.json` identifies its actual full commit and creation time. A snapshot of an earlier commit does not include later changes, even if they are present in the working directory.

Owner: Haniya Parsan Darou Co. (HANPARS), Tehran — contact@hanpars.com.

## 1. Source and runtime architecture

Astro **5.13.2** uses `output: 'static'`, `build.format: 'file'` and `trailingSlash: 'never'`. It builds multilingual pages and public assets into `dist/`. The five languages are **English `/`**, **Persian `/fa`** (RTL), **Chinese `/zh`**, **Turkish `/tr`**, and **Russian `/ru`**.

Catalogue routing is deliberately asymmetric. `src/data/medicines.ts` identifies the own/imported range, which has one page per medicine (all presentations in one table) in each language. Other reference medicines have **one English page per ingredient**, rendered by `MedicinePage.astro`, with a table of all presentations and names in Persian, Chinese, Turkish and Russian. `ProductPage.astro` remains the own-range renderer. Both consume the shared exact-identity resolver and malformed-section guard. API reverse links to grouped medicines are English-only; own-range reverse links remain localized. The Worker redirects removed old presentation URLs in all five languages to their current English medicine page, using `/data/fdf-moved.json` for exceptional slugs. Preserve this policy during restoration rather than expecting old translated reference-product HTML files to exist.

API substance detail pages are generated in **English and Chinese only**. `src/data/api-lang.ts` is the authoritative destination policy: Chinese links use `/zh/api/<slug>`; the other languages use `/api/<slug>`, with an English language hint when linking from Persian, Turkish or Russian. Their catalogue lists stay localized. Old `/fa/api/<slug>`, `/tr/api/<slug>` and `/ru/api/<slug>` addresses are Worker 301 redirects to the English page, not missing static pages. Native API reverse links to own-range products therefore use English or Chinese FDF destinations; grouped reference-medicine destinations remain English in both cases. `src/data/lang-switch.ts` preserves the corresponding header/footer language-switch policy.

Production is a **Cloudflare Worker with static assets**, not GitHub Pages or a dist-only deployment. `cf/worker.js` reads the `ASSETS` binding and applies presentation HTML/CSS/JS at response time. It also handles redirects, cache policy, security headers and the FDF photograph's no-crop correction. Serving only `dist/` omits this response-time behavior, including the approved nineteen-slide homepage.

The approved slide order is **p19, p01–p18**, with **VASOSERC first**. All **56 images** are tracked in `public/images/hero/nb3-530a2e3a/`, with public prefix `/images/hero/nb3-530a2e3a/`. `cf/presentation/approved-lock.json` records hashes and sizes for those images and **nine** presentation files: **65 locked files** in total. The lock itself is also included and hashed by the recovery manifest.

The current remediation's `build` first runs `scripts/check-catalog-resolver.mjs` and `scripts/check-label-sections.mjs` (also available as `check:catalog`). It then verifies the presentation lock, generates ignored `cf/presentation.generated.js`, runs Astro, and checks five-language homepage integration. The generated module is intentionally absent from source-only snapshots and is recreated during the build. Do not edit it by hand or silently update the approved lock to make a failed check pass.

`wrangler.jsonc` declares `ASSETS` for `dist/` and `HERO_IMAGES` for helper Worker **`hanpars-hero-assets`** in its production environment. Current versioned artwork comes directly from `ASSETS`. Older shared unversioned hero URLs try the helper and fall back to the checked source artwork. Binding declarations are source; the actual account-side services, secrets and settings are not.

## 2. What the source ZIP contains

Snapshots use **`git archive` of one explicitly resolved committed ref**, never a recursive ZIP of the working directory. The ZIP has one top-level `hanpars/` directory containing every regular tracked source file, plus generated `HISTORY.txt` and `RECOVERY-MANIFEST.json`. The tool refuses unsafe paths, links, submodules, disallowed tracked environment/build directories, or omitted tracked files. It verifies all 65 locked files before writing a ZIP.

The manifest records the full commit and tree IDs, commit time, UTC snapshot time, source toolchain requirements, observed snapshot tooling, and every included file's SHA256 and byte length. It excludes itself from the per-file table to avoid self-reference. The adjacent `<archive>.zip.sha256` covers the entire ZIP, including the manifest. These checks detect corruption; an unsigned checksum supplied alongside a ZIP is not independent proof of publisher identity.

Not included: uncommitted/untracked edits, `.git` objects/history, `node_modules/`, `dist/`, `.astro/`, `.wrangler/`, environment files, and raw untracked photo banks. `HISTORY.txt` is a readable commit log, not a Git repository. The generated presentation module is not tracked and is rebuilt. Do not commit credentials: tracked-source packaging is not a secret scanner.

The baseline also tracks legacy `scripts/__pycache__/` files and a **Git LFS pointer** at `product-photo-bank/product_photo_bank_full_album.zip`. Those tracked bytes are preserved; the pointer is not the original photo ZIP. Raw original photographs need a separate authorized LFS/raw-file backup. All 56 approved processed presentation images are ordinary committed files and are checked against the approved lock.

The archive cannot restore Cloudflare account access, tokens, deployed helper code/state, service bindings, routes, DNS/TLS settings, Workers Builds connection/settings or secrets. It also cannot restore GitHub settings/secrets, external form-provider configuration, Google Apps Script authorization, Drive permissions or external data-service state. Keep authorized account-side recovery records separately. A source-only local drill needs none of the production credentials or DNS changes.

## 3. Create a committed-source snapshot

Use Git and Python **3.9+**. Node is optional for packaging; its installed version is recorded if available. Snapshot creation does not run package installation, fetch content, build, publish a release or deploy.

```bash
cd /path/to/hanpars
python3 scripts/create-recovery-snapshot.py --help
mkdir -p /tmp/hanpars-recovery
COMMIT=$(git rev-parse --verify HEAD)
python3 scripts/create-recovery-snapshot.py --ref "$COMMIT" --output-dir /tmp/hanpars-recovery
# Or choose an explicit, NEW external output name:
python3 scripts/create-recovery-snapshot.py --ref "$COMMIT" --output /tmp/hanpars-recovery/manual-recovery.zip
```

The CLI prints JSON with the ZIP path, sidecar path, full commit and checksum. Generated filenames contain a UTC timestamp and full commit. Both the ZIP and sidecar names must be unused; any existing name is an error. Outputs must be outside the working tree. A dirty worktree is allowed, but **none of its edits are included**. Commit authorized changes through the normal review process before taking the final source snapshot that must contain them.

## 4. Verify before extraction

Choose a versioned release and record its full commit from a trusted source. Download its ZIP and matching `.zip.sha256` into the same directory. Do not rely on the mutable `backup-latest` tag for commit identity; use the embedded manifest. If comparing a versioned release to Git, its tag must resolve to the manifest's exact full commit.

In a shell, set `ZIP` to the absolute downloaded ZIP path and `EXPECTED_COMMIT` to that independently recorded full commit:

```bash
ZIP=/absolute/path/to/hanpars-com-recovery-TIMESTAMP-FULLCOMMIT.zip
EXPECTED_COMMIT=REPLACE_WITH_FULL_COMMIT
(cd "$(dirname "$ZIP")" && sha256sum -c "$(basename "$ZIP").sha256")
RESTORE=$(mktemp -d /tmp/hanpars-restore.XXXXXX)
python3 - "$ZIP" "$RESTORE" "$EXPECTED_COMMIT" <<'PY'
import hashlib, json, pathlib, stat, sys, zipfile
archive, destination, expected_commit = sys.argv[1:]
root = pathlib.Path(destination).resolve()
with zipfile.ZipFile(archive) as z:
    names = z.namelist()
    assert len(names) == len(set(names)), 'Duplicate ZIP names'
    for info in z.infolist():
        parts = info.filename.split('/')
        assert parts[0] == 'hanpars' and len(parts) > 1
        assert all(p not in ('', '.', '..') for p in parts)
        assert '\\' not in info.filename and ':' not in info.filename
        assert not any(ord(c) < 32 or ord(c) == 127 for c in info.filename)
        assert stat.S_ISREG(info.external_attr >> 16), 'Non-regular ZIP entry'
        assert not set(parts) & {'.git', 'node_modules', 'dist', '.astro', '.wrangler'}
        assert not any(p.startswith('.env') and p != '.env.example' for p in parts)
    m = json.loads(z.read('hanpars/RECOVERY-MANIFEST.json'))
    assert m['schema'] == 1 and m['source']['commit'] == expected_commit
    rows = m['files']
    assert len(rows) == m['file_count'] == len({r['path'] for r in rows})
    assert set(names) == {'hanpars/' + r['path'] for r in rows} | {'hanpars/RECOVERY-MANIFEST.json'}
    for row in rows:
        data = z.read('hanpars/' + row['path'])
        assert len(data) == row['size']
        assert hashlib.sha256(data).hexdigest() == row['sha256'], row['path']
    lock = json.loads(z.read('hanpars/cf/presentation/approved-lock.json'))
    assert lock['mediaPrefix'] == '/images/hero/nb3-530a2e3a/'
    assert lock['slideCount'] == 19 and lock['firstProduct'] == 'vasoserc'
    assert len(lock['assets']) == 56 and len(lock['presentation']) == 9
    for section, prefix in [('assets', 'public' + lock['mediaPrefix']), ('presentation', 'cf/presentation/')]:
        for name, wanted in lock[section].items():
            data = z.read('hanpars/' + prefix + name)
            assert len(data) == wanted['size'] and hashlib.sha256(data).hexdigest() == wanted['sha256']
    assert not (root / 'hanpars').exists(), 'Use a fresh extraction directory'
    z.extractall(root)
    # zipfile does not restore Unix executable bits by default.
    for info in z.infolist():
        (root / info.filename).chmod((info.external_attr >> 16) & 0o777)
print('Verified and extracted commit', m['source']['commit'])
PY
cd "$RESTORE/hanpars"
```

Stop on a checksum, path, manifest or approved-lock failure. Use a fresh extraction directory rather than merging an archive over an existing checkout. The snapshot script and tests are present only in snapshots of commits that contain them.

## 5. Install and run all build gates

Use **Node 22** and **pnpm 11.25.0**, as pinned in `package.json`. The recovery environment observed **v22.23.4**; Node 22 is the requirement, not an asserted production patch-version pin. Keep the source lockfile intact. Do not substitute npm install or regenerate the lockfile.

```bash
node --version
npx -y pnpm@11.25.0 --version
npx -y pnpm@11.25.0 install --frozen-lockfile
npx -y pnpm@11.25.0 check
npx -y pnpm@11.25.0 check:catalog
NODE_OPTIONS=--max-old-space-size=6144 npx -y pnpm@11.25.0 build
npx -y pnpm@11.25.0 check:presentation
NODE_OPTIONS=--max-old-space-size=8192 node scripts/seo-audit.mjs dist --strict
```

All commands must pass. The catalog and presentation commands make those gates explicit even though `build` already runs them. The build also checks all 81 audited exact API associations after SEO relinking, on their current canonical routes: English grouped-medicine pages or five-language own-range pages as applicable. Removed multilingual reference-product addresses must be checked as **Worker redirects**, not expected as static content pages. The final-output gate must pass. Older baseline commits predate `check:catalog`; the final remediation snapshot must include the reviewed package scripts and catalogue guards. The SEO gate checks canonical URLs, hreflang, JSON-LD, sitemap/noindex policy and compatibility stubs. Its explicit heap limit avoids the default-heap failure observed on this full catalogue. Existing language audits can also be run as reports: `for l in zh tr fa ru; do node scripts/lang-audit.mjs dist "$l"; done`. Do not run news/data refreshers as part of restoring a fixed commit.

The optional `PUBLIC_WEB3FORMS_KEY` is public client-side form configuration. Do not put production secrets into a restore directory. Avoid submitting contact forms during a drill because they use external services.

## 6. Run the Worker locally, without production bindings or DNS

An Astro preview alone is not the production-shaped test. Create a **separate local Wrangler config outside the restored source**, with no routes, no account ID, no remote services and no secrets. This intentionally omits `HERO_IMAGES`: the Worker serves approved versioned artwork from local `ASSETS`, and its unversioned-image fallback can be tested without the production helper. This drill does not validate the deployed helper's account-side state.

From the restored `hanpars/` directory, in the same shell that defined `RESTORE`:

```bash
python3 - "$PWD" "$RESTORE/wrangler.local.json" <<'PY'
import json, pathlib, sys
source = pathlib.Path(sys.argv[1]).resolve()
config = {
    'name': 'hanpars-recovery-local',
    'main': str(source / 'cf/worker.js'),
    'compatibility_date': '2026-11-01',
    'workers_dev': False,
    'preview_urls': False,
    'assets': {
        'directory': str(source / 'dist'), 'binding': 'ASSETS',
        'html_handling': 'drop-trailing-slash', 'not_found_handling': '404-page',
        'run_worker_first': True
    }
}
pathlib.Path(sys.argv[2]).write_text(json.dumps(config, indent=2) + '\n')
# A source ZIP has no .git; obtain local build identity from its manifest.
manifest = json.loads((source / 'RECOVERY-MANIFEST.json').read_text())
(source / 'dist/build-id.txt').write_text(manifest['source']['commit'] + '\n')
PY
npx -y wrangler --version
# Foreground local emulator; stop with Ctrl-C after the drill.
env -u CLOUDFLARE_API_TOKEN -u CLOUDFLARE_API_KEY -u CLOUDFLARE_EMAIL \
  npx -y wrangler dev --local --config "$RESTORE/wrangler.local.json" \
  --ip 127.0.0.1 --port 8787 --persist-to "$RESTORE/.wrangler-local"
```

Wrangler is obtained separately from the pinned application dependencies; record its displayed version with the drill evidence. Use `dev --local`, **never** `deploy` or `--remote`. No Cloudflare login is required for this stripped local config. Do not reuse production `wrangler.jsonc` for the isolated drill or alter production DNS/routes.

In a second shell, change into the restored source and run:

```bash
HANPARS_TEST_ORIGIN=http://127.0.0.1:8787 node scripts/check-presentation.mjs --live
curl --fail http://127.0.0.1:8787/build-id.txt
curl --fail -I http://127.0.0.1:8787/images/hero/nb3-530a2e3a/p19-1600.webp
curl --fail -I http://127.0.0.1:8787/images/hero/p19-1600.webp
```

The live-mode checker uses the explicit **local** origin, checks all five homepages and FDF landing pages, and hashes all 56 approved images. It expects nineteen slides and VASOSERC first. Check `/`, `/fa`, `/zh`, `/tr` and `/ru` in a browser too: desktop/mobile layout, RTL, slide order, image loading, menu containment and all three faded service backgrounds. Do not run the live checker without `HANPARS_TEST_ORIGIN` during this drill; its default is production.

Also check representative canonical English medicine pages, all five localized own-range pages, their exact API/CAS links and the corrected label sections. Fetch old coded reference-product URLs with redirects **disabled** in each language: require a 301 to the expected unprefixed English medicine page, then require that target to return 200. Do not accept a generic 200, an unrelated redirect, or a language-prefixed grouped-medicine page as equivalent. Corrected passages without a reviewed translation intentionally retain the existing explicitly marked English fallback on localized own-range pages; no translation is manufactured during recovery.

For API details, require native English and Chinese pages to return 200. Fetch the corresponding old Persian, Turkish and Russian URLs with redirects disabled; require a 301 to the correct English API page. Check exact links on all five own-range FDF language pages against `apiPath`, including their English link-language hint where required. Check reverse product lists on the two native API languages rather than expecting three deleted language-specific API HTML files to exist.

## 7. Production publisher and acceptance

Cloudflare **Workers Builds**, connected to `hanparsco/hanpars` **main**, is the actual publisher. Its established build command is:

```bash
npx -y pnpm@11.25.0 install --frozen-lockfile && NODE_OPTIONS=--max-old-space-size=6144 npx -y pnpm@11.25.0 build
```

Its established production deploy command is:

```bash
git rev-parse HEAD > dist/build-id.txt && npx wrangler deploy
```

These document the production setup; **do not execute the deploy command during an isolated restore**. The GitHub workflow runs check/build/SEO gates, then waits for production `/build-id.txt` to match its commit. That waiting job does not publish the Worker. Cloudflare's shorter build command does not replace the full recovery gates. News-bot commits use the same source-based publisher, so a manual-only production Worker patch will be overwritten by a later build.

An authorized production recovery must separately verify the connected repository/branch, account-side binding resources and secrets, exact source commit, full local gates, Cloudflare build success and live presentation. Preserve existing production DNS; this guide does not prescribe a DNS migration or a GitHub Pages setup.

## 8. Automatic backups and retention

`.github/workflows/backup.yml` retains its existing **18:30 UTC / 22:00 Tehran** daily schedule, `contents: write` permission and `daily-backup` concurrency with no cancellation. GitHub schedules can start late. The workflow checks out main, resolves its exact full commit once, and packages that committed tree without modifying source files.

Each successful run creates a new UTC timestamp/full-commit **versioned Git tag and release**. It first creates the tag at the exact manifest commit and fails if that tag already exists. The release includes the uniquely named ZIP and adjacent checksum. Versioned uploads use **no `--clobber`**, and the workflow never deletes past snapshots or moves versioned tags. A partial failure leaves existing recovery history intact and requires investigation rather than deletion/reuse.

This is a **no-overwrite workflow policy**, not a claim that GitHub's ordinary tags/releases are immutable. Authorized actors can normally edit/delete them. Provider-enforced immutable releases, WORM/object-lock retention or independent offline copies require separate verification and configuration; this source change does not enable those protections.

After versioned publication, the workflow refreshes the legacy **`backup-latest`** release assets **`hanpars-com-backup-latest.zip`** and **`hanpars-com-backup-latest.zip.sha256`**. Only these mutable aliases use `--clobber`. The latest ZIP is byte-for-byte the versioned ZIP, but its checksum sidecar names the latest alias. The longstanding `backup-latest` tag can point to an older commit: the asset manifest, not that tag, identifies the latest archive.

`tools/drive-backup.gs` continues to fetch the same latest ZIP URL into Drive folder **Hanparscom**, using its existing morning Tehran trigger and **seven-day** retention. Its code, schedule, authorization and deletion behavior are unchanged. The new GitHub versioned snapshot history has no deletion/retention pruning in this workflow. A source edit alone does not prove a scheduled GitHub run or Drive copy has executed.

## 9. Rollback and source ownership

For a normal rollback, start from **fresh canonical main**, identify the bad source commit(s), and use ordinary **`git revert`** changes through the normal review/push process. Run the full gates and let Cloudflare publish that new source commit. Never reset/force-push main, move old recovery tags or replace versioned snapshot assets.

A Cloudflare dashboard deployment rollback is an **emergency-only** way to restore service. Record the chosen deployment and its source identity, then promptly backport an equivalent source revert/fix onto fresh main. Otherwise the next automatic build, including a news update, can republish the bad source. Restoring a source ZIP is a drill or source-recovery input, not authorization to overwrite current main or bypass review.

## 10. Source map and preservation rules

| Path | Recovery role |
|---|---|
| `package.json`, `pnpm-lock.yaml`, `astro.config.mjs` | Pinned dependencies and static Astro build configuration. |
| `src/pages/`, `src/components/`, `src/layouts/`, `src/styles/`, `src/scripts/` | Five-language pages, catalogue, UI and client behavior. |
| `src/data/`, `src/i18n/`, `scripts/source/` | Business/clinical/catalogue content, translations and preserved source inputs. |
| `public/` | Tracked images, fonts, brand files and static assets. `public/CNAME` is not the active production hosting configuration. |
| `cf/worker.js`, `wrangler.jsonc` | Response-time behavior and binding declarations. |
| `cf/presentation/`, `scripts/build-presentation.mjs`, `scripts/check-presentation.mjs` | Approved source, lock, generator and build/live presentation gates. |
| `scripts/create-recovery-snapshot.py`, `tests/test_recovery_snapshot.py` | Committed-source packaging and backup-specific checks. |
| `.github/workflows/backup.yml` | Versioned source snapshots plus mutable Drive-compatible latest ZIP. |
| `.github/workflows/deploy.yml` | Build/check gates and wait-for-Cloudflare production verification. |
| `tools/drive-backup.gs` | Separately authorized Apps Script copy into Google Drive. |

Recovery does not authorize changes to medical/catalogue data, commercial terms, the original FDF photograph, form business rules or translations. Restore the selected commit, validate it, and review any intended content change separately.
