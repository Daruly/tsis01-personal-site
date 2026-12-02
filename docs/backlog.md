# Backlog and iteration plan (TSIS #01)

Version 1. Requirement IDs refer to `docs/requirements.md`; fact IDs (C-) to `docs/content-sources.md`.

## Conventions

- **Priority (MoSCoW):** Must = required by the brief or needed for a safe release; Should = expected, but the release can go without it; Could = only if time is left; Won't = out of scope for this release.
- **Estimate:** story points (SP) on the scale 1, 2, 3, 5, 8. 1 SP is roughly one focused hour, including review of AI output.
- **Owner:** "student" = only the student can do it (facts, accounts, upload, sign-off, user test); "student + AI" = AI assistant drafts, student reviews and commits.
- **Done** when the item's ACs pass in automated or recorded manual tests, the acceptance summary in `AGENTS.md` holds, and the change is committed with a Conventional Commit message.
- IDs are stable. Items are never renumbered; dropped items stay with status "withdrawn".

## Backlog

### Iteration 1: requirements, design, first generated version, automated tests

| ID | Item | MoSCoW | FR / NFR | US | SP | Owner |
|----|------|--------|----------|----|----|-------|
| B-01 | Requirements: audience, scope, constraints, risks, FR/NFR, user stories with AC, coverage table | Must | all | all | 3 | student + AI |
| B-02 | Privacy and ethics classification, risk assessment, content inventory | Must | FR-12, NFR-04 | US-06, US-09 | 3 | student + AI |
| B-03 | Design: sitemap, desktop and mobile wireframes, use-case or sequence diagram, component diagram (Mermaid or PlantUML source), language-switching and storage approach, at least 2 design decisions with trade-offs | Must | FR-01 to FR-14 | all | 5 | student + AI |
| B-04 | Content model: `content/{kk,ru,en}.json` with identical keys, `content/profile.json` with fact status; first texts from confirmed facts only | Must | FR-15, NFR-07, NFR-09 | US-09 | 3 | student + AI |
| B-05 | Build script: 23 pages with identical slugs, root page, per-language and root 404 pages, metadata and `hreflang` | Must | FR-01, FR-13, FR-14, FR-15 | US-01, US-07, US-10 | 5 | student + AI |
| B-06 | Shared layout: header, navigation with mobile menu, language switcher, footer, skip link; mobile-first CSS with dark scheme and reduced motion | Must | FR-02, FR-04, NFR-01, NFR-03 | US-01, US-08 | 5 | student + AI |
| B-07 | Content pages: Home, Education, Projects, Activities, Plans | Must | FR-05 to FR-09 | US-02, US-03, US-04 | 5 | student + AI |
| B-08 | Contact page: form, localized validation, `mailto:` composition, no-JS fallback, privacy statement | Must | FR-10, FR-11, FR-12, NFR-05 | US-05, US-06 | 5 | student + AI |
| B-09 | Language memory in `localStorage` and forwarding from `/` | Should | FR-03 | US-01 | 2 | student + AI |
| B-10 | Release gate: refuse `draft`/`missing` facts, `TODO`, missing or empty keys | Must | FR-16 | US-09 | 3 | student + AI |
| B-11 | Unit tests (Node built-in test runner): content parity, untranslated values, validation rules, `mailto:` encoding, build output, release gate | Must | FR-10, FR-15, FR-16, NFR-09 | US-05, US-09 | 3 | student + AI |
| B-12 | Browser tests (headless Edge or Chrome over CDP): navigation, switcher, three viewports, axe-core, cookies and third-party requests, form; first AC -> test traceability table | Must | NFR-01, NFR-03, NFR-04 | US-01, US-05 to US-08 | 5 | student + AI |
| B-13 | Save the exact initial generation prompt and the first usable output as AI evidence | Must | - | - | 1 | student |
| B-14 | Size report in the build; fail when a page exceeds the NFR-06 budget | Should | NFR-06 | - | 2 | student + AI |

Iteration 1 total: 50 SP (Must 46, Should 4).

### Iteration 2: agentic review fixes, real content, deployment, user testing, launch

| ID | Item | MoSCoW | FR / NFR | US | SP | Owner |
|----|------|--------|----------|----|----|-------|
| B-15 | Agentic review for requirements, security, accessibility and maintainability; verify every important finding; record at least 3 accepted, 1 corrected and 1 rejected suggestion with reasons and evidence | Must | all | all | 3 | student + AI |
| B-16 | Fix accepted review findings; re-run all tests | Must | per finding | per finding | 3 | student + AI |
| B-17 | Real content: obtain pending facts (C-01 kk/ru spelling, C-03, C-04, C-05, C-21 to C-25, C-26 LinkedIn/Telegram); confirm or drop drafts (C-06 to C-19); update the third-party permission log | Must | FR-05 to FR-11 | US-02, US-03, US-04, US-09 | 3 | student |
| B-18 | Translations: kk and ru written and reviewed, en proofread; student sign-off per language recorded | Must | NFR-09 | US-01 | 5 | student + AI |
| B-19 | Check each public repository to be linked (C-06, C-07, C-16 to C-20) for secrets, personal data and license before linking | Must | FR-07, NFR-04 | US-02 | 2 | student |
| B-20 | `.htaccess`: HTTP -> HTTPS redirect, `ErrorDocument 404` per language folder and root, directory listing off | Must | FR-13, NFR-05 | US-07, US-10 | 2 | student + AI |
| B-21 | Security headers in `.htaccess` (CSP, `nosniff`, `Referrer-Policy`, `frame-ancestors`) where the host allows | Should | NFR-05 | US-10 | 1 | student + AI |
| B-22 | InfinityFree account with authenticator 2FA, free subdomain, check that automatic HTTPS works, upload of the release build through the File Manager or explicit FTP over TLS | Must | NFR-05, NFR-08 | US-10 | 3 | student |
| B-23 | Deployed-site tests through a real or headless browser (the host blocks non-browser clients): every language, path, asset, form and the mobile layout; Kazakh and Cyrillic letters; HTTPS redirect and headers; 404 status; Lighthouse; host cookie and limitations recorded; traceability table completed | Must | NFR-06, NFR-08, NFR-09, NFR-10 | US-01, US-07, US-10 | 3 | student + AI |
| B-24 | User test with at least one other person (5 tasks from NFR-02); record defects and corrections | Must | NFR-02 | all | 2 | student |
| B-25 | Launch: release tag, URL, final commit, launch date, screenshots, hosting limitations; 400-600 word reflection; submission package | Must | NFR-10 | - | 3 | student |
| B-26 | "Copy address" button on Contact | Could | FR-11 | US-05 | 1 | student + AI |
| B-27 | Subtle animations, switched off under `prefers-reduced-motion` | Could | NFR-03 | - | 2 | student + AI |
| B-28 | Photo on Home, only if C-27 is supplied and confirmed (metadata stripped, consent recorded) | Could | FR-05 | US-02 | 1 | student |
| B-29 | `sitemap.xml` and `robots.txt` | Could | FR-14 | US-10 | 1 | student + AI |

Iteration 2 total: 35 SP (Must 29, Should 1, Could 5).

### Won't have in this release

| ID | Item | Reason |
|----|------|--------|
| B-30 | Server-side contact handling (PHP mail, storing messages) | Would process and store visitor data; excluded by CON-03 and CON-04; PHP `mail()` is severely restricted on the host (`docs/hosting-notes.md`). |
| B-31 | Authentication or a private area | Needs a threat model and real access control; no private content is planned. |
| B-32 | Custom domain | Costs money; optional in the brief. |
| B-33 | Analytics or visitor statistics | Excluded by CON-04. |
| B-34 | Blog, CMS or admin panel | Outside the brief; more attack surface. |
| B-35 | Automatic language detection (browser settings or IP) | The visitor chooses; see FR-01 and FR-03. |

## Iteration plan

| | Iteration 1 | Iteration 2 |
|-|-------------|-------------|
| Goal | Approved requirements and design; a first generated version (draft build) with passing automated tests | Reviewed, truthful, translated site live on HTTPS; launch evidence complete |
| Items | B-01 to B-14 | B-15 to B-29 |
| Planned SP | 50 | 35 |
| Teacher checkpoints | #01 requirements, #02 design, #03 prototype | #04 quality, #05 launch |
| End | When checkpoint #03 is held (date not yet known) | Submission deadline 2026-12-06 23:59:59 |
| Exit criteria | `npm run build` produces 23 pages; `npm test` and `npm run test:browser` pass; initial prompt and first output saved | `npm run build:release` passes; deployed tests recorded; user test done; release tagged; submission package ready |

Cut order if time runs short: Could items (B-26 to B-29), then Should items (B-09, B-14, B-21). Must items are not cut. Velocity is unknown until Iteration 1 ends; the Iteration 2 plan is re-estimated then.

Dependencies:
- B-07 and B-08 can be built in draft mode before the facts arrive; their release depends on B-17.
- B-08 cannot pass AC-10 before C-25 is confirmed.
- B-22 (student action) must happen before B-23; start it early because a new subdomain can take time to resolve (R-03).
- After launch the site needs at least 5 hits per 30 days, or the host deactivates the account (`docs/hosting-notes.md`).

## Teacher checkpoint log

| # | Checkpoint | Artifacts to present | Date | Feedback | Change made |
|---|------------|----------------------|------|----------|-------------|
| #01 | Requirements approval | `docs/requirements.md`, `docs/backlog.md`, `docs/privacy-ethics.md`, `docs/content-inventory.md` | not yet held | not yet held | - |
| #02 | Design approval | `docs/design.md`, sitemap, wireframes, UML sources | not yet held | not yet held | - |
| #03 | Prototype review | Draft build, test results, initial prompt and first output | not yet held | not yet held | - |
| #04 | Quality review | Traceability table, agentic review record, fixes, user-test record | not yet held | not yet held | - |
| #05 | Launch review | Public HTTPS URL, release tag, launch evidence, reflection | not yet held | not yet held | - |

After each checkpoint: record the date and feedback here, add or change backlog items, and log the change below.

## Backlog change log

| Version | Date | Change | Reason |
|---------|------|--------|--------|
| 1 | 2026-12-02 | Initial backlog B-01 to B-35 | Created from `docs/requirements.md` version 1 |
