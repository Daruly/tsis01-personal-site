# Reflection

{{REFLECTION_NOTE}}

**From the first prompt to the release candidate.** The first prompt did not ask for a website. It asked for requirements. Writing the brief, the fact register and `AGENTS.md` before any code made every later prompt shorter and more precise. Each agent received the requirement IDs, a repository map and the constraints instead of a vague wish such as "make me a nice personal site". The first generated version (E3) already built all 23 pages in three languages. It also had a release gate that refuses unconfirmed facts. That gate is the most important design choice of the project. AI is good at producing fluent biography text, and the assignment punishes false claims. So the build itself makes fabrication impossible: a fact appears on the site only after the student confirms it.

**What changed after the first output.** Testing (E4) found that the contact form could open an e-mail with no recipient. The tests had also mixed up two questions: "does the mechanism work" and "has the student supplied his address". Debugging (E5) fixed the cause, not the symptom. The form now refuses to compose a recipientless message, and the browser tests use a fixture address. The real content is still guarded by the release gate. The clean-up (E6) removed dead code and duplicated helpers. It proved that visitors see the same pages by comparing the generated files before and after. The agentic review (E7) found further issues; Part 7 lists which suggestions were accepted, corrected or rejected, and why.

**What was verified, and how.** Nothing was accepted on an agent's word:
- every reported test count was re-read from the raw logs, and the unit suite and the release gate were re-run independently;
- pages were inspected as screenshots in headless Edge on desktop and mobile;
- each review finding was reproduced before it was acted on.

While checking the reports, the assistant found two errors in its own tooling. The traceability generator counted failed tests twice, because the test reporter repeats them. The diagram renderer left browser profiles in the Windows temp folder. Both were fixed. The verification also caught a privacy leak before publication. The names of the student's private repositories had been written into a public document, and the Git history was rewritten before the first push.

**Remaining limitations.**
- The biography facts (major, school, hobbies, achievements, plans, contact address) still have to come from the student.
- The Kazakh and Russian texts were drafted by AI and need his own review.
- Browser tests cover Chromium only (Edge and Chrome), not Firefox or Safari.
- The hosting plan cannot guarantee security headers, and it blocks automated checks of the live site.
- Manual testing with another person is still to be done.

**Next improvement.** Replace the `mailto:` form with a small server-side handler only if the site gets real traffic, because that would bring data storage and spam protection into scope. Add Firefox to the test matrix. Turn the fact register into a short form, so that updating the site after each semester takes minutes.
