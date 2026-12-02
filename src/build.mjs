// CLI entry: `node src/build.mjs [--release] [--out <dir>] [--profile-override <file>]`
// (design 2.1, steps 1-8). Draft mode always writes the output and marks unverified facts;
// release mode writes it only when the gate finds no problem, otherwise it removes the
// output directory and exits with code 1.
//
// Test-only options (draft mode):
//   --out <dir>                output directory: dist/ (default) or a directory inside .tmp/
//   --profile-override <file>  JSON file whose facts replace facts of content/profile.json
//                              (tests/fixtures/); refused in release mode, so a test value
//                              can never reach a release build.

import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { ASSETS_DIR, ASSET_FILES, DIST_DIR, LANGS, ROOT_DIR, routes } from './config.mjs';
import { ContentError, checkParity, findTodos, loadContent, lookup } from './content.mjs';
import { FactRegistry, createPageContext } from './facts.mjs';
import { collectProblems, formatProblems } from './gate.mjs';
import { languagePage, trilingualPage } from './layout.mjs';
import { renderActivities } from './pages/activities.mjs';
import { renderContact } from './pages/contact.mjs';
import { renderEducation } from './pages/education.mjs';
import { renderHome } from './pages/home.mjs';
import { renderNotFound, renderRootNotFound } from './pages/not-found.mjs';
import { renderPlans } from './pages/plans.mjs';
import { renderProjects } from './pages/projects.mjs';
import { renderRoot } from './pages/root.mjs';
import { formatReport, measure, overBudget } from './report.mjs';
import { serverFiles } from './server-files.mjs';

const RENDERERS = {
  home: renderHome,
  education: renderEducation,
  projects: renderProjects,
  activities: renderActivities,
  plans: renderPlans,
  contact: renderContact,
};

/** Reads shipped assets and builds cache-busted URLs (?v= first 8 hex of sha256). */
function prepareAssets() {
  const urls = {};
  const sizes = {};
  const files = [];
  for (const [name, rel] of Object.entries(ASSET_FILES)) {
    const content = readFileSync(path.join(ASSETS_DIR, rel));
    const hash = createHash('sha256').update(content).digest('hex').slice(0, 8);
    const isCode = /\.(css|js)$/.test(rel);
    urls[name] = `/assets/${rel}${isCode ? `?v=${hash}` : ''}`;
    sizes[name] = content.length;
    files.push({ rel: `assets/${rel}`, content });
  }
  return { urls, sizes, files };
}

function renderAll({ profile, texts, registry, assets }) {
  const env = { profile, assets: assets.urls };
  const year = profile.site.lastUpdated.slice(0, 4);
  const ctxFor = (lang, page) =>
    createPageContext({ registry, texts, lang, page, params: { owner: lookup(texts, lang, 'site.name'), year } });
  const allLangs = (page) => Object.fromEntries(LANGS.map((lang) => [lang, ctxFor(lang, page)]));

  return routes().map((route) => {
    let result;
    if (route.kind === 'root') {
      const ctxs = allLangs('root');
      result = trilingualPage({
        ctxs,
        env,
        route,
        renderMain: () => renderRoot(ctxs, env),
        titleKey: 'meta.root.title',
        descriptionKey: 'meta.root.description',
        classic: ['root'],
      });
    } else if (route.kind === 'rootNotFound') {
      const ctxs = allLangs('notFound');
      result = trilingualPage({
        ctxs,
        env,
        route,
        renderMain: () => renderRootNotFound(ctxs, env),
        titleKey: 'meta.notFound.title',
        descriptionKey: 'meta.notFound.description',
      });
    } else if (route.kind === 'notFound') {
      const ctx = ctxFor(route.lang, 'notFound');
      result = languagePage({ ctx, env, route, renderMain: () => renderNotFound(ctx) });
    } else {
      const ctx = ctxFor(route.lang, route.page);
      result = languagePage({
        ctx,
        env,
        route,
        renderMain: () => RENDERERS[route.page](ctx, env),
        modules: route.page === 'contact' ? ['contact'] : [],
      });
    }
    return { route, ...result };
  });
}

const TMP_DIR = path.join(ROOT_DIR, '.tmp');

class UsageError extends Error {}

/**
 * The output directory is deleted and rewritten on every build, so only dist/ or a
 * directory strictly inside .tmp/ is accepted.
 */
function resolveOutDir(value) {
  if (value === undefined) return DIST_DIR;
  const out = path.resolve(value);
  const insideTmp = out.startsWith(TMP_DIR + path.sep);
  if (out !== DIST_DIR && !insideTmp) {
    throw new UsageError(`--out must be dist/ or a directory inside .tmp/, got ${value}`);
  }
  return out;
}

function parseOptions(argv) {
  let values;
  try {
    ({ values } = parseArgs({
      args: argv,
      options: {
        release: { type: 'boolean', default: false },
        out: { type: 'string' },
        'profile-override': { type: 'string' },
      },
      strict: true,
    }));
  } catch (error) {
    throw new UsageError(error.message);
  }
  const profileOverride = values['profile-override'] ? path.resolve(values['profile-override']) : null;
  return { release: values.release, outDir: resolveOutDir(values.out), profileOverride };
}

/** Project-relative path with forward slashes, for messages. */
const relPath = (file) => path.relative(ROOT_DIR, file).split(path.sep).join('/');
const shown = (dir) => `${relPath(dir)}/`;

function writeDist(outDir, pages, assets) {
  rmSync(outDir, { recursive: true, force: true });
  const write = (rel, content) => {
    const full = path.join(outDir, rel);
    mkdirSync(path.dirname(full), { recursive: true });
    writeFileSync(full, content);
  };
  for (const page of pages) write(page.route.file, page.html);
  for (const file of assets.files) write(file.rel, file.content);
  for (const [rel, content] of Object.entries(serverFiles())) write(rel, content);
}

function printDraftSummary(registry, texts) {
  const unverified = registry.unverifiedSummary();
  if (unverified.length) {
    console.log(`Unverified facts shown with draft markers (${unverified.length}):`);
    for (const [fact, info] of unverified) {
      console.log(`  ${fact}  ${info.status.padEnd(7)}  pages: ${[...info.pages].sort().join(', ')}  langs: ${LANGS.filter((l) => info.langs.has(l)).join(', ')}`);
    }
  }
  const todos = new Set(findTodos(texts).map((p) => p.key));
  if (todos.size) console.log(`Content keys with TODO (shown as C-ID gaps): ${todos.size}`);
  const parity = checkParity(texts);
  if (parity.length) {
    console.log(`Key parity problems (${parity.length}):`);
    for (const p of parity) console.log(`  KEY   ${p.key}  ${p.detail}  lang: ${p.lang}`);
  }
  console.log('Run `npm run build:release` for the full release gate.');
}

function main({ release, outDir, profileOverride }) {
  const mode = release ? 'release' : 'draft';

  if (release && profileOverride) {
    rmSync(outDir, { recursive: true, force: true });
    console.error(`Release build refused: --profile-override is for test builds only. Nothing written to ${shown(outDir)}.`);
    process.exitCode = 1;
    return;
  }

  const { profile, texts } = loadContent({ profileOverride });
  if (profileOverride) {
    console.log(`Profile override (test build): ${relPath(profileOverride)}`);
  }
  const assets = prepareAssets();
  const registry = new FactRegistry(profile, mode);
  const pages = renderAll({ profile, texts, registry, assets });
  const rows = measure(pages, assets.sizes);
  const sizeProblems = overBudget(rows);

  if (release) {
    const problems = collectProblems({ registry, texts, profile, pages, overBudget: sizeProblems });
    if (problems.length) {
      rmSync(outDir, { recursive: true, force: true });
      console.error(`Release gate: ${problems.length} problems. Nothing written to ${shown(outDir)}.`);
      console.error(formatProblems(problems));
      process.exitCode = 1;
      return;
    }
  }

  writeDist(outDir, pages, assets);
  console.log(`${release ? 'Release' : 'Draft'} build: ${pages.length} HTML pages written to ${shown(outDir)}.`);
  console.log(formatReport(rows));
  if (sizeProblems.length) {
    console.log('Over budget (warning in draft):');
    for (const line of sizeProblems) console.log(`  ${line}`);
  }
  if (!release) printDraftSummary(registry, texts);
}

let options;
try {
  options = parseOptions(process.argv.slice(2));
} catch (error) {
  if (!(error instanceof UsageError)) throw error;
  console.error(error.message);
  console.error('Usage: node src/build.mjs [--release] [--out <dir>] [--profile-override <file>]');
  process.exitCode = 2;
}

if (options) {
  try {
    main(options);
  } catch (error) {
    if (error instanceof ContentError) {
      console.error(error.message);
      rmSync(options.outDir, { recursive: true, force: true });
      process.exitCode = 1;
    } else {
      throw error;
    }
  }
}
