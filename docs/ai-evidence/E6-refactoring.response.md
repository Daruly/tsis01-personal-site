Али, the cleanup is done. The pages visitors see are unchanged and every test passes. Chrome needed a re-run because of a timing problem in one test that existed before this change.

**Removed or merged** (11 files; 31 items in `docs/cleanup-inventory.md`)
- **Dead code:** 1 unused function (`join()` in `src/html.mjs`), 2 unused constants (`STORAGE_KEY`, `CONTENT_PAGES` in `src/config.mjs`), and the always-true check in `src/gate.mjs` that depended on `CONTENT_PAGES`.
- **Unused exports:** 18 `export` keywords removed across `src/content.mjs`, `src/server-files.mjs`, `src/components.mjs`, `src/html.mjs`, `assets/js/site.js` and `assets/js/contact.js`. The functions are still used inside their files.
- **7 duplicates merged:**
  - The build now uses `fillTemplate`, `isRecipient`, `TOPICS` and `LIMITS` from `assets/js/contact.js` instead of its own copies, so the release gate accepts exactly the addresses the form accepts.
  - `routes()` now uses `pageUrl()`.
  - The cache rules are one table that produces both the `.htaccess` lines and the local server's headers.
  - One path helper in `src/build.mjs`.
- **Content keys and CSS:** nothing removed. Only 2 keys are never read today, and both appear as soon as the data allows (a completed course, a demo link). The 2 CSS selectors that match nothing are needed without JavaScript or when a fact goes back to draft.

**Before/after comparison**
- 33 files both times.
- CSS, `boot.js`, `root.js`, the favicon and all four `.htaccess` files are byte-identical.
- All 23 pages differ only in the `?v=` version code of the two edited scripts (`site.js` on every page, `contact.js` on the 3 Contact pages). With that code masked, they are identical.
- The scripts themselves lost only `export` keywords and gained comments.

**Secrets and personal data:** no keys, tokens, passwords, `.env` files, phone numbers, student IDs or grades, and the commit e-mail is GitHub's noreply address. Two items are for you to decide; they were left unchanged:
- `docs/content-sources.md:41` names your four private repositories.
- `content/profile.json` and the docs name Tynda Music, MPD-club and myextra.kz (draft facts that never reach the site).

**Packages:** all four devDependencies are used and nothing extra is installed. `marked` (used only by `tools/build-pdfs.mjs`) is missing from the README's dev-dependency table.

**Tests**

| Run | Result |
|-----|--------|
| `npm test` | 69/69 |
| Browser tests, Edge | 46/46 |
| Browser tests, Chrome, first run | 45/46 |
| Browser tests, Chrome, re-run | 46/46 |

The Chrome failure is a timing problem in the contact-form test: sometimes Chrome requests the favicon late, and the test counts that as a request sent by the form. The same failure shows up against the untouched "before" build, so this change did not cause it. The failed log is kept as `iteration2-browser-chrome-attempt1-flaky.txt`, and the test was not edited; the inventory suggests a fix.

**Kept on purpose:** the `TODO C-xx` placeholders for facts you still need to supply; the tests' own copies of the build's helpers, so a bug in the build can't hide itself; and the duplicate language list in `root.js`, which loads in the page head and can't import other files.

Files are in `C:\DDisk\Programming\Codes\tsis01-personal-site`:
- docs\cleanup-inventory.md
- tests\results\iteration2-unit.txt
- tests\results\iteration2-browser-edge.txt
- tests\results\iteration2-browser-chrome.txt
- tests\results\iteration2-browser-chrome-attempt1-flaky.txt
- .tmp\cleanup-before\
