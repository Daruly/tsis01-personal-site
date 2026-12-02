Али, design package written (no other project files touched, no git run).

**Files written**
- `docs/design.md` (sections a–j + requirement coverage table + open points)
- `docs/diagrams/sequence-language-and-contact.mmd`, `components.mmd`, `use-cases.mmd`
- `docs/wireframes/desktop-home.svg`, `mobile-home.svg`, `desktop-content-page.svg`, `mobile-contact.svg`

**Verified:** all 4 Mermaid sources (3 files + sitemap in design.md) render in Mermaid Live with all labels (in-browser parser execution via the JS tool was blocked, so I used plain page navigation); SVGs are well-formed XML, rendered in headless Edge and inspected visually; JSON examples parse; 355 ID references all exist in the source docs; colour contrast ratios computed (all AA, light and dark).

**Decisions**
- D-01 Build-time static generation, not client-side i18n.
- D-02 Per-language folders with identical (English) slugs.
- D-03 mailto composer, address always visible as fallback.
- D-04 Plain CSS, no framework.
- D-05 Per-block fact dependencies: release fails on required unconfirmed facts, silently drops optional ones.
- D-06 Remember language only on explicit click; apply only on `/`.
- D-07 No inline code → strict CSP; duplicate policy in a meta tag in case the host ignores headers.
- D-08 OS colour scheme, system fonts, no theme toggle (would need a second storage key).

**Ambiguities/conflicts found**
1. Key names you prescribed (`switcher`, `form`, `errors`) differ from content-inventory v1 → mapping table in the doc; inventory needs updating.
2. FR-08 (drop unconfirmed Activities headings) vs FR-16/§6 (fail release) → resolved via required/optional + "no empty page" rule.
3. FR-02/FR-04 "every page" with nav/switcher doesn't fit the trilingual root and root 404 → no main nav there; `<html lang="kk">` is my choice.
4. FR-14 alternates on 404 pages unspecified → added noindex.
5. "Last updated: build date" breaks NFR-10 byte-identical rebuild → fixed date in profile.json.
6. NFR-04's empty-cookie check conflicts with the host's `__test` cookie on the deployed site.
7. Mailto length: 1000 kk/ru chars ≈ 6000 URL chars; some mail clients may truncate.
8. hosting-notes.md lacks the HTTPS snippet; the one in the doc is from memory of InfinityFree's KB — check against forum t/49322.
9. LICENSE vs inventory disagree on the icon licence.
