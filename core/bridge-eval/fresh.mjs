// Fresh runs: node core/bridge-eval/fresh.mjs trials.json [--go] [--control] [--again SITUATION[:VERSION],...]
//   --control runs only the control: what the model does by itself, before anything is tested
//   or fresh.mjs trials.json --reply RUN "words"   answers an agent that stopped to ask, in its same session
// Gives the same natural request to new agents, one per version of a prompt, feature or system, plus a
// control that gets nothing. Results stay in <plan folder>/results and are the baseline: a run that already
// has a result is never repeated, unless its situation changed or --again names it.
// Without --go it lists what would run and spends nothing.
// The plan format is in README.md, "Fresh runs".
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {checkHost, launchAsync, substituted} from './hosts.mjs';

const argv = process.argv.slice(2), go = argv.includes('--go');
const file = argv[0] && !argv[0].startsWith('--') ? path.resolve(argv[0]) : null;
if (!file || !fs.existsSync(file)) throw Error('Use fresh.mjs trials.json [--go] [--again SITUATION[:VERSION],...]');
const home = path.dirname(file), at = f => path.resolve(home, f), results = path.join(home, 'results');
const plan = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const name = /^[a-z0-9]+(-[a-z0-9]+)*$/;
for (const k of ['hosts', 'versions', 'situations']) {
  if (!plan[k] || !Object.keys(plan[k]).length) throw Error('Name at least one entry in ' + k);
  for (const n of Object.keys(plan[k])) if (!name.test(n)) throw Error(`${k}: ${n} needs lowercase words joined by hyphens`);
}
if (plan.versions.control) throw Error('control is added by itself: the same request with nothing under test');
const guide = h => h.instructions || {claude: 'CLAUDE.md', codex: 'AGENTS.md'}[h.host];
for (const [n, h] of Object.entries(plan.hosts)) { checkHost(h, 'hosts.' + n); if (!guide(h)) throw Error(`hosts.${n}: name the "instructions" file this host reads`); }
for (const [n, v] of Object.entries(plan.versions)) {
  if ([v.text, v.prompt, v.setup].filter(Boolean).length !== 1) throw Error(`versions.${n}: give it a text, a prompt or a setup, one of the three`);
  // A clean host leaves out project settings too, so what is installed in the project might never be read.
  if (!v.prompt) for (const [k, h] of Object.entries(plan.hosts)) if (h.clean && h.clean!=='project') throw Error(`versions.${n}: a clean host (hosts.${k}) takes only a prompt. Leave "clean" out to test a text or a setup`);
  if (v.setup && !v.source) throw Error(`versions.${n}: name the "source" folder its setup installs, so a change in it is noticed`);
  for (const f of [v.text, v.prompt, v.source]) if (f && !fs.existsSync(at(f))) throw Error(`versions.${n}: ${f} does not exist`);
}
for (const [n, s] of Object.entries(plan.situations)) {
  if (typeof s.request !== 'string' || !s.request.trim()) throw Error(`situations.${n}: write the request`);
  if (s.next !== undefined && (typeof s.next !== 'string' || !s.next.trim())) throw Error(`situations.${n}: write the "next" request, or leave it out`);
  if (s.material && !fs.existsSync(at(s.material))) throw Error(`situations.${n}: ${s.material} does not exist`);
  // The control would read it too, and a useful text would look as if it added nothing.
  if (s.material && Object.values(plan.versions).some(v => v.text)) for (const h of Object.values(plan.hosts))
    if (fs.existsSync(path.join(at(s.material), guide(h)))) throw Error(`situations.${n}: the material already has ${guide(h)}, and the control would read it. Take it out of the material`);
}

const noGit = f => path.basename(f) !== '.git';
const sha = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
const files = (d, base = d) => fs.readdirSync(d, {withFileTypes: true}).filter(e => e.name !== '.git')
  .flatMap(e => e.isDirectory() ? files(path.join(d, e.name), base) : [path.relative(base, path.join(d, e.name)).replaceAll('\\', '/')]).sort();
const treeSha = d => sha(files(d).map(f => f + '\0' + sha(fs.readFileSync(path.join(d, f)))).join('\0'));
const situationSha = s => sha(JSON.stringify([s.request, !!s.git, s.material ? treeSha(at(s.material)) : null, ...(s.next ? [s.next] : [])]));
const versionSha = v => v ? sha(v.prompt ? 'prompt\0' + fs.readFileSync(at(v.prompt), 'utf8') : v.text ? fs.readFileSync(at(v.text), 'utf8') : JSON.stringify(v.setup) + treeSha(at(v.source))) : null;
const saved = id => { try { return JSON.parse(fs.readFileSync(path.join(results, id + '.json'), 'utf8')); } catch { return null; } };

const i = argv.indexOf('--again'), again = i < 0 ? [] : (argv[i + 1] || '').split(',').filter(Boolean);
for (const a of again) { const [s, v] = a.split(':'); if (!plan.situations[s] || (v && v !== 'control' && !plan.versions[v])) throw Error('--again: no such run ' + a); }
const all = Object.keys(plan.situations).flatMap(s => ['control', ...Object.keys(plan.versions)].flatMap(v => Object.keys(plan.hosts).map(h => ({id: [s, v, h].join('.'), situation: s, version: v, host: h}))));
const spec = h => sha(JSON.stringify(plan.hosts[h]));
for (const j of all) {
  const r = saved(j.id), s = plan.situations[j.situation], v = plan.versions[j.version];
  j.why = !r ? 'no result yet' : r.error ? 'the last run failed to finish' : r.situationSha !== situationSha(s) ? 'the situation changed' : r.hostSha !== spec(j.host) ? 'the host or model changed'
    // Naming a situation repeats the versions whose text changed since their result. A control only by its full name.
    : again.includes(j.situation + ':' + j.version) || (again.includes(j.situation) && v && r.versionSha !== versionSha(v)) ? 'asked again' : null;
  j.earlier = !!r && !!v && r.versionSha !== versionSha(v);
}
const n = argv.indexOf('--reply'), answer = n < 0 ? null : {id: argv[n + 1], words: argv[n + 2]};
if (answer) { const j = all.find(j => j.id === answer.id); if (!j || j.why || !answer.words) throw Error('--reply needs a finished run and the words to send' + (j?.why ? ': ' + j.why : '')); }
if (answer && saved(answer.id).next) throw Error('--reply cannot follow a run with "next": the second agent already used the first answer. Write the request so that it needs no question');
const todo = answer ? [] : all.filter(j => j.why && (j.version === 'control' || !argv.includes('--control')));
if (!go && !answer) {
  console.log(JSON.stringify({dryRun: true, run: todo.map(j => `${j.id}: ${j.why}`), kept: all.filter(j => !j.why).map(j => j.id + (j.earlier ? ' (from an earlier text)' : ''))}, null, 1));
  process.exit(0);
}

// A prompt reaches the agent as a person would give it: after the request, in the same message.
const withPrompt = (request, prompt) => `${request.trim()}\n\nUse the prompt below to answer:\n\n${prompt.trim()}`;
// Work happens outside every project: agents read the instructions of each parent folder.
async function run(j) {
  const s = plan.situations[j.situation], v = plan.versions[j.version], h = plan.hosts[j.host];
  const record = {id: j.id, model: h.model, effort: h.effort ?? null, situationSha: situationSha(s), versionSha: versionSha(v), hostSha: spec(j.host)};
  for (const e of ['.jsonl', '.diff']) fs.rmSync(path.join(results, j.id + e), {force: true});
  const sent = v?.prompt ? withPrompt(s.request, fs.readFileSync(at(v.prompt), 'utf8')) : s.request;
  let r, room, before, dir, env;
  record.attempts = [];
  for (let turn = 1; turn <= (plan.retry === false ? 1 : 3); turn++) {
    room = fs.mkdtempSync(path.join(os.tmpdir(), 'w-')); dir = path.join(room, 'project'); before = path.join(room, 'before');
    fs.mkdirSync(dir); if (s.material) fs.cpSync(at(s.material), dir, {recursive: true, filter: noGit});
    if (v?.text) fs.copyFileSync(at(v.text), path.join(dir, guide(h)));
    const git = (...a) => { const p = spawnSync('git', ['-c', 'user.name=Project', '-c', 'user.email=project@example.invalid', '-c', 'core.autocrlf=false', ...a], {cwd: dir, encoding: 'utf8'}); if (p.status) throw Error('git ' + a[0] + ': ' + p.stderr); };
    if (s.git) git('init', '-q');
    for (const [cmd, ...args] of v?.setup || []) { const p = spawnSync(cmd, args.map(a => a.replaceAll('{{source}}', at(v.source))), {cwd: dir, encoding: 'utf8'}); if (p.status !== 0) throw Error(`${j.version} setup failed: ${cmd} ${args.join(' ')}\n${p.stderr || p.stdout || p.error}`); }
    if (s.git) { git('add', '-A'); git('commit', '-q', '--allow-empty', '-m', 'Start'); }
    fs.cpSync(dir, before, {recursive: true, filter: noGit});
    env = {...process.env, BRIDGE_EVAL_RUN: j.id + '-' + path.basename(room)};
    r = await launchAsync(h, {role: 'trial', prompt: sent, cwd: dir}, {timeoutMs: (plan.timeoutMinutes || 60) * 60000, env});
    record.attempts.push({usage:r.usage, childCalls:r.childCalls, exit:r.exit, start:r.launchedAt, end:r.endedAt});
    if (r.error || (r.exit === 0 && r.text)) break;
  }
  record.run = env.BRIDGE_EVAL_RUN; record.turns = []; record.sent = sent;
  // What the first agent wrote is used by a fresh one, on a request the first never saw.
  if (s.next && !r.error && r.exit === 0 && r.text) {
    const used = withPrompt(s.next, r.text), n = await launchAsync(h, {role: 'trial', prompt: used, cwd: fs.mkdtempSync(path.join(os.tmpdir(), 'n-'))}, {timeoutMs: (plan.timeoutMinutes || 60) * 60000, env});
    record.next = {said: s.next, sent: used, reply: n.text, seconds: Math.round((Date.parse(n.endedAt) - Date.parse(n.launchedAt)) / 1000), usage:n.usage, childCalls:n.childCalls, cost: n.cost};
    if (n.error || n.exit !== 0 || !n.text) r.error = `the next agent ended with exit ${n.exit}: ${n.error || n.stderr.slice(-400) || 'no answer'}`;
    else if (substituted(h.model, n.modelReported)) r.error = `the next agent used ${n.modelReported}`;
  }
  save(record, s.request, r, room);
}
// Every turn stays in the record. The changes are always counted from the start of the project.
function save(record, said, r, room) {
  const error = r.error || (r.exit !== 0 || !r.text ? `the host ended with exit ${r.exit} and ${r.text ? 'an incomplete' : 'no'} answer: ${r.stderr.slice(-400)}` : substituted(record.model, r.modelReported) ? `the host used ${r.modelReported}` : record.session && r.session && r.session !== record.session ? 'the host answered in another session' : null);
  const after = path.join(room, 'after'); fs.rmSync(after, {recursive: true, force: true}); fs.cpSync(path.join(room, 'project'), after, {recursive: true, filter: noGit});
  const d = spawnSync('git', ['diff', '--no-index', '--no-color', 'before', 'after'], {cwd: room, encoding: 'utf8', maxBuffer: 1 << 28});
  if (d.error) throw Error('git is needed to show the changes: ' + d.error.message);
  record.turns.push({said, reply: r.text, at: r.launchedAt, seconds: Math.round((Date.parse(r.endedAt) - Date.parse(r.launchedAt)) / 1000), cost: r.cost, usage: r.usage, childCalls:r.childCalls, denials: r.denials});
  Object.assign(record, {session: r.session || record.session, error, room});
  fs.mkdirSync(results, {recursive: true});
  fs.appendFileSync(path.join(results, record.id + '.jsonl'), r.stdout.trimEnd() + '\n');
  fs.writeFileSync(path.join(results, record.id + '.diff'), d.stdout || '');
  fs.writeFileSync(path.join(results, record.id + '.json'), JSON.stringify(record, null, 1) + '\n');
  console.log(`${error ? 'FAILED ' : 'done '} ${record.id}${error ? ': ' + error : ''}`);
}
if (answer) {
  const r = saved(answer.id), j = all.find(j => j.id === answer.id), h = plan.hosts[j.host];
  save(r, answer.words, await launchAsync(h, {role: 'trial', prompt: answer.words, cwd: path.join(r.room, 'project'), session: r.session}, {timeoutMs: (plan.timeoutMinutes || 60) * 60000, env: {...process.env, BRIDGE_EVAL_RUN: r.run}}), r.room);
} else console.log(`${todo.length} fresh runs, ${all.length - todo.length} kept`);
let next = 0, failed = 0;
await Promise.all(Array.from({length: Math.min(plan.parallel || 4, todo.length)}, async () => { for (let j; (j = todo[next++]);) try { await run(j); if (saved(j.id)?.error) failed++; } catch (e) {   // the failure replaces any earlier result, so an old answer never stands under a new request
  failed++; fs.mkdirSync(results, {recursive: true}); fs.writeFileSync(path.join(results, j.id + '.json'), JSON.stringify({id: j.id, error: e.message}, null, 1) + '\n'); console.log(`FAILED  ${j.id}: ${e.message}`); } }));

// Outputs side by side, by situation, the control first.
const md = ['# Outputs, side by side', ''];
for (const [n, s] of Object.entries(plan.situations)) {
  md.push('## ' + n, '', ...s.request.trim().split('\n').map(l => '> ' + l), '');
  for (const j of all.filter(j => j.situation === n)) { const r = saved(j.id); if (!r || (!r.error && r.situationSha !== situationSha(s))) continue; const v = plan.versions[j.version];
    if (r.error) { md.push(`### ${j.version} · ${j.host}`, '', '**Did not finish:** ' + r.error, ''); continue; }
    md.push(`### ${j.version} · ${j.host}`, '', `${r.turns.reduce((t, x) => t + x.seconds, 0)} s · [changes](${j.id}.diff) · [raw record](${j.id}.jsonl) · project: ${path.join(r.room, 'project')}${v && r.versionSha !== versionSha(v) ? ' · **from an earlier text**' : ''}`, '', ...r.turns.flatMap((x, i) => [...(i ? ['', '> **Answered:** ' + x.said, ''] : []), x.reply.trim()]), '', ...(r.next ? [`**A fresh agent then used it** · ${r.next.seconds} s`, '', '> ' + r.next.said, '', r.next.reply.trim(), ''] : [])); }
}
if (fs.existsSync(results)) { fs.writeFileSync(path.join(results, 'outputs.md'), md.join('\n')); console.log('Outputs: ' + path.join(results, 'outputs.md')); }
process.exit(failed || (answer && saved(answer.id).error) ? 1 : 0);
