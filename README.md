# Personal website - Aidaruly Ali (KBTU Software Engineering, TSIS #01)

A static personal website in **Kazakh, Russian and English**, built through a documented vibe-coding workflow. It is hosted on InfinityFree (free subdomain, HTTPS).

| | |
|---|---|
| Vibe-coding platform | **Claude Code** (Claude desktop app), model Claude Opus 5.5 (`claude-opus-5-5`), with sub-agents per task |
| Assignment | [`docs/brief.md`](docs/brief.md) |
| Agent instructions | [`AGENTS.md`](AGENTS.md) |
| Public URL | not deployed yet (see [`docs/deploy.md`](docs/deploy.md)) |

## Commands

Requires Node.js 22+ (tested with Node 24). The site itself has **no runtime dependencies**.

| Command | What it does |
|---------|--------------|
| `npm run build` | Generates `dist/` (23 pages). In draft mode, blocks that use unconfirmed facts are marked "Unverified C-xx". |
| `npm run build:release` | The same, but fails if any page uses a fact that is not `confirmed` or text that still has a TODO. |
| `node src/build.mjs --out .tmp/<dir> --profile-override <file>` | Test builds only: writes to a folder in `.tmp/` and merges a fixture's facts over `content/profile.json` in memory. The release build refuses `--profile-override`. |
| `npm run serve` | Serves `dist/` at http://localhost:8080 and mimics the `.htaccess` 404 behaviour. |
| `npm test` | Unit tests (Node test runner): content parity, facts, contact logic, build output, HTML validation, release gate. |
| `npm run test:browser` | Browser tests in headless Edge or Chrome over CDP: navigation, language switching, keyboard, mobile menu, responsive layout, form, cookies and third-party requests, 404, axe-core. Each test file builds its own draft site into `.tmp/` (`dist/` is not touched) with the test fixture `tests/fixtures/profile-override.contact.json` (C-25 = the reserved address `contact@example.test`); one test builds the real content to check the "address not configured" state. Set `BROWSER=chrome` to change the browser. Set `BASE_URL=https://...` to test the deployed site. |
| `node tools/render-diagrams.mjs` | Renders the Mermaid diagrams to `docs/diagrams/rendered/*.svg` locally, with no network. |

## How it works

- **Content.** `content/profile.json` holds the facts about the student. Each fact has a status: `confirmed`, `draft` or `missing`. `content/{kk,ru,en}.json` hold all human-language text, with identical keys.
- **Build.** `src/build.mjs` renders the templates in `src/` and writes the pages to `dist/`:
  - `/`: the language chooser;
  - `/kk/`, `/ru/`, `/en/`, each with the pages `education/`, `projects/`, `activities/`, `plans/` and `contact/`;
  - the 404 pages;
  - the `.htaccess` files (HTTPS redirect, error pages, security headers).
- **Browser.** `assets/js/` contains the menu toggle, the language memory (`localStorage` only) and the contact form. The form validates input and opens a pre-filled e-mail in the visitor's own mail program. Nothing is sent to or stored on a server.
- **Truthfulness gate.** The release build refuses any fact that the student has not confirmed. This is how the site avoids fabricated claims.

Design details, diagrams and decisions: [`docs/design.md`](docs/design.md). Requirements: [`docs/requirements.md`](docs/requirements.md).

## Repository map

```
content/        facts (profile.json) and text in kk / ru / en
src/            build script, templates, release gate, local server
assets/         CSS, browser JavaScript (ES modules), self-made SVG icons
tests/          unit/ and browser/ suites, results/ with raw test logs
tools/          helper scripts (diagram rendering)
docs/           requirements, backlog, privacy and ethics, design, diagrams, wireframes,
                deployment, user testing, AI evidence (exact prompts and responses)
```

## Dev dependencies (not shipped to the site)

| Package | License | Why |
|---------|---------|-----|
| `axe-core` | MPL-2.0 | Automated accessibility checks in the browser tests |
| `html-validate` | MIT | HTML validation of all generated pages |
| `mermaid` | MIT | Rendering the UML and sitemap diagrams for the report |
| `marked` | MIT | Markdown to HTML for the submission PDFs (`tools/build-pdfs.mjs`) |

Reused components at runtime: none. Fonts are the system fonts, and the icons in `assets/icons/` are self-made.

## License

- Source code (`src/`, `assets/`, `tests/`, `tools/`): MIT, see [`LICENSE`](LICENSE).
- Website text in `content/` and any photographs: (c) 2026 Aidaruly Ali, all rights reserved.
