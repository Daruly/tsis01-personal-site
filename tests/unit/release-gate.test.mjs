// Release gate (FR-16, AC-18, AC-20). Every run happens in a temporary copy of the
// project under .tmp/, so the real content files and the real dist/ stay untouched.

import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { after, describe, test } from 'node:test';
import { parityProblems } from '../helpers/content.mjs';
import { copyProject, npmRun, removeDir } from '../helpers/project.mjs';
import { loadContent } from '../helpers/site.mjs';

const copies = [];
after(() => copies.forEach(removeDir));

function copy(label) {
  const dir = copyProject(label);
  copies.push(dir);
  return dir;
}

function editJson(dir, file, change) {
  const full = path.join(dir, 'content', file);
  const data = JSON.parse(readFileSync(full, 'utf8'));
  change(data);
  writeFileSync(full, `${JSON.stringify(data, null, 2)}\n`);
}

const output = (result) => `${result.stdout ?? ''}\n${result.stderr ?? ''}`;

describe('release gate (FR-16)', () => {
  test('AC-18 FR-16: npm run build:release exits non-zero, lists C-03 with page and languages, and leaves no dist/', () => {
    const dir = copy('gate-c03');
    editJson(dir, 'profile.json', (profile) => {
      const fact = profile.facts.find((f) => f.id === 'C-03');
      fact.status = 'missing';
      fact.values = null;
    });
    // A stale dist/ from an earlier build must not survive a failed release build.
    mkdirSync(path.join(dir, 'dist'), { recursive: true });
    writeFileSync(path.join(dir, 'dist', 'index.html'), 'stale');

    const result = npmRun(dir, 'build:release');
    const out = output(result);
    assert.notEqual(result.status, 0, `exit code ${result.status}\n${out}`);
    assert.match(out, /C-03\s+missing\s+\S+\s+page: education\s+langs: kk, ru, en/, out);
    assert.equal(existsSync(path.join(dir, 'dist')), false, 'dist/ still exists after a failed release build');
  });

  test('AC-20 FR-16: a key missing from a copy of kk.json fails npm test checks and npm run build:release, naming key and language', () => {
    const dir = copy('gate-missing-key');
    editJson(dir, 'kk.json', (kk) => {
      delete kk.form.note;
    });

    const problems = parityProblems(loadContent(path.join(dir, 'content')).texts);
    assert.deepEqual(problems.filter((p) => p.key === 'form.note'), [{ lang: 'kk', key: 'form.note', problem: 'missing' }]);

    const result = npmRun(dir, 'build:release');
    const out = output(result);
    assert.notEqual(result.status, 0, `exit code ${result.status}\n${out}`);
    const line = out.split(/\r?\n/).find((l) => l.includes('form.note'));
    assert.ok(line, `no line names form.note:\n${out}`);
    assert.match(line, /\bkk\b/, `the line does not name the language: ${line}`);
  });

  test('AC-20 FR-16: an empty value in a copy of kk.json is reported as KEY with key and language', () => {
    const dir = copy('gate-empty-key');
    editJson(dir, 'kk.json', (kk) => {
      kk.form.note = '';
    });

    const problems = parityProblems(loadContent(path.join(dir, 'content')).texts);
    assert.deepEqual(problems.filter((p) => p.key === 'form.note'), [{ lang: 'kk', key: 'form.note', problem: 'empty' }]);

    const result = npmRun(dir, 'build:release');
    const out = output(result);
    assert.notEqual(result.status, 0, `exit code ${result.status}\n${out}`);
    assert.match(out, /KEY\s+form\.note\s+empty\s+langs: kk\s*$/m, out);
  });
});
