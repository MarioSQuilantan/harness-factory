import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import {
  draftGoal, interviewCopy, recommendedLanguage, recommendedProjectKind,
} from '../scripts/lib/interview-copy.js';

test('README install interview prefers terminal onboard over chat bullet lists', () => {
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  const prompt = readme.slice(readme.indexOf('## Install prompt'), readme.indexOf('## Install interview'));
  const section = readme.slice(readme.indexOf('## Install interview'), readme.indexOf('## Status'));
  assert.match(prompt, /Do not run the install interview in chat/);
  assert.match(section, /do not interview in chat/i);
  assert.match(section, /\$HF onboard/);
  assert.match(section, /arrow-key|↑↓/);
  assert.match(section, /not the agent's non-interactive shell/);
  assert.doesNotMatch(section, /Show \*\*one question per screen\*\*/);
});

test('terminal interview recommends the locale language', () => {
  assert.equal(recommendedLanguage({ LANG: 'es_MX.UTF-8' }), 'es');
  assert.equal(recommendedLanguage({ LANG: 'pt_BR.UTF-8' }), 'pt');
  assert.equal(recommendedLanguage({ LANG: 'fr_FR.UTF-8' }), 'fr');
  assert.equal(recommendedLanguage({ LANG: 'en_US.UTF-8' }), 'en');
});

test('each interview language has the same questions', () => {
  for (const lang of ['en', 'es', 'pt', 'fr']) {
    const copy = interviewCopy(lang);
    for (const key of ['language', 'tools', 'kind', 'scope', 'workflow', 'tone', 'goal']) {
      assert.equal(typeof copy[key], 'string');
      assert.ok(copy[key].length > 0);
    }
  }
});

test('an app repo recommends software and drafts a goal from the README title', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'hf-interview-'));
  try {
    writeFileSync(join(cwd, 'pubspec.yaml'), 'name: finrienda\n');
    writeFileSync(join(cwd, 'README.md'), '# Finrienda\n');
    assert.equal(recommendedProjectKind(cwd), 'software');
    assert.equal(draftGoal(cwd), 'Build and maintain Finrienda.');
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
