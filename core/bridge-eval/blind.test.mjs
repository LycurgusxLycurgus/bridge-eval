import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {adapters} from './hosts.mjs';

const at = f => fileURLToPath(new URL(f, import.meta.url));
// The writer answers "good" when the prompt reached it. The judge prefers "good" wherever it stands.
const WRITER = `const r=JSON.parse(require('fs').readFileSync(0,'utf8'));
console.log(JSON.stringify({type:'message',text:/be good|good text/.test(r.prompt)?'good text':'plain text'}));`;
const JUDGE = `const fs=require('fs'),r=JSON.parse(fs.readFileSync(0,'utf8'));fs.appendFileSync(process.env.LOG,JSON.stringify(r.prompt)+'\\n');
const p=r.prompt.split('===== pair-').slice(1).map((x,i)=>'pair-'+(i+1)+': '+(x.indexOf('good text')<x.indexOf('ANSWER TWO')&&x.includes('good text')?'ONE':'TWO')+' CLEAR');
console.log(JSON.stringify({type:'message',text:'Reasons.\\n'+(process.env.SHORT?[p[0],'But then again:',...p.slice(1)]:p).join('\\n')}));`;

test('two links, blind pairs in opposite orders, and a count that finds the version', t => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'blind ')); t.after(() => fs.rmSync(d, {recursive: true, force: true}));
  const put = (f, s) => fs.writeFileSync(path.join(d, f), s), log = path.join(d, 'log');
  put('writer.cjs', WRITER); put('judge.cjs', JUDGE); put('v1.md', 'be good'); put('judge.md', 'Judge.'); put('created.md', 'Judge the prompts.');
  const host = f => ({host: 'command', command: [process.execPath, path.join(d, f)], model: 'm', instructions: 'GUIDE.md'});
  const plan = {hosts: {a: host('writer.cjs'), b: host('writer.cjs')}, versions: {v1: {prompt: 'v1.md'}},
    situations: {answer: {request: 'What should I check?'}, writes: {request: 'Write instructions', next: 'A customer asks'}},
    judges: {one: host('judge.cjs'), two: host('judge.cjs')}, judge: {result: 'judge.md', created: 'created.md'}};
  put('trials.json', JSON.stringify(plan));
  const run = (f, args, env = {}) => spawnSync(process.execPath, [at(f), path.join(d, 'trials.json'), ...args], {encoding: 'utf8', env: {...process.env, LOG: log, ...env}});

  assert.match(run('blind.mjs', ['v1']).stderr, /Run fresh\.mjs first/);
  assert.deepEqual(JSON.parse(run('fresh.mjs', ['--control']).stdout).run.length, 4, 'the control can run first');
  const fresh = run('fresh.mjs', ['--go']); assert.equal(fresh.status, 0, fresh.stderr + fresh.stdout);
  const next = v => JSON.parse(fs.readFileSync(path.join(d, 'results', `writes.${v}.a.json`), 'utf8')).next.reply;
  assert.deepEqual([next('v1'), next('control')], ['good text', 'plain text'], 'the fresh agent receives what the first one wrote');

  assert.deepEqual(JSON.parse(run('blind.mjs', ['v1']).stdout).pairs, {result: ['answer.a', 'answer.b', 'writes.a', 'writes.b'], created: ['writes.a', 'writes.b']});
  assert.equal(fs.existsSync(log), false);
  const judged = run('blind.mjs', ['v1', '--go']); assert.equal(judged.status, 0, judged.stderr + judged.stdout);
  assert.equal(judged.stdout.match(/preferred 4 of 4, 4 clear, 0 lost\. Meets the bar/g).length, 2);
  assert.equal(judged.stdout.match(/preferred 2 of 2, 2 clear, 0 lost\. Meets the bar/g).length, 2);
  // Each judge sees the version first in half of the pairs, and the other judge sees exactly the opposite.
  const seen = fs.readFileSync(log, 'utf8').trim().split('\n').map(JSON.parse).filter(p => p.startsWith('Judge.')).map(p => p.split('===== pair-').slice(1).map(x => x.indexOf('good text') < x.indexOf('ANSWER TWO')));
  assert.equal(seen[0].filter(Boolean).length, 2); assert.deepEqual(seen[1], seen[0].map(x => !x));
  assert.doesNotMatch(fs.readFileSync(log, 'utf8'), /v1|control/);

  put('trials.json', JSON.stringify({...plan, hosts: {a: {...plan.hosts.a, clean: true}}, versions: {v1: {text: 'v1.md'}}}));
  assert.match(run('fresh.mjs', []).stderr, /a clean host \(hosts\.a\) takes only a prompt/); put('trials.json', JSON.stringify(plan));

  const short = run('blind.mjs', ['v1', '--go'], {SHORT: '1'}); assert.equal(short.status, 1); assert.match(short.stdout, /FAILED, ended with 3 verdicts for 4 pairs/);
  assert.match(run('fresh.mjs', ['--reply', 'writes.v1.a', 'Yes']).stderr, /cannot follow a run with "next"/);
  put('trials.json', JSON.stringify({...plan, hosts: {...plan.hosts, b: {...plan.hosts.b, model: 'other'}}}));
  assert.match(run('blind.mjs', ['v1']).stderr, /No current answers for answer\.b, writes\.b/, 'answers of another model are not judged'); put('trials.json', JSON.stringify(plan));
  put('v1.md', 'be good again'); assert.match(run('blind.mjs', ['v1']).stderr, /No current answers for answer\.a/);
});

test('a clean host leaves out personal settings and tools, and "tools" gives the tools back', () => {
  const claude = clean => adapters.claude.args({role: 'trial', model: 'm', effort: 'low', clean}).args, codex = clean => adapters.codex.args({role: 'trial', cwd: '.', model: 'm', effort: 'low', clean}).args;
  assert.ok(!claude().includes('--strict-mcp-config') && !codex().includes('--ignore-user-config'));
  for (const c of [true, 'tools']) assert.ok(claude(c).includes('--strict-mcp-config') && codex(c).includes('--ignore-user-config'));
  assert.ok(claude(true).includes('--tools') && !claude('tools').includes('--tools'));
  assert.ok(codex(true).includes('read-only') && codex(true).includes('shell_tool') && codex('tools').includes('workspace-write'));
});
