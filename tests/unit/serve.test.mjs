// Development server src/serve.mjs (review SEC-01, SEC-02). The browser tests rely on it
// mirroring the production Apache rules, so it must never redirect to another host and never
// serve .ht* files, whatever the spelling of the path. The server runs on a free local port
// over a small site folder under .tmp/; requests are sent with node:http, so the path reaches
// the server exactly as written (no client-side URL normalisation).

import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { TMP_DIR } from '../helpers/paths.mjs';
import { removeDir } from '../helpers/project.mjs';
import { serveDir } from '../helpers/site.mjs';

const SECRET = 'SECRET-HTACCESS-CONTENT';
let siteDir;
let server;

before(async () => {
  mkdirSync(TMP_DIR, { recursive: true });
  siteDir = mkdtempSync(path.join(TMP_DIR, 'unit-serve-'));
  const files = {
    '.htaccess': `${SECRET} root\n`,
    'index.html': '<!DOCTYPE html><title>root index</title>\n',
    '404.html': '<!DOCTYPE html><title>root 404</title>\n',
    'en/.htaccess': `${SECRET} en\n`,
    'en/index.html': '<!DOCTYPE html><title>en index</title>\n',
    'en/404.html': '<!DOCTYPE html><title>en 404</title>\n',
  };
  for (const [rel, content] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(siteDir, rel)), { recursive: true });
    writeFileSync(path.join(siteDir, rel), content);
  }
  server = await serveDir(siteDir);
});

after(async () => {
  await server?.stop();
  removeDir(siteDir);
});

/** GET with the raw request target `target`; resolves with { status, location, body }. */
function get(target) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port: server.port, path: target, method: 'GET' }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => resolve({ status: res.statusCode, location: res.headers.location ?? null, body }));
    });
    req.on('error', reject);
    req.end();
  });
}

/** A Location that stays on this site: one leading slash, not followed by / or \. */
const sameSite = (location) => location === null || /^\/(?![/\\])/.test(location);

describe('development server path handling (review SEC-01, SEC-02)', () => {
  test('SEC-01: /%2Fevil.example%2F..%2Fen does not redirect off-site', async () => {
    const res = await get('/%2Fevil.example%2F..%2Fen');
    assert.equal(res.location, null, `redirected to ${res.location}`);
    assert.equal(res.status, 404, 'an encoded slash is refused like Apache (AllowEncodedSlashes Off)');
  });

  test('SEC-01: no spelling of a path redirects off-site; duplicate slashes collapse into a same-site redirect', async () => {
    const cases = {
      '//evil.example/..//en': '/en/',
      '///evil.example/../en?x=1': '/en/?x=1',
      '/en': '/en/',
      '/en?lang=kk': '/en/?lang=kk',
      '//en': '/en/',
    };
    for (const [target, expected] of Object.entries(cases)) {
      const res = await get(target);
      assert.equal(res.status, 301, `${target}: status`);
      assert.equal(res.location, expected, `${target}: Location`);
    }
    for (const target of ['/%2F%2Fevil.example', '/%5Cevil.example/../en', '/\\evil.example/../en', '/%5c%5cevil.example/en', '/%2e%2e%2F%2e%2e%2Fen']) {
      const res = await get(target);
      assert.ok(sameSite(res.location), `${target}: redirected off-site to ${res.location}`);
      assert.notEqual(res.status, 200, `${target}: served`);
    }
  });

  test('SEC-02: /.HTACCESS and /en%5c.htaccess are not served', async () => {
    const upper = await get('/.HTACCESS');
    assert.equal(upper.status, 403, '/.HTACCESS: the .ht* rule ignores case');
    assert.doesNotMatch(upper.body, new RegExp(SECRET));
    const backslash = await get('/en%5c.htaccess');
    assert.equal(backslash.status, 404, '/en%5c.htaccess: an encoded backslash is refused');
    assert.doesNotMatch(backslash.body, new RegExp(SECRET));
  });

  test('SEC-02: a Windows 8.3 short name (/HTACCE~1) does not serve .htaccess', async () => {
    // On drives with 8.3 names the short name resolves to .htaccess; elsewhere it is simply 404.
    for (const target of ['/HTACCE~1', '/en/HTACCE~1']) {
      const res = await get(target);
      assert.notEqual(res.status, 200, `${target}: served`);
      assert.doesNotMatch(res.body, new RegExp(SECRET), `${target}: leaked the file`);
    }
  });

  test('SEC-02: no spelling of a .ht* path is served', async () => {
    const targets = [
      '/.htaccess',
      '/.HtAccess',
      '/en/.htaccess',
      '/en/.HTACCESS',
      '/en//.htaccess',
      '/en/./.htaccess',
      '/en/%2Ehtaccess',
      '/EN/.htaccess',
      '/en\\.htaccess',
      '/en%5C.htaccess',
      '/en%2F.htaccess',
      '/x/../.htaccess',
    ];
    for (const target of targets) {
      const res = await get(target);
      assert.ok([403, 404].includes(res.status), `${target}: status ${res.status}`);
      assert.doesNotMatch(res.body, new RegExp(SECRET), `${target}: .htaccess content served`);
    }
  });

  test('FR-13: normal paths still work: pages, per-language 404 documents, no escape from the site folder', async () => {
    assert.deepEqual(await get('/en/'), { status: 200, location: null, body: '<!DOCTYPE html><title>en index</title>\n' });
    const enMissing = await get('/en/no-such-page/');
    assert.equal(enMissing.status, 404);
    assert.match(enMissing.body, /en 404/, 'the language 404 document');
    const rootMissing = await get('/no-such-page');
    assert.equal(rootMissing.status, 404);
    assert.match(rootMissing.body, /root 404/);
    for (const target of ['/../package.json', '/en/../../package.json', '/%2e%2e/package.json']) {
      const res = await get(target);
      assert.equal(res.status, 404, `${target}: status`);
      assert.match(res.body, /root 404/, `${target}: body`);
    }
  });
});
