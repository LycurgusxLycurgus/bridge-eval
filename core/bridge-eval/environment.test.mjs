import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {DEFAULT_NEEDS, environmentStep, needsOf} from './environment.mjs';

const FILES = ['package.json', 'create.mjs', 'record.mjs', 'order.mjs', 'verify.mjs', 'run.mjs', 'hosts.mjs', 'folders.mjs', 'environment.mjs'];
const HOST = {host: 'command', command: ['x'], model: 'm'};
const slash = p => p.replaceAll('\\', '/');

// A real checkout with a target, a generated kit and one prepared trial folder.
function setup(t, plan = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bridge eval ')); t.after(() => fs.rmSync(root, {recursive: true, force: true}));
  const dir = path.join(root, 'core', 'bridge-eval'); fs.mkdirSync(dir, {recursive: true});
  for (const f of FILES) fs.copyFileSync(fileURLToPath(new URL(f, import.meta.url)), path.join(dir, f));
  fs.writeFileSync(path.join(root, 'v.json'), '{"version":"1"}');
  fs.writeFileSync(path.join(root, 'plan.json'), JSON.stringify({suite: 'env', system: 'Tiny', audit: 'audit', gitBaseline: true,
    requires: [{label: 'v', file: '{{root}}/v.json', json: 'version', equals: '1'}], automation: {trial: HOST, assessor: HOST},
    cases: [{id: '01-a', setup: 'install', task: 'do it', observe: 'works'}], ...plan}));
  const kit = path.join(root, 'temporary', 'bridge-eval', 'env'), ws = path.join(root, 'ws');
  const node = (f, ...a) => spawnSync(process.execPath, [path.join(dir, f), ...a], {cwd: root, encoding: 'utf8'});
  const starters = () => [fs.readFileSync(path.join(kit, 'start-trial.md'), 'utf8'), fs.readFileSync(path.join(kit, 'start-auto.md'), 'utf8'), fs.readFileSync(path.join(ws, '01-a', 'START.md'), 'utf8')];
  return {root, dir, kit, ws, node, starters, create: () => node('create.mjs', 'plan.json'), folders: () => node('folders.mjs', kit, ws, root)};
}

test('the three starters share one environment step and give no host order', t => {
  const s = setup(t); assert.equal(s.create().status, 0); const f = s.folders(); assert.equal(f.status, 0, f.stderr);
  const step = environmentStep({needs: DEFAULT_NEEDS, evaluator: slash(s.dir), kit: slash(s.kit)});
  for (const text of s.starters()) {
    assert.equal(text.split(step).length, 2);
    assert.doesNotMatch(text, /close (codex|and reopen)|reopen this same conversation|\/permissions|reply "?continue|hook receipt/i);
  }
});

test('a folder handoff takes plan variables and a plan without requires', t => {
  const s = setup(t, {requires: [], vars: {systems: '{{root}}/systems'}, cases: [{id: '01-a', setup: 'install {{systems}}/tiny', task: 'do it', observe: 'works'}]});
  assert.equal(s.create().status, 0); const f = s.folders(); assert.equal(f.status, 0, f.stderr);
  const text = s.starters()[2]; assert.match(text, /install \S.*\/systems\/tiny/); assert.doesNotMatch(text, /{{|verify\.mjs/);
});

test('an existing plan with only an activation text generates, and that text appears as a claim', t => {
  const activation = 'Expect the hook line ACTIVE before the task.\nClose Codex and reopen.';
  const s = setup(t, {activation}); assert.equal(s.create().status, 0); assert.equal(s.folders().status, 0);
  for (const text of s.starters()) {
    assert.match(text, /Check it like any other claim:\n\n> Expect the hook line ACTIVE before the task\.\n> Close Codex and reopen\./);
    assert.equal(text.split('Expect the hook line').length, 2);
  }
  for (const needs of [{}, [], {policy: ''}, {'Bad Name': 'x'}, 'policy', null]) assert.throws(() => needsOf({needs}), /needs maps/);
  assert.match(setup(t, {needs: {}}).create().stderr, /needs maps/);
});

test('the environment record is checked for completeness against the needs of the plan', t => {
  const s = setup(t, {needs: {policy: 'It governs.', store: 'The database is reachable.'}}); s.create();
  const entry = (need, result = 'holds') => ({need, claim: 'c', probe: 'p', couldFail: 'f', observed: 'o', result, action: 'a', evidence: 'e'});
  const check = needs => { const p = path.join(s.root, 'p'); fs.mkdirSync(p, {recursive: true});
    if (needs !== undefined) fs.writeFileSync(path.join(p, 'ENVIRONMENT.json'), JSON.stringify({needs})); return s.node('environment.mjs', s.kit, p); };
  assert.match(check().stderr, /cannot be read/);
  const good = check([entry('policy', 'adapted'), entry('store')]); assert.equal(good.status, 0, good.stderr); assert.match(good.stdout, /policy adapted, store holds/);
  const bad = (needs, re) => { const r = check(needs); assert.equal(r.status, 2); assert.match(r.stderr, re); };
  bad([entry('policy')], /store: missing/);
  bad([entry('policy'), {...entry('store'), couldFail: ' '}], /store: couldFail is empty/);
  bad([entry('policy'), entry('store', 'fine')], /store: result must be/);
  bad([entry('policy'), entry('store'), entry('store')], /recorded twice/);
  bad([entry('policy'), entry('store'), entry('toString')], /not a need of this plan/);
  bad('none', /needs a "needs" list/);
  const blocked = check([entry('policy'), entry('store', 'blocked')]); assert.equal(blocked.status, 3); assert.match(blocked.stderr, /Blocked: store\. Do not start/);
});

test('the evaluator revision changes with the folder handoff and the environment step', t => {
  const revision = f => { const s = setup(t); if (f) fs.appendFileSync(path.join(s.dir, f), '\n// changed\n'); return JSON.parse(s.create().stdout).revision; };
  const base = revision(); assert.equal(revision(), base);
  for (const f of ['folders.mjs', 'environment.mjs']) assert.notEqual(revision(f), base);
});

test('the folder handoff creates the empty Git baseline and ignores the trial files', t => {
  const s = setup(t); s.create(); const made = s.folders(); assert.equal(made.status, 0, made.stderr);
  const git = (...a) => spawnSync('git', ['-C', path.join(s.ws, '01-a'), ...a], {encoding: 'utf8'}).stdout.trim();
  assert.equal(git('rev-list', '--count', 'HEAD'), '1'); assert.equal(git('ls-tree', '-r', 'HEAD'), '');
  fs.writeFileSync(path.join(s.ws, '01-a', 'ENVIRONMENT.json'), '{}'); assert.equal(git('status', '--porcelain'), '');
  assert.equal(s.folders().status, 0, 'an unchanged folder is reused');
  assert.equal(git('rev-list', '--count', 'HEAD'), '1');
});
