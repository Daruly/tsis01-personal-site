# Cleanup inventory (iteration 2)

Inventory of unused, duplicated and leftover code, written before any change. Actions are
applied only where the generated pages and the test assertions stay the same.

How the evidence was collected:

- **Exports:** every `export` in `src/` and `assets/js/` was matched against the `import` lines of `src/`, `assets/js/`, `tests/` and `tools/`.
- **Content keys:** all 23 pages were rendered through the real templates (draft and release mode, real profile and the contact fixture). A `Proxy` over the three language files recorded every key the templates read. Result: 132 of 134 keys are read.
- **CSS:** every page of the draft build and of the fixture build was loaded in headless Edge. Each of the 141 selectors in `site.css` was run with `querySelectorAll`, with hover, focus and pseudo-element parts removed. The pages were checked twice: on load, and after the scripts' states (menu opened, contact form submitted empty). Result: 139 of 141 selectors match at least one element.
- **Comments and text:** `TODO`, `FIXME`, `XXX` and `HACK` were searched in `src/`, `assets/`, `tests/` and `tools/`. Cyrillic letters and literal text between tags were searched in `src/` and `assets/`.

## Code, content and CSS

| # | Item | Location | Evidence | Action |
|---|------|----------|----------|--------|
| 1 | `join()` | `src/html.mjs` | Not imported by any module or test. | **remove** |
| 2 | `export` of `SafeHtml` | `src/html.mjs` | Used only inside `html.mjs` (`instanceof`, constructor). | **remove export** |
| 3 | `STORAGE_KEY` | `src/config.mjs` | Never imported. The scripts define their own key: `site.js` as `STORAGE_KEY`, `root.js` as `KEY`. The comment mentions "request paths" that do not exist. | **remove** |
| 4 | `CONTENT_PAGES` and its check in gate rule 5 | `src/config.mjs`, `src/gate.mjs` | Built from all six `PAGES`. Every route of kind `page` is one of `PAGES`, so `CONTENT_PAGES.has(page)` is always true (dead branch). | **remove**, rule 5 unchanged in effect |
| 5 | `export` of `languageSwitcher` | `src/components.mjs` | Called only by `siteHeader` in the same file. | **remove export** |
| 6 | `export` of `isHttpsUrl`, `validateProfile`, `applyProfileOverride`, `flatten` | `src/content.mjs` | Used only inside `content.mjs`. The tests use their own `flatten` in `tests/helpers/content.mjs`. | **remove export** |
| 7 | `export` of `CSP_HEADER`, `rootHtaccess`, `languageHtaccess` | `src/server-files.mjs` | Used only inside `server-files.mjs`. | **remove export** |
| 8 | `export` of `STORAGE_KEY`, `LANGUAGES`, `languageOf` | `assets/js/site.js` | The comment says "Pure, for tests", but no test imports `site.js`. | **remove export**, fix comment |
| 9 | `export` of `length`, `normaliseName`, `normaliseMessage` | `assets/js/contact.js` | Imported nowhere. They are used only by `validate()` in the same file. | **remove export** |
| 10 | `fill()` duplicates `fillTemplate()` | `src/content.mjs`, `assets/js/contact.js` | Both functions replace `{name}` placeholders in one pass with the same regular expression and the same `hasOwnProperty` check. | **merge**: `src/facts.mjs` imports `fillTemplate` from `contact.js`; `fill` is removed |
| 11 | `isEmail()` and `EMAIL_RE` duplicate `isRecipient()` | `src/content.mjs`, `assets/js/contact.js` | Same regular expression and the same `typeof` check. | **merge**: `content.mjs` and `gate.mjs` use `isRecipient`, so the release gate accepts exactly the addresses the form accepts |
| 12 | `TOPICS` defined twice | `src/pages/contact.mjs`, `assets/js/contact.js` | The same list `['study', 'project', 'other']` in both files. | **merge**: the page imports `TOPICS` from `contact.js` |
| 13 | `maxlength="80"` and `maxlength="1000"` literals | `src/pages/contact.mjs` | Repeat `LIMITS.name.max` and `LIMITS.message.max` from `contact.js`. | **merge**: rendered from `LIMITS`, same output |
| 14 | Language page URL built twice | `src/config.mjs` `routes()`, `src/html.mjs` `pageUrl()` | The same `slug ? /lang/slug/ : /lang/` expression. | **merge**: `routes()` uses `pageUrl()` |
| 15 | Cache-Control rules written twice | `src/server-files.mjs` | Regular expressions in `cacheControlFor()` and literal `FilesMatch` lines in `rootHtaccess()` describe the same three rules. | **merge** into one rule table; the `.htaccess` bytes stay the same |
| 16 | Path display expression repeated | `src/build.mjs` | `path.relative(ROOT_DIR, x).split(path.sep).join('/')` appears twice. | **merge** into one helper |
| 17 | `escapeHtml` in the PDF tool | `tools/build-pdfs.mjs` | A copy of `src/html.mjs` `escapeHtml` that does not escape `'`. | **keep**: dev-only tool, not part of the site. It cannot be run end-to-end here because `docs/report/values.json` and `docs/ai-evidence/evaluation.md` do not exist yet, so a change could not be verified. |
| 18 | Browser executable paths written three times | `tests/helpers/cdp.mjs`, `tools/build-pdfs.mjs`, `tools/render-diagrams.mjs` | The same two paths for Edge and Chrome. | **keep**: dev-only. Sharing them would make `tools/` import from `tests/`. |
| 19 | Test copies of `fill`, `pageUrl`, `LANGS`, `MAIN_PAGES`, `flatten`, `BUDGET`, `MAILTO_EVENT` | `tests/helpers/*.mjs`, `tests/unit/build-output.test.mjs` | Duplicates of `src/` and `assets/js/` values. | **keep**: deliberately independent test oracles (see the comments in `tests/helpers/site.mjs` and `content.mjs`). A bug in `src/` cannot hide itself. |
| 20 | Language list and storage key in `root.js` and `site.js` | `assets/js/root.js`, `assets/js/site.js` | They repeat `LANGS` and the key `preferredLang`. | **keep**: `root.js` is a classic blocking script (D-07) and cannot import. A shared module would add a request to every page. |
| 21 | Content key `common.status.completed` | `content/{kk,ru,en}.json` | Not read in the current build. It is read through the dynamic key `common.status.${progress}` in `statusBadge()`. `completed` is a valid `progress` value checked by `validateProfile()`. | **keep**: needed as soon as a course is marked completed |
| 22 | Content key `projects.labels.demo` | `content/{kk,ru,en}.json` | Read only when a project fact has a `demo` URL (`src/pages/projects.mjs`). All `demo` values are `null` now. | **keep**: data-dependent |
| 23 | Selector `[hidden]` | `assets/css/site.css` | Matches nothing after the scripts have run. | **keep**: without JavaScript, or before `boot.js`/`contact.js` run, it hides the menu button and the form. It overrides their `display` values. |
| 24 | Selector `.unverified-inline` | `assets/css/site.css` | Matches nothing in the current build. | **keep**: `inline()` in `src/facts.mjs` emits it when a fact used outside a block is not confirmed. Check: a copy with C-01 set to `draft` produced 45 such spans. |
| 25 | Custom property `--space-7` | `assets/css/site.css` | Defined, never used. | **keep**: part of the documented spacing scale (design 8.4). It is not a selector. |
| 26 | `TODO`/`FIXME` comments | `src/`, `assets/`, `tests/`, `tools/` | None found. | nothing to do |
| 27 | `TODO C-xx` values (13 keys x 3 languages) | `content/{kk,ru,en}.json` | Fact gaps C-03, C-04, C-05, C-17 to C-24. Gate rule 2 rejects them in a release build. | **keep**: the student must supply these facts |
| 28 | `matches.length === 0` branch in `isRequired()` | `src/facts.mjs` | Unreachable from current callers: `block()` calls it only when the key has facts. | **keep**: a guard. Without it, a future call for a key without a block would throw a `TypeError` instead of treating the key as required. |
| 29 | English status in draft markers ("C-03 (missing)") | `src/facts.mjs` `marker()` | The status value from `profile.json` appears in English on kk and ru draft pages. | **keep**: draft builds only (the release gate blocks it). It is a status code, not a sentence. Removing it would change the draft pages. |
| 30 | English CLI, server and error messages | `src/build.mjs`, `src/gate.mjs`, `src/report.mjs`, `src/serve.mjs`, `assets/js/contact.js` (`throw`) | Text in console output, in plain-text responses of the dev server, and in a programmer error. | **keep**: developer-facing. None of it is rendered into a page. No Cyrillic and no literal text between tags were found in `src/` or `assets/`. |
| 31 | MIME entries `.mjs`, `.json`, `.png`, `.ico`, `.txt`, `.xml` | `src/serve.mjs` | The build emits none of these types today. | **keep**: a generic dev-server table, and harmless. `.txt` and `.xml` would serve a future `robots.txt` or `sitemap.xml` correctly. |

## Secrets and personal data (whole repository except `node_modules/`, `.git/`, `.tmp/`, `dist/`)

Search terms: e-mail addresses, phone numbers, student-ID patterns, API keys and tokens (`ghp_`, `github_pat_`, `sk-`, `AKIA`, private keys), credential assignments, `.env`/`.pem`/`.key` files, the private repositories from the "never published" list, home address, grades.

| Finding | Location | Assessment |
|---------|----------|------------|
| No keys, tokens, passwords, FTP data or `.env` files | - | clean |
| Only reserved test addresses (`example.com`, `contact@example.test`) | tests, docs, `contact.js` comment | clean |
| Course submission address | `docs/brief.md:84` | The course's address from the assignment text, not the student's. Keep. |
| Names of four private repositories | `docs/content-sources.md:41` ("Never published" list) | The list names the repositories themselves, not only a category. In a public repository this reveals that they exist. Student decision: replace the names with "private repositories". Not changed. |
| Employer and organisations from the 2022 profile (C-13, C-14, C-15) | `content/profile.json`, `docs/*.md`, `docs/ai-evidence/E1-planning.response.md` | Draft facts, never rendered (no block or list uses them). Classified "omitted" in `docs/privacy-ethics.md`. Not on the site. The repository still names them. Student decision. |
| Commit e-mail | `.git/config` | GitHub `noreply` address. Clean. |
| Student ID, phone number, home address, grades | - | Not found. "Student ID" appears only as a category name in the docs. |
| Git-ignored local folders | `submission/content-questionnaire.md`, `.tmp/shots/*.png` | Not committed (`.gitignore`). The questionnaire names only categories and the C-13 to C-15 organisations. |

## Packages (`package.json` devDependencies)

| Package | Used by | Assessment |
|---------|---------|------------|
| `axe-core` | `tests/browser/axe.test.mjs` | used |
| `html-validate` | `tests/unit/html-validate.test.mjs` | used |
| `marked` | `tools/build-pdfs.mjs` | Used by a tool, not by an npm script. **Missing from the README dev-dependency table** (AGENTS.md requires a justification there). |
| `mermaid` | `tools/render-diagrams.mjs` | used |

`npm ls --depth=0` lists exactly these four packages, with nothing extraneous. No runtime dependencies. Not changed.

## Result after the changes

**Applied:** rows 1-16. Files changed: `src/html.mjs`, `src/config.mjs`, `src/gate.mjs`, `src/content.mjs`, `src/facts.mjs`, `src/components.mjs`, `src/server-files.mjs`, `src/build.mjs`, `src/pages/contact.mjs`, `assets/js/site.js`, `assets/js/contact.js`. No content key and no CSS rule was removed: every key and selector found unused is reachable from data or needed without JavaScript (rows 21-25).

**Before/after comparison.** The "before" copy is `.tmp/cleanup-before/` (the `npm run build` output before any change); `.tmp/cleanup-before-fixture/` holds the build with the contact fixture.

- **Files:** 33 output files before and 33 after, the same paths.
- **Byte-identical:** `site.css`, `boot.js`, `root.js`, `favicon.svg` and all four `.htaccess` files. So the cache-rule merge (row 15) reproduces the `.htaccess` exactly.
- **All 23 HTML pages** differ in one way only: the `?v=` cache-busting fingerprint of the changed scripts. `site.js` changed from `43f1c590` to `69d65523` on all 23 pages; `contact.js` changed from `21c16f20` to `c4a40e5c` on the 3 Contact pages. With `?v=` masked, every page is byte-identical. The fixture build gives the same result.
- **The two scripts** differ only in removed `export` keywords and comments. Visitors see the same pages, and the scripts behave the same.

**Tests** (raw logs in `tests/results/`):

| Run | Result | Log |
|-----|--------|-----|
| `npm test` | 69/69 pass | `iteration2-unit.txt` |
| `npm run test:browser`, Edge | 46/46 pass | `iteration2-browser-edge.txt` |
| `npm run test:browser`, Chrome, first run | 45/46: the kk case of AC-09 counted a late `favicon.svg` request as "a request was sent" | `iteration2-browser-chrome-attempt1-flaky.txt` |
| `npm run test:browser`, Chrome, re-run | 46/46 pass | `iteration2-browser-chrome.txt` |

The Chrome failure is an intermittent timing race in `tests/browser/contact.test.mjs`. It predates this change: the same test run against the unchanged "before" build (served locally, `BASE_URL`) also failed now and then. It failed once with the same "no request was sent" assertion and once with a lost first keystroke ("required" instead of "too short"). Chrome loads the favicon after the page's `load` event, sometimes after the test has noted its request count. Suggested follow-up, not done here because it changes a test: wait until the favicon request has been recorded before taking `requestsBefore`, or count only requests made after the submit click. Neither weakens the assertion.

## Documentation drift noticed (not changed)

- `docs/design.md` 2.3 and 2.4 name `scripts/serve.mjs`; the file is `src/serve.mjs`.
- `docs/design.md` 2.3 says `server-files.mjs` writes `robots.txt` and `sitemap.xml`; it writes only the `.htaccess` files.
- `docs/design.md` 2.1 lists `test` as `node --test tests/unit/`; the real script uses the spec reporter and a glob.
- The NFR-07 verification "unit test: no Cyrillic letters in `src/`" has no automated test yet (the manual search above found none).
