Overall: the codebase is well structured and traced to the requirements. Three problems stand out: the release gate can ship a raw fact-ID marker, the form's status message may never be announced to screen readers, and no test proves that a release build can pass. All checks were read-only, and my `.tmp/review-*` folders are deleted. `tools/screenshots.mjs` appeared untracked during the review; I did not create it.

## Findings (most severe first)

**REQ-01 · medium · `src/components.mjs:58-61`, `src/gate.mjs:29-86`**
- **Claim:** a course whose fact is `confirmed` but whose `progress` is `null` renders `<span class="fact-gap">C-06</span>` as its status, and no gate rule catches it. This breaks FR-06 (status label) and FR-15 (fact ID only in draft). C-06 and C-07 have `progress: null` today, so confirming them as they are would publish the marker.
- **Verified:** in a `.tmp` copy with all facts confirmed, TODOs replaced and C-06 `progress` null, `node src/build.mjs --release` exits 0, and `dist/{kk,ru,en}/education/index.html` contain `<span class="badge"><span class="fact-gap">C-06</span></span>`.
- **Fix:** add a gate rule "no `fact-gap`/`draft-marker` in release HTML", and make profile validation require `progress` on confirmed `lists.courses` facts.

**A11Y-01 · medium · `assets/css/site.css:614-617`, `src/pages/contact.mjs:51`**
- **Claim:** `#cf-status[role=status]` is `display:none` while empty, so it is not in the accessibility tree until text is inserted. Screen readers often do not announce a live region that appears and fills in the same update. It is the only feedback after a valid submit (FR-11) and carries "fix errors" (AC-09).
- **Verified:** headless Edge, CDP `getPartialAXTree`: before submit `ignored:true, reasons:["notRendered"]`; after submit `role:status, live:polite`.
- **Fix:** keep the region rendered, using `:empty` only to drop padding and border. `tests/browser/contact.test.mjs:93` checks only the attribute; it should also assert that the node is not ignored before submit.

**MNT-01 · medium · `tests/unit/release-gate.test.mjs`, `build-options.test.mjs`**
- **Claim:** no test shows a release build passing, and the TODO, SAME, EMPTY, TITLE, SIZE and origin rules are untested. The gate tests run on content that already fails, so `status !== 0` holds whatever fault is injected. A gate that always fails would pass the suite.
- **Verified:** grep finds only the C-03, C-25 and KEY assertions. A passing gate is possible: the fully confirmed copy exits 0.
- **Fix:** add an all-confirmed fixture that must exit 0 with no marker or banner, plus one failing case per rule.

**MNT-02 · low · `contact.test.mjs:83/107, 119/140`; `contact-real-draft.test.mjs:56/76`; `privacy.test.mjs:38/48`**
- **Claim:** "no request sent" counts every request after a baseline taken at load, and the lazily fetched favicon lands inside that window. Recorded in `tests/results/iteration2-browser-chrome-attempt1-flaky.txt:91` (`actual: ['…/favicon.svg']`). The current code is unchanged.
- **Fix:** count only Document/XHR/Fetch/Ping or non-GET requests, or wait for the favicon before the baseline.

**SEC-01 · low (dev server, 127.0.0.1 only) · `src/serve.mjs:87-89`**
- **Claim:** open redirect: `Location` is built from the decoded, un-normalised path.
- **Verified:** `curl --path-as-is /%2Fevil.example%2F..%2Fen` returns `301 Location: //evil.example/../en/`.
- **Fix:** redirect to `normalised + '/'` with leading slashes collapsed.

**SEC-02 · low (dev only) · `src/serve.mjs:78`**
- **Claim:** the `.ht*` deny is case-sensitive and splits on `/` only.
- **Verified:** on Windows, `/.HTACCESS` and `/en%5c.htaccess` return 200 with the file contents.
- **Fix:** reject paths containing `\` and compare lower-cased segments.

**SEC-03 · low · `assets/js/contact.js:24, 94`**
- **Claim:** `isRecipient` allows `%`, so `me%2Cattacker%40evil.example@example.com` is accepted and decodes to two addresses. This contradicts "exactly one plain address". The address comes from the owner's `profile.json`, so this is defence-in-depth only.
- **Verified:** node returns `true`.
- **Fix:** drop `%` from the local-part class and add this case to `contact.test.mjs:181`.

**REQ-02 · low · `src/pages/contact.mjs:34,45`**
- **Claim:** `maxlength` (80 and 1000) makes the `tooLong` error unreachable from the form, so pasted text is cut silently with no message (R-04).
- **Fix:** rely on the validator's localized message, or show a live character counter.

**REQ-03 · info**
- NFR-07 names a "no Cyrillic in src/" unit test that does not exist. The traceability table says so ("NOT AUTOMATED"), and a scan finds no Cyrillic today.
- `docs/design.md:93,184` list `robots.txt` and `sitemap.xml`, which are not generated.

## Checked, no issue
- **`.htaccess`:**
  - The HTTPS block matches forum t/49322, and `www` redirects to the bare host in one hop.
  - The per-language files have no rewrite directives, so they inherit the root rules.
  - The 404 documents and root-absolute asset URLs satisfy AC-14 and AC-15. The file is 1.7 of 10 kB.
  - Leaving out HSTS is a documented decision.
- **CSP:** `default-src 'none'` with no inline code (unit-tested). The meta tag mirrors the header minus `frame-ancestors`, which is what the pages need.
- **Escaping:** `html` escapes all five characters; `raw` wraps only code constants and icons. The mailto subject and body go through `encodeURIComponent`.
- **`serve.mjs`:** requests cannot escape the site folder (`..%2f`, `..%5c` and `%2e%2e` all return 404).
- **Accessibility:** contrast recomputed for light and dark; the lowest pair is border on surface at 3.40 (light). Reduced motion, skip link, landmarks, a single `h1` and target sizes are fine.
- **Checks:** `npm test` 69/69 in 3.5 s, `npm audit` 0 issues, no personal identifiers in tracked files.
