# Privacy and ethics (TSIS #01)

Version 1. Fact IDs (C-) refer to `docs/content-sources.md`; requirement IDs to `docs/requirements.md`.

## 1. Classification of personal details

| Class | Meaning |
|-------|---------|
| public | May appear on the site, but only after its status is `confirmed`. "public (pending)" = intended for publication, waiting for the student. |
| private | Exists in the project's working material, accounts or git metadata, but never appears on the site or in `content/`. |
| omitted | Not collected, stored or published anywhere in the project. |

| ID | Detail | Class | Reason / condition |
|----|--------|-------|--------------------|
| C-01 | Name (Latin spelling) | public | Identifies the site owner. Kazakh and Russian spelling pending the student; until then the Latin spelling is used in all languages. |
| C-02 | Student at KBTU, Almaty | public | Required by the brief. Location stays at city level. |
| C-03 | Major at KBTU | public (pending) | Required by the brief. Missing: pending the student. |
| C-04 | Year of study / expected graduation | public (pending, optional) | Useful for recruiters, low risk. Only from the student, never derived from the student ID. Omitted if not supplied. |
| C-05 | Previous high school | public (pending) | Required by the brief. School name only: no graduation year, class or address, because school plus year narrows down age and hometown. |
| C-06 | Course "Programming Principles 2" | public (pending) | Learning portfolio. Course name and "completed" status to confirm. Describe content only, no grades. |
| C-07 | Course "Databases" | public (pending) | Course name is inferred from a repository name and must be confirmed. |
| C-08 | Course "Software Engineering" | public | Confirmed as a current course; shown as "in progress". |
| C-09 to C-12 | Skill areas from the 2022 GitHub profile README (C++, Java/Kotlin, aiogram bots, Flask) | public (pending) | Source is four years old. Publish only areas the student confirms as current, without proficiency levels. |
| C-13 | "CEO of MPD-club" | omitted unless confirmed | Organisation and current status unclear; the title may overstate the role; other members are involved. |
| C-14 | "Co-founder of myextra.kz" | omitted unless confirmed | Status unknown; other co-founders are third parties; an old domain may now belong to someone else. Link only after a live check. |
| C-15 | Tynda Music (GitHub `company` field) | omitted (default) | Naming an employer involves a third party. Public only if the student confirms the role and that naming the company is allowed. |
| C-16 | nFactorial AI Cup 2023, game track | public (pending) | Participation can be stated. No placement claimed until confirmed. The teammate is not named without permission. |
| C-17 to C-19 | Projects: Job Board, Go HTTPS server, analytics pipeline | public (pending) | Public repositories; linked only after the repository check (B-19). Live-demo links only if confirmed live and safe. |
| C-20 | Project: Smart Campus Room Availability Checker | public | Confirmed. Collaborators and reviewers are not named without permission. |
| C-21 | Hobbies and interests | public (pending) | The student chooses what to share. Avoid details that reveal routine or places (regular venues, schedules). |
| C-22 | Achievements | public (pending) | Text only; no certificate scans (documents are excluded by the brief). |
| C-23 | Extracurricular activities | public (pending) | Organisations named only with the student's confirmation. |
| C-24 | Future study / career plans | public (pending) | In the student's own words. |
| C-25 | Public contact e-mail | public (pending) | A dedicated or university address only, never the personal or commit address. |
| C-26 | GitHub profile; LinkedIn or Telegram | public (GitHub); public (pending) for the others | GitHub is confirmed public. Telegram only if the account hides its phone number. |
| C-27 | Photo of the student | omitted (default) | Optional. Public only if supplied: own photo, photographer's consent, no other people in it, EXIF and GPS metadata removed. |
| - | Student ID | omitted | Private identifier (brief). |
| - | Phone number | omitted | Brief. |
| - | Home address | omitted | Brief. |
| - | Grades | omitted | Brief. |
| - | Documents (diplomas, transcripts, certificates) | omitted | Brief. |
| - | Personal e-mail used for commits | private | Not on the site; it may be visible in the repository's git history (P-03). |
| - | Private repositories (four, listed in `docs/content-sources.md`) | private | Never named or linked on the site or in `content/`. Their names do appear in `docs/content-sources.md`; if the repository becomes public, the student may replace them with a count. |

### Third-party permission log

| Person / organisation | Related fact | What could be published | Permission | Decision |
|-----------------------|--------------|-------------------------|------------|----------|
| nFactorial AI Cup teammate | C-16 | Name | not requested | Not named; "team of two" only. |
| Smart Campus collaborators and reviewers | C-20 | Names | not requested | Not named. |
| Tynda Music | C-15 | Company name, role | not requested | Omitted. |
| MPD-club members | C-13 | - | - | Omitted until the student confirms C-13. |
| myextra.kz co-founders | C-14 | - | - | Omitted until the student confirms C-14. |
| Photographer of a photo | C-27 | Photo | not applicable (no photo) | - |
| User-test participants | B-24 | Results in the report | consent to be asked before the test | Referred to as P1, P2; named only with consent. |

## 2. Risk assessment

L = likelihood, I = impact (H/M/L).

| ID | Area | Risk | L | I | Mitigation |
|----|------|------|---|---|------------|
| P-01 | Oversharing | Details that together reveal age, hometown or routine (school plus graduation year, hobby venues, photo metadata). | M | M | Classification above; school name without year; EXIF removal; release gate (FR-16); the student reads every page in all three languages before upload. |
| P-02 | Oversharing | The published address is harvested for spam or phishing. | H | L | Dedicated address (C-25), not the personal one; mail filters; the address lives in `content/profile.json` and can be replaced in one place; no phone number. |
| P-03 | Oversharing | The personal e-mail appears as commit author in the public repository's history. | M | M | Check the commit author addresses before sharing the repository; use GitHub's no-reply address for future commits; rewriting history only on the student's decision. |
| P-04 | Copyright | Third-party images, icons, fonts, templates or text used without a license; AI output close to an existing site; course materials reproduced. | M | M | Self-made SVG icons; system fonts; no stock photos; logos of KBTU, GitHub, nFactorial and InfinityFree not used (names as text only); no copied templates; every third-party item listed with its license in `docs/content-inventory.md` and `README.md`; course task texts not reproduced. |
| P-05 | False claims | Outdated 2022 claims (C-09 to C-14), inflated titles ("CEO"), inferred course names (C-07) or AI-invented placements and achievements reach the site. | H | H | Release gate refuses non-confirmed facts; missing facts show as C-IDs in draft builds, never as invented text; no superlatives, rankings or proficiency levels; the student confirms every fact and reads every page. |
| P-06 | Bias in AI text | AI drafts tend to self-promote ("passionate", "expert"), use generic Western CV phrasing, produce weaker or Russian-influenced Kazakh, shift meaning between languages, or use stereotyped wording. | H | M | Plain factual style (what, where, when; no self-praise adjectives); the student writes the introduction and plans in his own words; kk and ru checked against en for meaning; a native speaker reviews kk where possible; AI-drafted vs. student-written text recorded in the AI evidence. |
| P-07 | Account security: InfinityFree | Account takeover leads to defacement, malware or phishing pages on the subdomain. | L | H | Unique long password in a password manager; authenticator-app 2FA on the client area, with recovery codes kept offline (support does not reset lost 2FA, `docs/hosting-notes.md`); FTP credentials never in the repository (`.env` is git-ignored); upload through the HTTPS File Manager or explicit FTP over TLS, because plain FTP sends the password unencrypted; keep the release archive to compare and restore. |
| P-08 | Account security: GitHub | Takeover or a leaked token lets someone change the source. | L | H | Two-factor authentication with recovery codes stored offline; no tokens in the repository; secret scanning and push protection enabled; the student reviews diffs before pushing. |
| P-09 | Account security: e-mail | The contact or recovery mailbox is taken over and used for impersonation or password resets. | L | H | Two-factor authentication; the published contact address is not the login or recovery address of InfinityFree or GitHub. |
| P-10 | Third parties: teammates | A teammate is named without permission, or team work is presented as solo work. | M | M | No names without written permission (log above); the student's own role is described ("team of two", "my part: ..."). |
| P-11 | Third parties: employers and organisations | C-13, C-14 or C-15 named without consent, confidential work disclosed, endorsement implied, or a link points to an expired domain now owned by someone else. | M | M | Omitted by default; permission log; no internal details; every external link checked before each release. |
| P-12 | Visitors | The contact flow exposes visitor data. | L | M | The site never receives the message (see section 3); no visitor e-mail field; the student uses received addresses only to reply, does not share them, and deletes messages when no longer needed. |
| P-13 | Visitors: hosting | InfinityFree records technical data (for example IP addresses in server logs) outside the student's control. Its security system uses a JavaScript challenge with a `__test` cookie that cannot be disabled (`docs/hosting-notes.md`). | H | L | Disclosed in the privacy statement with a link to the host's privacy policy; the "no cookies" statement covers only the site's own code; whether real browsers keep the host cookie is checked and recorded at launch (B-23). |
| P-14 | Linked repositories | A linked public repository contains secrets, personal data (for example real telecom events in C-19) or no license. | M | H | Repository check before linking (B-19); a repository that fails is not linked. |

## 3. Contact method

- **Published channels:** the dedicated contact address (C-25, pending) and the GitHub profile (C-26). LinkedIn or Telegram only if the student adds them. No phone number, no home address.
- **Form:** name, topic and message. The browser validates the input and composes a `mailto:` message that opens in the visitor's own mail program (FR-10, FR-11).

Why this exposes no unnecessary personal data:
1. **The site never receives the input.** Validation and composition happen in the browser. There is no server endpoint, database, message log or third-party form service.
2. **Data minimisation.** The form does not ask for the visitor's e-mail address; the visitor's mail program supplies it when the visitor sends the message.
3. **The visitor stays in control.** The message opens in the visitor's own program, where it can be edited or discarded. Nothing leaves the device until the visitor presses send there.
4. **The student's side is limited to one replaceable address.** The personal and commit addresses are not published. If the address attracts spam, it is replaced in `content/profile.json`.
5. **No tracking around the form.** No cookies, analytics or third-party scripts on the Contact page (NFR-04).

Accepted trade-offs: the visitor needs a configured mail program (fallback: the visible address, FR-11), and the address is visible to scrapers (P-02).

## 4. Privacy statement: text outline

The final text is written in kk, ru and en under the `privacy.*` keys (`docs/content-inventory.md`), at most about 120 words per language, and shown at `contact/#privacy`.

1. **Who runs the site:** the personal site of the student named in C-01, a KBTU student (C-02); contact through the address on the Contact page.
2. **No tracking:** the site sets no cookies, uses no analytics or advertising, and loads nothing from other websites.
3. **Contact form:** the message is prepared in your browser and opened in your own mail program; this site does not receive or store it. If you send it, the student receives your address and message and uses them only to reply.
4. **Language choice:** saved in your browser (`localStorage`) only to open your language next time; clearing the site data in the browser removes it.
5. **Hosting:** the site is hosted by InfinityFree, which may record technical data such as IP addresses in its server logs and uses its own security cookie to filter automated traffic. The site author does not control either. Word the cookie sentence as observed at launch (B-23). Link to InfinityFree's privacy policy.
6. **External links:** GitHub and other linked sites have their own privacy policies.
7. **Last updated:** build date.

## 5. Release checklist (privacy and ethics)

- Every fact on every page is a `confirmed` C-ID classified as public (release gate plus a manual read in all three languages).
- `dist/` contains none of the "never published" items (automated search).
- Photo, if any: metadata removed, consent recorded.
- Every linked repository passed the check in B-19; every external link still points to the intended owner.
- Third-party permission log is current.
- No credentials in the repository; commit author addresses checked (P-03).
- The privacy statement matches the observed behaviour of the deployed site, including the host's own cookies, if any.
