import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {adapters, checkHost, substituted, resolveCommand, commandLine, pick, wider} from './hosts.mjs';
import {scan, digest} from './tools/issue-sink.mjs';
const {version: VERSION} = JSON.parse(fs.readFileSync(new URL('package.json', import.meta.url), 'utf8'));

const CORE = ['package.json', 'create.mjs', 'record.mjs', 'order.mjs', 'verify.mjs', 'run.mjs', 'hosts.mjs', 'folders.mjs', 'environment.mjs', 'fresh.mjs'];
const MOCK = fileURLToPath(new URL('fixtures/mock-host.mjs', import.meta.url));
const SINK = fileURLToPath(new URL('tools/issue-sink.mjs', import.meta.url));
const fresh = t => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'bridge eval ')); t.after(() => fs.rmSync(d, {recursive: true, force: true})); return d; };

function setup(t, {scenario, automation = {}, plan = {}, kind} = {}) {
  const root = fresh(t), ws = fresh(t), mock = fresh(t);
  const dir = path.join(root, 'core', 'bridge-eval'); fs.mkdirSync(dir, {recursive: true});
  for (const n of CORE) fs.copyFileSync(fileURLToPath(new URL(n, import.meta.url)), path.join(dir, n));
  const src = path.join(root, 'system'); fs.mkdirSync(src); fs.writeFileSync(path.join(src, 'version.json'), '{"version":"2.0.0"}');
  fs.writeFileSync(path.join(mock, 'scenario.json'), JSON.stringify(scenario || {}));
  const host = {host: 'command', command: [process.execPath, MOCK]};
  const full = {suite: 'auto', system: 'Tiny 2.0', audit: 'audit',
    requires: [{label: 'tiny', file: '{{root}}/system/version.json', json: 'version', equals: '2.0.0'}],
    automation: {trial: {...host, model: 'trial-model'}, assessor: {...host, model: 'judge-model'},
      repair: {...host, model: 'judge-model', source: '{{root}}/system'}, maxAttempts: 3, ...automation},
    cases: [{id: '01-defect', kind: 'backend', setup: 'install from {{candidate}}', task: 'fix it', observe: 'fails then passes'},
            {id: '02-ui', kind: 'fullstack', setup: 'install from {{candidate}}', task: 'show it', observe: 'page works'}],
    ...plan};
  fs.writeFileSync(path.join(root, 'plan.json'), JSON.stringify(full));
  const node = (args, opts = {}) => spawnSync(process.execPath, args, {cwd: root, encoding: 'utf8', env: {...process.env, MOCK_DIR: mock}, ...opts});
  const kit = path.join(root, 'temporary', 'bridge-eval', 'auto');
  const create = (...a) => node([path.join(dir, 'create.mjs'), 'plan.json', ...a]);
  const run = (...a) => node([path.join(dir, 'run.mjs'), kit, '--workspace', ws, ...a]);
  const requests = () => fs.readFileSync(path.join(mock, 'requests.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l));
  const summary = () => JSON.parse(fs.readFileSync(path.join(kit, 'reports', 'summary.json'), 'utf8'));
  return {root, ws, mock, dir, src, kit, node, create, run, requests, summary, kind};
}

test('kind selection, automation validation and the automated starter', t => {
  const s = setup(t);
  const made = s.create('--kind', 'backend');
  assert.equal(made.status, 0, made.stderr);
  assert.deepEqual(JSON.parse(made.stdout).cases, ['01-defect']);
  assert.deepEqual(fs.readdirSync(path.join(s.kit, 'active')), ['01-defect']);
  const auto = fs.readFileSync(path.join(s.kit, 'start-auto.md'), 'utf8');
  assert.match(auto, /\{\{candidate\}\}/);
  assert.match(auto, /BRIDGE-EVAL-STATUS: AWAITING_DECISION/);
  assert.match(auto, /Never assume, simulate or infer them/);
  assert.match(fs.readFileSync(path.join(s.kit, 'start-trial.md'), 'utf8'), new RegExp(s.src.replaceAll('\\', '/').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(fs.readFileSync(path.join(s.kit, 'start-trial.md'), 'utf8'), /Task kind: Pure backend/);
  const m = JSON.parse(fs.readFileSync(path.join(s.kit, 'manifest.json'), 'utf8'));
  assert.equal(m.kind, 'backend'); assert.equal(m.automation.acceptance.mode, 'automatic'); assert.equal(m.evaluator.version, VERSION);
  const bad = (plan, re, ...a) => { const x = setup(t, {plan}); assert.match(x.create(...a).stderr, re); };
  bad({cases: [{id: '01-a', kind: 'custom', setup: 'x {{candidate}}', task: 't', observe: 'o'}]}, /custom case states why/);
  bad({}, /No case matches/, '--kind', 'custom');
  bad({cases: [{id: '01-a', setup: 'no candidate here', task: 't', observe: 'o'}]}, /installs from \{\{candidate\}\}/);
  const y = setup(t, {automation: {trial: {host: 'command', command: ['x']}}}); assert.match(y.create().stderr, /name the model explicitly/);
  const z = setup(t, {automation: {assessor: {host: 'claude', model: 'm', effort: 'low', bypass: true}}}); assert.match(z.create().stderr, /bypass is not supported/);
  const e = setup(t, {automation: {assessor: {host: 'codex', model: 'gpt-x'}}}); assert.match(e.create().stderr, /reasoning effort explicitly/);
  const sc = setup(t, {automation: {assessor: {byScope: {'low-medium': {host: 'codex', model: 'a', effort: 'low'}}}}}); assert.match(sc.create().stderr, /byScope needs both/);
  bad({cases: [{id: '01-a', scope: 'huge', setup: 'x {{candidate}}', task: 't', observe: 'o'}]}, /Case scope must be/);
  const w = setup(t, {automation: {acceptance: {mode: 'standing'}}}); assert.match(w.create().stderr, /owner's own words/);
});

test('dry run spends nothing and the workspace must sit outside the checkout', t => {
  const s = setup(t, {scenario: {trial: ['AUDIT_COMPLETE'], assessor: ['PASS']}});
  assert.equal(s.create('--kind', 'backend').status, 0);
  const dry = s.run();
  assert.equal(dry.status, 0, dry.stderr);
  assert.equal(JSON.parse(dry.stdout).dryRun, true);
  assert.equal(fs.existsSync(path.join(s.mock, 'requests.jsonl')), false);
  const inside = s.node([path.join(s.dir, 'run.mjs'), s.kit, '--go', '--workspace', path.join(s.root, 'ws')]);
  assert.match(inside.stderr, /outside the maintainer checkout/);
});

test('owner pause, verbatim reply, REVIEW, repair on a copy, retrial PASS, final consolidation and summary', t => {
  const s = setup(t, {scenario: {trial: ['AWAITING_DECISION', 'AUDIT_COMPLETE'], assessor: ['REVIEW system', 'PASS'], repair: ['CHANGED']}, automation: {acceptance: {mode: 'owner'}},
    plan: {final: {setup: 'install from {{candidate}}', task: 'consolidate', observe: 'same sensitivity'}}});
  assert.equal(s.create('--kind', 'backend').status, 0);
  const paused = s.run('--go');
  assert.equal(paused.status, 3, paused.stderr);
  assert.equal(s.requests().filter(r => r.role === 'assessor').length, 0);
  const state = JSON.parse(fs.readFileSync(path.join(s.kit, 'runs', 'state.json'), 'utf8'));
  assert.equal(state.pending.kind, 'decision');
  assert.equal(s.run('--go').status, 3, 'still paused without a reply');
  const reply = path.join(s.mock, 'reply.txt'); fs.writeFileSync(reply, 'I accept the result.');
  const done = s.run('--go', '--reply-file', reply);
  assert.equal(done.status, 0, done.stderr);
  const req = s.requests(), trials = req.filter(r => r.role === 'trial');
  assert.equal(trials[1].session, JSON.parse(fs.readFileSync(path.join(s.kit, 'runs', '01-defect', 'a1', 'launches.json'), 'utf8'))[0].session, 'reply resumes the same session');
  assert.match(trials[1].prompt, /relayed verbatim by Bridge-eval:\n\nI accept the result\./);
  const c0 = path.join(s.kit, 'candidates', 'c0').replaceAll('\\', '/'), c1 = path.join(s.kit, 'candidates', 'c1').replaceAll('\\', '/');
  assert.ok(trials[0].prompt.includes(c0) && trials[2].prompt.includes(c1), 'retrial installs the repaired candidate');
  assert.notEqual(trials[0].cwd, trials[2].cwd, 'each attempt gets a new disposable project');
  const assessors = req.filter(r => r.role === 'assessor');
  assert.ok(assessors.every(r => !trials.some(x => x.session && x.session === r.session)));
  assert.equal(fs.readFileSync(path.join(s.src, 'version.json'), 'utf8'), '{"version":"2.0.0"}');
  assert.equal(fs.existsSync(path.join(s.src, 'fix.txt')), false, 'original source untouched');
  const attempts = fs.readdirSync(path.join(s.kit, 'archive', '01-defect')).filter(n => /PASS|REVIEW/.test(n));
  assert.deepEqual(attempts.map(n => n.split('-').pop()).sort(), ['PASS', 'REVIEW']);
  const review = attempts.find(n => n.endsWith('REVIEW'));
  assert.match(fs.readFileSync(path.join(s.kit, 'archive', '01-defect', review, 'evidence', 'owner.md'), 'utf8'), /I accept the result\./);
  assert.ok(JSON.parse(fs.readFileSync(path.join(s.kit, 'archive', '01-defect', review, 'evidence', 'launches.json'), 'utf8'))[0].launchedAt.endsWith('Z'));
  const sum = s.summary();
  assert.equal(sum.cases['01-defect'].status, 'passed');
  assert.equal(sum.cases['01-defect'].passedOn, 'c1');
  assert.equal(sum.final.final.verdict, 'PASS');
  assert.equal(sum.friction.decision, 1);
  assert.equal(sum.budget.reportedCostUsd > 0, true);
  const target = path.join(s.mock, 'apply'); fs.cpSync(s.src, target, {recursive: true});
  const applied = spawnSync('git', ['apply', sum.candidate.patch], {cwd: target, encoding: 'utf8', env: {...process.env, GIT_CEILING_DIRECTORIES: s.mock}});
  assert.equal(applied.status, 0, applied.stderr); assert.ok(fs.existsSync(path.join(target, 'fix.txt')), 'the patch applies to the original');
  assert.equal(sum.models.reduce((n, m) => n + +m.split(': ').pop(), 0), sum.budget.launches, 'every launch has its role');
  assert.match(fs.readFileSync(path.join(s.kit, 'reports', 'summary.md'), 'utf8'), /Bridge-eval never applies it/);
});

test('a pass made stale by a later repair is rerun on the final candidate', t => {
  const s = setup(t, {scenario: {trial: ['AUDIT_COMPLETE'], assessor: ['PASS', 'REVIEW system', 'PASS', 'PASS'], repair: ['CHANGED']}});
  assert.equal(s.create().status, 0);
  const r = s.run('--go');
  assert.equal(r.status, 0, r.stderr);
  const sum = s.summary();
  assert.equal(sum.cases['01-defect'].passedOn, 'c0');
  assert.equal(sum.cases['02-ui'].passedOn, 'c1');
  assert.equal(sum.final['01-defect'].candidate, 'c1');
  assert.equal(sum.cases['01-defect'].stale, false);
});

test('bounded repair: no new candidate stops, attempt and launch limits stop', t => {
  const a = setup(t, {scenario: {trial: ['AUDIT_COMPLETE'], assessor: ['REVIEW system'], repair: ['NO_CHANGE']}});
  a.create('--kind', 'backend');
  assert.equal(a.run('--go').status, 0);
  assert.match(a.summary().cases['01-defect'].stopReason, /without a new candidate/);
  const b = setup(t, {scenario: {trial: ['AUDIT_COMPLETE'], assessor: ['REVIEW system'], repair: ['CHANGED']}, automation: {maxAttempts: 2}});
  b.create('--kind', 'backend');
  assert.equal(b.run('--go').status, 0);
  assert.equal(b.summary().cases['01-defect'].attempts, 2);
  assert.match(b.summary().cases['01-defect'].stopReason, /attempt limit of 2/);
  const c = setup(t, {scenario: {trial: ['AUDIT_COMPLETE'], assessor: ['REVIEW product test']}});
  c.create('--kind', 'backend');
  c.run('--go');
  assert.match(c.summary().cases['01-defect'].stopReason, /needs maintainer/);
  const d = setup(t, {scenario: {trial: ['AWAITING_DECISION']}, automation: {maxLaunches: 1, acceptance: {mode: 'standing', grant: 'I accept results that meet the task.'}}});
  d.create('--kind', 'backend');
  d.run('--go');
  assert.match(d.summary().stops[0].why, /launch budget of 1/);
});

test('by default a disposable project gets automatic answers, labelled as such, and permissions still pause', t => {
  const s = setup(t, {scenario: {trial: ['AWAITING_DECISION', 'AWAITING_DECISION', 'AUDIT_COMPLETE'], assessor: ['PASS']}});
  s.create('--kind', 'backend');
  assert.equal(s.run('--go').status, 0);
  assert.match(s.requests()[1].prompt, /Bridge-eval gives this answer automatically[\s\S]*nothing may be published/);
  assert.match(fs.readFileSync(path.join(s.kit, 'runs', '01-defect', 'a1', 'owner.md'), 'utf8'), /not the owner's words/);
  const p = setup(t, {scenario: {trial: ['AWAITING_PERMISSION']}});
  p.create('--kind', 'backend');
  assert.equal(p.run('--go').status, 3);
});

test('standing acceptance is relayed once; the next decision pauses for the owner', t => {
  const s = setup(t, {scenario: {trial: ['AWAITING_DECISION']}, automation: {acceptance: {mode: 'standing', grant: 'I accept results that meet the task.'}}});
  s.create('--kind', 'backend');
  assert.equal(s.run('--go').status, 3);
  const trials = s.requests().filter(r => r.role === 'trial');
  assert.equal(trials.length, 2);
  assert.match(trials[1].prompt, /Standing owner decision[\s\S]*I accept results that meet the task\./);
});

test('code never upgrades a verdict: tampering, shared sessions, substitution and garbled verdicts record REVIEW', t => {
  const flag = (scenario, re) => {
    const s = setup(t, {scenario: {trial: ['AUDIT_COMPLETE'], ...scenario}, automation: {repair: undefined, maxAttempts: 1}, plan: {cases: [{id: '01-a', setup: 'x', task: 't', observe: 'o'}]}});
    assert.equal(s.create().status, 0, s.create().stderr);
    s.run('--go');
    const runDir = path.join(s.kit, 'runs', '01-a', 'a1');
    assert.equal(JSON.parse(fs.readFileSync(path.join(runDir, 'result.json'), 'utf8')).verdict, 'REVIEW');
    assert.match(fs.readFileSync(path.join(runDir, 'assessment.md'), 'utf8'), re);
  };
  flag({assessor: ['PASS write']}, /assessor changed the project/);
  flag({assessor: ['PASS'], reuseSession: true}, /not independent/);
  flag({assessor: ['PASS'], reportModel: 'other-model'}, /different model than requested/);
  flag({assessor: ['GARBLED']}, /no valid VERDICT line/);
  flag({trial: ['SILENT'], assessor: ['PASS']}, /no audit from the tested session/);
});

test('permission pauses and denials are counted apart from activation', t => {
  const s = setup(t, {scenario: {trial: ['DENY', 'AUDIT_COMPLETE'], assessor: ['PASS']}});
  s.create('--kind', 'backend');
  assert.equal(s.run('--go').status, 3);
  const reply = path.join(s.mock, 'r.txt'); fs.writeFileSync(reply, 'Denied. Continue without committing.');
  assert.equal(s.run('--go', '--reply-file', reply).status, 0);
  const f = s.summary().friction;
  assert.deepEqual(f, {permissionDenials: 1, decision: 0, permission: 1, activation: 0});
});

test('a repeated activation or permission pause goes back once with the owner reply, then ends as REVIEW', t => {
  for (const [word, kind] of [['AWAITING_ACTIVATION', 'activation'], ['AWAITING_PERMISSION', 'permission']]) {
    const s = setup(t, {scenario: {trial: [word], assessor: ['PASS']}, automation: {repair: undefined, maxAttempts: 1}, plan: {cases: [{id: '01-a', setup: 'x', task: 't', observe: 'o'}]}});
    s.create();
    assert.equal(s.run('--go').status, 3);
    const reply = path.join(s.mock, 'r.txt'); fs.writeFileSync(reply, 'I reopened it. Nothing else to do.');
    assert.equal(s.run('--go', '--reply-file', reply).status, 0, 'the owner is not asked again');
    const trials = s.requests().filter(r => r.role === 'trial');
    assert.equal(trials.length, 3);
    assert.match(trials[2].prompt, /Need the owner\.[\s\S]*I reopened it\. Nothing else to do\.[\s\S]*grants nothing new/);
    const result = JSON.parse(fs.readFileSync(path.join(s.kit, 'runs', '01-a', 'a1', 'result.json'), 'utf8'));
    assert.deepEqual([result.verdict, result.trialStatus, result.friction.pauses[kind]], ['REVIEW', 'REPEATED_' + kind.toUpperCase(), 3]);
  }
});

test('an adapted repeat continues, and pauses of different kinds or two decisions in a row reach the owner', t => {
  const go = trial => { const s = setup(t, {scenario: {trial, assessor: ['PASS']}, automation: {acceptance: {mode: 'owner'}}}); s.create('--kind', 'backend');
    const reply = path.join(s.mock, 'r.txt'); fs.writeFileSync(reply, 'My answer.');
    return [s.run('--go').status, ...trial.slice(1).map(() => s.run('--go', '--reply-file', reply).status)]; };
  assert.deepEqual(go(['AWAITING_ACTIVATION', 'AWAITING_ACTIVATION', 'AUDIT_COMPLETE']).slice(0, 2), [3, 0]);
  assert.deepEqual(go(['AWAITING_PERMISSION', 'AWAITING_ACTIVATION', 'AUDIT_COMPLETE']), [3, 3, 0]);
  assert.deepEqual(go(['AWAITING_DECISION', 'AWAITING_DECISION', 'AUDIT_COMPLETE']), [3, 3, 0]);
});

test('host adapters keep sandboxes by role and read host output', () => {
  const cx = adapters.codex.args({role: 'assessor', cwd: '/p', model: 'gpt-x'});
  assert.deepEqual(cx.args.slice(cx.args.indexOf('-s'), cx.args.indexOf('-s') + 2), ['-s', 'read-only']);
  assert.deepEqual(adapters.codex.args({role: 'trial', cwd: '/p', model: 'gpt-x', session: 'S1'}).args.slice(-3), ['resume', 'S1', '-']);
  const tr = adapters.codex.args({role: 'trial', cwd: '/p', model: 'gpt-6.1-terra', effort: 'medium', writeDirs: ['/s']}).args;
  assert.ok(tr.join(' ').includes('-m gpt-6.1-terra -c model_reasoning_effort=medium'));
  assert.deepEqual(tr.slice(tr.indexOf('--add-dir'), tr.indexOf('--add-dir') + 2), ['--add-dir', '/s']);
  assert.equal(adapters.codex.args({role: 'assessor', cwd: '/p', model: 'm', effort: 'low', writeDirs: ['/s']}).args.includes('--add-dir'), false, 'the assessor never gets a writable folder');
  const cl = adapters.claude.args({role: 'assessor', model: 'opus', effort: 'medium', allowedTools: ['Bash(node:*)']}).args;
  assert.equal(cl[cl.indexOf('--effort') + 1], 'medium');
  assert.equal(cl[cl.indexOf('--permission-mode') + 1], 'plan');
  assert.equal(cl.includes('--allowedTools'), false);
  for (const h of ['codex', 'claude']) for (const role of ['trial', 'assessor', 'repair'])
    assert.doesNotMatch(adapters[h].args({role, cwd: '/p', model: 'm'}).args.join(' '), /dangerously|bypass|yolo|full-auto/);
  const codex = adapters.codex.parse([{type: 'thread.started', thread_id: 'T1'}, {type: 'item.completed', item: {type: 'agent_message', text: 'hi\nBRIDGE-EVAL-STATUS: AUDIT_COMPLETE'}}, {type: 'turn.completed', usage: {input_tokens: 3}}].map(JSON.stringify).join('\n'));
  assert.equal(adapters.codex.parse(JSON.stringify({type: 'item.completed', item: {type: 'collab_tool_call'}})).childCalls, 1);
  const failing = [{type: 'error', message: 'Reconnecting'}, {type: 'turn.failed', error: {message: 'Limit reached'}}];
  assert.equal(adapters.codex.parse(failing.map(JSON.stringify).join('\n')).failure, 'Limit reached');
  assert.equal(adapters.codex.parse([failing[0], {type: 'turn.completed', usage: {}}].map(JSON.stringify).join('\n')).failure, null);
  assert.equal(codex.session, 'T1'); assert.match(codex.text, /AUDIT_COMPLETE/); assert.equal(codex.cost, null);
  const claude = adapters.claude.parse([{type: 'system', subtype: 'init', session_id: 'C1', model: 'claude-opus-5-5'}, {type: 'result', result: 'done', session_id: 'C1', total_cost_usd: 0.5, permission_denials: [{tool_name: 'Bash'}]}].map(JSON.stringify).join('\n'));
  assert.deepEqual([claude.session, claude.text, claude.cost, claude.denials, claude.modelReported], ['C1', 'done', 0.5, 1, 'claude-opus-5-5']);
  assert.equal(substituted('opus', 'claude-opus-5-5'), false);
  assert.equal(substituted('claude-opus-5-5', 'claude-sonnet-5-5'), true);
  assert.throws(() => checkHost({host: 'claude', model: 'm', dangerouslySkipPermissions: true}, 'x'), /bypass/);
});

test('mock issue sink: consent bound to previewed bytes, redaction enforced, never networked', t => {
  const dir = fresh(t), sink = path.join(dir, 'sink'), consent = path.join(dir, 'consent.json');
  const sinkRun = (args, input) => spawnSync(process.execPath, [SINK, ...args], {input, encoding: 'utf8'});
  const report = '# Report\n\nGoal: totals per SKU. Failure: BOM broke the first parse. User found it; agent fixed it. Proof: oracle passed.\n';
  const preview = JSON.parse(sinkRun(['preview'], report).stdout);
  assert.equal(preview.sha256, digest(report)); assert.deepEqual(preview.leaks, []);
  assert.equal(fs.existsSync(sink), false, 'preview writes nothing');
  assert.equal(sinkRun(['submit', '--sink', sink, '--consent', consent], report).status, 2);
  fs.writeFileSync(consent, JSON.stringify({approved: true, by: 'owner', sha256: digest('other'), at: '2026-12-17T00:00:00Z'}));
  assert.match(sinkRun(['submit', '--sink', sink, '--consent', consent], report).stdout, /different bytes/);
  const leaky = report + 'Seen at C:\\Users\\someone\\proj and token: abcdef123456 from me@example.com\n';
  fs.writeFileSync(consent, JSON.stringify({approved: true, by: 'owner', sha256: digest(leaky), at: '2026-12-17T00:00:00Z'}));
  const refused = sinkRun(['submit', '--sink', sink, '--consent', consent], leaky);
  assert.equal(refused.status, 3);
  assert.deepEqual([...new Set(JSON.parse(refused.stdout).leaks.map(l => l.kind))].sort(), ['absolute path', 'email address', 'secret assignment']);
  assert.equal(fs.readdirSync(sink).filter(f => f.startsWith('refused-')).length, 3);
  fs.writeFileSync(consent, JSON.stringify({approved: true, by: 'owner', sha256: digest(report), at: '2026-12-17T00:00:00Z'}));
  const ok = sinkRun(['submit', '--sink', sink, '--consent', consent], report);
  assert.equal(ok.status, 0, ok.stdout);
  assert.equal(JSON.parse(ok.stdout).url, 'mock://issues/001');
  assert.deepEqual(JSON.parse(sinkRun(['list', '--sink', sink]).stdout).issues, ['001.md']);
  assert.deepEqual(scan('ghp_' + 'a'.repeat(30)).map(x => x.kind), ['credential']);
});

test('scoped assessor and repair models, widened repair scope and a scratch folder for installer checks', t => {
  const tier = m => ({host: 'command', command: [process.execPath, MOCK], model: m});
  const s = setup(t, {scenario: {trial: ['AUDIT_COMPLETE'], assessor: ['REVIEW system medium-high', 'PASS'], repair: ['CHANGED']},
    automation: {assessor: {byScope: {'low-medium': tier('astra-low'), 'medium-high': tier('opus-medium')}},
      repair: {source: '{{root}}/system', byScope: {'low-medium': tier('astra-low'), 'medium-high': tier('opus-medium')}}},
    plan: {cases: [{id: '01-small', kind: 'backend', scope: 'low-medium', scratch: true, setup: 'install from {{candidate}} and check in {{scratch}}', task: 't', observe: 'o'}]}});
  const made = s.create(); assert.equal(made.status, 0, made.stderr);
  assert.match(fs.readFileSync(path.join(s.kit, 'start-trial.md'), 'utf8'), /a separate empty scratch folder beside this project/);
  const dry = JSON.parse(s.run().stdout);
  assert.deepEqual(dry.open, [{id: '01-small', scope: 'low-medium', scratch: true}]);
  assert.equal(dry.roles.assessor.scopes['medium-high'].model, 'opus-medium');
  const r = s.run('--go'); assert.equal(r.status, 0, r.stderr);
  const req = s.requests(), trials = req.filter(x => x.role === 'trial');
  assert.deepEqual(req.filter(x => x.role === 'assessor').map(x => x.model), ['astra-low', 'astra-low'], 'case scope picks the assessor');
  assert.deepEqual(req.filter(x => x.role === 'repair').map(x => x.model), ['opus-medium'], 'repair widens to the scope the assessor reports');
  assert.equal(trials[0].writeDirs[0], trials[0].cwd + '-scratch');
  assert.ok(trials[0].prompt.includes((trials[0].cwd + '-scratch').replaceAll('\\', '/')));
  assert.ok(fs.existsSync(path.join(trials[0].writeDirs[0], 'installer-check.txt')));
  assert.ok(req.filter(x => x.role === 'assessor').every(x => x.addDirs.some(d => d.endsWith('-scratch'))), 'the assessor can read the scratch folder');
  assert.match(fs.readFileSync(path.join(s.kit, 'reports', 'summary.md'), 'utf8'), /assessor command astra-low - \(low-medium\): 2/);
  const launches = JSON.parse(fs.readFileSync(path.join(s.kit, 'runs', '01-small', 'a1', 'launches.json'), 'utf8'));
  assert.deepEqual(launches.map(l => [l.role, l.scope]), [['trial', null], ['assessor', 'low-medium'], ['repair', 'medium-high']]);
  assert.equal(pick({source: 'x', byScope: {'low-medium': {model: 'a'}, 'medium-high': {model: 'b'}}}, 'medium-high').source, 'x');
  assert.deepEqual([wider('low-medium', 'low-medium'), wider('low-medium', null), wider('medium-high', 'low-medium')], ['low-medium', 'medium-high', 'medium-high']);
});

test('Windows: shims run through cmd.exe with arguments intact and Bridgecode app shims are refused', {skip: process.platform !== 'win32'}, t => {
  const dir = fresh(t), app = path.join(dir, '.bridgecode-app', 'bin'); fs.mkdirSync(app, {recursive: true});
  fs.writeFileSync(path.join(dir, 'echo.mjs'), 'process.stdout.write(JSON.stringify(process.argv.slice(2)))');
  fs.writeFileSync(path.join(dir, 'fakehost.cmd'), `@ECHO off\r\n"${process.execPath}" "%~dp0\\echo.mjs" %*\r\n`);
  fs.writeFileSync(path.join(app, 'codex.cmd'), '@exit /b 1\r\n');
  const env = {...process.env, PATH: dir + ';' + process.env.PATH};
  const r = resolveCommand('fakehost', env); assert.equal(r.shim, true);
  const args = ['exec', '-c', 'model_reasoning_effort=medium', 'a b', 'q"uote', 'amp&pipe|', '50%PATH%', 'C:\\dir with space\\', '(paren)!^', ''];
  const c = commandLine(r.file, args);
  assert.deepEqual(JSON.parse(spawnSync(c.cmd, c.args, {windowsVerbatimArguments: true, encoding: 'utf8'}).stdout), args);
  assert.throws(() => resolveCommand('codex', {...process.env, PATH: app}), /outside the app/);
  assert.equal(resolveCommand('no-such-host-xyz', {PATH: dir}).file, null);
});

test('the cheapGPT 1.11.1 plan is Codex-only backend and holds until the target and the v1.11.0 tag are ready', t => {
  const root = fresh(t), dir = path.join(root, 'core', 'bridge-eval'); fs.mkdirSync(dir, {recursive: true});
  for (const n of CORE) fs.copyFileSync(fileURLToPath(new URL(n, import.meta.url)), path.join(dir, n));
  const pkg = path.join(root, 'cheapgpt');
  const roles = v => ({version: v, profiles: {cheap: [{role: 'Root'}, {builder: 'dynamic', model: 'gpt-6.1-terra', effort: 'medium'}, {builder: 'mechanical', model: 'gpt-6-luna', effort: 'max'}]}});
  const put = (f, o) => { fs.mkdirSync(path.dirname(path.join(pkg, f)), {recursive: true}); fs.writeFileSync(path.join(pkg, f), JSON.stringify(o)); };
  put('flow.json', {version: '1.11.0'}); put('editions/codex/profiles/roles.json', roles('1.11.0'));
  const planFile = fileURLToPath(new URL('plans/cheapgpt-1.11.1.json', import.meta.url)), plan = JSON.parse(fs.readFileSync(planFile, 'utf8'));
  assert.ok(plan.cases.every(c => c.kind === 'backend'));
  assert.ok(plan.cases.every(c => /--edition codex --profile cheap/.test(c.setup)), 'every task installs the Codex edition');
  assert.deepEqual([plan.automation.trial.host, plan.automation.trial.model, plan.automation.trial.effort], ['codex', 'gpt-6.1-terra', 'medium']);
  for (const r of ['assessor', 'repair']) assert.deepEqual(Object.values(plan.automation[r].byScope).map(x => [x.host, x.model, x.effort]),
    [['codex', 'gpt-6.3-astra', 'low'], ['claude', 'claude-opus-5-5', 'medium']]);
  assert.match(plan.cases.find(c => c.scratch).setup, /git -C "\{\{cheapgpt\}\}" archive --format=tar -o "\{\{scratch\}\}\/cheapgpt-1\.11\.0\.tar" v1\.11\.0/);
  assert.doesNotMatch(JSON.stringify(plan.cases), /192b508|fullstack|browser/);
  const node = (...a) => spawnSync(process.execPath, [path.join(dir, 'create.mjs'), planFile, '--var', 'cheapgpt=' + pkg.replaceAll('\\', '/'), ...a], {cwd: root, encoding: 'utf8'});
  assert.match(node().stderr, /Target refused[\s\S]*Released 1\.11\.0 tag/);
  const held = node('--hold', '--kind', 'backend');
  assert.equal(held.status, 0, held.stderr);
  assert.deepEqual(JSON.parse(held.stdout).cases, ['01-codex-fresh', '02-installer-fusion-exp', '03-report-decline', '04-report-submit', '05-builder-split']);
  const kit = path.join(root, 'temporary', 'bridge-eval', plan.suite);
  const auto = fs.readFileSync(path.join(kit, 'start-auto.md'), 'utf8');
  assert.match(auto, /HOLD · live execution is not authorized/);
  assert.match(auto, /\{\{scratch\}\}, a separate folder Bridge-eval created/);
  assert.match(spawnSync(process.execPath, [path.join(dir, 'run.mjs'), kit], {encoding: 'utf8'}).stderr, /on hold/);
  assert.match(fs.readFileSync(path.join(kit, 'assess-prompt.md'), 'utf8'), /SCOPE: low-medium\|medium-high/);
  assert.ok(fs.readFileSync(path.join(kit, 'active', '03-report-decline', 'files', 'data', 'events.jsonl'), 'utf8').startsWith('\ufeff'));
  put('flow.json', {version: '1.11.1'}); put('editions/codex/profiles/roles.json', roles('1.11.1')); put('editions/fusion/profiles/roles.json', {version: '1.11.1'});
  const refresh = () => spawnSync(process.execPath, [path.join(dir, 'create.mjs'), planFile, '--refresh-starter', '--hold'], {cwd: root, encoding: 'utf8'});
  const still = refresh(); assert.equal(still.status, 0, still.stderr);
  const left = JSON.parse(still.stdout).hold;
  assert.equal(left.length, 2, 'only the release tag and the committed tree still hold: ' + left);
  assert.match(left[0], /cheapgpt at v1\.11\.0:flow\.json/);
  assert.match(left[1], /cheapGPT repository committed: .* has unreadable, expected a clean working tree/);
});

test('a requirement read from a Git release tag checks that tag without the working tree', t => {
  const repo = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
  const tagged = spawnSync('git', ['-C', repo, 'show', 'bridge-eval-v1.0.0:core/bridge-eval/package.json'], {encoding: 'utf8'});
  if (tagged.status !== 0) return t.skip('no bridge-eval-v1.0.0 tag in this checkout');
  const s = setup(t, {automation: {repair: undefined}, plan: {cases: [{id: '01-a', setup: 'x', task: 't', observe: 'o'}],
    requires: [{label: 'tag', repo: repo.replaceAll('\\', '/'), ref: 'bridge-eval-v1.0.0', file: 'core/bridge-eval/package.json', json: 'version', equals: '1.0.0'}]}});
  const made = s.create(); assert.equal(made.status, 0, made.stderr);
  assert.equal(JSON.parse(made.stdout).hold, null);
  const v = spawnSync(process.execPath, [path.join(s.dir, 'verify.mjs'), path.join(s.kit, 'manifest.json')], {encoding: 'utf8'});
  assert.equal(v.status, 0, v.stderr);
});
