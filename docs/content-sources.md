# Content sources and verification status

The site must contain only truthful information that Ali agrees to publish. Every fact below has a source and a status.

- **Status values:**
  - `confirmed`: Ali confirmed it.
  - `draft`: taken from Ali's own public profile, but may be outdated and must be confirmed.
  - `missing`: only Ali knows it.
- **Release rule:** the release build refuses to run while any `draft` or `missing` fact is used on a page.

| ID | Fact | Source | Status |
|----|------|--------|--------|
| C-01 | Name: Aidaruly Ali (Latin spelling; Kazakh and Russian spelling not yet given) | course submissions | confirmed (Latin only) |
| C-02 | Student at KBTU (Kazakh-British Technical University), Almaty | course submissions | confirmed |
| C-03 | Major at KBTU | - | missing |
| C-04 | Year of study / expected graduation | - | missing (do not guess from the student ID) |
| C-05 | Previous high school | - | missing |
| C-06 | KBTU course "Programming Principles 2" (lab repository, Python) | GitHub `Daruly/KBTU_PP2`, created 2025-01 | draft |
| C-07 | KBTU course "Databases" (repository `KBTU_DB`) | GitHub `Daruly/KBTU_DB`, created 2025-10 | draft (course name inferred from the repository name) |
| C-08 | KBTU course "Software Engineering" (in progress, autumn 2026; practices with Git, issues, code review and AI agents) | course work in this repository's history | confirmed as a current course; "completed" status missing |
| C-09 | Competitive programming in C++ | GitHub profile README `Daruly/Ali` (2022) | draft |
| C-10 | Mobile apps in Java and Kotlin | GitHub profile README (2022) | draft |
| C-11 | Telegram bots in Python (aiogram) | GitHub profile README (2022) | draft |
| C-12 | Backend in Python (Flask) | GitHub profile README (2022) | draft |
| C-13 | "CEO of MPD-club" | GitHub profile README (2022) | draft (what is MPD-club? still active?) |
| C-14 | "Co-founder of myextra.kz" | GitHub profile README (2022) | draft (still true? safe to link?) |
| C-15 | Company on GitHub profile: Tynda Music | GitHub profile `company` field | draft (role? OK to name the employer?) |
| C-16 | nFactorial AI Cup 2023, game track (team of two, Java bot) | GitHub `Daruly/nFactorial-AI-Cup-GameTrack` | draft (result/placement missing; teammate not named without permission) |
| C-17 | Project: Job Board, full stack (FastAPI, Next.js, PostgreSQL, Redis), deployed on Railway | GitHub `Daruly/jobBoard` (public) | draft |
| C-18 | Project: HTTPS server in Go with automatic Let's Encrypt certificates | GitHub `Daruly/certManagement` (public) | draft |
| C-19 | Project: end-to-end analytics pipeline (Python, Docker, PostgreSQL, telecom events) | GitHub `Daruly/e2eAnalyticsPipeline` (public) | draft |
| C-20 | Project: Smart Campus Room Availability Checker (React + Vite; KBTU SE practice with issues, PRs, AI and human review) | GitHub `Daruly/smart-campus-room-checker` (public) | confirmed |
| C-21 | Hobbies and interests | - | missing |
| C-22 | Achievements (olympiads, hackathons, certificates) | - | missing (C-16 may be one) |
| C-23 | Extracurricular activities | - | missing (C-13 may be one) |
| C-24 | Future study / career plans | - | missing |
| C-25 | Public contact e-mail for the site (a dedicated or university address is recommended) | - | missing |
| C-26 | Professional links: GitHub `https://github.com/Daruly` (confirmed public); LinkedIn or Telegram | GitHub | GitHub confirmed; others missing |
| C-27 | Photo of Ali | - | missing (optional; without a photo, no photo is shown) |

**Never published:** student ID, phone number, home address, grades, documents, personal e-mail used for commits, and private repositories (four, not named here).
