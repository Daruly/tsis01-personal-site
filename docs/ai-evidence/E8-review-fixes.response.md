All seven accepted or corrected review decisions are implemented and every run passes. One gap is left open: on this machine the dev server still serves `.htaccess` at `/HTACCE~1` (see the last section).

| Run | Result |
|---|---|
| `npm test` | 91/91 (69 old + 22 new), 3.6 s |
| `npm run test:browser`, Edge | 46/46 |
| `npm run test:browser`, Chrome | 46/46 |
| `npm run build:release` | exit 1, as required |

**Release gate, first lines:**
```
Release gate: 30 problems. Nothing written to dist/.
  FACT   C-03  missing  education.university.major  page: education  langs: kk, ru, en
  FACT   C-03  missing  home.intro  page: home  langs: kk, ru, en
```
That is the 25 old problems plus 5 new `DRAFT` lines, for example `DRAFT  page: contact  langs: kk, ru, en  fact-gap C-25`. `dist/` is a fresh draft build. `content/` was not changed.

**Per finding (each new test was also run against the old code and fails there):**
- **REQ-01:** gate rule 9 in `src/gate.mjs`, and `src/content.mjs` now requires `progress` on confirmed courses. Proof: `tests/unit/release-gate-rules.test.mjs`; with rule 9 switched off, 3 of its cases fail.
- **A11Y-01:** `assets/css/site.css`, plus `Page.axNode()` in `tests/helpers/cdp.mjs`. The contact test asserts that `#cf-status` is not ignored before submit. With the old CSS it fails with `notRendered` in all three languages.
- **MNT-01:** fixture `tests/fixtures/release-all-confirmed.json`, applied only to `.tmp/` copies. The all-confirmed copy passes `npm run build:release`. There are 10 failing cases, one per gate rule, plus the course-progress case; each checks the exact set of problem types.
- **MNT-02:** `formRequests()` in `tests/helpers/browser-suite.mjs`, used in the contact, contact-real-draft and privacy tests.
- **SEC-03:** `assets/js/contact.js` no longer accepts `%`; the new case is in `tests/unit/contact.test.mjs`.
- **SEC-01 + SEC-02:** `normaliseRequest()` in `src/serve.mjs`, tested by `tests/unit/serve.test.mjs`. The old handler fails all 4 security tests there. Encoded slashes and backslashes get 404, like Apache's default.
- **REQ-03:** `tests/unit/src-text.test.mjs`; the heuristic is described in the file header, and injected violations were caught. `docs/design.md` now marks robots/sitemap optional and not implemented, and lists gate rule 9.

**Decision needed:** 8.3 short file names are on for this drive, so `/HTACCE~1` returns `.htaccess` with status 200. Fixing it means checking the real file path in the deny rule, which goes beyond the corrected decision. It affects only the local dev server.

**Other notes:**
- A confirmed course without `progress` now fails the draft build too, because validation runs in both modes.
- `docs/traceability.md` still says NFR-07 is not automated.
- The `{{REVIEW_FIX_EVIDENCE}}` placeholder in `docs/ai-review-log.md` is still empty.
