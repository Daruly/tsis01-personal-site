# Agentic code review log (Task #07)

## Setup

| | |
|---|---|
| Reviewer | Claude Code sub-agent, model Claude Opus 5.5 (`claude-opus-5-5`), exchange **E7** |
| Mode | read-only: no file edits; builds only into the git-ignored `.tmp/` folder |
| Code under review | commit `fc858a0` (after debugging E5 and clean-up E6) |
| Lenses | requirements, security, accessibility (WCAG 2.2 AA), maintainability |
| Exact prompt and response | `docs/ai-evidence/E7-review.prompt.md` and `E7-review.response.md` |

**Rule:** no finding was acted on before the student's assistant reproduced it independently. The commands and outputs are in the "Author's verification" column.

## Findings and decisions

| ID | Sev. | Finding (short) | Author's verification | Decision | Reason |
|----|------|-----------------|------------------------|----------|--------|
| REQ-01 | medium | A confirmed course with `progress: null` publishes the raw marker `<span class="fact-gap">C-06</span>`, and no gate rule catches it | `src/components.mjs:59` renders `fact-gap` when `progress` is empty. `grep fact-gap src/gate.mjs` finds nothing, so the gate has no such rule | **Accepted** | Shipping a raw fact ID breaks FR-06 and FR-15. The gate must reject any draft artefact in release HTML, and profile validation must require `progress` on confirmed courses |
| A11Y-01 | medium | The form's live region `#cf-status` is `display:none` while empty, so screen readers may not announce the result | `assets/css/site.css:614-617`: `.form-status:empty { display: none; }` | **Accepted** | A live region must exist in the accessibility tree before its content changes. Keep it rendered, and let the test assert that it is not ignored |
| MNT-01 | medium | No test proves that a release build can pass, so a gate that always fails would pass the suite | `tests/unit/release-gate.test.mjs` asserts only failures on content that already fails | **Accepted** | A gate test that cannot fail for the right reason gives false confidence. Add an all-confirmed fixture that must pass, plus one failing case per rule |
| MNT-02 | low | Browser tests that check "no request sent" are flaky, because a late favicon request counts as one | `tests/results/iteration2-browser-chrome-attempt1-flaky.txt`: `+ 'http://127.0.0.1:62546/assets/icons/favicon.svg'` | **Accepted** | Count only document/XHR/fetch/ping requests and any non-GET request, which are the requests the form could cause |
| SEC-03 | low | `isRecipient` accepts `%`, so an encoded comma can hide a second recipient | `node -e "isRecipient('me%2Cattacker%40evil.example@example.com')"` → `true` | **Accepted** | Exactly one plain address is the contract (AC-10). Drop `%` and add the case to the unit tests |
| SEC-01 + SEC-02 | low | Dev server: open redirect from an encoded path; `.htaccess` readable through `/.HTACCESS` and `/en%5c.htaccess` | `curl --path-as-is /%2Fevil.example%2F..%2Fen` → `301` to `http://evil.example/en/`. `/.HTACCESS` → 200. `/en%5c.htaccess` → 200 | **Corrected** | The reviewer proposed two separate string patches. Both bugs come from handling the raw, un-normalised path. **Correction:** normalise the path once at the start of each request (decode once; reject backslashes and encoded slashes; collapse duplicate slashes; compare `.ht*` segments case-insensitively). Use that one path for the deny rule, the file lookup and the redirect, and add both curl cases as tests. The server is development-only, but the browser tests rely on it mirroring the production rules |
| REQ-02 | low | `maxlength` makes the `tooLong` message unreachable; pasted text is cut silently | `dist/en/contact/index.html` has `maxlength="80"` and `"1000"` | **Rejected** | `maxlength` is deliberate: it keeps the `mailto:` URL within mail-program limits (design open point 7). The limits are **visible** in each field's hint in all three languages ("2 to 80 characters", "10 to 1000 characters"; screenshot `en-contact-mobile.png`). The validator's `tooLong` message stays as defence for input that bypasses the form, and it is unit-tested. A live counter would add UI text and script for little benefit |
| REQ-03 | info | NFR-07 names a "no human-language text in `src/`" test that does not exist; `design.md` lists `robots.txt` and `sitemap.xml`, which are not generated | The traceability table shows NFR-07 test coverage only through other tests; `grep robots docs/design.md` | **Accepted (partly)** | Add the NFR-07 unit test. Mark `robots.txt` and `sitemap.xml` in `design.md` as optional and not implemented, because they are not required and the site is small |

**Totals:**
- 9 review items, grouped into 8 decisions.
- **6 accepted** (REQ-01, A11Y-01, MNT-01, MNT-02, SEC-03, REQ-03 in part), **1 corrected** (SEC-01 + SEC-02), **1 rejected** (REQ-02).
- Every item was reproduced or confirmed by the author before the decision.

## Implementation and evidence

The decisions were implemented in AI exchange **E8** (prompt and response in `docs/ai-evidence/E8-*`). Commit: `f79fd64`.

| ID | Change | Proof |
|----|--------|-------|
| REQ-01 | Gate rule 9 rejects `fact-gap`/`draft-marker`, the draft banner and "Unverified" in release HTML; confirmed courses must have `progress` | `tests/unit/release-gate-rules.test.mjs`; with rule 9 disabled, 3 cases fail |
| A11Y-01 | Status region stays rendered (`:empty` only removes padding/border) | Browser contact test asserts via the CDP accessibility tree that `#cf-status` is not ignored; with the old CSS it fails (`notRendered`) in kk, ru and en |
| MNT-01 | Fixture `tests/fixtures/release-all-confirmed.json` (neutral test values, applied only to `.tmp/` copies): the release build **passes**; plus one failing case per gate rule | 11 new gate tests |
| MNT-02 | "No request sent" counts only document/XHR/fetch/ping and non-GET requests | `formRequests()` in `tests/helpers/browser-suite.mjs`; final Chrome runs stable |
| SEC-03 | `isRecipient` rejects `%` | new case in `tests/unit/contact.test.mjs` |
| SEC-01 + SEC-02 (corrected) | `normaliseRequest()` in `src/serve.mjs`: one normalised path for deny rule, lookup and redirect; encoded slashes/backslashes get 404 | `tests/unit/serve.test.mjs`; the old handler fails all 4 cases |
| SEC-02 follow-up (author) | The real (long) file name is also checked, so the Windows 8.3 alias `/HTACCE~1` cannot serve `.htaccess` | new test; it fails when the check is removed |
| REQ-03 | NFR-07 unit test (`tests/unit/src-text.test.mjs`); `robots.txt`/`sitemap.xml` marked optional in `docs/design.md` | test catches injected violations |

Final runs after the fixes: see Part 6 ("Test runs").
