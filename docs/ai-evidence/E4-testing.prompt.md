You are the test engineer for a student's three-language static personal website (KBTU Software Engineering, TSIS #01). Work only inside C:\DDisk\Programming\Codes\tsis01-personal-site. Do not run git. You may create files only under tests/ and edit only the "scripts" section of package.json. Do NOT change application code (src/, assets/, content/): when a test fails because of the application, keep the test, and report the defect.

Context: AGENTS.md (commands, conventions), docs/requirements.md (AC-01..AC-22, NFR-01..NFR-10), docs/design.md (URLs, content model, CSP), then the code in src/, assets/js/, content/. The site builds with `npm run build` into dist/ (23 pages) and `node src/serve.mjs` serves dist/ on http://localhost:8080 with .htaccess-like 404 behaviour. Dev dependencies already installed: axe-core, html-validate. Browsers available: Microsoft Edge (C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe) and Google Chrome (C:/Program Files/Google/Chrome/Application/chrome.exe); no Firefox or Safari. Node 24 has global fetch and WebSocket, so drive the browser over the Chrome DevTools Protocol yourself (spawn the browser with --headless=new --remote-debugging-port and a temporary --user-data-dir inside the project's git-ignored .tmp/ folder; close it with the CDP Browser.close command and delete the profile afterwards). Do not install anything.

Write two suites with the Node built-in test runner (node:test + node:assert/strict), each test named with the AC/NFR IDs it covers:

1. tests/unit/*.test.mjs (run by `npm test`):
   - content parity: kk/ru/en have identical key sets, no empty values, no kk/ru value identical to the English one except an allowlist of proper and technology names (AC-20, NFR-09);
   - profile facts: every fact has id, status in {confirmed, draft, missing}, and missing facts have no values;
   - contact logic: import the pure validation and mailto functions from assets/js/ and test required fields, length limits, trimming, topic values, localized error keys, percent-encoding of subject/body, and that input like "x&cc=evil@example.com" or line breaks cannot add mail headers or recipients (AC-09, AC-10);
   - build output (build into a temporary directory or dist/): exactly 23 pages, each with <html lang> matching its folder, <meta charset="utf-8">, viewport meta, unique <title>, meta description, hreflang alternates for kk/ru/en/x-default, a skip link, the language switcher linking to the same slug in the other languages, the main navigation, no inline <script> code or style attributes, no resource loaded from another origin, every <img> with alt, every internal href resolving to a file in dist/ (AC-01, AC-02, AC-16, AC-22, NFR-04, NFR-06 size budgets);
   - html-validate passes on all pages;
   - release gate: `npm run build:release` exits non-zero and names C-03 with page and language (AC-18); a key missing in a temporary copy of kk.json makes the check fail and names key and language (AC-20) - do not edit the real content files.

2. tests/browser/*.test.mjs (run by `npm run test:browser`): start `node src/serve.mjs` unless BASE_URL is set (then test that URL instead, for the deployed site), and run in the browser given by BROWSER=edge|chrome (default edge):
   - root chooser and remembered language (AC-01, AC-03), switching language on /ru/projects/ keeps the page (AC-02);
   - keyboard: first Tab focuses a visible skip link that moves focus to main (AC-16);
   - mobile 360x740: menu button toggles aria-expanded and shows six links, link targets at least 24x24 (AC-17);
   - no horizontal scrolling at 320, 375, 768, 1280 and 1920 px on every page (NFR-01);
   - contact form: empty/short input shows localized errors and does not navigate; valid input produces a mailto URL with only the contact address as recipient (capture it without opening a mail client, e.g. by observing the navigation request; if the code gives no testable hook, report that as a testability defect) (AC-09, AC-10, AC-11);
   - privacy link in footer opens the statement in the same language (AC-12);
   - no cookies set and no requests to other origins while visiting every page (AC-13, NFR-04);
   - 404: /en/no-such-page/ and /no-such-page return 404 with the right page (AC-14, AC-15);
   - axe-core injected into every page reports zero serious or critical violations in kk, ru and en (NFR-03); print the rule ids of any violation.

Then run `npm test`, `npm run test:browser` with BROWSER=edge and with BROWSER=chrome, and save the raw outputs to tests/results/iteration1-unit.txt, tests/results/iteration1-browser-edge.txt and tests/results/iteration1-browser-chrome.txt.

Reply (under 350 words): number of tests per suite, pass/fail counts per run, and each failing test as a defect line "DEF-xx | test name | observed vs expected | likely cause (file)". Do not claim results you did not run.
