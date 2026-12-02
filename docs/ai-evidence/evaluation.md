# Evaluation of the AI exchanges

Each exchange was checked before its output was committed. "Verified" lists what the student's assistant actually did, not what the agent claimed.

| ID | Phase | Useful output | Problems found | Changes made after the exchange | Verified by |
|----|-------|---------------|----------------|----------------------------------|-------------|
| E1 | Planning | 16 FR, 10 NFR, 10 user stories, 22 Given/When/Then AC with stable IDs; MoSCoW backlog of 35 items in two iterations; 14 privacy risks; content inventory | The agent ran `git status` once despite the instruction (read-only, disclosed). `LICENSE` did not name `assets/icons/`. Checkpoint log honestly says "not yet held" | `LICENSE` names the self-made icons as MIT | Read the files. Counted the IDs with grep (`FR-01..FR-16`, `AC-01..AC-22`). Checked that every FR appears in the coverage table |
| E2 | Design | Design document (architecture, content model, language switching, `.htaccess`/CSP plan, tokens, decisions D-01..D-08), 3 Mermaid diagrams plus the sitemap, 4 SVG wireframes. It flagged 9 ambiguities in the requirements | It validated the Mermaid diagrams on the public Mermaid Live site; the diagram text has no personal data, but local rendering would have been enough. Its HTTPS snippet was "from memory" | The snippet was compared with the official InfinityFree article t/49322 (identical conditions) and added to `hosting-notes.md`. The inventory licence note was fixed | Rendered all 4 diagrams locally with `tools/render-diagrams.mjs` (4/4 OK). Opened the wireframes |
| E3 | Implementation | First usable version: build script, templates, release gate, local server, 3 content files, CSS, JS, icons; 23 pages | No tests yet. Project roles left as TODO. Server path differs from the design. Its own wording in the privacy text | Committed unchanged as the first output (`1e26111`); gaps carried into E4-E6 | Rebuilt (23 pages). `build:release` fails as expected. Screenshots of `/en/` (desktop) and `/kk/education/` (mobile) inspected |
| E4 | Testing | 61 unit and 45 browser tests named with AC/NFR IDs; Edge and Chrome runs; defects DEF-01..DEF-03 | Six failures, all caused by the missing contact address (C-25), and a testability gap | Defects handed to E5 | Read the raw logs. While building the traceability tool, the assistant found that the test reporter lists failures twice and corrected the count (45, not 52) |
| E5 | Debugging | Root causes fixed: `buildMailto()` refuses missing recipients; test builds use a fixture address; testability event; draft banner in a landmark | It removed the old `SKIP_BUILD` option without being asked (harmless, documented). It ran `git diff --stat` once | None needed | Re-ran `npm test` (69/69) and `build:release` (exit 1 on C-25). Read the browser logs (46/46 in Edge and Chrome) |
| E6 | Refactoring | 31-item inventory; dead code, 18 unused exports and 7 duplicates removed; byte comparison of the 23 pages before/after; secret scan | Found a pre-existing flaky Chrome test (late favicon request). Flagged the private repository names in a public document | The author removed the private repository names from the docs **and rewrote the unpublished Git history** so they never reach GitHub. `marked` added to README | Diff reviewed. Tests re-read from the logs. History scan: `git grep` over all commits finds no private names |
| E7 | Review | 9 concrete findings with file:line and reproduction commands; a "checked, no issue" list | None. The findings were precise | Triage: 6 accepted, 1 corrected, 1 rejected (`docs/ai-review-log.md`) | Each finding reproduced independently with node, grep, sed and curl before deciding |
| E8 | Review fixes | All 6 accepted decisions and the corrected one implemented; 22 new unit tests (gate rule per problem type, all-confirmed release fixture, dev-server path handling, NFR-07 text check); each new test shown to fail on the old code | Left one gap open and reported it honestly: on drives with Windows 8.3 names the dev server still served `.htaccess` as `/HTACCE~1` | The author fixed the gap (`realpathSync.native` check of the real file name) and added a test; removing the fix makes that test fail | Re-ran `npm test` (92/92) and both browser suites; mutation check of the 8.3 fix; release gate output read (30 problems, exit 1) |

## Overall assessment

- **What worked:** context engineering. Every exchange began from the same written context: the brief, the fact register, `AGENTS.md`, the requirement IDs and a repository map. The agents' outputs were consistent with one another, and most problems were caught by the next exchange instead of by luck.
- **What needed human judgement:**
  - which facts may be published (all of them need the student);
  - resolving conflicting requirements (E2);
  - deciding which review findings to accept;
  - removing private information that an agent had copied into a public document.
- **What the AI did not do:**
  - It did not invent biography facts. The release gate would refuse them anyway.
  - It did not deploy, push or touch hosting accounts. These remain the student's actions.
