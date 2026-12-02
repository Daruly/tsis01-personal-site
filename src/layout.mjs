// Document shell: head (charset, CSP, viewport, title, description, alternates, assets),
// skip link, draft banner, header, main and footer (design 4.1, 5.3, 7.2).

import { LANGS } from './config.mjs';
import { draftBanner, siteFooter, siteHeader, skipLink, trilingualFooter } from './components.mjs';
import { html, pageUrl, raw } from './html.mjs';
import { CSP_META } from './server-files.mjs';

function linkTags({ origin, canonical, alternates }) {
  const tags = [];
  if (canonical) tags.push(html`<link rel="canonical" href="${origin}${canonical}">`);
  for (const [hreflang, href] of alternates) {
    tags.push(html`<link rel="alternate" hreflang="${hreflang}" href="${origin}${href}">`);
  }
  return tags.map((t) => html`${t}\n`);
}

function scriptTags(assets, classic, modules) {
  return [
    ...classic.map((name) => html`<script src="${assets[name]}"></script>\n`),
    ...modules.map((name) => html`<script type="module" src="${assets[name]}"></script>\n`),
  ];
}

function documentHtml({ htmlLang, title, description, noindex, links, assets, classic, modules, body }) {
  return html`<!DOCTYPE html>
<html lang="${htmlLang}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${CSP_META}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
${noindex ? raw('<meta name="robots" content="noindex">\n') : ''}${links}<link rel="icon" href="${assets.favicon}" type="image/svg+xml">
<link rel="stylesheet" href="${assets.css}">
${scriptTags(assets, classic, modules)}</head>
<body>
${body}
</body>
</html>
`.value;
}

/**
 * One page in one language. `renderMain()` is called before the footer so that
 * ctx.units counts only blocks inside <main>.
 */
export function languagePage({ ctx, env, route, renderMain, modules = [] }) {
  const { profile, assets } = env;
  const origin = profile.site.origin;
  const isNotFound = route.kind === 'notFound';
  const title = `${ctx.plain(`meta.${route.page}.title`)} - ${ctx.plain('site.name')}`;
  const description = ctx.plain(`meta.${route.page}.description`);

  const alternates = isNotFound
    ? LANGS.filter((l) => l !== ctx.lang).map((l) => [l, `/${l}/404.html`])
    : LANGS.map((l) => [l, pageUrl(l, route.slug)]);
  alternates.push(['x-default', '/']);

  const main = renderMain();
  const mainUnits = ctx.units;

  const hrefFor = isNotFound ? (l) => pageUrl(l, '') : (l) => pageUrl(l, route.slug);
  const body = html`${skipLink(ctx)}
${draftBanner(ctx)}
${siteHeader(ctx, { languages: profile.site.languages, hrefFor, currentPage: isNotFound ? null : route.page })}
<main id="main" tabindex="-1">
<div class="wrap">
${main}
</div>
</main>
${siteFooter(ctx)}`;

  return {
    title,
    units: mainUnits,
    scripts: ['boot', 'site', ...modules],
    html: documentHtml({
      htmlLang: ctx.lang,
      title,
      description,
      noindex: isNotFound,
      links: linkTags({ origin, canonical: isNotFound ? null : route.path, alternates }),
      assets,
      classic: ['boot'],
      modules: ['site', ...modules],
      body,
    }),
  };
}

/**
 * Root chooser and root 404: no language of their own. <html lang> is the first
 * language in site order; every text block carries its own lang (design 4.1).
 */
export function trilingualPage({ ctxs, env, route, renderMain, titleKey, descriptionKey, classic = [] }) {
  const { profile, assets } = env;
  const origin = profile.site.origin;
  const list = LANGS.map((l) => ctxs[l]);
  const isNotFound = route.kind === 'rootNotFound';
  const name = ctxs.en.plain('site.name');
  const title = `${list.map((c) => c.plain(titleKey)).join(' / ')} - ${name}`;
  const description = list.map((c) => c.plain(descriptionKey)).join(' / ');

  const alternates = isNotFound
    ? LANGS.map((l) => [l, `/${l}/404.html`])
    : LANGS.map((l) => [l, pageUrl(l, '')]);
  alternates.push(['x-default', '/']);

  const body = html`${skipLink(list)}
${draftBanner(list)}
<main id="main" tabindex="-1" class="chooser">
<div class="wrap">
${renderMain()}
</div>
</main>
${trilingualFooter(ctxs)}`;

  return {
    title,
    units: 0,
    scripts: [...classic, 'site'],
    html: documentHtml({
      htmlLang: LANGS[0],
      title,
      description,
      noindex: isNotFound,
      links: linkTags({ origin, canonical: isNotFound ? null : '/', alternates }),
      assets,
      classic,
      modules: ['site'],
      body,
    }),
  };
}
