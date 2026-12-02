# Part 7 - Repository, AI workflow and agentic review

## Repository

- **Location:** Git repository `Daruly/tsis01-personal-site`.
- **Commits:** Conventional Commits; each AI exchange is a separate commit whose message names the exchange.
- **Repository files:**
  - `README.md`: commands, structure, dev dependencies and licences;
  - `AGENTS.md`: scope, commands, conventions, acceptance criteria and forbidden actions for AI agents;
  - `LICENSE`: MIT for the code; the site text and photos are reserved.
- **Diagram source:** `docs/diagrams/*.mmd` (Mermaid).
- **Commit author:** commits use the GitHub no-reply address.

## AI workflow

| | |
|---|---|
| Platform | Claude Code (Claude desktop app), no paid subscription bought for the task |
| Model | Claude Opus 5.5 (`claude-opus-5-5`), main session and sub-agents |
| Exchanges | 8 (E1-E8): planning, design, implementation, testing, debugging, refactoring, review, review fixes |
| Evidence | Exact prompts and complete responses: `docs/ai-evidence/` and `03_AI_Evidence.pdf` |

**Context engineering.** No prompt said only "build my site". Every prompt contained:
- the role and the working folder;
- the files to read first, in order, starting with `docs/brief.md`, `docs/content-sources.md`, `AGENTS.md` and the requirement IDs;
- the decisions already taken, as constraints;
- the exact deliverables;
- the forbidden actions: inventing facts, git, installing packages, touching anything outside the folder;
- the commands the agent had to run to prove its result;
- a reply format with a word limit.

The later prompts also passed on the previous results: the test logs and defect list for debugging, and the review log for the fixes.

**Verification.** No agent's claim was accepted as it stood. After each exchange, the main session rebuilt the site, re-ran the tests, or read the raw logs. It reproduced the reported behaviour with node, grep or curl, and inspected screenshots. Only then did it commit. The evaluation of each exchange is at the end of `03_AI_Evidence.pdf`.

| ID | Phase | Commit |
|----|-------|--------|
| E1 | Requirements, backlog, privacy, inventory | `586c029` |
| E2 | Design, UML, wireframes | `5387cef` |
| E3 | First generated version | `1e26111` |
| E4 | Unit and browser tests | `e4095ba` |
| E5 | Debugging (contact form) | `728e917` |
| E6 | Refactoring and clean-up | `fc858a0` |
| E7 | Agentic code review (read-only) | `c2b8003` (review log) |
| E8 | Implementing the review decisions | `f79fd64` |

## Agentic review summary

A separate read-only agent (E7) reviewed the code for requirements, security, accessibility and maintainability. It reported 9 findings with file:line references and reproduction commands. Each one was reproduced before a decision was made:
- 6 accepted;
- 1 corrected: the two dev-server findings were fixed by one path-normalisation step instead of the two string patches the reviewer proposed;
- 1 rejected: `maxlength` stays, because the limits are visible in the hints and it protects the `mailto:` length.

The complete log follows.
