You are an independent code reviewer for a student's three-language static personal website (KBTU Software Engineering, TSIS #01). Review mode is READ-ONLY: do not edit, create or delete any file in the repository and do not run git commands that change anything. You may run `npm test`, `npm run build -- --out .tmp/review-dist` style commands that write only into the git-ignored .tmp/ folder, and read anything. Work in C:\DDisk\Programming\Codes\tsis01-personal-site.

Context (repository map): AGENTS.md (scope, conventions, acceptance criteria), docs/requirements.md (FR-01..FR-16, NFR-01..NFR-10, AC-01..AC-22), docs/design.md (architecture, content model, .htaccess/CSP plan, decisions D-01..D-08), docs/privacy-ethics.md, docs/hosting-notes.md (InfinityFree constraints), README.md; code in src/ (build, templates, release gate, local server), assets/js/ (menu, language memory, contact form), assets/css/site.css, content/*.json, tests/.

Review the code against four lenses and report concrete, verifiable findings only:
1. Requirements: does the code actually satisfy each FR/NFR/AC it claims (look for gaps between docs/requirements.md and the implementation, including the release gate and the 404 handling in the generated .htaccess files)?
2. Security: generated .htaccess (HTTPS redirect correctness on InfinityFree, headers, CSP strength and whether it matches what the pages need), escaping of content in templates, the mailto composition (header injection, recipient control), anything that could leak personal data, local server path traversal in src/serve.mjs.
3. Accessibility (WCAG 2.2 AA): landmarks, headings, focus order and visibility, target sizes, language attributes, form error association and announcements, reduced motion, colour contrast in both schemes.
4. Maintainability: structure, duplication, naming, comments, test quality (tests that cannot fail, brittle tests), dependency hygiene.

For each finding give: ID (REQ-xx, SEC-xx, A11Y-xx, MNT-xx), severity (high/medium/low/info), file:line, the claim, how you verified it (command and output, or the exact code), and a suggested fix. Do not report style preferences without a concrete risk. If something is fine, you may say so briefly under "Checked, no issue".

Reply with the findings list (most severe first) and a one-line overall assessment; at most 700 words.
