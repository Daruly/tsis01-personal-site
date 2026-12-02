# Part 6 - Testing, security and quality

## Test strategy

| Level | Tool | What it checks | Where |
|-------|------|----------------|-------|
| Unit | Node test runner | content parity (kk/ru/en keys, no empty or untranslated values), fact register, contact validation and `mailto:` building (incl. header-injection cases), generated HTML (lang, charset, titles, hreflang, switcher, navigation, no inline code, no third-party resources, internal links, size budgets), HTML validity (`html-validate`), release gate, dev-server path handling | `tests/unit/` |
| Browser | headless **Edge** and **Chrome** over the DevTools Protocol | root chooser and remembered language, language switch keeps the page, skip link, mobile menu, target sizes, no horizontal scroll at 320-1920 px, contact form errors and `mailto:`, no-JS fallback, privacy link, no cookies and no third-party requests, 404 pages, **axe-core** on every page in light and dark schemes | `tests/browser/` |
| Manual | another person, phone and laptop | the 7 tasks in `docs/user-testing.md` | Part 6, "Manual user testing" |
| Deployed | same browser suite with `BASE_URL` + manual checks | HTTPS, redirect, 404, headers, every page on the public URL | Part 8 |

Every test name carries the requirement IDs it covers, and the traceability table below is generated from the raw logs (`node tools/traceability.mjs`). The raw logs of every run are in `tests/results/`.

## Test runs

| Run | Code | Unit | Browser (Edge) | Browser (Chrome) | Notes |
|-----|------|------|----------------|------------------|-------|
| Iteration 1 | `e4095ba` | 61/61 | 39/45 | 39/45 | 6 failures: DEF-01, DEF-02 (missing contact address) |
| Iteration 1b | `728e917` | 69/69 | 46/46 | 46/46 | after debugging (E5) |
| Iteration 2 | `fc858a0` | 69/69 | 46/46 | 46/46 (1st run 45/46) | after clean-up (E6); the Chrome flake is MNT-02 |
| Final | `f79fd64` + `3721df9` | 92/92 | 46/46 | 46/46 (1st run 45/46, DEF-08) | after the review fixes (E8) |

The release gate (`npm run build:release`) still **fails on purpose** on the real content, because the student's facts are missing. That is the expected result until he supplies them (see `tests/results/final-release-gate.txt`). The executed tests number well over 12, and they cover navigation, language switching, responsive layout, links, forms, accessibility, browser compatibility (Chromium engines only), error handling and the checks that will run on the deployed site.

## Defects and corrections

| ID | Found by | Description | Correction | Evidence |
|----|----------|-------------|------------|----------|
| DEF-01 | E4 browser tests | The form opened `mailto:` without a recipient when no address was configured | `buildMailto()` requires exactly one valid recipient; the form shows a localized "address not configured" message (E5) | AC-10 tests 3/3 per browser after E5 |
| DEF-02 | E4 browser tests | The no-JS contact page showed the placeholder "C-25" in tests | Tests use a fixture profile with a reserved test address; the real draft build is checked separately (E5) | AC-11 tests 3/3 per browser after E5 |
| DEF-03 | E4 | No testable hook for the `mailto:` navigation | Cancellable `contact:mailto` event (E5) | Mutation check: breaking the hook fails 3 tests |
| DEF-04 | axe-core | Draft banner outside the landmarks (`region`, moderate) | Banner rendered as a labelled section (E5) | axe: 0 violations |
| DEF-05 | E6 (Chrome run) | Flaky "no request sent" assertion (late favicon fetch) | Count only document/XHR/fetch/ping and non-GET requests (E8, MNT-02) | `iteration2-browser-chrome-attempt1-flaky.txt` vs final logs |
| DEF-06 | Author's own check | The traceability generator counted failed tests twice | Parser stops at the reporter's repeated "failing tests" block | Counts match the runner's own totals |
| DEF-07 | Author's own check | Private repository names written into a public document | Removed, and the unpublished Git history rewritten | `git grep` over all commits: none |
| DEF-08 | Final Chrome run (author) | One contact test typed into the wrong place: the click on the name field was computed while the page was still smooth-scrolling after focus moved to the first invalid field (`scroll-behavior: smooth`); the site behaved correctly | The test helper `click()` waits until two position measurements agree before clicking | `final-browser-chrome-attempt1-flaky.txt`; then 3/3 isolated Chrome runs and the final full runs |
| REQ-01, A11Y-01, MNT-01, SEC-01..03, REQ-03 | E7 review | see Part 7 | E8 | see the review log |

## Security and dependability review

| Topic | How it is handled | Status |
|-------|-------------------|--------|
| HTTPS | InfinityFree issues the certificate for the free subdomain automatically; the root `.htaccess` redirects HTTP to HTTPS with the official snippet (forum t/49322) | to verify on the live site (AC-21) |
| Security headers | CSP `default-src 'none'` with only same-origin scripts, styles, images and fonts; `X-Content-Type-Options`, `Referrer-Policy`, `frame-ancestors 'none'`; the CSP is mirrored in a `<meta>` tag in case the host drops headers | unit-tested locally; live headers to check |
| Input validation | Name, topic and message validated in the browser (required, length in code points, allowed topics, control characters removed); `mailto:` built only from `encodeURIComponent`-encoded subject and body, with exactly one plain recipient | unit and browser tests |
| Output escaping | All content goes through one HTML-escaping function; no `innerHTML` with data | reviewed (E7) |
| Secrets | No credentials in the repository; hosting/FTP passwords only in the student's password manager; commits use the GitHub no-reply e-mail | scanned (E6, E7) |
| Personal data | Only confirmed facts reach the site (release gate); no cookies, analytics or third-party requests | tested (AC-13, NFR-04) |
| Authentication | Not used: no private content on the site (decision in `docs/brief.md`), so there is no login page to protect | n/a |
| Graceful failure | Every page readable without JavaScript; without `localStorage` the root page is a plain chooser; the address is visible if the mail program does not open; custom 404 pages per language | tested (NFR-10, AC-11, AC-14, AC-15) |
| Backup | Source of truth is the Git repository (pushed to GitHub); the hosting is only a copy of `dist/` | in place once pushed |
| Dependencies | No runtime dependencies; dev dependencies audited (`npm audit`: 0 issues) | E7 |

## Browser compatibility

The automated suite ran in Microsoft Edge 158 and Google Chrome 158 (Chromium). Firefox and Safari are not installed on the development machine, so they are covered only by the manual test on the participant's phone, if it uses another engine. This limitation is recorded in Part 8.
