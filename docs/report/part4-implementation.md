# Part 4 - Vibe-coded implementation

## First generated version

- **Initial prompt:** `docs/ai-evidence/E3-implementation.prompt.md`, saved before it was sent. The complete prompt and response are in `03_AI_Evidence.pdf`.
- **Context given to the agent:** the requirements, the design document, the content model and the fact register. It also got the hosting constraints, the repository conventions (`AGENTS.md`), the list of installed dev dependencies, and the exact commands it had to run to prove the result.
- **First usable output:** commit `1e26111`, "feat: first AI-generated version of the site (AI exchange E3)". It was committed **unchanged** before any correction, so the first output can be compared with the final code: `git diff 1e26111 <final commit>`.
- **What it produced:**
  - a dependency-free Node.js build script and templates (`src/`);
  - three content files with identical keys and a fact register with statuses (`content/`);
  - CSS, browser ES modules and five self-made SVG icons (`assets/`);
  - generated `.htaccess` files with the HTTPS redirect, per-language 404 pages and security headers.
- **Results of the agent's own run:** `npm run build` gave 23 pages, `npm run build:release` failed as designed on the missing facts, and `html-validate` reported 0 errors.
- **Inspection of the first output:**
  - The student's assistant rebuilt it and looked at the pages in headless Edge (desktop and mobile).
  - The agent's reported gaps were recorded: no tests yet, project roles marked TODO, server path different from the design.
  - The agent's own wording in the privacy text is flagged for review at launch.

## Code structure and conventions

| Area | Files | Notes |
|------|-------|-------|
| Content | `content/profile.json`, `content/{kk,ru,en}.json` | Facts with `status`; all human-language text; identical keys |
| Build | `src/build.mjs`, `src/content.mjs`, `src/facts.mjs`, `src/gate.mjs`, `src/layout.mjs`, `src/components.mjs`, `src/pages/*.mjs`, `src/html.mjs` | Templates contain no human-language text; HTML escaping in one place; release gate |
| Local server | `src/serve.mjs` | Serves `dist/` and mimics `.htaccess` (404 per language) |
| Browser | `assets/js/*.js` | Progressive enhancement only: menu, language memory, contact form with pure `validate()` / `buildMailto()` |
| Styles | `assets/css/site.css` | Mobile-first, custom properties, light/dark, reduced motion |
| Tests | `tests/unit`, `tests/browser`, `tests/fixtures`, `tests/helpers` | Node test runner; CDP-driven Edge/Chrome |
| Agent rules | `AGENTS.md` | Scope, commands, conventions, acceptance criteria, forbidden actions |

The site has **no runtime dependencies** and no third-party requests. The dev dependencies are `axe-core` (MPL-2.0), `html-validate` (MIT), `mermaid` (MIT) and `marked` (MIT). Each one is used by a script; see `README.md`.

## Inspection and clean-up of generated code

The assignment requires removing unused code, placeholder text, fabricated claims, exposed secrets and unnecessary packages. AI exchange E6 made an inventory first (`docs/cleanup-inventory.md`, below) and then applied only the safe actions. Before and after the change, it compared the 23 generated pages to prove that visitors see the same site.

<!-- include: docs/cleanup-inventory.md nofirsth1 demote=1 -->

**Fabricated claims.** No biography fact was generated. The facts that only the student knows are `missing` and appear on draft pages as "Unverified C-xx". The draft facts taken from his public GitHub profile are marked `draft`. `npm run build:release` refuses both kinds (AC-18).

**Placeholders.** The only placeholders left are the intentional `TODO` markers for facts the student must supply. The release gate lists them, so they cannot reach the published site.

**Secrets.** The repository contains no credentials. Hosting and FTP passwords are never stored in it (`docs/deploy.md`). Commits use the GitHub no-reply address, so the student's personal e-mail is not exposed in the public history.
