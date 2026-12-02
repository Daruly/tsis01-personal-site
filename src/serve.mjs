// Development-only static server for dist/ on http://localhost:8080 (PORT overrides).
// `--dir <path>` serves another build output instead (the browser tests serve test
// builds from .tmp/). Mimics the Apache behaviour from the generated .htaccess files:
// per-language 404 documents, directory redirects, no listing, hidden .ht* files,
// security headers.

import { createReadStream, existsSync, realpathSync, statSync } from 'node:fs';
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

/**
 * Normalises the request path once, before anything else looks at it (review SEC-01,
 * SEC-02). Every later step (the .ht* deny rule, the file lookup and the trailing-slash
 * redirect) uses only the returned path.
 * - The path is cut from the raw request target, so "//host/x" is never parsed as a host.
 * - Encoded slashes and backslashes (%2F, %5C) are refused with 404, like Apache with its
 *   default AllowEncodedSlashes Off.
 * - The path is percent-decoded exactly once. NUL is a bad request; a backslash is refused
 *   with 404, so it can never act as a separator in the file lookup on Windows.
 * - Duplicate slashes are collapsed and dot segments resolved, so the result starts with
 *   exactly one "/" and a redirect built from it cannot point to another host.
 * @returns {{ path: string, search: string } | { status: 400 | 404 }}
 */
function normaliseRequest(target) {
  const raw = String(target ?? '');
  const end = raw.search(/[?#]/);
  const rawPath = end === -1 ? raw : raw.slice(0, end);
  if (!rawPath.startsWith('/')) return { status: 400 };
  if (/%(2f|5c)/i.test(rawPath)) return { status: 404 };

  let decoded;
  try {
    decoded = decodeURIComponent(rawPath);
  } catch {
    return { status: 400 };
  }
  if (decoded.includes('\0')) return { status: 400 };
  if (decoded.includes('\\')) return { status: 404 };

  const search = end !== -1 && raw[end] === '?' ? raw.slice(end).split('#')[0] : '';
  return { path: path.posix.normalize(decoded.replace(/\/{2,}/g, '/')), search };
}

/** Apache denies .ht* files by default; segments are compared case-insensitively. */
const isHidden = (urlPath) => urlPath.split('/').some((segment) => segment.toLowerCase().startsWith('.ht'));

function handle(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return sendText(req, res, 405, 'Method Not Allowed', { Allow: 'GET, HEAD' });
  }

  const request = normaliseRequest(req.url);
  if (request.status === 400) return sendText(req, res, 400, 'Bad Request');
  if (request.status === 404) return notFound(req, res, '/');
  const urlPath = request.path;

  const full = path.join(SITE_DIR, urlPath);
  if (full !== SITE_DIR && !full.startsWith(SITE_DIR + path.sep)) return notFound(req, res, '/');

  if (isHidden(urlPath)) return sendText(req, res, 403, 'Forbidden');

  if (!existsSync(full)) return notFound(req, res, urlPath);
  // Windows 8.3 short names (e.g. HTACCE~1) reach a .ht* file without its dot; check the real name too.
  const real = path.relative(realpathSync.native(SITE_DIR), realpathSync.native(full)).split(path.sep).join('/');
  if (isHidden(real)) return sendText(req, res, 403, 'Forbidden');
  const stat = statSync(full);

  if (stat.isDirectory()) {
    // mod_dir: a directory without a trailing slash is redirected.
    if (!urlPath.endsWith('/')) {
      return sendText(req, res, 301, 'Moved Permanently', { Location: `${encodeURI(urlPath)}/${request.search}` });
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
