# Content inventory (TSIS #01)

Version 1 (planned content; no text written yet). Fact IDs (C-) refer to `docs/content-sources.md`; classification to `docs/privacy-ethics.md`.

## Conventions

- **Files:** `content/kk.json`, `content/ru.json`, `content/en.json` hold all human-language text with identical keys. `content/profile.json` holds language-neutral values (URLs, the contact address, technology names) and the `status` of every fact.
- **Keys:** dot-separated camelCase paths; `[]` marks a list. Page metadata uses `meta.<page>.title` and `meta.<page>.description` for `root`, `home`, `education`, `projects`, `activities`, `plans`, `contact`, `notFound`.
- **kk / ru / en columns:**
  - `P` = planned text in that language (AI draft allowed, student review required);
  - `N` = language-neutral value stored once in `content/profile.json`, shown the same in every language;
  - `D` = shown only in draft builds;
  - `-` = not applicable.
- **Facts:** the C-IDs whose status the release gate checks for that block. "pending" = not confirmed yet; the block is blocked in a release build until the student confirms the fact.

## Shared blocks (every page)

| Block | Key(s) | kk | ru | en | Facts | Asset / external item |
|-------|--------|----|----|----|-------|-----------------------|
| Skip link | `common.skipLink` | P | P | P | - | - |
| Site name (links to the language's home page) | `site.name` | P | P | P | C-01 (kk/ru spelling pending) | - |
| Navigation landmark label | `nav.label` | P | P | P | - | - |
| Navigation links | `nav.home`, `nav.education`, `nav.projects`, `nav.activities`, `nav.plans`, `nav.contact` | P | P | P | - | - |
| Menu button (narrow screens) | `nav.menuOpen`, `nav.menuClose` | P | P | P | - | menu and close icons |
| Language switcher label | `lang.switcherLabel` | P | P | P | - | - |
| Language names (endonyms: Қазақша, Русский, English) | `lang.names.kk`, `lang.names.ru`, `lang.names.en` | N | N | N | - | no flags |
| Footer: copyright | `footer.copyright` | P | P | P | C-01 | - |
| Footer: license note (code MIT, text all rights reserved) | `footer.license` | P | P | P | - | - |
| Footer: contact and privacy links | `footer.contact`, `footer.privacy` | P | P | P | - | - |
| Footer: GitHub link | `footer.github` (label); URL | P | P | P | C-26 | `https://github.com/Daruly` (N) |
| Screen-reader hint for external links | `common.opensExternal` | P | P | P | - | external-link icon |
| Course status labels | `common.status.completed`, `common.status.inProgress` | P | P | P | - | - |
| Unverified-fact marker | `common.draftMarker` | D | D | D | - | never in a release build |
| Page title and description | `meta.<page>.title`, `meta.<page>.description` | P | P | P | C-01 (in titles) | - |

## Root page `/`

| Block | Key(s) | kk | ru | en | Facts | Asset / external item |
|-------|--------|----|----|----|-------|-----------------------|
| Title and description (all three languages together) | `meta.root.title`, `meta.root.description` | P | P | P | C-01 | - |
| Prompt "choose a language", shown in all three languages | `root.prompt` | P | P | P | - | - |
| Links to `/kk/`, `/ru/`, `/en/` | `lang.names.*` | N | N | N | - | - |

## Home `/{lang}/`

| Block | Key(s) | kk | ru | en | Facts | Asset / external item |
|-------|--------|----|----|----|-------|-----------------------|
| Heading with the name | `home.heading` | P | P | P | C-01 | - |
| Introduction | `home.intro` | P | P | P | C-01, C-02, C-03 (pending) | - |
| What I work on (short summary) | `home.focus` | P | P | P | C-08, C-20; C-09 to C-12, C-17 to C-19 (pending) | - |
| Links to Projects and Contact | `home.cta.projects`, `home.cta.contact` | P | P | P | - | - |
| Photo with alt text (optional) | `home.photo.alt` | P | P | P | C-27 (missing) | `assets/img/portrait.jpg`, only if supplied |

## Education `/{lang}/education/`

| Block | Key(s) | kk | ru | en | Facts | Asset / external item |
|-------|--------|----|----|----|-------|-----------------------|
| Heading | `education.heading` | P | P | P | - | - |
| University name and city (official name in each language, checked by the student) | `education.university.name`, `education.university.city` | P | P | P | C-02 | no KBTU logo |
| Major | `education.university.major` | P | P | P | C-03 (missing) | - |
| Year of study (optional) | `education.university.year` | P | P | P | C-04 (missing) | - |
| Previous high school (name only) | `education.school.name`, `education.school.note` | P | P | P | C-05 (missing) | - |
| Courses heading and intro | `education.courses.heading`, `education.courses.intro` | P | P | P | - | - |
| Course: Programming Principles 2 | `education.courses.pp2.title`, `.summary`, `.status`; repository URL | P | P | P | C-06 (draft) | `https://github.com/Daruly/KBTU_PP2` (N) |
| Course: Databases | `education.courses.db.title`, `.summary`, `.status`; repository URL | P | P | P | C-07 (draft) | `https://github.com/Daruly/KBTU_DB` (N) |
| Course: Software Engineering | `education.courses.se.title`, `.summary`, `.status` | P | P | P | C-08 | - |

## Projects `/{lang}/projects/`

Each project entry uses `title`, `summary` and `role` (P) plus a technology list and repository URL (N).

| Block | Key(s) | kk | ru | en | Facts | Asset / external item |
|-------|--------|----|----|----|-------|-----------------------|
| Heading and intro | `projects.heading`, `projects.intro` | P | P | P | - | - |
| Entry labels | `projects.labels.tech`, `.role`, `.source`, `.demo` | P | P | P | - | - |
| Smart Campus Room Availability Checker | `projects.items.smartCampus.*` | P | P | P | C-20 | `https://github.com/Daruly/smart-campus-room-checker` (N) |
| Job Board | `projects.items.jobBoard.*` | P | P | P | C-17 (draft) | `https://github.com/Daruly/jobBoard` (N); Railway demo URL pending |
| HTTPS server in Go | `projects.items.certManagement.*` | P | P | P | C-18 (draft) | `https://github.com/Daruly/certManagement` (N) |
| End-to-end analytics pipeline | `projects.items.analyticsPipeline.*` | P | P | P | C-19 (draft) | `https://github.com/Daruly/e2eAnalyticsPipeline` (N) |
| nFactorial AI Cup 2023 game bot | `projects.items.nfactorialBot.*` | P | P | P | C-16 (draft) | `https://github.com/Daruly/nFactorial-AI-Cup-GameTrack` (N) |
| Other experience | `projects.other.heading`, `projects.other.items[]` | P | P | P | C-09 to C-12 (draft) | - |

Every repository link waits for the repository check (backlog B-19). No project screenshots are planned.

## Activities `/{lang}/activities/`

| Block | Key(s) | kk | ru | en | Facts | Asset / external item |
|-------|--------|----|----|----|-------|-----------------------|
| Heading and intro | `activities.heading`, `activities.intro` | P | P | P | - | - |
| Hobbies and interests | `activities.hobbies.heading`, `activities.hobbies.items[]` | P | P | P | C-21 (missing) | - |
| Achievements | `activities.achievements.heading`, `activities.achievements.items[]` | P | P | P | C-22 (missing), C-16 (draft) | no certificate images |
| Extracurricular activities | `activities.extracurricular.heading`, `activities.extracurricular.items[]` | P | P | P | C-23 (missing), C-13, C-14 (draft) | myextra.kz link pending (C-14) |
| Work (optional, omitted by default) | `activities.work.heading`, `activities.work.items[]` | P | P | P | C-15 (draft) | - |

## Plans `/{lang}/plans/`

| Block | Key(s) | kk | ru | en | Facts | Asset / external item |
|-------|--------|----|----|----|-------|-----------------------|
| Heading | `plans.heading` | P | P | P | - | - |
| Current studies | `plans.now` | P | P | P | C-08 | - |
| Study plans | `plans.study` | P | P | P | C-24 (missing) | - |
| Career plans | `plans.career` | P | P | P | C-24 (missing) | - |
| Link to Contact | `plans.cta` | P | P | P | - | - |

## Contact `/{lang}/contact/`

| Block | Key(s) | kk | ru | en | Facts | Asset / external item |
|-------|--------|----|----|----|-------|-----------------------|
| Heading and intro | `contact.heading`, `contact.intro` | P | P | P | - | - |
| E-mail address (visible text and `mailto:` link) | `contact.email.label`; address | P | P | P | C-25 (missing) | address (N), mail icon |
| GitHub profile | `contact.github.label`; URL | P | P | P | C-26 | `https://github.com/Daruly` (N) |
| LinkedIn / Telegram (optional) | `contact.linkedin.label`, `contact.telegram.label`; URLs | P | P | P | C-26 (missing) | URLs pending (N) |
| Form heading and note ("opens your mail program; nothing is sent from this site") | `contact.form.heading`, `contact.form.note` | P | P | P | - | - |
| Name field | `contact.form.name.label`, `contact.form.name.hint` | P | P | P | - | - |
| Topic field | `contact.form.topic.label`, `contact.form.topic.options.study`, `.project`, `.other` | P | P | P | - | - |
| Message field | `contact.form.message.label`, `contact.form.message.hint` | P | P | P | - | - |
| Send button | `contact.form.submit` | P | P | P | - | - |
| Validation messages | `validation.required`, `validation.tooShort`, `validation.tooLong`, `validation.fixErrors` | P | P | P | - | - |
| Status after opening the mail program | `contact.form.opened`, `contact.form.noClient` | P | P | P | - | - |
| E-mail subject and signature templates | `contact.mail.subject`, `contact.mail.signature` | P | P | P | - | - |
| Copy-address button (Could, B-26) | `contact.copy.button`, `contact.copy.done` | P | P | P | C-25 | - |
| Privacy statement (`#privacy`) | `privacy.heading`, `privacy.items[]`, `privacy.updated` | P | P | P | C-01, C-02 | link to InfinityFree's privacy policy |

## 404 pages

| Block | Key(s) | kk | ru | en | Facts | Asset / external item |
|-------|--------|----|----|----|-------|-----------------------|
| Per-language 404: heading, text, link to home | `notFound.heading`, `notFound.text`, `notFound.homeLink` | P | P | P | - | - |
| Root 404: the same keys from all three files on one page | `notFound.*` | P | P | P | - | - |

## Assets and external items

All assets are made for this site; nothing third-party is shipped.

| Item | File (planned) | Used on | Source | Owner | License |
|------|----------------|---------|--------|-------|---------|
| Menu and close icons | `assets/icons/menu.svg`, `assets/icons/close.svg` | all pages | self-made SVG | Aidaruly Ali | to be stated (see note) |
| External-link icon | `assets/icons/external.svg` | Education, Projects, Contact, footer | self-made SVG | Aidaruly Ali | to be stated (see note) |
| Mail icon | `assets/icons/mail.svg` | Contact | self-made SVG | Aidaruly Ali | to be stated (see note) |
| Favicon (monogram from the confirmed Latin name) | `assets/icons/favicon.svg`, PNG fallback generated from it | all pages | self-made SVG | Aidaruly Ali | to be stated (see note) |
| Stylesheets | `assets/css/` | all pages | written for this site with AI assistance | Aidaruly Ali | MIT |
| Scripts | `assets/js/` | all pages | written for this site with AI assistance | Aidaruly Ali | MIT |
| Fonts | none: system font stack | all pages | fonts installed on the visitor's device | OS vendors | not distributed |
| Site text | `content/*.json` | all pages | the student, AI drafts reviewed by the student | Aidaruly Ali | all rights reserved |
| Photo (optional) | `assets/img/portrait.jpg` | Home | pending C-27 | photographer and the student | all rights reserved; consent required |
| Logos (KBTU, GitHub, nFactorial, InfinityFree, Railway) | not used | - | - | trademark owners | names appear as text only |
| Language flags | not used | - | - | - | languages are not countries |
| Certificates and other documents | not published | - | - | - | excluded by the brief |

**License note:** `LICENSE` covers `src/`, `assets/js/`, `assets/css/`, `tests/` and build scripts (MIT), and `content/` and photographs (all rights reserved). `assets/icons/` is not named. The student decides which applies and records it in `LICENSE` and `README.md`.

External links (links only, no embeds; the target site's own terms and privacy policy apply after the click):

| Target | Facts | Owner | Status |
|--------|-------|-------|--------|
| GitHub profile `https://github.com/Daruly` | C-26 | GitHub, Inc. (platform), the student (profile) | confirmed |
| Public repositories listed above | C-06, C-07, C-16 to C-20 | the student | each pending the repository check (B-19) |
| Job Board live demo on Railway | C-17 | the student | pending: link only if confirmed live and safe |
| myextra.kz | C-14 | unknown | pending: link only after confirmation and a live check |
| InfinityFree privacy policy | - | InfinityFree | used in the privacy statement |

Development-only tools (not shipped to visitors; to be listed in `README.md` with the reason):

| Tool | Purpose | License |
|------|---------|---------|
| axe-core, if used as a dev dependency | accessibility checks in `npm run test:browser` | MPL-2.0 |
| Installed Edge or Chrome (headless, over CDP) | browser tests | not distributed |

## Pending facts by page

| Page | Confirmed facts available now | Pending the student |
|------|-------------------------------|---------------------|
| Home | C-01 (Latin), C-02, C-08, C-20 | C-01 kk/ru spelling, C-03; C-27 optional |
| Education | C-02, C-08 | C-03, C-05, C-06, C-07; C-04 optional |
| Projects | C-20 | C-09 to C-12, C-16 to C-19 |
| Activities | none | C-21, C-22, C-23; C-13 to C-16 if confirmed |
| Plans | C-08 | C-24 |
| Contact | C-26 (GitHub) | C-25; C-26 LinkedIn / Telegram optional |
