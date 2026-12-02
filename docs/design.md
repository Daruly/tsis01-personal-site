# Design: personal website (TSIS #01)

Version 1, prepared for teacher checkpoint #02 (design approval).

- Requirement IDs (`FR-`, `NFR-`, `US-`, `AC-`, `CON-`, `R-`) refer to `docs/requirements.md`; fact IDs (`C-`) to `docs/content-sources.md`; backlog IDs (`B-`) to `docs/backlog.md`; privacy risks (`P-`) to `docs/privacy-ethics.md`.
- This document adds no biography facts. Examples use C-IDs as placeholders.
- Design decision IDs (`D-`) are stable and never reused.
- Editable diagram sources: `docs/diagrams/sequence-language-and-contact.mmd`, `docs/diagrams/components.mmd`, `docs/diagrams/use-cases.mmd`. Wireframes: `docs/wireframes/*.svg`.

## 1. Sitemap and URLs

```mermaid
flowchart TD
    root["/ - language chooser in kk, ru, en"]
    r404["/404.html - trilingual 404"]
    root --> kk["/kk/ - Қазақша"]
    root --> ru["/ru/ - Русский"]
    root --> en["/en/ - English"]
    kk --> HOME
    ru --> HOME
    en --> HOME
    subgraph LANG["Each language folder - identical slugs"]
        HOME["Home - lang/"]
        EDU["Education - lang/education/"]
        PROJ["Projects - lang/projects/"]
        ACT["Activities - lang/activities/"]
        PLANS["Plans - lang/plans/"]
        CONTACT["Contact - lang/contact/"]
        PRIV["Privacy statement - section privacy on Contact"]
        L404["404 - lang/404.html"]
        HOME --> EDU & PROJ & ACT & PLANS & CONTACT
        CONTACT --> PRIV
    end
    r404 -.-> kk & ru & en
    L404 -.-> HOME
```

Not drawn: every language page links to all six main pages (navigation), to the same slug in the other two languages (switcher) and to `contact/#privacy` (footer).

### URL table (23 pages)

`<title>` is composed by the build as `meta.<page>.title` + ` - ` + `site.name` (FR-14, "Page - Name"). `site.name` holds C-01 in each language file; until the kk/ru spelling is decided all three hold the Latin spelling. Trilingual pages join the three values with ` / `. The release gate checks that all 23 titles are unique (AC-22).

| # | URL | File in `dist/` | `lang` | Page | `<title>` keys |
|---|-----|-----------------|--------|------|----------------|
| 1 | `/` | `index.html` | kk, ru, en | Root chooser | `meta.root.title` (kk / ru / en) |
| 2 | any unknown path outside `/kk/`, `/ru/`, `/en/` | `404.html` | kk, ru, en | Root 404 | `meta.notFound.title` (kk / ru / en) |
| 3 | `/kk/` | `kk/index.html` | kk | Home | `meta.home.title` - `site.name` |
| 4 | `/kk/education/` | `kk/education/index.html` | kk | Education | `meta.education.title` - `site.name` |
| 5 | `/kk/projects/` | `kk/projects/index.html` | kk | Projects | `meta.projects.title` - `site.name` |
| 6 | `/kk/activities/` | `kk/activities/index.html` | kk | Activities | `meta.activities.title` - `site.name` |
| 7 | `/kk/plans/` | `kk/plans/index.html` | kk | Plans | `meta.plans.title` - `site.name` |
| 8 | `/kk/contact/` | `kk/contact/index.html` | kk | Contact + `#privacy` | `meta.contact.title` - `site.name` |
| 9 | any unknown path under `/kk/` | `kk/404.html` | kk | 404 | `meta.notFound.title` - `site.name` |
| 10 | `/ru/` | `ru/index.html` | ru | Home | `meta.home.title` - `site.name` |
| 11 | `/ru/education/` | `ru/education/index.html` | ru | Education | `meta.education.title` - `site.name` |
| 12 | `/ru/projects/` | `ru/projects/index.html` | ru | Projects | `meta.projects.title` - `site.name` |
| 13 | `/ru/activities/` | `ru/activities/index.html` | ru | Activities | `meta.activities.title` - `site.name` |
| 14 | `/ru/plans/` | `ru/plans/index.html` | ru | Plans | `meta.plans.title` - `site.name` |
| 15 | `/ru/contact/` | `ru/contact/index.html` | ru | Contact + `#privacy` | `meta.contact.title` - `site.name` |
| 16 | any unknown path under `/ru/` | `ru/404.html` | ru | 404 | `meta.notFound.title` - `site.name` |
| 17 | `/en/` | `en/index.html` | en | Home | `meta.home.title` - `site.name` |
| 18 | `/en/education/` | `en/education/index.html` | en | Education | `meta.education.title` - `site.name` |
| 19 | `/en/projects/` | `en/projects/index.html` | en | Projects | `meta.projects.title` - `site.name` |
| 20 | `/en/activities/` | `en/activities/index.html` | en | Activities | `meta.activities.title` - `site.name` |
| 21 | `/en/plans/` | `en/plans/index.html` | en | Plans | `meta.plans.title` - `site.name` |
| 22 | `/en/contact/` | `en/contact/index.html` | en | Contact + `#privacy` | `meta.contact.title` - `site.name` |
| 23 | any unknown path under `/en/` | `en/404.html` | en | 404 | `meta.notFound.title` - `site.name` |

URL rules:
- Folders with `index.html`, trailing slash, no query parameters, no file extensions in public URLs.
- Every internal link and asset URL is root-absolute (`/en/projects/`, `/assets/css/site.css`). A 404 page is served at whatever path was requested, so relative URLs would break there.
- Slugs are English in every language (D-02).

## 2. Architecture

### 2.1 Build pipeline

```
content/profile.json ----+
content/kk|ru|en.json ---+--> node src/build.mjs [--release] --> dist/ --(student: File Manager or FTP over TLS)--> InfinityFree htdocs/
src/*.mjs templates -----+            |
assets/ -----------------+            +--> release mode with problems: exit 1, problem list, dist/ removed
```

| Step | What happens | Requirement |
|------|--------------|-------------|
| 1 Load | Read the four JSON files with `node:fs`; parse; schema check of `profile.json` (unique IDs, status enum, URL and e-mail formats; a confirmed course in `lists.courses` must have `progress`). | FR-15 |
| 2 Parity | Compare the key trees of kk, ru, en: same keys, same array lengths, no empty strings, same `{placeholders}`. | NFR-09, AC-20 |
| 3 Render | For each of the 23 routes call the page template with a context (`lang`, `t`, `block`, `fact`, `list`, `url`). Pages are rendered in memory; every fact use is logged with page and language. | FR-14, FR-15 |
| 4 Policy | Draft: non-confirmed facts are marked (section 3.5). Release: the gate collects every problem (section 3.5). | FR-15, FR-16 |
| 5 Assets | Copy `assets/css`, `assets/js`, favicon files; inline the icon SVGs into HTML; add `?v=<8 hex of sha256>` to CSS and JS URLs for cache busting. | NFR-06 |
| 6 Server files | Write `.htaccess` (root and one per language folder). `robots.txt` and `sitemap.xml` (B-29, Could) are optional and not implemented: the site is small and they are not required. | FR-13, NFR-05 |
| 7 Report | Print bytes per page (HTML, CSS, JS, images) and requests; over budget = warning in draft, failure in release. | NFR-06, B-14 |
| 8 Write | Draft: always write `dist/`. Release: write `dist/` only when the gate passes; otherwise delete `dist/` so no stale output can be uploaded. | AC-18, AC-19 |

The build is deterministic: no timestamps, stable file order, the "last updated" date comes from `profile.json` (`site.lastUpdated`). Building the release tag again reproduces the uploaded files byte for byte (NFR-10).

Test builds (draft mode only): `--out <dir>` writes to a directory inside `.tmp/` instead of `dist/` (any other path is refused, because the output directory is deleted first); `--profile-override <file>` merges the facts of a fixture file over `content/profile.json` in memory (each listed fact replaces the fields of the fact with the same id; nothing is written back). The browser tests build with `tests/fixtures/profile-override.contact.json`, which confirms C-25 with the reserved test address `contact@example.test`, so they check the contact mechanism apart from whether the student has supplied his real address. `--release` refuses `--profile-override` (exit 1, no output), so a test value can never reach a release build.

`package.json` scripts: `build` = `node src/build.mjs`; `build:release` = `node src/build.mjs --release`; `test` = `node --test tests/unit/`; `test:browser` = `node --test tests/browser/`; `serve` = `node scripts/serve.mjs`.

### 2.2 Runtime

The browser is the only runtime. Apache on InfinityFree serves static files and applies `.htaccess`; no PHP, no database. JavaScript only enhances (NFR-08):

| Page | In `<head>`, classic blocking script | Deferred module script |
|------|--------------------------------------|------------------------|
| Root `/` | `root.js` (forward to stored language) | `site.js` |
| Language pages and their 404 | `boot.js` (adds class `js` before first paint, wires the menu button) | `site.js`; `contact.js` on Contact only |
| Root 404 | - | `site.js` |

Requests per page: HTML + `site.css` + 2 or 3 scripts + favicon = at most 6 (NFR-06 allows 12). Budgets per page: HTML 30 KB, CSS 25 KB, JS 15 KB, no web fonts.

### 2.3 Modules

`src/` (build time, Node.js 22+, built-in modules only):

| Module | Responsibility |
|--------|----------------|
| `src/build.mjs` | CLI entry: reads `--release` and the test-build options `--out` and `--profile-override` (section 2.1), runs steps 1-8, sets the exit code. |
| `src/config.mjs` | Languages, page types, slugs and the 23-route table. |
| `src/content.mjs` | Loads and validates the JSON files; key parity; `t(lang, key)` that throws on a missing key. |
| `src/facts.mjs` | Fact registry from `profile.json`; resolves the facts behind a key; applies the draft/release policy; logs usage. |
| `src/gate.mjs` | Release checks and the problem report (fact, key, page, languages). |
| `src/html.mjs` | `html` tagged template that escapes every interpolated value; `raw()` for trusted fragments; root-absolute `url()`. |
| `src/layout.mjs` | Document shell: `head` (charset, viewport, title, description, canonical, alternates, CSP meta, CSS, scripts), skip link, header, `main`, footer. |
| `src/components.mjs` | Switcher, site name, menu button, navigation, footer, ledger section, course and project items, external link, status badge, draft marker, icon inliner. |
| `src/pages/root.mjs` | Root chooser page. |
| `src/pages/home.mjs` | Home. |
| `src/pages/education.mjs` | Education with the course list. |
| `src/pages/projects.mjs` | Projects and "other experience". |
| `src/pages/activities.mjs` | Activities. |
| `src/pages/plans.mjs` | Plans. |
| `src/pages/contact.mjs` | Contact details, form markup (hidden until JS), privacy statement. |
| `src/pages/not-found.mjs` | Per-language and trilingual 404 pages. |
| `src/server-files.mjs` | `.htaccess` files (`robots.txt` and `sitemap.xml` are optional and not implemented). |
| `src/report.mjs` | Size budget report. |

`assets/` (shipped to visitors):

| File | Responsibility |
|------|----------------|
| `assets/css/site.css` | All styles: tokens, base, layout, components, dark scheme, reduced motion. |
| `assets/js/boot.js` | Classic script in `head`: sets `class="js"` on `<html>` so the collapsed menu is styled before first paint (no layout shift); on `DOMContentLoaded` reveals and wires the menu button (`aria-expanded`, Escape to close). Class and button live in one file, so the navigation can never be collapsed without a working button. |
| `assets/js/root.js` | Classic script in the root page `head`: reads the stored language and forwards (section 5.4). |
| `assets/js/site.js` | Module: stores the language on a language-link click. |
| `assets/js/contact.js` | Module: exports pure `validate()`, `isRecipient()` and `buildMailto()` (unit-tested in Node); in a browser also reveals the form, shows errors and status, dispatches the `contact:mailto` hook event and opens the `mailto:` URL (section 7.3). |
| `assets/icons/menu.svg`, `close.svg`, `external.svg`, `mail.svg` | Self-made icons, inlined into HTML by the build with `aria-hidden="true"`. |
| `assets/icons/favicon.svg`, `favicon.png` | Monogram favicon from the confirmed Latin name (C-01); PNG fallback made once by hand from the SVG. |

Development only: `scripts/serve.mjs` (dependency-free static server on port 8080 that copies Apache's 404 mapping and the security headers, so local tests see production behaviour); `tests/unit/` and `tests/browser/` (CDP over Node's built-in `WebSocket`, no Puppeteer).

### 2.4 Repository tree

```
tsis01-personal-site/
├── AGENTS.md  README.md  LICENSE  .gitignore
├── package.json               scripts only; no "dependencies"
├── content/
│   ├── profile.json           facts C-01..C-27: status + language-neutral values
│   ├── kk.json  ru.json  en.json   all human-language text, identical keys
├── src/
│   ├── build.mjs  config.mjs  content.mjs  facts.mjs  gate.mjs
│   ├── html.mjs  layout.mjs  components.mjs  server-files.mjs  report.mjs
│   └── pages/  root.mjs  home.mjs  education.mjs  projects.mjs
│               activities.mjs  plans.mjs  contact.mjs  not-found.mjs
├── assets/
│   ├── css/site.css
│   ├── js/boot.js  root.js  site.js  contact.js
│   └── icons/menu.svg  close.svg  external.svg  mail.svg  favicon.svg  favicon.png
├── scripts/serve.mjs
├── tests/
│   ├── unit/                  node:test: parity, untranslated values, gate, validation, mailto, build output
│   └── browser/               node:test + CDP: navigation, switcher, viewports, axe-core, storage, cookies, form
├── docs/
│   ├── brief.md  requirements.md  backlog.md  content-sources.md  content-inventory.md
│   ├── privacy-ethics.md  hosting-notes.md  design.md
│   ├── diagrams/  sequence-language-and-contact.mmd  components.mmd  use-cases.mmd
│   ├── wireframes/  desktop-home.svg  mobile-home.svg  desktop-content-page.svg  mobile-contact.svg
│   └── ai-evidence/
├── submission/                git-ignored
└── dist/                      git-ignored build output:
    ├── .htaccess  index.html  404.html   (no robots.txt or sitemap.xml: optional, not implemented)
    ├── assets/css/  assets/js/  assets/icons/favicon.svg  favicon.png
    └── kk/ ru/ en/            each: .htaccess  index.html  404.html
                               education/ projects/ activities/ plans/ contact/ (index.html)
```

## 3. Content model

### 3.1 `content/profile.json`

Language-neutral data only: fact status, URLs, the contact address, technology names, enums. No human-language sentences.

```json
{
  "schemaVersion": 1,
  "site": {
    "origin": "",
    "lastUpdated": "YYYY-MM-DD",
    "languages": [
      { "code": "kk", "endonym": "Қазақша" },
      { "code": "ru", "endonym": "Русский" },
      { "code": "en", "endonym": "English" }
    ]
  },
  "facts": [
    { "id": "C-01", "status": "confirmed", "values": {} },
    { "id": "C-03", "status": "missing", "values": {} },
    { "id": "C-06", "status": "draft", "values": { "progress": "completed", "repo": "https://github.com/Daruly/KBTU_PP2" } },
    { "id": "C-08", "status": "confirmed", "values": { "progress": "inProgress" } },
    { "id": "C-20", "status": "confirmed", "values": { "repo": "https://github.com/Daruly/smart-campus-room-checker", "demo": null, "tech": ["React", "Vite"] } },
    { "id": "C-25", "status": "missing", "values": { "email": "" } },
    { "id": "C-26", "status": "confirmed", "values": { "github": "https://github.com/Daruly", "linkedin": null, "telegram": null } }
  ],
  "blocks": {
    "site.name": { "facts": ["C-01"], "required": true },
    "home.intro": { "facts": ["C-01", "C-02", "C-03"], "required": true },
    "home.photo": { "facts": ["C-27"], "required": false },
    "education.university": { "facts": ["C-02"], "required": true },
    "education.university.major": { "facts": ["C-03"], "required": true },
    "education.university.year": { "facts": ["C-04"], "required": false },
    "education.school": { "facts": ["C-05"], "required": true },
    "activities.hobbies": { "facts": ["C-21"], "required": false },
    "plans.study": { "facts": ["C-24"], "required": true },
    "contact.email": { "facts": ["C-25"], "required": true }
  },
  "lists": {
    "courses": [{ "key": "pp2", "fact": "C-06" }, { "key": "db", "fact": "C-07" }, { "key": "se", "fact": "C-08" }],
    "projects": [{ "key": "smartCampus", "fact": "C-20" }, { "key": "jobBoard", "fact": "C-17" }],
    "otherExperience": [{ "key": "cpp", "fact": "C-09" }]
  },
  "i18n": { "sameInAllLanguages": ["projects.items.smartCampus.title"] }
}
```

(Abridged: the real file lists all 27 facts and every block from `docs/content-inventory.md`.)

| Field | Rule |
|-------|------|
| `site.origin` | Public `https://` origin without `www.` and without trailing slash (NFR-05). Empty in draft builds (links then stay root-relative); required by the release gate. |
| `site.lastUpdated` | ISO date shown in the privacy statement, formatted per language with `Intl.DateTimeFormat`. |
| `site.languages` | Order and endonyms of the three languages (NFR-09). Endonyms live here once, so the untranslated-value test does not flag "English" in `kk.json`. |
| `facts[].id` | `C-` + two digits, unique, must exist in `docs/content-sources.md`. |
| `facts[].status` | `confirmed`, `draft` or `missing`, copied from `docs/content-sources.md`. |
| `facts[].values` | Language-neutral values only. URLs must use `https:`; `email` must match a plain address pattern; `progress` is `completed` or `inProgress`. |
| `blocks` | Key = path prefix in the language files. A text key depends on the facts of every block whose key is a prefix of it. `required: true` = release fails while a fact is not confirmed; `false` = block omitted in release. A block with no entry is not rendered (for example `activities.work`, C-15, omitted by default). |
| `lists` | Order of repeated entries; `key` selects the text under the page's `items`; `fact` is checked like an optional block. |
| `i18n.sameInAllLanguages` | Keys whose value may be identical in kk, ru and en (proper names). |

### 3.2 `content/{kk,ru,en}.json`

All three files have exactly this tree; values are strings or arrays of strings. Placeholders in braces are replaced at build or run time.

```json
{
  "site": { "name": "…" },
  "common": {
    "skipLink": "…", "opensExternal": "…", "draftMarker": "…", "draftBanner": "…", "draftBannerLabel": "…",
    "status": { "completed": "…", "inProgress": "…" }
  },
  "nav": {
    "label": "…", "home": "…", "education": "…", "projects": "…",
    "activities": "…", "plans": "…", "contact": "…", "menuOpen": "…", "menuClose": "…"
  },
  "switcher": { "label": "…" },
  "footer": { "copyright": "…", "license": "…", "contact": "…", "privacy": "…", "github": "…" },
  "meta": {
    "root": { "title": "…", "description": "…" },
    "home": { "title": "…", "description": "…" },
    "education": { "title": "…", "description": "…" },
    "projects": { "title": "…", "description": "…" },
    "activities": { "title": "…", "description": "…" },
    "plans": { "title": "…", "description": "…" },
    "contact": { "title": "…", "description": "…" },
    "notFound": { "title": "…", "description": "…" }
  },
  "errors": { "notFound": { "heading": "…", "text": "…", "homeLink": "…" } },
  "form": {
    "heading": "…", "note": "…", "submit": "…",
    "name": { "label": "…", "hint": "…" },
    "topic": { "label": "…", "options": { "study": "…", "project": "…", "other": "…" } },
    "message": { "label": "…", "hint": "…" },
    "validation": { "required": "…", "tooShort": "… {min} …", "tooLong": "… {max} …", "fixErrors": "…" },
    "status": { "opened": "…", "notConfigured": "…", "noClient": "…" },
    "mail": { "subject": "{topic}: {name}", "signature": "{name}" },
    "copy": { "button": "…", "done": "…" }
  },
  "root": { "prompt": "…" },
  "home": {
    "heading": "…", "intro": "…", "focusHeading": "…", "focus": "…",
    "cta": { "projects": "…", "contact": "…" }, "photo": { "alt": "…" }
  },
  "education": {
    "heading": "…",
    "university": { "heading": "…", "name": "…", "city": "…", "major": "…", "year": "…" },
    "school": { "heading": "…", "name": "…", "note": "…" },
    "courses": { "heading": "…", "intro": "…", "items": { "pp2": { "title": "…", "summary": "…" } } }
  },
  "projects": {
    "heading": "…", "intro": "…",
    "labels": { "tech": "…", "role": "…", "source": "…", "demo": "…" },
    "items": { "smartCampus": { "title": "…", "summary": "…", "role": "…" } },
    "other": { "heading": "…", "items": { "cpp": "…" } }
  },
  "activities": {
    "heading": "…", "intro": "…",
    "hobbies": { "heading": "…", "items": ["…"] },
    "achievements": { "heading": "…", "items": ["…"] },
    "extracurricular": { "heading": "…", "items": ["…"] }
  },
  "plans": { "heading": "…", "now": "…", "study": "…", "career": "…", "cta": "…" },
  "contact": {
    "heading": "…", "intro": "…",
    "email": { "label": "…" }, "github": { "label": "…" },
    "linkedin": { "label": "…" }, "telegram": { "label": "…" }
  },
  "privacy": { "heading": "…", "items": ["…"], "updated": "… {date}", "hostPolicy": "…" }
}
```

Keys of an optional block that is omitted (for example `contact.linkedin`) may be left out of all three files; if present they must be complete. Changes against `docs/content-inventory.md` v1, to be copied there by the student:

| Inventory v1 key | Design key | Reason |
|------------------|------------|--------|
| `lang.switcherLabel` | `switcher.label` | shared `switcher` group |
| `lang.names.kk`, `.ru`, `.en` | `profile.json` `site.languages[].endonym` | language-neutral (column N) |
| `contact.form.*` | `form.*` | shared `form` group, read by `contact.js` |
| `validation.*` | `form.validation.*` | belongs to the form |
| `contact.form.opened`, `.noClient` | `form.status.opened`, `.noClient` | - |
| `contact.mail.subject`, `.signature` | `form.mail.subject`, `.signature` | - |
| `contact.copy.*` | `form.copy.*` | - |
| `notFound.*` | `errors.notFound.*` | shared `errors` group; `meta.notFound` unchanged |
| `education.courses.pp2.*` | `education.courses.items.pp2.*` | same pattern as `projects.items` |
| `projects.other.items[]` | `projects.other.items.<key>` | each entry is tied to a fact (C-09 to C-12) through `lists.otherExperience` |
| - (new) | `home.focusHeading`, `education.university.heading`, `education.school.heading`, `privacy.hostPolicy` | visible headings in the ledger layout; link text to the host's privacy policy |
| - (new, iteration 1b) | `form.status.notConfigured`, `common.draftBannerLabel` | message when no contact address is configured (section 7.3); accessible name of the draft banner region (section 4.1) |

### 3.3 Example: Education page

`content/en.json` (excerpt; draft content for missing facts is `TODO`, which the gate rejects):

```json
"education": {
  "heading": "Education",
  "university": { "heading": "University", "name": "[C-02 name]", "city": "[C-02 city]", "major": "TODO C-03", "year": "TODO C-04" },
  "school": { "heading": "School", "name": "TODO C-05", "note": "TODO C-05" },
  "courses": {
    "heading": "Courses", "intro": "…",
    "items": {
      "pp2": { "title": "[C-06 title]", "summary": "[C-06 summary]" },
      "db": { "title": "[C-07 title]", "summary": "[C-07 summary]" },
      "se": { "title": "[C-08 title]", "summary": "[C-08 summary]" }
    }
  }
}
```

The Education template asks for keys and list entries; it never mentions a fact directly:
- `t('education.university.name')` → `blocks` says `education.university` needs C-02 (required, confirmed) → text rendered.
- `t('education.university.major')` → C-02 and C-03; C-03 is `missing` → the policy below applies.
- `list('courses', render)` → for each entry, `fact(entry.fact).values` gives `progress` and `repo`; the label comes from `common.status[progress]`; the entry is an optional block.

### 3.4 Fact references from templates

| Helper | Returns | Logs |
|--------|---------|------|
| `t(key)` | escaped text of `key` in the page language, or the policy result | facts behind `key`, page, language |
| `block(key, render)` | `render()` output, a marked version, or nothing | same |
| `fact(id)` | `{ status, values }` for language-neutral values (URLs, tech names, e-mail) | fact, page, language |
| `list(name, render)` | rendered entries of `profile.lists[name]` that pass the policy | each entry's fact |

### 3.5 Draft mode and release mode (FR-15, FR-16)

| Fact status in a block | `npm run build` (draft) | `npm run build:release`, required block | `npm run build:release`, optional block or list entry |
|------------------------|-------------------------|------------------------------------------|---------------------------------------------------------|
| `confirmed` | rendered | rendered | rendered |
| `draft` | rendered with a visible marker "`common.draftMarker` C-xx" and a dashed outline | gate problem | omitted, no heading left behind (FR-08) |
| `missing` | the C-ID is shown instead of the text, with the marker; never invented text (AC-19) | gate problem | omitted |

Draft builds also show a banner (`common.draftBanner`) at the top of every page, so a draft `dist/` uploaded by mistake is obvious. The banner is a `section` named by `common.draftBannerLabel` (on trilingual pages the three labels joined with ` / `), so it is a region landmark and all content stays inside landmarks (axe-core `region`). Release builds render nothing in its place.

Release gate problems (all collected, then exit code 1, `dist/` removed; AC-18, AC-20):
1. A required block uses a fact that is not `confirmed` (listed as fact, status, key, page, languages).
2. A value contains `TODO` in any content file.
3. A key is missing or empty in any language, array lengths differ, or placeholders differ.
4. A kk or ru value equals the en value and is not in `i18n.sameInAllLanguages` (NFR-09).
5. A page would render no content block in `main` besides the `h1` (for example Activities with C-21, C-22 and C-23 all unconfirmed).
6. `site.origin` is not a bare `https://` origin; the contact address (C-25) is not a valid address.
7. Two pages share a `<title>`.
8. A page exceeds the NFR-06 budget.
9. A rendered page contains a draft artefact: an element with class `fact-gap`, `draft-marker`, `unverified`, `unverified-inline` or `draft-banner`, or the `common.draftMarker` label ("Unverified" or its kk/ru text), listed with page and languages.

Example output:

```
Release gate: 2 problems. Nothing written to dist/.
  FACT  C-03  missing  education.university.major  page: education  langs: kk, ru, en
  KEY   kk    form.note  empty
```

## 4. Page and component structure

### 4.1 Shared layout (all 21 language pages)

```
body
├── a.skip-link -> #main                      common.skipLink, first focusable element
├── section.draft-banner [aria-label]         draft builds only; region landmark (common.draftBannerLabel)
├── header.site-header                        static, not sticky (focus never hidden, 2.4.11)
│   ├── nav.lang-switcher [aria-label]        switcher.label; 3 links (section 5.2)
│   └── div.bar
│       ├── a.site-name -> /{lang}/           site.name (C-01)
│       ├── button.menu-button [hidden]       revealed and wired by boot.js; shown below 48em; aria-expanded, aria-controls
│       └── nav#site-nav [aria-label]         nav.label; 6 links, aria-current="page"
├── main#main [tabindex=-1]                   one h1, then page components
└── footer.site-footer
    ├── links: Contact, Privacy (/{lang}/contact/#privacy), GitHub (C-26, external)
    └── footer.copyright (C-01), footer.license
```

DOM order equals visual order at every width: switcher strip, then site name, menu button, navigation. The Contact link is in the same place on every page (navigation and footer, 3.2.6). The root page and the root 404 page have no language of their own: they use a reduced layout (skip link, `main` with the language chooser, footer with three privacy links), each language block marked with `lang`.

### 4.2 Components

| Component | Content keys / facts | Notes | Used on |
|-----------|---------------------|-------|---------|
| Skip link | `common.skipLink` | visible on focus, moves focus to `main` (AC-16) | all |
| Language switcher | `switcher.label`, `site.languages` | section 5.2 | language pages, 404 |
| Site name | `site.name` (C-01) | link to the language's home | language pages |
| Menu button | `nav.menuOpen`, `nav.menuClose`, menu and close icons | icon + visible text, 44x44 px minimum | language pages |
| Main navigation | `nav.*` | 6 links, `aria-current="page"` | language pages |
| Ledger section | page `*.heading` keys | `section` labelled by its `h2`; on wide screens the `h2` sits in the left column | content pages |
| Call-to-action link | `home.cta.*`, `plans.cta` | link styled as a button | Home, Plans |
| Course item | `education.courses.items.*`, `common.status.*`; C-06 to C-08 | `h3`, status as text (not colour only), summary, repository link | Education |
| Project item | `projects.items.*`, `projects.labels.*`; C-16 to C-20 | `h2` title, 1-3 sentence summary, technology list, role, source link, demo link only if confirmed | Projects |
| Text list | `activities.*.items`, `projects.other.items` | plain `ul`, no images | Activities, Projects |
| External link | `common.opensExternal` | same tab; icon `aria-hidden`; visually hidden hint | Education, Projects, Contact, footer |
| Draft marker | `common.draftMarker` + C-ID | draft builds only | any |
| Contact details | `contact.*`; C-25, C-26 | address as text and `mailto:` link; GitHub; optional LinkedIn/Telegram; copy button (B-26, Could) | Contact |
| Contact form | `form.*` | `form[hidden][novalidate]`, revealed by `contact.js` (section 7.3) | Contact |
| Status region | `form.status.*`, `form.validation.fixErrors` | `role="status"` | Contact |
| Privacy statement | `privacy.*`; C-01, C-02 | `section#privacy`, outline from `docs/privacy-ethics.md` section 4 | Contact |
| Language chooser | `root.prompt` (all three files), `site.languages` | `h1` with three `lang` spans; three large links | Root, root 404 |
| Not-found message | `errors.notFound.*` | `h1`, text, link home | 404 pages |
| Footer | `footer.*` | trilingual privacy links on root pages | all |

### 4.3 Page composition (inside `main`)

| Page | Components in order | FR |
|------|---------------------|----|
| Root `/` | Language chooser (prompt in kk, ru, en; links to `/kk/`, `/ru/`, `/en/` with `lang` and `hreflang`; no flags) | FR-01 |
| Home | `h1` name; intro (C-01, C-02, C-03); call-to-action links to Projects and Contact; ledger section "focus" (`home.focusHeading`, `home.focus`); photo only if C-27 is confirmed, otherwise no image and no placeholder | FR-05 |
| Education | `h1`; section University (name, city, major, optional year); section School (name only); section Courses (intro, course items) | FR-06 |
| Projects | `h1`, intro; one project item per confirmed entry; section "Other experience" (text list) | FR-07 |
| Activities | `h1`, intro; sections Hobbies, Achievements, Extracurricular, each omitted in release without a confirmed fact | FR-08 |
| Plans | `h1`; now (C-08); study and career (C-24); call-to-action link to Contact | FR-09 |
| Contact | `h1`, intro; contact details; contact form + status region; privacy statement `#privacy` | FR-10, FR-11, FR-12 |
| 404 (per language) | not-found message with link to `/{lang}/`; shared layout with navigation (no `aria-current`) and a switcher that links to the other home pages | FR-02, FR-13 |
| Root 404 | not-found message in kk, ru, en; links to the three home pages, each in its own language | FR-13 |

## 5. Navigation and language switching

### 5.1 Main navigation (FR-04, AC-16, AC-17)

- Same six links in the same order on every language page; the current page has `aria-current="page"` and a visible underline bar (not colour only).
- Below 48em with JavaScript: `boot.js` has set `html.js` before first paint, so CSS collapses the list without a layout shift; the bar keeps a fixed height, so revealing the button moves nothing. The button toggles `aria-expanded` and its visible label (`nav.menuOpen` / `nav.menuClose`), closes on Escape and returns focus to the button.
- Without JavaScript: the button stays `hidden` and the links stay visible (they wrap).
- From 48em: the button is hidden by CSS and the links are always shown.

### 5.2 Language switcher (FR-02, AC-02)

Markup contract on `/ru/projects/`:

```html
<nav class="lang-switcher" aria-label="{switcher.label}">
  <ul>
    <li><a href="/kk/projects/" hreflang="kk" lang="kk" data-lang="kk">Қазақша</a></li>
    <li><a href="/ru/projects/" hreflang="ru" lang="ru" data-lang="ru" aria-current="true">Русский</a></li>
    <li><a href="/en/projects/" hreflang="en" lang="en" data-lang="en">English</a></li>
  </ul>
</nav>
```

- Plain links: switching works without JavaScript and keeps the same page (NFR-02).
- Endonyms only, no flags, no abbreviations; the current language is marked with `aria-current="true"` and a visible underline bar.
- On a 404 page the links point to `/kk/`, `/ru/`, `/en/`.

### 5.3 Alternate links (FR-14, AC-22)

In the `head` of `/ru/projects/` (`{origin}` = `site.origin`):

```html
<link rel="canonical" href="{origin}/ru/projects/">
<link rel="alternate" hreflang="kk" href="{origin}/kk/projects/">
<link rel="alternate" hreflang="ru" href="{origin}/ru/projects/">
<link rel="alternate" hreflang="en" href="{origin}/en/projects/">
<link rel="alternate" hreflang="x-default" href="{origin}/">
```

The root page lists `/kk/`, `/ru/`, `/en/` and `x-default` = `/`. 404 pages list the other languages' 404 documents and `x-default` = `/`, carry `<meta name="robots" content="noindex">` and have no canonical link.

### 5.4 Root chooser and remembered language (FR-01, FR-03, AC-03)

- Storage key: `preferredLang`. Allowed values: `kk`, `ru`, `en`.
- Write: `site.js` listens for clicks on `a[data-lang]` (root chooser and every switcher) and calls `localStorage.setItem('preferredLang', lang)` inside `try/catch`. It never calls `preventDefault`, so navigation happens even if storage fails. Visiting a language URL directly stores nothing: only an explicit choice is remembered.
- Read: `root.js` runs in the root page `head` before first paint:
  1. Read `preferredLang` inside `try/catch` (blocked storage = no value).
  2. Value is exactly `kk`, `ru` or `en`: `location.replace('/' + value + '/')`, so Back does not return to `/` and loop.
  3. Any other value: remove the key and show the chooser.
  4. No value: show the chooser.
- Only `/` forwards. Deep links such as a shared `/en/projects/` are never redirected.

### 5.5 Without JavaScript

All 23 pages are complete HTML; navigation and switcher are links; `/` shows the chooser; the contact form stays hidden and the address and GitHub link are visible (AC-11). Only menu collapsing, language memory and the form need JavaScript (NFR-08).

## 6. Storage approach

| Where | What | Written by | Lifetime | Disclosed |
|-------|------|------------|----------|-----------|
| Git repository | `content/*.json`, templates, assets | the student | versioned | `README.md` |
| `dist/` and `htdocs/` | generated static files, no visitor data | build, student upload | until the next upload | - |
| Visitor's `localStorage` | one key `preferredLang` = `kk`, `ru` or `en` | `site.js`, only after a language-link click | until the visitor clears site data | privacy statement item 4 |
| Cookies | none from the site's own files; `document.cookie` is never written | - | - | privacy statement item 2 |
| Server | nothing: no PHP, database, form handler or log of our own | - | - | privacy statement item 3 |
| Host (outside our control) | InfinityFree security system: a JavaScript challenge that sets a `__test` cookie for non-verified clients; server logs with IP addresses | InfinityFree | host policy | privacy statement item 5, with a link to InfinityFree's privacy policy (`privacy.hostPolicy`); wording follows what is observed at launch (B-23, P-13) |

No `sessionStorage`, IndexedDB, Cache API or service worker. The contact form keeps its values only in the page's DOM.

## 7. Security and dependability

### 7.1 `.htaccess` plan (B-20, B-21)

Generated by `src/server-files.mjs`. Root `dist/.htaccess` (about 1.5 kB of the 10 kB limit):

```apache
# 1. One public origin over HTTPS (the host does not enforce HTTPS; its certificate does not cover www.)
RewriteEngine On
RewriteCond %{HTTP_HOST} ^www\.(.+)$ [NC]
RewriteRule ^ https://%1%{REQUEST_URI} [L,R=301]
RewriteCond %{HTTP:X-Forwarded-Proto} !https
RewriteCond %{HTTPS} off
RewriteCond %{HTTP:CF-Visitor} !{"scheme":"https"}
RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]

# 2. Errors, listing, charset
ErrorDocument 404 /404.html
Options -Indexes
AddDefaultCharset utf-8

# 3. Security headers and caching (only where mod_headers is available)
<IfModule mod_headers.c>
  Header always set Content-Security-Policy "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; upgrade-insecure-requests; require-trusted-types-for 'script'"
  Header always set X-Content-Type-Options "nosniff"
  Header always set Referrer-Policy "strict-origin-when-cross-origin"
  Header always set X-Frame-Options "DENY"
  Header always set Permissions-Policy "camera=(), microphone=(), geolocation=(), payment=()"
  Header always set Cross-Origin-Opener-Policy "same-origin"
  <FilesMatch "\.html$">
    Header set Cache-Control "no-cache"
  </FilesMatch>
  <FilesMatch "\.(css|js)$">
    Header set Cache-Control "public, max-age=31536000, immutable"
  </FilesMatch>
  <FilesMatch "\.(svg|png)$">
    Header set Cache-Control "public, max-age=604800"
  </FilesMatch>
</IfModule>
```

Per-language files `dist/kk/.htaccess`, `dist/ru/.htaccess`, `dist/en/.htaccess` contain one line each, for example `ErrorDocument 404 /kk/404.html`. They hold no rewrite directives, so the root redirect rules still apply inside the folders. A request for `/kk/no-such-page/` gets status 404 with `kk/404.html` (AC-14); `/no-such-page` gets `404.html` (AC-15).

- **HTTPS snippet source.** `docs/hosting-notes.md` records that a redirect is needed (forum t/49322) but not its text. The block above is the redirect pattern InfinityFree's knowledge base gives (it also checks proxy headers to avoid a redirect loop); the student compares it with t/49322 before upload.
- **HSTS** is left out of version 1: if the host's automatic certificate lapsed, HSTS would lock visitors out. It can be added with a short `max-age` after the launch checks.
- **Caching.** CSS and JS URLs carry `?v=<content hash>`, so they can be cached for a year; HTML is revalidated on every visit, so a new upload is visible at once.
- **Rollout and verification.** Upload with sections 1 and 2 first and check the 301 and 404 statuses; then add section 3. If any page answers 500 (directive not allowed), remove that directive, keep the meta CSP (section 7.2) and record the gap as a limitation (NFR-08). The host's JavaScript challenge blocks curl, so statuses and headers are read from the browser's network panel or a headless browser (B-23).

### 7.2 Content-Security-Policy without inline code

- No inline `<script>`, no inline event handlers, no `style` attributes, no `<style>` elements; icons use presentation attributes and CSS classes only. The policy therefore needs no hashes or nonces (D-07).
- Every page also carries the same policy in `<meta http-equiv="Content-Security-Policy">` as the first element after the charset, minus `frame-ancestors` (not allowed in meta). It protects the pages even if `Header` is unavailable on the host.
- `connect-src` falls back to `'none'`: scripts cannot send data anywhere. `form-action 'none'`: the form can never be submitted to a server, even if `contact.js` fails after revealing it.
- `require-trusted-types-for 'script'` makes Chromium reject `innerHTML`-style sinks, enforcing the "textContent only" rule (NFR-05).
- Template escaping: `src/html.mjs` escapes `& < > " '` in every value from the content files; URLs from `profile.json` must use `https:` (or `mailto:` built from the validated address).

### 7.3 Contact form: validation and `mailto:` encoding (FR-10, FR-11, AC-09, AC-10)

| Field | Control | Normalisation | Rule | Message keys |
|-------|---------|---------------|------|--------------|
| Name | `input type="text"`, `autocomplete="name"`, `maxlength="80"`, `required` | trim; collapse whitespace; remove control characters | 2 to 80 characters | `form.validation.required`, `.tooShort`, `.tooLong` |
| Topic | `fieldset` with `legend` and three radio buttons (`study`, `project`, `other`) | - | exactly one of the three values | `form.validation.required` |
| Message | `textarea`, `maxlength="1000"`, `required` | trim; line breaks to CRLF; remove control characters except line breaks | 10 to 1000 characters | `form.validation.required`, `.tooShort`, `.tooLong` |

- Lengths count Unicode code points (`[...value].length`), so Kazakh and Russian letters count as one.
- The form has `novalidate`: browser bubbles would appear in the browser's language, not the page's (NFR-09). `required` and `maxlength` stay for semantics.
- Messages reach the script through `data-` attributes rendered at build time from `form.validation.*` and `form.status.*`; the script fetches nothing.
- On submit with errors: no navigation; each invalid field gets `aria-invalid="true"` and an error text (set with `textContent`) referenced by `aria-describedby`; the status region shows `form.validation.fixErrors`; focus moves to the first invalid field. After the first submit, fields re-validate on input.
- On valid submit, `buildMailto()`:
  1. Recipient: the C-25 address from `data-to`, validated at build time and inserted unencoded. `buildMailto()` throws unless it is exactly one plain address; an empty value is never accepted.
  2. Subject: `form.mail.subject` with `{topic}` (the selected option's label) and `{name}` replaced by `split/join`, so `$` sequences in input stay literal, then `encodeURIComponent`.
  3. Body: message + CRLF CRLF + `form.mail.signature`, then `encodeURIComponent`.
  4. URL: `mailto:` + address + `?subject=` + subject + `&body=` + body. `encodeURIComponent` encodes `& = ? # %` and line breaks, so input such as `&cc=x@example.com` stays inside the body and cannot add recipients or headers.
  5. Testability hook: the form dispatches a bubbling, cancellable `CustomEvent` named `contact:mailto` (exported as `MAILTO_EVENT`) with `detail.url`. Nothing on the site listens to it, so visitors see no difference. A test reads the URL and calls `preventDefault()`, which stops only the navigation; the status message stays as for a visitor.
  6. Unless the event was cancelled: `location.href = url`. No `fetch`, no form submission, no request to the web server.
- No contact address configured (`data-to` empty; possible only in draft builds, because the release gate requires C-25): on a valid submit the status region shows `form.status.notConfigured`; no `mailto:` URL is composed, no event is dispatched and nothing navigates.
- After opening, the status region shows `form.status.opened`, which repeats the visible address for the case that no mail program opened (FR-11). `form.status.noClient` is the text next to the always-visible address.
- Length risk (R-04): a percent-encoded Kazakh or Russian letter takes 6 characters, so 1000 letters become about 6000 URL characters. The R-04 test with two mail programs decides whether the 1000-character limit holds.

### 7.4 Other controls

- No secrets in the repository: the site has none; FTP credentials stay in a password manager; `.env` is git-ignored (P-07, R-09).
- No runtime dependencies; `npm audit` on dev dependencies before release.
- External links are plain links in the same tab; `Referrer-Policy` sends only the origin.
- Linked repositories are linked only after the repository check (B-19, P-14).

### 7.5 Graceful failure (NFR-10)

| Failure | Behaviour |
|---------|-----------|
| JavaScript disabled or blocked | All content readable; navigation expanded; `/` shows the chooser; form hidden; address and GitHub visible (AC-11). |
| `localStorage` blocked or throws | Caught; links still navigate; `/` shows the chooser. |
| Stored value invalid | Ignored and removed; chooser shown (AC-03). |
| No mail program, or webmail user | Status message plus the visible address and `mailto:` link (FR-11). |
| CSS not loaded | Semantic HTML in reading order, skip link, lists and headings remain usable. |
| Unknown URL | Language-specific or trilingual 404 page with status 404 (FR-13). |
| `.htaccess` directive not supported | Directive removed after the 500 check; meta CSP still applies; limitation recorded. |
| Host challenge blocks non-browser tools | HTML validation, link and axe checks run on the local build; deployed checks run in a browser (R-03). |
| Host outage or account deactivation | Re-upload the archived release, or rebuild from the tag; the site is static and portable to any static host. |

### 7.6 Backups and reproducibility

- Source, content, docs and diagram sources on GitHub; the uploaded version is tagged (for example `v1.0.0`, B-25).
- `npm run build:release` on the tag reproduces the uploaded files (deterministic build, section 2.1); the launch check compares file hashes (NFR-10).
- The uploaded `dist/` is also kept as a zip outside git (`*.zip` is git-ignored). InfinityFree is not a backup.

## 8. Visual design

### 8.1 Direction: "Ledger"

A restrained, typographic design built for this site:
- Warm paper and ink neutrals with one clay accent; no gradients, shadows, stock images, avatars or illustrations.
- On wide screens each section's `h2` sits in a narrow left column, separated from the text by a thin vertical rule, like entries in a ledger. Content runs in one column of at most 68 characters.
- Metadata (technologies, repository paths, draft markers) is set in the system monospace face, small, with letter spacing.
- No hero banner, no animated typing, no dark-navy-and-neon palette. Wireframes: `docs/wireframes/`.

### 8.2 Colour tokens

Contrast ratios computed with the WCAG 2.x formula against `--bg` and `--surface`.

| Token | Light | Ratio bg / surface | Dark | Ratio bg / surface | Use |
|-------|-------|--------------------|------|--------------------|-----|
| `--bg` | `#FAF8F4` | - | `#171615` | - | page |
| `--surface` | `#F1EDE5` | - | `#22201E` | - | switcher strip, cards, inputs |
| `--text` | `#1F1E1C` | 15.70 / 14.27 | `#EDE9E2` | 14.93 / 13.42 | body text, headings |
| `--text-muted` | `#57534C` | 7.21 / 6.55 | `#B5AFA5` | 8.30 / 7.45 | hints, metadata |
| `--border` | `#857F75` | 3.74 / 3.40 | `#7E786F` | 4.13 / 3.71 | input borders, rules (UI 3:1) |
| `--accent` | `#9A3B17` | 6.57 / 5.97 | `#EE9F75` | 8.48 / 7.62 | links, current-page bar, primary button |
| `--accent-hover` | `#7A2D10` | 8.96 / 8.14 | `#F6BC9C` | 10.84 / 9.74 | hover |
| `--on-accent` | `#FFFFFF` | 6.97 on accent | `#171615` | 8.48 on accent | primary button text |
| `--focus` | `#1D5FAE` | 6.00 / 5.45 | `#8FBBF3` | 9.10 / 8.17 | focus outline |
| `--error` | `#A3261A` | 6.95 / 6.31 | `#FF8E80` | 8.12 / 7.29 | field errors (always with text) |
| `--draft-bg` / `--draft-text` | `#FBE9A6` / `#4F3D00` | 8.65 | `#3E3204` / `#FFE28A` | 9.92 | draft markers and banner |

Accent against body text is only 2.39 (light) and 1.76 (dark), so links are always underlined (WCAG 1.4.1). The dark scheme applies under `prefers-color-scheme: dark`; `color-scheme: light dark` makes form controls match.

### 8.3 Typography

- `--font-sans`: `system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", "Helvetica Neue", Arial, sans-serif`. These cover Kazakh (ә ғ қ ң ө ұ ү һ і) and Russian letters; checked on the deployed site (NFR-09, B-23).
- `--font-mono`: `ui-monospace, "Cascadia Mono", "SF Mono", Menlo, Consolas, "Liberation Mono", monospace`, only for Latin metadata (technology names, paths, C-IDs).
- No web fonts (NFR-06).

| Token | Size | Line height | Use |
|-------|------|-------------|-----|
| `--step--1` | 0.875rem (14 px) | 1.5 | metadata, footer, hints |
| `--step-0` | 1rem (16 px) | 1.6 | body |
| `--step-1` | 1.25rem (20 px) | 1.35 | `h3`, project titles on narrow screens |
| `--step-2` | 1.5625rem (25 px) | 1.25 | `h2` |
| `--step-3` | `clamp(1.75rem, 1.3rem + 1.8vw, 2.4375rem)` (28-39 px) | 1.15 | `h1` |

Weights 400 and 700. Long Kazakh and Russian words wrap with `overflow-wrap: break-word` (NFR-01).

### 8.4 Spacing, layout, breakpoints

- Spacing scale (4 px base): `--space-1` 0.25rem, `--space-2` 0.5rem, `--space-3` 0.75rem, `--space-4` 1rem, `--space-5` 1.5rem, `--space-6` 2rem, `--space-7` 3rem, `--space-8` 4rem.
- Container: max 72rem; side gutters 1rem (base), 2rem (from 48em), 4rem (from 80em). Radius 4 px; borders 1 px.
- Breakpoints, mobile-first, in `em` so they follow zoom (400 % zoom of 1280 px = mobile layout, NFR-01):

| Min width | Layout |
|-----------|--------|
| base (320 px+) | switcher strip full width; bar with site name and menu button; navigation panel; single column; stacked call-to-action links |
| 30em (480 px) | call-to-action links side by side |
| 48em (768 px) | menu button hidden; navigation inline, wraps if needed |
| 64em (1024 px) | ledger layout: `h2` column 12rem + vertical rule + text column |
| 80em (1280 px) | wider gutters |

- Targets: menu button, switcher and navigation links at least 44 px high below 48em and at least 32 px from 48em (2.5.8 needs 24).
- Focus: `outline: 3px solid var(--focus); outline-offset: 2px` on every interactive element; never removed. The header is not sticky, so nothing covers focus (2.4.11).

### 8.5 Motion (B-27, Could)

- Links: underline thickness 1 px to 2 px on hover, 120 ms.
- Menu panel: opacity and a 4 px vertical offset, 150 ms ease-out.
- In-page jumps (`#main`, `#privacy`): `scroll-behavior: smooth`.
- No page-load animation, parallax or autoplay (keeps LCP and CLS within NFR-06).
- `@media (prefers-reduced-motion: reduce)`: all transitions and animations off, `scroll-behavior: auto` (NFR-03).

## 9. Design decisions

### D-01. Static generation at build time (fixed)

- **Options:** (a) own dependency-free Node.js build script writes complete HTML per language; (b) client-side i18n: one HTML set, JavaScript loads JSON and swaps text; (c) PHP includes per request on InfinityFree; (d) a static site generator (Eleventy, Hugo, Astro).
- **Choice:** (a).
- **Trade-offs:** Every page is complete without JavaScript, with the correct `lang`, title, description and alternates per URL; the release gate runs before anything is published; no runtime or framework dependencies; fast first paint. In exchange, every text change needs a rebuild and re-upload, the build script and its tests are our own code to maintain, and templates written as JavaScript functions are less readable than a template language. (b) would break no-JS reading, metadata per URL and search indexing; (c) is excluded by CON-03; (d) adds dependencies against CON-05.
- **Serves:** FR-14, FR-15, FR-16, NFR-06, NFR-07, NFR-08, NFR-10, CON-03, CON-05.

### D-02. Per-language folders with identical slugs (fixed)

- **Options:** (a) `/kk/`, `/ru/`, `/en/` folders with the same slugs; (b) one page set with `?lang=` parameter; (c) language subdomains; (d) same URL with cookie or `Accept-Language` negotiation.
- **Choice:** (a).
- **Trade-offs:** Each language version has a stable, shareable URL; the switcher is three plain links found by swapping the first path segment; `hreflang` and per-language 404 pages (`ErrorDocument` per folder) work. In exchange, every page exists three times, and slugs are English in all languages (no localized slugs). (b) needs JavaScript or server code to choose text and gives one URL three contents; (c) needs extra subdomains and certificates; (d) needs server code and cookies (CON-03, CON-04) and breaks shared links.
- **Serves:** FR-02, FR-13, FR-14, NFR-02, NFR-09, AC-02, AC-14.

### D-03. Contact through a `mailto:` composer (fixed)

- **Options:** (a) validate in the browser and open a `mailto:` URL; (b) PHP form with `mail()` on InfinityFree; (c) third-party form service; (d) show the address only.
- **Choice:** (a), with (d) always present as the fallback.
- **Trade-offs:** No visitor data reaches any server, no server code, no third-party processor, and the strict CSP (`connect-src 'none'`, `form-action 'none'`) still holds. In exchange, the visitor needs a configured mail program (webmail-only visitors fall back to the visible address), delivery cannot be confirmed, long Cyrillic or Kazakh messages may hit URL length limits (R-04), and the address is visible to scrapers (P-02). (b) is severely restricted on the host and would process and store visitor data (B-30); (c) adds an external domain, a data processor, possible cookies and CSP exceptions (CON-04).
- **Serves:** FR-10, FR-11, NFR-04, NFR-05, CON-03, CON-04.

### D-04. Plain CSS with custom properties

- **Options:** (a) one hand-written stylesheet with design tokens as custom properties; (b) Tailwind CSS; (c) Bootstrap; (d) a classless framework such as Pico.css.
- **Choice:** (a).
- **Trade-offs:** Fits the 25 KB CSS budget, needs no build tool or dependency, gives an original look (lower similarity risk, R-07) and full control over contrast, focus and target sizes. In exchange, there are no ready-made components, consistency depends on discipline with tokens, and cross-browser testing of our own CSS is our work. (b) needs a dev dependency and a build step and puts long class lists into templates; (c) ships far more CSS than the budget allows and produces a common look; (d) is light but its defaults would need overriding for the ledger layout.
- **Serves:** NFR-01, NFR-03, NFR-06, NFR-07, CON-05, R-07.

### D-05. Fact registry with block dependencies and a release gate

- **Options:** (a) status per fact in `profile.json`, a `blocks` map from text keys to facts, checked by the build; (b) mark unverified text inside the language files (for example `TODO`); (c) manual review only.
- **Choice:** (a), with `TODO` also rejected.
- **Trade-offs:** A draft or missing fact cannot reach a release build, gaps are visible in draft builds, and confirming a fact is a one-line change. In exchange, the `blocks` map must be kept in step with the text: a sentence could mention a fact the map does not list, so the student still reads every page before release. The required/optional flag also reconciles FR-08 (omit unconfirmed Activities headings) with FR-16 (fail on unconfirmed facts).
- **Serves:** FR-08, FR-15, FR-16, CON-06, NFR-07, R-01, R-08, P-05.

### D-06. Remember only an explicit language choice, apply it only on `/`

- **Options:** (a) store the clicked language in `localStorage`, forward only from `/`; (b) detect from `Accept-Language` or IP; (c) cookie; (d) no memory.
- **Choice:** (a).
- **Trade-offs:** The visitor stays in control, shared deep links are never redirected, one storage key only, and everything works without JavaScript. In exchange, the first visit always costs one click, the forward from `/` happens after the root HTML arrives (one extra request), and visitors with blocked storage get no memory. (b) is excluded (B-35); (c) is excluded by CON-04 and would travel to the server.
- **Serves:** FR-01, FR-03, AC-03, NFR-04, AC-13.

### D-07. No inline code; CSP in a header with a meta fallback

- **Options:** (a) external scripts and styles only, CSP from `.htaccess` plus the same policy in a meta tag; (b) inline critical CSS and scripts allowed through hashes or nonces; (c) no CSP.
- **Choice:** (a).
- **Trade-offs:** Strong XSS defence that needs no per-build hashes and survives a host that rejects `Header`. In exchange, two tiny blocking scripts (`boot.js`, `root.js`) cost a request each, all styling must use classes, and `frame-ancestors` only works if the header works. Nonces are impossible on static hosting; hashes would change with every edit.
- **Serves:** NFR-05, NFR-06 (CLS), FR-03, FR-04, AC-21.

### D-08. Appearance follows the operating system: system fonts, no theme toggle

- **Options:** (a) `prefers-color-scheme` and a system font stack; (b) a light/dark toggle stored in `localStorage`; (c) self-hosted web fonts.
- **Choice:** (a).
- **Trade-offs:** No font bytes, no second storage key, Kazakh glyphs from OS fonts that support them. In exchange, typography differs between Windows, macOS, iOS and Android, visitors cannot override the scheme on the site, and glyphs must be checked on real devices. (b) would break "at most one `localStorage` key" (NFR-04); (c) conflicts with the zero web-font budget (NFR-06).
- **Serves:** NFR-03, NFR-04, NFR-06, NFR-09.

## 10. Reuse and licenses

Nothing third-party is shipped to visitors.

| Component | Used for | Shipped | License |
|-----------|----------|---------|---------|
| Runtime libraries | none | - | - |
| System fonts | text rendering on the visitor's device | no (not distributed) | OS vendors' licenses |
| Icons `menu`, `close`, `external`, `mail`, `favicon` | UI icons, favicon | yes | self-made; MIT according to `LICENSE` (the inventory still says "to be stated") |
| `assets/css`, `assets/js`, `src/`, `scripts/`, `tests/` | site code and build | CSS/JS yes | MIT (`LICENSE`) |
| `content/*.json`, any photo | site text | yes | all rights reserved (`LICENSE`) |
| Node.js 22+ and built-in modules (`node:test`, `node:fs`, `node:crypto`, `node:http`, global `WebSocket`) | build, tests, local server | no | MIT (Node.js license) |
| axe-core (dev dependency, if used) | accessibility checks injected into the headless browser in `npm run test:browser` | no | MPL-2.0 |
| Microsoft Edge or Google Chrome (installed) | headless browser tests over CDP, Lighthouse | no | proprietary, not distributed |
| Lighthouse (built into Chrome DevTools) | performance and accessibility scores at launch | no | Apache-2.0 |
| W3C Nu HTML Checker (web service or `vnu.jar`) | HTML validation of the local build | no | MIT |
| Mermaid | rendering of `docs/diagrams/*.mmd` by GitHub or an editor; not installed in the project | no | MIT |
| InfinityFree | hosting service | - | InfinityFree terms of service and privacy policy |

Any dev dependency is listed in `README.md` with its reason and license (CON-05). Logos (KBTU, GitHub, nFactorial, InfinityFree, Railway) and flags are not used.

## 11. Requirement coverage

| Requirement | Design sections |
|-------------|-----------------|
| FR-01, FR-03 | 1, 4.3, 5.4, D-06 |
| FR-02 | 4.1, 5.2 |
| FR-04 | 4.1, 5.1, 8.4 |
| FR-05 to FR-09 | 3.5, 4.3 |
| FR-10, FR-11 | 4.3, 7.3, D-03 |
| FR-12 | 4.1, 6 |
| FR-13 | 1, 7.1 |
| FR-14 | 1, 5.3 |
| FR-15, FR-16 | 2.1, 3.5, D-05 |
| NFR-01 | 8.3, 8.4 |
| NFR-02 | 4.1, 5.2 |
| NFR-03 | 4.1, 5.1, 8.2, 8.4, 8.5 |
| NFR-04 | 6, 7.2, D-06, D-08 |
| NFR-05 | 7.1, 7.2, 7.3, 7.4 |
| NFR-06 | 2.2, 7.1, 8.3, D-07 |
| NFR-07 | 2.3, 3 |
| NFR-08 | 2.2, 5.5, 7.1 |
| NFR-09 | 3.1, 3.5, 8.3 |
| NFR-10 | 2.1, 7.5, 7.6 |

## 12. Open points for checkpoint #02

1. Content keys: this design groups shared text under `switcher`, `form` and `errors` (table in 3.2); `docs/content-inventory.md` v1 still uses `lang.*`, `contact.form.*`, `validation.*` and `notFound.*`.
2. FR-08 omits unconfirmed Activities headings while FR-16 fails on unconfirmed facts and section 6 of the requirements lists C-21 to C-23 as blockers. Design: optional blocks plus the "no empty page" gate rule (3.5).
3. Root `/` and root 404 have no language of their own: they get no main navigation (FR-04) and the chooser serves as the switcher (FR-02). `<html lang="kk">` (first language in site order) with `lang` on every block.
4. FR-14 alternates on 404 pages: design points them to the other 404 documents and adds `noindex`.
5. The privacy outline's "Last updated: build date" would break the reproducible build (NFR-10); design uses `site.lastUpdated` from `profile.json`.
6. NFR-04 expects an empty `document.cookie`; on the deployed site the host's `__test` cookie (P-13) may appear. Deployed tests must tell it apart from the site's own cookies.
7. R-04: 1000 Kazakh or Russian characters become about 6000 URL characters; the mail-program test may force a lower limit.
8. `docs/hosting-notes.md` contains no HTTPS redirect snippet; the one in 7.1 must be checked against forum t/49322.
9. `LICENSE` already puts `assets/icons/` under MIT; `docs/content-inventory.md` still says "to be stated".
