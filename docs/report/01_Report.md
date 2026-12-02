<div class="title">

# TSIS #01 - Vibe-Coded Personal Website

**Aidaruly Ali** · KBTU · Software Engineering

Vibe-coding platform: **Claude Code** (Claude desktop app), model **Claude Opus 5.5** (`claude-opus-5-5`)

Repository: https://github.com/Daruly/tsis01-personal-site

Public URL: {{PUBLIC_URL}} · Final commit: {{FINAL_COMMIT}} · Report date: {{REPORT_DATE}}

</div>

<h1 class="part">Contents and status</h1>

| Task | Where | Status |
|------|-------|--------|
| T1 Requirements baseline and Agile plan | Part 1 | done; teacher checkpoints not yet held |
| T2 Content, privacy and ethics | Part 2 | done; real personal content pending the student |
| T3 Software design and UML | Part 3 | done |
| T4 Vibe-coded implementation | Part 4 | done |
| T5 Multilingual and accessible experience | Part 5 | done for all UI text; biography text pending the student; translations to be reviewed by the student |
| T6 Testing, security and quality | Part 6 | automated tests done; manual user test pending |
| T7 Repository, AI workflow and agentic review | Part 7 | done |
| T8 Deployment, launch evidence and reflection | Part 8 | {{LAUNCH_STATUS}} |

**How to read this report.**
- Every requirement has a stable ID (FR-xx, NFR-xx, US-xx, AC-xx). The tests carry the same IDs in their names, and the traceability table in Part 6 is generated from the raw test logs.
- The complete AI prompts and responses are in `03_AI_Evidence.pdf`.
- The source documents behind each part are in the repository's `docs/` folder.

<h1 class="part">Part 1 - Requirements baseline and Agile plan (T1)</h1>

The requirements were written before any code. AI exchange E1 drafted them from the paraphrased brief (`docs/brief.md`) and the list of known facts (`docs/content-sources.md`), and the student's assistant reviewed them. The result: 16 functional requirements, 10 non-functional requirements, 10 user stories and 22 Given/When/Then acceptance criteria.

<!-- include: docs/requirements.md nofirsth1 demote=1 -->

## Backlog, iterations and teacher checkpoints

<!-- include: docs/backlog.md nofirsth1 demote=1 -->

<h1 class="part">Part 2 - Content, privacy and ethics (T2)</h1>

The site may contain only facts the student has confirmed. Every fact has an ID (C-01..C-27), a source and a status. The release build refuses any fact that is not confirmed (FR-16), so the gate enforces the "truthful information" rule instead of leaving it to good intentions.

## Fact register

<!-- include: docs/content-sources.md nofirsth1 demote=1 -->

## Privacy and ethical risk assessment

<!-- include: docs/privacy-ethics.md nofirsth1 demote=1 -->

## Content inventory

<!-- include: docs/content-inventory.md nofirsth1 demote=1 -->

<h1 class="part">Part 3 - Software design and UML (T3)</h1>

## Diagrams (rendered from editable Mermaid source)

The source is in `docs/diagrams/*.mmd` and in the sitemap block of `docs/design.md`. The diagrams were rendered locally with `node tools/render-diagrams.mjs`.

<figure><img src="docs/diagrams/rendered/design-1.svg"><figcaption>Sitemap</figcaption></figure>
<figure><img src="docs/diagrams/rendered/use-cases.svg"><figcaption>Use-case diagram (actors and use cases)</figcaption></figure>
<figure><img src="docs/diagrams/rendered/sequence-language-and-contact.svg"><figcaption>Sequence diagram: language choice, language switch and contact form</figcaption></figure>
<figure><img src="docs/diagrams/rendered/components.svg"><figcaption>Component diagram: build time and run time</figcaption></figure>

## Low-fidelity wireframes

<div class="grid2">
<figure><img src="docs/wireframes/desktop-home.svg"><figcaption>Desktop - Home</figcaption></figure>
<figure><img src="docs/wireframes/desktop-content-page.svg"><figcaption>Desktop - content page</figcaption></figure>
<figure><img src="docs/wireframes/mobile-home.svg"><figcaption>Mobile - Home with menu button</figcaption></figure>
<figure><img src="docs/wireframes/mobile-contact.svg"><figcaption>Mobile - Contact form</figcaption></figure>
</div>

## Design document

<!-- include: docs/design.md nofirsth1 demote=1 -->

<h1 class="part">Part 4 - Vibe-coded implementation (T4)</h1>

<!-- include: docs/report/part4-implementation.md nofirsth1 demote=0 -->

<h1 class="part">Part 5 - Three-language experience (T5)</h1>

<!-- include: docs/report/part5-languages.md nofirsth1 demote=0 -->

<h1 class="part">Part 6 - Testing, security and quality (T6)</h1>

<!-- include: docs/report/part6-testing.md nofirsth1 demote=0 -->

## Requirements traceability

<!-- include: docs/traceability.md nofirsth1 demote=1 -->

## Manual user testing

<!-- include: docs/user-testing.md nofirsth1 demote=1 -->

<h1 class="part">Part 7 - Repository, AI workflow and agentic review (T7)</h1>

<!-- include: docs/report/part7-ai-workflow.md nofirsth1 demote=0 -->

## Agentic code review log

<!-- include: docs/ai-review-log.md nofirsth1 demote=1 -->

<h1 class="part">Part 8 - Deployment, launch evidence and reflection (T8)</h1>

<!-- include: docs/report/part8-launch.md nofirsth1 demote=0 -->

## Hosting facts and limitations

<!-- include: docs/hosting-notes.md nofirsth1 demote=1 -->

## Reflection

<!-- include: docs/report/reflection.md nofirsth1 demote=1 -->
