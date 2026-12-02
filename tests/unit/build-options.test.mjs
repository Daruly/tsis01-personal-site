// Test-build options of src/build.mjs (FR-15, FR-16, design 2.1): --out and
// --profile-override. The browser suite uses them to build the site with the contact
// fixture into .tmp/; these tests make sure the override never reaches a release build,
// never changes content/profile.json, and that the output directory is restricted.
// Every run happens in a temporary copy of the project under .tmp/.

import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { after, describe, test } from 'node:test';
import { section } from '../helpers/html.mjs';
import { CONTACT_FIXTURE } from '../helpers/paths.mjs';
import { build, copyProject, npmRun, removeDir } from '../helpers/project.mjs';

const copies = [];
after(() => copies.forEach(removeDir));

function copy(label) {
  const dir = copyProject(label);
  copies.push(dir);
  return dir;
}

const output = (result) => `${result.stdout ?? ''}\n${result.stderr ?? ''}`;
const FIXTURE_ADDRESS = JSON.parse(readFileSync(CONTACT_FIXTURE, 'utf8')).facts.find((f) => f.id === 'C-25').values.email;

describe('build options for test builds (FR-15, FR-16)', () => {
  test('FR-15: --profile-override builds a draft into .tmp/ with the fixture address; content/profile.json and dist/ stay untouched', () => {
    assert.equal(FIXTURE_ADDRESS, 'contact@example.test', 'the fixture uses the reserved test address');
    const dir = copy('override');
    const profileFile = path.join(dir, 'content', 'profile.json');
    const before = readFileSync(profileFile);

    const result = build(dir, ['--out', '.tmp/site', '--profile-override', CONTACT_FIXTURE]);
    const out = output(result);
    assert.equal(result.status, 0, out);
    assert.match(out, /Profile override \(test build\)/, out);
    assert.match(out, /Draft build: 23 HTML pages written to \.tmp\/site\//, out);

    assert.deepEqual(readFileSync(profileFile), before, 'content/profile.json was changed');
    assert.equal(existsSync(path.join(dir, 'dist')), false, 'dist/ was written although --out points to .tmp/');
    for (const lang of ['kk', 'ru', 'en']) {
      const html = readFileSync(path.join(dir, '.tmp', 'site', lang, 'contact', 'index.html'), 'utf8');
      const details = section(html, 'ul', 'class="contact-list"') ?? '';
      assert.match(details, new RegExp(`<a href="mailto:${FIXTURE_ADDRESS}">${FIXTURE_ADDRESS}</a>`), `${lang}: address link`);
      assert.doesNotMatch(details, /fact-gap/, `${lang}: no C-25 gap`);
      assert.match(html, new RegExp(`data-to="${FIXTURE_ADDRESS}"`), `${lang}: form recipient`);
      assert.match(html, /class="draft-banner"/, `${lang}: still marked as a draft build`);
    }
  });

  test('FR-16: npm run build:release refuses --profile-override and leaves no dist/', () => {
    const dir = copy('override-release');
    const result = npmRun(dir, `build:release -- --profile-override "${CONTACT_FIXTURE}"`);
    const out = output(result);
    assert.notEqual(result.status, 0, out);
    assert.match(out, /--profile-override is for test builds only/, out);
    assert.equal(existsSync(path.join(dir, 'dist')), false, out);
  });

  test('FR-16 AC-18: while C-25 has no address, npm run build:release fails, names C-25 and leaves no dist/', () => {
    const dir = copy('gate-c25');
    const profileFile = path.join(dir, 'content', 'profile.json');
    const profile = JSON.parse(readFileSync(profileFile, 'utf8'));
    const fact = profile.facts.find((f) => f.id === 'C-25');
    fact.status = 'missing';
    fact.values = null;
    writeFileSync(profileFile, `${JSON.stringify(profile, null, 2)}\n`);

    const result = npmRun(dir, 'build:release');
    const out = output(result);
    assert.notEqual(result.status, 0, `exit code ${result.status}\n${out}`);
    assert.match(out, /FACT\s+C-25\s+missing\s+contact\.email\s+page: contact\s+langs: kk, ru, en/, out);
    assert.match(out, /CONFIG\s+C-25 contact address is not a valid e-mail address/, out);
    assert.equal(existsSync(path.join(dir, 'dist')), false, out);
  });

  test('FR-15: --out accepts only dist/ or a directory inside .tmp/, so a build can never delete other folders', () => {
    const dir = copy('out-guard');
    for (const out of ['src', '.', '..', '.tmp', 'content/x']) {
      const result = build(dir, ['--out', out]);
      assert.equal(result.status, 2, `--out ${out}: exit code ${result.status}\n${output(result)}`);
      assert.match(output(result), /--out must be dist\/ or a directory inside \.tmp\//);
    }
    for (const name of ['src', 'content', 'assets', 'package.json']) {
      assert.ok(existsSync(path.join(dir, name)), `${name} was removed`);
    }
  });
});
