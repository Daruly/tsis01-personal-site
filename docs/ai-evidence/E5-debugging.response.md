Али, all four defects are fixed. Every test passes: unit 69/69, Edge 46/46, Chrome 46/46, and axe reports no diagnostics left in either browser.

**DEF-01 (AC-10).** Root cause: `buildMailto()` accepted an empty recipient, and the browser tests ran against a build with no address for C-25.
- Fix: new `isRecipient()`. `buildMailto()` now throws unless there is exactly one plain address. With no address, the form shows the new `form.status.notConfigured` message (kk/ru/en) and composes nothing. Files: `assets/js/contact.js`, `src/pages/contact.mjs`, `content/*.json`.
- Evidence: the three "AC-10 NFR-05: … valid input opens a mailto: URL addressed only to the contact address (C-25)" tests pass. The unit tests "without a configured address … no mailto: URL is composed" and "address not configured message exists in kk, ru and en" pass.

**DEF-02 (AC-11).** Root cause: the tests mixed up "does the form work" with "has the real address been given".
- Fix: the build has two new test-only options, `--out` (only `dist/` or `.tmp/`) and `--profile-override`. The fixture `tests/fixtures/profile-override.contact.json` sets C-25 to `contact@example.test`. `build:release` refuses the override. Each browser test file builds its own site in `.tmp/`; one of them builds the real content. Files: `src/build.mjs`, `src/content.mjs`, `src/serve.mjs`, `tests/helpers/`.
- Evidence: the three "AC-11 FR-11 … without JavaScript …" tests pass. "AC-10 AC-11 FR-15: the real draft build (C-25 "missing") shows the address-not-configured state" passes. Four new "build options" unit tests pass. The real `npm run build:release` still exits 1 and names C-25. `content/profile.json` was not touched.

**DEF-03.** Fix: before opening the mail program, the form sends a cancellable `contact:mailto` event carrying the URL. Visitors see no difference. The tests use this event, and still catch any navigation that bypasses it. Verified by breaking the hook on purpose: the 3 AC-10 tests failed. The file was then restored.

**axe `region`.** Fix: the draft banner is now a labelled `section` (new key `common.draftBannerLabel`), and the axe tests now fail on `region`. Of the 23 release pages, 20 are byte-identical; the 3 contact pages differ only by the new message attribute.

Not fixed: nothing.

Notes:
- The old `SKIP_BUILD` option is removed.
- The real-content test skips itself once C-25 gets a real address.
- I ran `git diff --stat` once by mistake (read-only).
- `dist/` was rebuilt as a draft.
