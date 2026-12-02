# Manual user testing protocol (Task #06)

**Status:** not yet run. A session with at least one person other than the student is required.

## Participant and consent

- One or more fellow students or friends who did not build the site.
- Before the session, tell them what is tested (the site, not the person), that the session takes about 10 minutes, and that only their first name (with permission) and their observations are recorded. No photos, no recordings.
- Participants may stop at any time.

## Setup

- **Devices:** one phone (any browser) and one laptop.
- **Site:** the deployed URL. If the site is not deployed yet, use `npm run serve` on the laptop.
- **Observer:** the student watches, does not help, and notes where the participant hesitates.

## Tasks (read each task aloud; do not show where to click)

| # | Task | Success when | Requirement |
|---|------|--------------|-------------|
| UT-1 | "Open the site and switch it to your preferred language." | Reaches `/kk/`, `/ru/` or `/en/` without help | FR-01, FR-02 |
| UT-2 | "Find where Ali studies and what his major is." | Opens Education and reads KBTU and the major | FR-06 |
| UT-3 | "Find one project and open its source code." | Opens Projects and follows a repository link | FR-07 |
| UT-4 | "Switch the language while on the Projects page." | Stays on Projects in the new language | FR-02, NFR-02 |
| UT-5 | "Send Ali a message, first leaving the message field empty." | Sees a localized error, then opens the mail program | FR-10, AC-09, AC-10 |
| UT-6 | "Find what this site does with your data." | Opens the privacy statement | FR-12 |
| UT-7 | On the phone: "Open the menu and go to Plans." | Uses the menu button and reaches Plans | AC-17, NFR-01 |

After the tasks, ask:
1. What was confusing?
2. Was any text wrong or unnatural in your language?
3. Rate how easy the site was to use, from 1 (hard) to 5 (easy).

## Results (fill in during the session)

| Participant (first name, with permission) | Date | Device / browser | Language | UT-1 | UT-2 | UT-3 | UT-4 | UT-5 | UT-6 | UT-7 | Ease 1-5 | Comments |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| | | | | | | | | | | | | |

## Defects found and corrections

| ID | Found in task | Description | Fix (commit) | Re-tested |
|----|---------------|-------------|--------------|-----------|
| | | | | |
