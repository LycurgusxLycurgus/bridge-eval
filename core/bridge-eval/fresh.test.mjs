import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const FRESH = fileURLToPath(new URL('fresh.mjs', import.meta.url));
// The stand-in agent reports what it could see and leaves a file behind.
const AGENT = `const fs=require('fs'),r=JSON.parse(fs.readFileSync(0,'utf8'));
const seen=fs.existsSync('GUIDE.md')?fs.readFileSync('GUIDE.md','utf8').trim():'nothing';
fs.appendFileSync(process.env.LOG,seen+'\\n');fs.writeFileSync('made.txt',seen);
const say=o=>console.log(JSON.stringify(o));say({type:'session',id:'s',model:r.model});
if(!fs.readFileSync(process.env.LOG,'utf8').includes('flaky')||fs.readFileSync(process.env.LOG,'utf8').split('flaky').length>2)say({type:'message',text:'I saw '+seen});`;

test('control, saved baseline, and only what is asked again after a correction', t => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'fresh ')); t.after(() => fs.rmSync(d, {recursive: true, force: true}));
  const log = path.join(d, 'log'), put = (f, s) => fs.writeFileSync(path.join(d, f), s);
  put('agent.cjs', AGENT); put('prompt.md', 'first'); fs.mkdirSync(path.join(d, 'project')); put('project/data.txt', '1');
  const plan = {hosts: {mock: {host: 'command', command: [process.execPath, path.join(d, 'agent.cjs')], model: 'm', instructions: 'GUIDE.md'}},
    versions: {prompt: {text: 'prompt.md'}}, situations: {one: {request: 'Do it', material: 'project', git: true}, two: {request: 'Do the other'}}};
  put('trials.json', JSON.stringify(plan));
  const run = (...a) => { fs.rmSync(log, {force: true}); const p = spawnSync(process.execPath, [FRESH, path.join(d, 'trials.json'), ...a], {encoding: 'utf8', env: {...process.env, LOG: log, TEMP: d, TMP: d, TMPDIR: d}});
    return {...p, seen: fs.existsSync(log) ? fs.readFileSync(log, 'utf8').trim().split('\n').sort() : []}; };
  const get = id => JSON.parse(fs.readFileSync(path.join(d, 'results', id + '.json'), 'utf8'));

  put('project/GUIDE.md', 'left behind'); assert.match(run().stderr, /the control would read it/); fs.rmSync(path.join(d, 'project', 'GUIDE.md'));
  const dry = run(); assert.equal(JSON.parse(dry.stdout).run.length, 4); assert.deepEqual(dry.seen, []);
  const first = run('--go'); assert.equal(first.status, 0, first.stderr + first.stdout);
  assert.deepEqual(first.seen, ['first', 'first', 'nothing', 'nothing']);
  assert.equal(get('one.prompt.mock').turns[0].reply, 'I saw first');
  const diff = fs.readFileSync(path.join(d, 'results', 'one.prompt.mock.diff'), 'utf8');
  assert.match(diff, /made\.txt/); assert.doesNotMatch(diff, /GUIDE\.md|data\.txt|\.git/);
  assert.equal(run('--reply', 'one.prompt.mock', 'Yes').status, 0);
  assert.deepEqual(get('one.prompt.mock').turns.map(x => x.said), ['Do it', 'Yes']);

  assert.deepEqual(run('--go').seen, []);
  put('prompt.md', 'second');
  assert.deepEqual(run('--go').seen, [], 'a new text alone repeats nothing');
  assert.deepEqual(run('--go', '--again', 'one').seen, ['second']);
  assert.match(fs.readFileSync(path.join(d, 'results', 'outputs.md'), 'utf8'), /from an earlier text/);
  put('project/data.txt', '2');
  assert.match(run('--reply', 'one.prompt.mock', 'Yes').stderr, /the situation changed/);
  assert.deepEqual(run('--go').seen, ['nothing', 'second'], 'changed material invalidates both sides');

  put('prompt.md', 'flaky');
  assert.deepEqual(run('--go', '--again', 'two').seen, ['flaky', 'flaky'], 'a host that ends without an answer starts again');
  assert.equal(get('two.prompt.mock').error, null);

  fs.mkdirSync(path.join(d, 'system')); put('system/install.cjs', "require('fs').writeFileSync('GUIDE.md','installed')");
  plan.versions = {system: {setup: [['node', '{{source}}/install.cjs']], source: 'system'}}; put('trials.json', JSON.stringify(plan));
  assert.deepEqual(run('--go').seen, ['installed', 'installed']);
  assert.deepEqual(run('--go', '--again', 'one').seen, []);
  put('system/install.cjs', 'process.exit(1)');
  assert.equal(run('--go', '--again', 'one').status, 1);
  assert.equal(fs.existsSync(path.join(d, 'results', 'one.system.mock.diff')), false);
  assert.match(run('--reply', 'one.system.mock', 'Yes').stderr, /failed to finish/);
  assert.match(fs.readFileSync(path.join(d, 'results', 'outputs.md'), 'utf8'), /Did not finish:\*\* system setup failed/);
  assert.match(run('--again', 'three').stderr, /no such run/);
});
