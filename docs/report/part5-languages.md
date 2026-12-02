# Part 5 - Three-language experience

## Mechanism

- **One folder per language.** Each language has its own folder with identical slugs: `/kk/`, `/ru/` and `/en/` + `education/`, `projects/`, `activities/`, `plans/`, `contact/` (decision D-02). Every page is a real HTML file with `<html lang="kk|ru|en">` and `<meta charset="utf-8">` as the first element of `head` (AC-22).
- **Language switcher.** The switcher in the header of every language page links to **the same page** in the other two languages and marks the current one with `aria-current` (FR-02, AC-02). Each link carries `hreflang` and `lang`, so screen readers pronounce "Қазақша" and "Русский" correctly.
- **Alternate links.** `<link rel="alternate" hreflang>` points to the kk, ru and en versions, plus `x-default` → `/`.
- **Root page `/`.** The root offers the three languages, each labelled in its own language. Only after an explicit click is the choice stored in `localStorage` (`preferredLang`). On a later visit, `/` opens the stored language (FR-03, AC-03). Without JavaScript or `localStorage`, the root page still works as a plain chooser (NFR-10).
- **404 pages.** Each language has its own 404 page; the root 404 page is trilingual (FR-13).

## Coverage

All human-language text lives in `content/kk.json`, `content/ru.json` and `content/en.json`: navigation labels, buttons, form labels, hints, validation and status messages, page titles, meta descriptions, the privacy statement, the 404 texts and the page prose. The templates in `src/` contain no human-language text (NFR-07). Automated checks enforce:

- the three files have identical key sets and no empty values (unit test "AC-20 NFR-09");
- no Kazakh or Russian value is left identical to the English one, except an allowlist of proper and technology names (NFR-09);
- every validation and status message exists in all three languages (unit tests "AC-09 NFR-09");
- in the browser, each language's contact form shows its errors in its own language (browser tests "AC-09 NFR-09" on `/kk/`, `/ru/` and `/en/contact/`).

## Translation review status

The Kazakh and Russian UI text was drafted by the AI (exchange E3) as natural text, not word-by-word translations, and was read once in the rendered pages; Kazakh letters ә ғ қ ң ө ұ ү һ і display correctly (see screenshots). The assignment requires the **student's own review** of every translation. That review is recorded here once it is done: {{TRANSLATION_REVIEW}}.

The biography text (major, school, hobbies, achievements, plans) does not exist yet in any language, because only the student can supply these facts (Part 2). Until he does, draft builds show "Unverified C-xx" markers, and the release build fails.

## Screenshots (local draft build)

<div class="grid2">
<figure><img src="docs/report/img/kk-home-desktop.png"><figcaption>/kk/ desktop</figcaption></figure>
<figure><img src="docs/report/img/ru-projects-desktop.png"><figcaption>/ru/projects/ desktop</figcaption></figure>
<figure><img src="docs/report/img/en-contact-mobile.png"><figcaption>/en/contact/ mobile (360 px), form with localized errors</figcaption></figure>
<figure><img src="docs/report/img/kk-menu-mobile.png"><figcaption>/kk/ mobile (360 px) with the menu open</figcaption></figure>
</div>
