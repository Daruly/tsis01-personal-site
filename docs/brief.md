# TSIS #01 brief (paraphrased from the course slides)

Course: Software Engineering (KBTU), Teacher-Supervised Individual Study #01.
Student: Aidaruly Ali. Deadline: 2026-12-06 23:59:59. Individual work. A near-identical site to another student's fails both students.

## Goal

Build and publish an original personal website through a documented vibe-coding workflow. Treat requirements, design, coding, testing, review and launch as one traceable engineering process.

## Hard requirements

- **Languages.** Kazakh, Russian and English, all complete: essential content, navigation labels, buttons, validation messages and page metadata.
  - The visitor can switch language from every main page without getting lost.
  - Each page declares its `lang` and uses UTF-8.
  - Kazakh and Cyrillic characters must be checked on the deployed site.
  - Translations are reviewed by the student; untranslated or misleading text counts as incomplete.
- **Devices.** Fully functional on desktop and mobile.
- **Hosting.** InfinityFree hosting with a free InfinityFree subdomain, served over HTTPS.
  - Upload through the File Manager or FTP.
  - Do not buy any hosting or domain. A custom domain is optional and not planned.
- **Frameworks.** Any CSS framework is allowed; plain CSS is fine.
- **Authentication.** Optional. If used, it needs a threat model and real access control; a cosmetic login page earns nothing. Private photos or sensitive content may appear only behind real authentication. **Decision: no authentication and no private content.**
- **Animations.** Encouraged.
- **Repository.** Meaningful commits, `README.md`, `AGENTS.md` (scope, commands, conventions, acceptance criteria), diagram source and license information.
  - Remove unused code, placeholder text, fabricated claims, exposed secrets and unnecessary packages.
- **Vibe-coding platform.** Name the platform in the submission. Do not buy subscriptions.

## Required website content

- **Home:** a short introduction and a clear language selector.
- **Education:** KBTU, major at KBTU, and the previous high school.
- **Learning:** completed subjects or a selected learning portfolio, with accurate descriptions.
- **Life outside study:** hobbies, achievements and extracurricular activities.
- **Projects:** evidence of skills, with links only when they are safe to publish.
- **Plans:** future study or career plans.
- **Contact:** contact or professional links and a short privacy statement.
- **Quality:** accessible navigation, meaningful page titles, alternative text and a responsive layout.

Use truthful information only, and disclose only what the student is comfortable publishing. Never publish:
- private identifiers;
- home address or phone number;
- grades or documents.

## Eight assessed tasks

1. **Requirements and Agile plan.**
   - Audience, user goals, scope, constraints, risks and exclusions, written before any code.
   - At least 8 functional and 6 non-functional requirements. The NFRs cover responsiveness, usability, accessibility, privacy, security, performance and maintainability.
   - At least 6 user stories with Given/When/Then acceptance criteria and stable IDs (FR-01, NFR-01, US-01, AC-01).
   - A prioritized backlog with at least 2 iterations, recording what changed after each teacher checkpoint.
2. **Content, privacy and ethics.**
   - A content inventory for all three languages, with the source and owner of every photo, icon, certificate or external item.
   - Each personal detail classified as public, private or omitted. Get permission before publishing anything about another person.
   - A risk assessment: oversharing, copyright, false claims, bias in generated text, account security.
   - A contact method that does not expose unnecessary personal data.
3. **Design and UML.**
   - Sitemap and low-fidelity wireframes for desktop and mobile.
   - One use-case or sequence diagram and one component or class diagram, in editable PlantUML or Mermaid source.
   - Architecture, page/component structure, navigation, the language-switching mechanism and the storage approach.
   - At least 2 design decisions with their trade-offs. Every reused component is identified and licensed.
4. **Vibe-coded implementation.**
   - An AI assistant generates the first version from the requirements and design. Save the exact initial prompt and the first usable output.
   - Semantic HTML, maintainable CSS, appropriate JS/PHP, content separated from presentation.
   - Inspect the generated files and dependencies.
5. **Three-language experience,** as described under "Hard requirements".
6. **Testing, security and quality.**
   - A traceability table that maps every acceptance criterion to a test and its result.
   - At least 12 executed tests: navigation, language switching, responsive layouts, links, forms, accessibility, browser compatibility, error handling and deployed-site checks.
   - Automated checks where suitable, plus manual user testing with at least one other person. Record evidence, defects and corrections.
   - Security and dependability: HTTPS, input validation, secret handling, authentication if used, graceful failure, backup of the source.
7. **AI workflow and agentic review.**
   - At least 6 meaningful AI exchanges (planning, implementation, testing, debugging, refactoring, review), with tool and model names.
   - Context engineering: give the AI the requirements, a repository map, the constraints and the relevant files.
   - An agent reviews the code for requirements, security, accessibility and maintainability. Verify every important finding.
   - Document at least 3 accepted, 1 corrected and 1 rejected suggestion, with reasons and evidence.
8. **Deployment and launch.**
   - Create the InfinityFree account and subdomain, upload, and use HTTPS.
   - Test every language, path, asset, form and the mobile layout on the public URL.
   - Tag or archive the release. Record the URL, final commit, launch date, screenshots and hosting limitations.
   - A 400-600 word reflection.

## Submission package

The package goes by e-mail to kibo.kz.contact.01@gmail.com (never CC the lecturer). Subject: `Software Engineering - TSIS #01 - Aidaruly Ali`.

- `01_Report.pdf`: requirements, backlog, ethics, design decisions, diagrams, traceability, test evidence, launch evidence and reflection.
- `02` repository link: complete source, README, instructions, diagram source and license information.
- `03_AI_Evidence.pdf`: exact prompts and complete responses for at least 6 meaningful exchanges, with an evaluation.
- `04_Demo.txt`: public HTTPS URL, final commit, test credentials only if a login exists, and known limitations.

Never submit passwords for personal, hosting, e-mail or private-repository accounts.

## Definition of done

- HTTPS works and there are no broken essential links or missing assets.
- KK/RU/EN content is complete, consistent and usable on desktop and mobile.
- The evidence traces requirements through design, code, tests, review and deployment.
- The student can explain the code, the architecture, the AI-assisted decisions, the security choices and the limitations at the demo.

## Teacher checkpoints

1. Requirements approval.
2. Design approval.
3. Prototype review.
4. Quality review.
5. Launch review.
