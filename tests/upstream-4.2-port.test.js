import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { panel, round, recover, recoveryResult, outcome, readLedger } from '../scripts/lib/review-ledger.js';
import { claudeGitOwnershipPath, wireGitPermissions, unwireGitPermissions } from '../targets/git-permissions.js';

function git(cwd, ...args) {
  const r = spawnSync('git', ['-C', cwd, ...args], { encoding: 'utf8', windowsHide: true });
  assert.equal(r.status, 0, r.stderr || args.join(' '));
  return r.stdout.trim();
}

function scratchRepo() {
  const cwd = mkdtempSync(join(tmpdir(), 'hf-42-'));
  git(cwd, 'init');
  git(cwd, 'config', 'user.email', 't@example.com');
  git(cwd, 'config', 'user.name', 't');
  writeFileSync(join(cwd, 'a.txt'), 'one\n');
  git(cwd, 'add', 'a.txt');
  git(cwd, 'commit', '-m', 'init');
  mkdirSync(join(cwd, '.rsc'), { recursive: true });
  return cwd;
}

test('panel --repo binds the reviewed checkout commit', () => {
  const cwd = scratchRepo();
  const sha = git(cwd, 'rev-parse', 'HEAD');
  const out = panel(cwd, 'login/closing', 'correctness,security,tests', { repo: cwd });
  assert.equal(out.ok, true);
  const entry = readLedger(cwd).find((e) => e.type === 'panel');
  assert.equal(entry.sha, sha);
});

test('recover authorizes one exceptional validation after three ordinary rounds', () => {
  const cwd = scratchRepo();
  for (let i = 0; i < 3; i++) {
    const r = round(cwd, 'login/T001');
    assert.equal(r.ok, true, r.message);
  }
  writeFileSync(join(cwd, '.rsc', 'review-ledger.jsonl'),
    readFileSync(join(cwd, '.rsc', 'review-ledger.jsonl'), 'utf8') +
    `${JSON.stringify({ type: 'finding', id: 'L1', task: 'login/T001', severity: 'blocker', claim: 'leak', file: 'a.txt', at: new Date().toISOString(), round: 3 })}\n`);
  assert.equal(outcome(cwd, 'L1', 'parked').ok, true);
  const auth = recover(cwd, 'login/T001', {
    finding: 'L1',
    approvedBy: 'owner',
    reason: 'confirmed leak',
    scope: 'fix the leak only',
    confirmation: 'reproduced on HEAD',
    repo: cwd,
  });
  assert.equal(auth.ok, true, auth.message);
  writeFileSync(join(cwd, 'a.txt'), 'fixed\n');
  git(cwd, 'add', 'a.txt');
  git(cwd, 'commit', '-m', 'fix');
  const candidate = git(cwd, 'rev-parse', 'HEAD');
  const result = recoveryResult(cwd, 'login/T001', {
    candidate,
    reviewer: 'refuter-security',
    evidence: 're-ran the leak check; clean',
    result: 'passed',
    lenses: 'correctness,security,tests',
    repo: cwd,
  });
  assert.equal(result.ok, true, result.message);
});

test('Claude git permissions track PowerShell rules they add', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'hf-gitperm-'));
  mkdirSync(join(cwd, '.claude'), { recursive: true });
  writeFileSync(join(cwd, '.claude', 'settings.json'), JSON.stringify({
    permissions: { allow: ['Bash(npm test *)', 'PowerShell(Get-ChildItem *)'] },
  }, null, 2));
  wireGitPermissions('claude', cwd);
  const settings = JSON.parse(readFileSync(join(cwd, '.claude', 'settings.json'), 'utf8'));
  assert.ok(settings.permissions.allow.includes('PowerShell(git commit *)'));
  assert.ok(settings.permissions.allow.includes('Bash(npm test *)'));
  assert.ok(settings.permissions.allow.includes('PowerShell(Get-ChildItem *)'));
  assert.ok(existsSync(claudeGitOwnershipPath(cwd)));
  unwireGitPermissions('claude', cwd);
  const after = JSON.parse(readFileSync(join(cwd, '.claude', 'settings.json'), 'utf8'));
  assert.ok(after.permissions.allow.includes('Bash(npm test *)'));
  assert.ok(after.permissions.allow.includes('PowerShell(Get-ChildItem *)'));
  assert.ok(!after.permissions.allow.includes('PowerShell(git commit *)'));
  assert.ok(!existsSync(claudeGitOwnershipPath(cwd)));
});

test('MiniMax China endpoint, credential ask, and Claude PowerShell matchers are wired', () => {
  const providers = readFileSync(new URL('../packaged-skills/harness/references/providers.yaml', import.meta.url), 'utf8');
  assert.match(providers, /api\.minimaxi\.com\/v1/);
  assert.doesNotMatch(providers, /api\.minimax\.cn\/v1/);
  assert.match(providers, /platform\.claude\.com\/settings\/keys/);
  const danger = readFileSync(new URL('../targets/danger-guard.mjs', import.meta.url), 'utf8');
  assert.match(danger, /credentialPaths/);
  assert.match(danger, /would commit a filename commonly used for credentials/);
  const asdd = readFileSync(new URL('../targets/asdd-gate.mjs', import.meta.url), 'utf8');
  assert.match(asdd, /recoveries\.set/);
  assert.match(asdd, /repoFlag/);
  const claude = readFileSync(new URL('../targets/claude.js', import.meta.url), 'utf8');
  assert.equal([...claude.matchAll(/matcher: 'Bash\|PowerShell'/g)].length, 4);
  for (const guard of ['ship-guard.mjs', 'branch-guard.mjs', 'gitmoji-guard.mjs', 'danger-guard.mjs']) {
    const body = readFileSync(new URL(`../targets/${guard}`, import.meta.url), 'utf8');
    assert.match(body, /\['Bash', 'PowerShell'\]|tool !== 'Bash' && tool !== 'PowerShell'/);
  }
  const autoUpdate = readFileSync(new URL('../targets/auto-update.mjs', import.meta.url), 'utf8');
  assert.match(autoUpdate, /MarioSQuilantan\/harness-factory\/main\/package\.json/);
  assert.doesNotMatch(autoUpdate, /ericrisco/);
  const cliInvocation = readFileSync(new URL('../scripts/lib/cli-invocation.js', import.meta.url), 'utf8');
  assert.doesNotMatch(cliInvocation, /ericrisco/);
  assert.ok(existsSync(new URL('../packaged-skills/review/references/exceptional-recovery.md', import.meta.url)));
});
