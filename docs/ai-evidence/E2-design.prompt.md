You are the software designer for a student's three-language personal website (KBTU Software Engineering, TSIS #01). Work only inside C:\DDisk\Programming\Codes\tsis01-personal-site. Do not write site code (no HTML/CSS/JS of the site) and do not run git.

Read first:
- docs/requirements.md (FR-01..FR-16, NFR-01..NFR-10, US-01..US-10, AC-01..AC-22) - the design must satisfy these IDs.
- docs/content-inventory.md and docs/privacy-ethics.md - content blocks, keys and privacy rules.
- docs/hosting-notes.md - InfinityFree facts (Apache .htaccess, automatic HTTPS that is not enforced, anti-bot JS challenge for non-browser clients, limits).
- AGENTS.md - conventions and commands.

Fixed decisions (do not change, but document their trade-offs):
- Static output generated at build time by a dependency-free Node.js 22+ script (`src/build.mjs`) from `content/profile.json` (language-neutral facts with status) and `content/{kk,ru,en}.json` (all human-language text, identical keys) using template functions in `src/` - no framework, no bundler, no runtime dependencies.
- URL scheme /kk/, /ru/, /en/ with identical slugs (/, education/, projects/, activities/, plans/, contact/), each page an `index.html` in its folder; root `/index.html` language chooser; `/404.html` trilingual plus `/kk/404.html` etc.
- Contact form composes a `mailto:` in the browser (nothing stored server-side).

Produce exactly these files:

1. docs/design.md with sections:
   a. Sitemap (also as a Mermaid flowchart in the file) and the full URL table (23 pages) with page titles per language key.
   b. Architecture: build pipeline (inputs -> build -> dist -> upload), runtime (browser only), module list for `src/` and `assets/` with one-line responsibilities, and the folder tree of the repository.
   c. Content model: the exact JSON shape of `content/profile.json` (facts with `id` C-xx, `status`, language-neutral values such as URLs and technology names) and of `content/{lang}.json` (nested keys per page plus shared `nav`, `switcher`, `footer`, `form`, `meta`, `errors`), with a short example for one page; how a template references a fact and how draft mode / release mode treat non-confirmed facts (FR-15, FR-16).
   d. Page/component structure: shared layout (skip link, header with name + nav + language switcher + menu button, main, footer with privacy link), and the components each page uses.
   e. Navigation and language switching: switcher markup (links with hreflang and lang attributes, aria-current), `<link rel="alternate" hreflang>` incl. x-default, root chooser behaviour with localStorage (FR-03, AC-03), no-JS behaviour.
   f. Storage approach: content at build time, `localStorage` key and allowed values, no cookies, no server storage; what the host itself sets (`__test` cookie) and how it is disclosed.
   g. Security and dependability: `.htaccess` plan (HTTPS redirect snippet from hosting-notes, per-language ErrorDocument 404, security headers incl. a strict Content-Security-Policy compatible with no inline scripts/styles, caching), input validation rules for the form (client side, mailto encoding), graceful failure (NFR-10), backups.
   h. Visual design: an original, restrained design direction (do not imitate any existing personal site), design tokens (colors with contrast ratios for light and dark schemes, type scale with system font stack, spacing, breakpoints), and motion (subtle, disabled under prefers-reduced-motion).
   i. Design decisions: at least 4 decisions D-01.. each with options considered, choice, trade-offs and the requirement IDs it serves (include: static generation vs client-side i18n; per-language folders vs query parameter; mailto composer vs server-side PHP form vs third-party form service; plain CSS vs a CSS framework).
   j. Reuse and licenses: every reused component (libraries, icons, fonts, dev tools) with license; prefer none at runtime.
2. docs/diagrams/sequence-language-and-contact.mmd - Mermaid sequenceDiagram: visitor opens /, root chooser with stored language, switches language on a content page, then submits the contact form (invalid then valid) leading to the mail client.
3. docs/diagrams/components.mmd - Mermaid flowchart (or classDiagram) of build-time and run-time components: content files, profile facts, templates, build script, release gate, dist output, .htaccess, browser scripts (nav, language memory, form validation), host.
4. docs/diagrams/use-cases.mmd - Mermaid flowchart showing actors (visitor, recruiter/teacher, student-maintainer) and their use cases.
5. docs/wireframes/desktop-home.svg, docs/wireframes/mobile-home.svg, docs/wireframes/desktop-content-page.svg, docs/wireframes/mobile-contact.svg - low-fidelity grey-box wireframes (plain SVG, labelled boxes, system font, viewBox widths 1280 and 360), showing header/nav/switcher, main blocks and footer; the mobile ones show the menu button.

Rules: English; concise; no invented biography facts (use C-IDs as placeholders in examples); all IDs must match docs/requirements.md; Mermaid must be valid syntax (keep labels free of characters that break Mermaid parsing such as unescaped parentheses inside node labels - use quotes). Do not modify other files.

When done, reply with the list of files written, the decision IDs with one-line summaries, and any requirement you found ambiguous or conflicting. Keep the reply under 300 words.
