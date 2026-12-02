// HTML validation of every generated page with html-validate (dev dependency), using its
// default "recommended" preset (NFR-08: valid HTML for all target browsers; NFR-03:
// its a11y rules). The draft build runs in a temporary copy, so dist/ is not touched.

import assert from 'node:assert/strict';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { HtmlValidate } from 'html-validate';
import { build, copyProject, removeDir } from '../helpers/project.mjs';
import { EXPECTED_FILES } from '../helpers/site.mjs';

let dir;
const validator = new HtmlValidate({ extends: ['html-validate:recommended'] });

before(() => {
  dir = copyProject('validate');
  const result = build(dir);
  assert.equal(result.status, 0, `npm run build failed:\n${result.stdout}\n${result.stderr}`);
});

after(() => removeDir(dir));

describe('html-validate (NFR-03, NFR-08)', () => {
  for (const { file } of EXPECTED_FILES) {
    test(`NFR-03 NFR-08: html-validate reports no errors in ${file}`, async () => {
      const report = await validator.validateFile(path.join(dir, 'dist', file));
      const messages = report.results.flatMap((r) => r.messages.map((m) => `${file}:${m.line}:${m.column} ${m.ruleId} ${m.message}`));
      assert.equal(report.valid, true, messages.join('\n'));
    });
  }
});
