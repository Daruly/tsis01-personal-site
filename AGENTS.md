# AGENTS.md - instructions for AI coding agents

This repository is Aidaruly Ali's personal website for KBTU Software Engineering TSIS #01.
- `docs/brief.md`: the assignment.
- `docs/requirements.md`: the requirements (FR, NFR, US, AC).
- `docs/design.md`: the design.

## Scope

- **Pages.** A static, three-language personal website (Kazakh `kk`, Russian `ru`, English `en`) with these pages:
  - Home
  - Education
  - Projects
  - Activities
  - Plans
  - Contact
  - a 404 page
- **Hosting.** InfinityFree shared hosting (Apache, PHP available but not used) on a free subdomain over HTTPS.
- **Out of scope:**
  - authentication and private content;
  - server-side storage of visitor data, databases and analytics;
  - cookies (only `localStorage` for the chosen language);
  - third-party trackers and paid services.

## Commands

| Command | What it does |
|---------|--------------|
| `npm run build` | Generates `dist/` from `content/` + `src/` + `assets/`. Draft mode marks unverified facts visibly. |
| `npm run build:release` | Same, but fails if any page uses a fact that is not `confirmed` or contains `TODO`. |
| `npm test` | Unit tests (Node built-in test runner): content parity, validation, build output. |
| `npm run test:browser` | Browser tests in headless Edge or Chrome over CDP against `dist/` (or `BASE_URL`). |
| `npm run serve` | Serves `dist/` at http://localhost:8080 for manual checks. |

Node.js 22+ is required. There are no runtime dependencies. Dev dependencies must be justified in `README.md`.

## Conventions

- **Content separate from presentation.**
  - Text lives only in `content/*.json`, one file per language with identical keys, plus `content/profile.json` for language-independent facts with a `status` field.
  - Templates in `src/` contain no human-language text.
- **HTML:** semantic HTML5 with landmarks (`header`, `nav`, `main`, `footer`), one `h1` per page, a skip link, `lang` on `<html>`, and `<meta charset="utf-8">`.
- **CSS:** plain CSS with custom properties, mobile-first. Respect `prefers-reduced-motion` and `prefers-color-scheme`.
- **JavaScript:** progressive enhancement only. Every page must be readable without JS. No inline event handlers. No `innerHTML` with untrusted data.
- **Comments and identifiers:** in English.
- **Commits:** Conventional Commits (`feat:`, `fix:`, `test:`, `docs:`, `refactor:`, `chore:`), one logical change each.
- **Secrets:** never commit secrets, FTP credentials or personal data that is marked private or omitted in `docs/content-sources.md`.

## Acceptance criteria (summary)

The full list is in `docs/requirements.md`. A change is done when all of these hold:
1. `npm test` and `npm run test:browser` pass.
2. All three languages have the same keys and no empty or untranslated values.
3. Every page links to the same page in the other two languages.
4. No page fails an automated accessibility check (axe-core) at "serious" or "critical" level.
5. No fact with status `draft` or `missing` reaches a release build.

## Forbidden for agents

- Inventing biography facts, achievements, grades or dates.
- Adding trackers, external fonts or CDNs without an entry in `README.md` (license and reason).
- Pushing to `main`, merging pull requests, deploying, or touching hosting accounts. These are the student's actions.
