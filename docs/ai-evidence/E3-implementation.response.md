Али, first version of the site is in place; draft build produces 23 pages and release build fails on missing facts as designed. All work is in `C:\DDisk\Programming\Codes\tsis01-personal-site`, no git commands run.

**Files created**
- Content: `content/profile.json` (C-01..C-27 with status, source and exact content-sources wording; missing facts `values: null`); `content/en.json`, `ru.json`, `kk.json` (identical keys).
- Build (`src/`): the 11 modules from design 2.3, plus `serve.mjs` and 8 page modules in `pages/`.
- Assets: `assets/css/site.css`; `assets/js/boot.js`, `root.js`, `site.js`, `contact.js`; 5 self-made SVGs in `assets/icons/`.
- `package.json`: 5 npm scripts.

**Commands and actual results**
- `npm run build`: exit 0, 23 HTML pages; `dist/` has only pages, the 6 used assets and 4 `.htaccess`; lists 18 unverified facts and 13 TODO keys; largest page 11.6 KB HTML, max 6 requests/page.
- `npm run build:release`: exit 1, "25 problems" (7 FACT lines with fact/status/key/page/languages — C-03, C-05, C-24, C-25; 13 TODO; 3 EMPTY for Activities in each language; 2 CONFIG — empty origin, no C-25 address); `dist/` removed.
- `npm run serve` + Node fetch: 200 for `/`, `/kk/`, `/ru/projects/`, `/en/contact/`; 404 with each language's own 404 page for `/en/no-such-page/`, `/kk/nope`, and the trilingual 404 for `/no-such-page`; 301 `/en`→`/en/`; 403 for `/.htaccess` and `/assets/`; security headers and CSP present. Server stopped, port 8080 free.
- Also: `html-validate` passes on all 23 pages (after switching to uppercase DOCTYPE); no Cyrillic in `src/`; no inline scripts/styles in `dist/`; `validate()` and `buildMailto()` work when imported in Node, and `&amp;cc=` stays encoded inside the body.

**Draft pages where facts are missing:** a yellow banner on every page; each block with an unconfirmed fact has a dashed outline and an "Unverified C-xx (status)" label; missing text shows the C-ID itself (e.g. "Major: C-03", school name C-05, address C-25).

**Gaps and shortcuts**
- No tests: `tests/unit` and `tests/browser` don't exist, so `npm test` / `npm run test:browser` were not run. Nothing checked in a real browser (menu, form, axe, dark mode, layout).
- Server is `src/serve.mjs` as requested; the design says `scripts/serve.mjs`.
- Left out: `favicon.png`, `robots.txt`, `sitemap.xml`, the copy button, and empty LinkedIn/Telegram/photo keys.
- PP2 and Databases have no completion status (content-sources doesn't say completed), so they show their C-ID.
- Project roles are `TODO` for C-17..C-20 (no source gives them).
- Own wording: the host privacy text (check at launch, B-23); InfinityFree privacy URL `https://www.infinityfree.com/privacy/` found by curl; added keys `common.draftBanner` and `education.courses.repo`; owner name uses `{owner}` so it can't clash with the visitor's `{name}` in the mail template.
- CSP includes `upgrade-insecure-requests`, which may break pages on `http://localhost` in Safari.
- Kazakh and Russian text is my draft and needs your review.
