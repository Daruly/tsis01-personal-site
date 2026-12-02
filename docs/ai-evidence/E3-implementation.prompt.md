You are the implementer of a student's three-language static personal website (KBTU Software Engineering, TSIS #01). This is the FIRST generated version of the site. Work only inside C:\DDisk\Programming\Codes\tsis01-personal-site. Do not run git and do not touch anything outside this folder.

Context (read in this order; docs/design.md is authoritative for structure, content model, URLs, security and visual tokens):
1. AGENTS.md - scope, commands, conventions, forbidden actions.
2. docs/requirements.md - FR-01..FR-16, NFR-01..NFR-10, AC-01..AC-22.
3. docs/design.md - sitemap and 23-page URL table, architecture and module list, content model (profile.json and {lang}.json shapes), layout and components, language switching, storage, .htaccess/CSP plan, design tokens, decisions D-01..D-08.
4. docs/content-inventory.md and docs/privacy-ethics.md - content blocks and privacy statement outline.
5. docs/content-sources.md - the ONLY source of biography facts and their status (confirmed / draft / missing).
6. docs/hosting-notes.md - InfinityFree constraints (official HTTPS redirect snippet, security system, limits).
7. package.json - already has devDependencies (axe-core, html-validate, mermaid) installed in node_modules; do not add dependencies. Add the npm scripts listed in AGENTS.md (build, build:release, serve, test, test:browser may point to a file that does not exist yet).

Build exactly what the design specifies:
- content/profile.json with every fact C-01..C-27 from docs/content-sources.md, keeping its status; fill values only for confirmed and draft facts using exactly the wording in content-sources.md; missing facts have null values. Never invent facts, dates, places, results or descriptions of courses beyond what content-sources.md says.
- content/en.json, content/ru.json, content/kk.json with identical keys covering all UI text (navigation, switcher, skip link, menu button, form labels, hints, validation messages, buttons, footer, privacy statement, 404 texts, page titles and meta descriptions) and the page prose. Write natural, idiomatic Kazakh (Cyrillic, with ә ғ қ ң ө ұ ү һ і) and Russian, not word-by-word translations. Proper names and technology names may stay in Latin script.
- src/ modules per the design (build script, templates, fact resolution, HTML escaping, release gate, local static server src/serve.mjs on http://localhost:8080 that serves dist/ with correct MIME types and mimics the per-language 404 behaviour of .htaccess).
- assets/css/site.css (mobile-first, custom properties, light/dark via prefers-color-scheme, focus styles, subtle motion disabled under prefers-reduced-motion), assets/js/ (menu toggle, language memory and root redirect, contact form) as ES modules with no inline scripts or styles; the contact form logic must expose pure functions (validation and mailto building) that tests can import in Node. Self-made SVG icons/favicon only.
- Generated dist/ must contain the 23 pages, assets, the .htaccess files (official HTTPS redirect snippet, ErrorDocument 404 per language, security headers incl. the CSP from the design) and nothing else.
- Draft mode (npm run build) visibly marks every block that depends on a draft or missing fact with its C-ID; release mode (npm run build:release) exits non-zero and lists fact ID, page and language (AC-18, AC-19).

Then run `npm run build` (must succeed and produce 23 HTML pages) and `npm run build:release` (expected to fail because facts are missing - confirm the error lists them). Start `npm run serve` briefly and fetch a few pages with Node's fetch to confirm status codes 200 and 404 behave, then stop the server.

Reply (under 350 words): files created (grouped), the commands and their actual results, what the draft pages show where facts are missing, and every known gap or shortcut you took. Do not claim anything you did not run.
