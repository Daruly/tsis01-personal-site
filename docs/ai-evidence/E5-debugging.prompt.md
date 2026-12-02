You are debugging a student's three-language static personal website (KBTU Software Engineering, TSIS #01). Work only inside C:\DDisk\Programming\Codes\tsis01-personal-site. Do not run git and do not install packages.

Context: AGENTS.md, docs/requirements.md (AC-09, AC-10, AC-11, NFR-03, NFR-05, NFR-10, FR-15, FR-16), docs/design.md (contact form, release gate), the code in src/ and assets/js/, and the iteration-1 test logs tests/results/iteration1-unit.txt, tests/results/iteration1-browser-edge.txt and tests/results/iteration1-browser-chrome.txt.

Test results: unit 61/61; browser 39/45 in Edge and in Chrome. Defects reported by the test engineer:
- DEF-01 (3 failing tests, AC-10): with valid input the contact form opens `mailto:?subject=...` with no recipient. Cause: fact C-25 (public contact e-mail) is `missing`, the page renders `data-to=""`, and `buildMailto()` in assets/js/contact.js accepts an empty recipient.
- DEF-02 (3 failing tests, AC-11): without JavaScript the Contact page shows the placeholder "C-25" and no mailto link. Same root cause.
- DEF-03 (testability): contact.js sets `window.location.href` directly; tests have to intercept it through the Navigation API.
- axe-core `region` (moderate) on all 23 draft pages: the draft banner is outside any landmark.

Fix the causes, not the symptoms:
1. The contact logic must never compose a mailto URL without exactly one valid recipient. When the address is not configured, the form must not open the mail client and must show a localized message (kk/ru/en) instead; add the message key to all three content files with natural translations.
2. Separate "does the contact mechanism work" from "has the student supplied his real address": let the build accept a profile override for tests (for example an option or environment variable that points to a fixture profile under tests/fixtures/ in which C-25 is confirmed with the reserved test address contact@example.test), and make the browser suite build its dist with that fixture into a temporary directory under .tmp/. The real content/profile.json must stay untouched and `npm run build:release` must still fail while the real C-25 is missing. Keep one browser test that asserts the real draft build shows the "address not configured" state.
3. Give the form a small, documented testability hook that does not change user-visible behaviour (for example a cancellable CustomEvent carrying the mailto URL dispatched before navigation), and update the browser tests to use it.
4. Move the draft banner into a landmark (or otherwise satisfy the axe `region` rule) without changing release pages.

Then run `npm test`, `npm run test:browser` with BROWSER=edge and with BROWSER=chrome, and save the raw outputs to tests/results/iteration1b-unit.txt, tests/results/iteration1b-browser-edge.txt and tests/results/iteration1b-browser-chrome.txt. Every test must pass; do not weaken or delete assertions to make them pass.

Reply (under 300 words): for each defect the root cause, the fix (files) and the evidence (test names and pass counts per run). List anything you could not fix.
