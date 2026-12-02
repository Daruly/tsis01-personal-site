Али, both suites are written and all three runs are complete.

| Run | Tests | Pass | Fail |
|---|---|---|---|
| `npm test` (unit) | 61 | 61 | 0 |
| `npm run test:browser`, BROWSER=edge (Edge 158.0.4370.45) | 45 | 39 | 6 |
| `npm run test:browser`, BROWSER=chrome (Chrome 158.0.8127.37) | 45 | 39 | 6 |

Edge and Chrome fail the same 6 tests. All six come from one content gap: fact C-25 (public contact e-mail) is `missing`.

**Defects**
- DEF-01 | AC-10 NFR-05 - valid input on /kk/, /ru/, /en/ contact (3 tests) | observed `mailto:?subject=…` (no recipient) vs expected exactly the C-25 address as only recipient; the subject/body encoding, "no extra header fields" and "no request to the server" parts pass | C-25 `missing` in `content/profile.json` → `src/pages/contact.mjs` renders `data-to=""`; `assets/js/contact.js` `buildMailto()` also accepts an empty recipient (keeps the draft form usable).
- DEF-02 | AC-11 FR-11 - no-JS contact page shows address as text + `mailto:` link next to GitHub (3 tests) | observed placeholder "C-25" and no `mailto:` link vs expected visible address and link | same cause (`content/profile.json` C-25 → `src/pages/contact.mjs`).
- DEF-03 | testability (no failing test) | `contact.js` opens the mail program by setting `window.location.href` directly and offers no hook to read the URL; the tests capture and cancel it through the Navigation API `navigate` event, which works in Edge and Chrome but was not checked elsewhere | `assets/js/contact.js`.

**Other observations (not failures)**
- axe-core: only one moderate violation, `region` (the draft banner is outside the page landmarks), on all 23 pages; draft builds only.
- html-validate (recommended preset): 0 errors on all 23 pages.
- No cookies, no requests to other origins; `localStorage` holds only `preferredLang`.

**Notes**
- `package.json`: only `scripts` changed (explicit test file patterns, spec reporter, browser suite one file at a time with a per-test timeout). `npm run test:browser` rebuilds `dist/` as a draft first; `SKIP_BUILD=1` tests the existing `dist/`, `BASE_URL` tests the deployed site.
- Unit tests build and break content only in temporary copies under `.tmp/` (deleted afterwards); the real `content/` and `dist/` are not touched. Browser profiles live in `.tmp/` and are deleted after each run. `.tmp/shots` already existed and was left alone.

Files (`C:\DDisk\Programming\Codes\tsis01-personal-site\tests\`):
- unit: `unit\content.test.mjs`, `unit\contact.test.mjs`, `unit\build-output.test.mjs`, `unit\html-validate.test.mjs`, `unit\release-gate.test.mjs`
- browser: `browser\language.test.mjs`, `browser\keyboard-mobile.test.mjs`, `browser\layout.test.mjs`, `browser\contact.test.mjs`, `browser\privacy.test.mjs`, `browser\axe.test.mjs`
- helpers: `helpers\`
- raw results: `results\iteration1-unit.txt`, `results\iteration1-browser-edge.txt`, `results\iteration1-browser-chrome.txt`
