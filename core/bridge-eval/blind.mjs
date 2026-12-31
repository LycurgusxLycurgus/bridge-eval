// Blind judgment: node core/bridge-eval/blind.mjs trials.json VERSION [--go]
// Pairs each answer of VERSION with the control's answer to the same request from the same model, hides
// which is which, and gives the pairs to two judges in the same anonymous order. The runs come from fresh.mjs, and
// the verdicts stay in <plan folder>/results/blind. Without --go it lists the pairs and spends nothing.
// The plan names "judges" (two host specs from different model families) and "judge" (what each one reads):
//   "judge": {"result": "judge.md", "created": "judge-created.md"}   created: only when a situation has "next"
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {prepare,message,read,decide} from '../overkill/council.mjs';
import {requireLarge} from './policy.mjs';
import {checkHost, launchAsync, substituted} from './hosts.mjs';

const [arg, version] = process.argv.slice(2), go = process.argv.includes('--go');
if (!arg || !fs.existsSync(arg) || !version || version.startsWith('--')) throw Error('Use blind.mjs trials.json VERSION [--go]');
const file = path.resolve(arg), home = path.dirname(file), at = f => path.resolve(home, f), results = path.join(home, 'results');
const plan = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')), v = plan.versions?.[version];
if (!v) throw Error('no such version: ' + version);
const reference = plan.reference || 'control';
const judges = Object.entries(plan.judges || {});
if (judges.length < 1) throw Error('Name the "judges" in the plan, from different model families');
for (const [n, j] of judges) { requireLarge(j,'Judge',plan.registry); checkHost(j, 'judges.' + n); }
const saved = id => { try { const r = JSON.parse(fs.readFileSync(path.join(results, id + '.json'), 'utf8')); return r.error ? null : r; } catch { return null; } };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// An answer from another text, request, model or setting says nothing about this one. fresh.mjs knows which
// answers are current, so it is asked, and nothing is judged until every one is there.
const ask = spawnSync(process.execPath, [fileURLToPath(new URL('fresh.mjs', import.meta.url)), file], {encoding: 'utf8'});
if (ask.status !== 0) throw Error(ask.stderr.match(/^Error: (.*)$/m)?.[1] || ask.stderr);
const current = new Set(JSON.parse(ask.stdout).kept);   // an answer from an earlier text carries a note, so it is not here
const parts = {result: [], created: []}, missing = [];
for (const [s, {request, next}] of Object.entries(plan.situations)) for (const h of Object.keys(plan.hosts)) {
  const [w, c] = [version, reference].map(x => saved([s, x, h].join('.')));
  if (!w || !c || [version, reference].some(x => !current.has([s, x, h].join('.')))) { missing.push(s + '.' + h); continue; }
  const id = s + '.' + h, last = r => r.turns.at(-1).reply;
  parts.result.push({id, request: next || request, with: w.next?.reply ?? last(w), without: c.next?.reply ?? last(c)});
  if (next) parts.created.push({id, request, with: last(w), without: last(c)});
}
if (missing.length) throw Error('Run fresh.mjs first. No current answers for ' + missing.join(', '));
const used = Object.entries(parts).filter(([, p]) => p.length);
for (const [n] of used) if (!plan.judge?.[n] || !fs.existsSync(at(plan.judge[n]))) throw Error(`judge.${n}: name the file its judges read. Start from forms/judge.md`);
if (!go) {
  console.log(JSON.stringify({dryRun: true, judges: judges.map(([n, j]) => `${n}: ${j.model}`), pairs: Object.fromEntries(used.map(([n, p]) => [n, p.map(x => x.id)]))}, null, 1));
  process.exit(0);
}


const out = {
  reference,
  version,
  versionSha: saved([Object.keys(plan.situations)[0], version, Object.keys(plan.hosts)[0]].join('.')).versionSha,
  at: new Date().toISOString(),
  parts: {}
};
let failed = false;
for (const [part, list] of used) {
  const pairs = shuffle([...list]);
  const rubric = fs.readFileSync(at(plan.judge[part]), 'utf8').trim();
  const contract = plan.contracts?.[part] || {goal: rubric, rules: ['Law 1: Fulfill the stated request with evidence.']};
  const batch = prepare(pairs.map(p => ({...contract, request: p.request, candidate: p.with, control: p.without})), Math.random);
  const prompt = message(batch.inputs);
  const votes = [];
  const data = out.parts[part] = {ids: pairs.map(p => p.id), key: batch.key, judges: []};
  for (const [name, spec] of judges) {
    const r = await launchAsync({...spec, clean: true}, {role: 'trial', prompt, cwd: fs.mkdtempSync(path.join(os.tmpdir(), 'j-'))}, {timeoutMs: (plan.timeoutMinutes || 60) * 60000});
    const record = {name, model: spec.model, usage: r.usage};
    data.judges.push(record);
    try {
      if (r.error || r.exit !== 0 || r.denials || r.childCalls || substituted(spec.model, r.modelReported)) throw Error('Invalid judge execution');
      votes.push(read(r.text, batch));
    } catch (e) {
      failed = true;
      record.error = e.message;
      console.log(part + ' FAILED, ' + e.message);
    }
  }
  if (votes.length === judges.length) {
    data.proof = decide(batch, votes);
    console.log(part + ' preferred ' + data.proof.wins + ' of ' + pairs.length + ', ' + data.proof.losses + ' lost, ' + data.proof.ties + ' no advantage');
  }
}
const save = path.join(results, 'blind', `${version}.${out.at.replace(/\D/g, '')}.json`);
fs.mkdirSync(path.dirname(save), {recursive: true});
fs.writeFileSync(save, JSON.stringify(out, null, 1) + '\n');
console.log('Verdicts and reasons: ' + save);
process.exit(failed ? 1 : 0);
