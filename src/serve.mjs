// Development-only static server for dist/ on http://localhost:8080 (PORT overrides).
// `--dir <path>` serves another build output instead (the browser tests serve test
// builds from .tmp/). Mimics the Apache behaviour from the generated .htaccess files:
// per-language 404 documents, directory redirects, no listing, hidden .ht* files,
// security headers.

import { createReadStream, existsSync, statSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { DIST_DIR, LANGS } from './config.mjs';
import { SECURITY_HEADERS, cacheControlFor } from './server-files.mjs';

const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.HOST || '127.0.0.1';
const { values: args } = parseArgs({ options: { dir: { type: 'string' } }, strict: true });
const SITE_DIR = args.dir ? path.resolve(args.dir) : DIST_DIR;
const SHOWN = args.dir ?? 'dist/';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

function baseHeaders(file) {
  const headers = Object.fromEntries(SECURITY_HEADERS);
  const cache = file ? cacheControlFor(file) : null;
  if (cache) headers['Cache-Control'] = cache;
  return headers;
}

function sendFile(req, res, status, file) {
  const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
  res.writeHead(status, { ...baseHeaders(file), 'Content-Type': type, 'Content-Length': statSync(file).size });
  if (req.method === 'HEAD') return res.end();
  createReadStream(file).pipe(res);
}

function sendText(req, res, status, text, extra = {}) {
  res.writeHead(status, { ...baseHeaders(null), 'Content-Type': 'text/plain; charset=utf-8', ...extra });
  res.end(req.method === 'HEAD' ? undefined : text);
}

/** ErrorDocument 404 per language folder, root 404 elsewhere. */
function notFound(req, res, urlPath) {
  const first = urlPath.split('/')[1];
  const doc = LANGS.includes(first) ? path.join(SITE_DIR, first, '404.html') : path.join(SITE_DIR, '404.html');
  if (existsSync(doc)) return sendFile(req, res, 404, doc);
  return sendText(req, res, 404, 'Not Found');
}

function handle(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return sendText(req, res, 405, 'Method Not Allowed', { Allow: 'GET, HEAD' });
  }

  let urlPath;
  try {
    urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    return sendText(req, res, 400, 'Bad Request');
  }
  if (urlPath.includes('\0')) return sendText(req, res, 400, 'Bad Request');

  const normalised = path.posix.normalize(urlPath);
  const full = path.join(SITE_DIR, normalised);
  if (full !== SITE_DIR && !full.startsWith(SITE_DIR + path.sep)) return notFound(req, res, '/');

  // Apache denies .ht* files by default.
  if (normalised.split('/').some((segment) => segment.startsWith('.ht'))) {
    return sendText(req, res, 403, 'Forbidden');
  }

  if (!existsSync(full)) return notFound(req, res, normalised);
  const stat = statSync(full);

  if (stat.isDirectory()) {
    // mod_dir: a directory without a trailing slash is redirected.
    if (!urlPath.endsWith('/')) {
      const query = new URL(req.url, 'http://localhost').search;
      return sendText(req, res, 301, 'Moved Permanently', { Location: `${urlPath}/${query}` });
    }
    const index = path.join(full, 'index.html');
    if (existsSync(index)) return sendFile(req, res, 200, index);
    return sendText(req, res, 403, 'Forbidden'); // Options -Indexes
  }

  return sendFile(req, res, 200, full);
}

if (!existsSync(SITE_DIR)) {
  console.error(`${SHOWN} does not exist. Run \`npm run build\` first.`);
  process.exit(1);
}

const server = http.createServer(handle);
server.listen(PORT, HOST, () => {
  console.log(`Serving ${SHOWN} at http://localhost:${PORT}/ (Ctrl+C to stop)`);
});
