// Blind judgment: node core/bridge-eval/blind.mjs trials.json VERSION [--go]
// Pairs each answer of VERSION with the control's answer to the same request from the same model, hides
// which is which, and gives the pairs to two judges in opposite orders. The runs come from fresh.mjs, and
// the verdicts stay in <plan folder>/results/blind. Without --go it lists the pairs and spends nothing.
// The plan names "judges" (two host specs from different model families) and "judge" (what each one reads):
//   "judge": {"result": "judge.md", "created": "judge-created.md"}   created: only when a situation has "next"
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {checkHost, launchAsync, substituted} from './hosts.mjs';

const [arg, version] = process.argv.slice(2), go = process.argv.includes('--go');
if (!arg || !fs.existsSync(arg) || !version || version.startsWith('--')) throw Error('Use blind.mjs trials.json VERSION [--go]');
const file = path.resolve(arg), home = path.dirname(file), at = f => path.resolve(home, f), results = path.join(home, 'results');
const plan = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')), v = plan.versions?.[version];
if (!v) throw Error('no such version: ' + version);
const judges = Object.entries(plan.judges || {});
if (judges.length !== 2) throw Error('Name two "judges" in the plan, from different model families');
for (const [n, j] of judges) checkHost(j, 'judges.' + n);
const saved = id => { try { const r = JSON.parse(fs.readFileSync(path.join(results, id + '.json'), 'utf8')); return r.error ? null : r; } catch { return null; } };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// An answer from another text, request, model or setting says nothing about this one. fresh.mjs knows which
// answers are current, so it is asked, and nothing is judged until every one is there.
const ask = spawnSync(process.execPath, [fileURLToPath(new URL('fresh.mjs', import.meta.url)), file], {encoding: 'utf8'});
if (ask.status !== 0) throw Error(ask.stderr.match(/^Error: (.*)$/m)?.[1] || ask.stderr);
const current = new Set(JSON.parse(ask.stdout).kept);   // an answer from an earlier text carries a note, so it is not here
const parts = {result: [], created: []}, missing = [];
for (const [s, {request, next}] of Object.entries(plan.situations)) for (const h of Object.keys(plan.hosts)) {
  const [w, c] = [version, 'control'].map(x => saved([s, x, h].join('.')));
  if (!w || !c || [version, 'control'].some(x => !current.has([s, x, h].join('.')))) { missing.push(s + '.' + h); continue; }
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

const ending = n => `\n\nAfter your reasons, end with one line for each of the ${n} pairs, in this form, with nothing after them:\npair-1: ONE CLEAR\nThe first word is ONE or TWO. The second is CLEAR, SLIGHT or TIE.`;
async function judge(part, pairs, order, [name, spec], first) {
  const sides = i => (order[i] === 'with') === first ? ['with', 'without'] : ['without', 'with'];
  const prompt = fs.readFileSync(at(plan.judge[part]), 'utf8').trim() + ending(pairs.length) + pairs.map((p, i) => {
    const [one, two] = sides(i);
    return `\n\n===== pair-${i + 1} =====\n\n# Request\n\n${p.request.trim()}\n\n<<<<< ANSWER ONE >>>>>\n\n${p[one].trim()}\n\n<<<<< ANSWER TWO >>>>>\n\n${p[two].trim()}`;
  }).join('');
  const r = await launchAsync(spec, {role: 'trial', prompt, cwd: fs.mkdtempSync(path.join(os.tmpdir(), 'j-'))}, {timeoutMs: (plan.timeoutMinutes || 60) * 60000});
  // Only the last lines count: a verdict written among the reasons is not the final one.
  const last = (r.text || '').split('\n').filter(l => l.trim()).slice(-pairs.length).map(l => l.match(/^\W*pair-(\d+)\W+(ONE|TWO)\W+(CLEAR|SLIGHT|TIE)\W*$/)).filter(Boolean), said = new Map(last.map(m => [+m[1], m]));
  const error = r.error || (r.exit !== 0 ? `ended with exit ${r.exit}: ${r.stderr.slice(-300)}` : substituted(spec.model, r.modelReported) ? `used ${r.modelReported}`
    : pairs.some((_, i) => !said.has(i + 1)) ? `ended with ${said.size} verdicts for ${pairs.length} pairs` : null);
  const verdicts = error ? [] : pairs.map((p, i) => { const [, , won, by] = said.get(i + 1); return {id: p.id, preferred: by === 'TIE' ? 'tie' : sides(i)[won === 'ONE' ? 0 : 1], by}; });
  const count = f => verdicts.filter(f).length;
  return {judge: name, model: spec.model, error, pairs: pairs.length, wins: count(x => x.preferred === 'with'), clear: count(x => x.preferred === 'with' && x.by === 'CLEAR'), losses: count(x => x.preferred === 'without'), verdicts, text: r.text};
}
const out = {version, versionSha: saved([Object.keys(plan.situations)[0], version, Object.keys(plan.hosts)[0]].join('.')).versionSha, at: new Date().toISOString(), parts: {}};
await Promise.all(used.map(async ([part, list]) => {
  const pairs = shuffle([...list]), order = shuffle(pairs.map((_, i) => i % 2 ? 'without' : 'with'));
  out.parts[part] = await Promise.all(judges.map((j, k) => judge(part, pairs, order, j, k === 0)));
}));
const save = path.join(results, 'blind', `${version}.${out.at.replace(/\D/g, '')}.json`);
fs.mkdirSync(path.dirname(save), {recursive: true}); fs.writeFileSync(save, JSON.stringify(out, null, 1) + '\n');
let failed = 0;
for (const [part, js] of Object.entries(out.parts)) for (const j of js) {
  if (j.error) { failed++; console.log(`${part} · ${j.judge}: FAILED, ${j.error}`); continue; }
  console.log(`${part} · ${j.judge}: preferred ${j.wins} of ${j.pairs}, ${j.clear} clear, ${j.losses} lost. ${j.wins === j.pairs && j.clear * 2 >= j.pairs ? 'Meets the bar' : 'Below the bar'}`);
  for (const x of j.verdicts) console.log(`   ${x.id}: ${x.preferred === 'tie' ? 'tie' : x.preferred + ', ' + x.by.toLowerCase()}`);
}
console.log('Verdicts and reasons: ' + save);
process.exit(failed ? 1 : 0);
