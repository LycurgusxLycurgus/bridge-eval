// Automated trials: node core/bridge-eval/run.mjs <kit> [--go] [--case ID] [--workspace DIR]
//   [--reply-file FILE] [--timeout-minutes N] [--max-cost USD]
// Without --go it prints the launch plan and spends nothing. With --go it runs each open case in a
// new disposable project through the trial host, gathers the same-session audit, launches a
// separate assessor, records the attempt, repairs a copy of the system and retries within the
// plan's bounds, then reruns passes made stale by a repair and writes a consolidated summary.
// Choices inside the disposable project get an automatic answer, labelled as such, unless the plan
// says otherwise. Permissions and activation pause the run (exit 3) until the owner's verbatim reply
// arrives through --reply-file. The original source is never edited;
// a repaired candidate is offered to the owner as reports/candidate.patch. Assessor and repair may
// name one model per scope (low-medium, medium-high): a case's scope picks its assessor, and a
// repair runs at the wider of the case scope and the scope the assessor reports.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {launch, substituted, checkHost, pick, tiers, wider, resolveCommand, SCOPES} from './hosts.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = path.resolve(here, '../..');
const argv = process.argv.slice(2);
const opt = k => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
const kit = path.resolve(argv[0] && !argv[0].startsWith('--') ? argv[0] : '.');
const go = argv.includes('--go');
const read = f => fs.readFileSync(f, 'utf8').replace(/^﻿/, '');
if (!fs.existsSync(path.join(kit, 'manifest.json'))) throw Error('Use run.mjs <kit folder> [--go]');
const plan = JSON.parse(read(path.join(kit, 'plan.json')));
const manifest = JSON.parse(read(path.join(kit, 'manifest.json')));
const auto = plan.automation;
if (!auto || !fs.existsSync(path.join(kit, 'start-auto.md'))) throw Error('This kit has no automation block. Add one to the plan and refresh the starter.');
if (manifest.hold) throw Error('This kit is on hold: ' + manifest.hold.join('; '));
for (const [r, s] of [['trial', auto.trial], ['assessor', auto.assessor], ...(auto.repair ? [['repair', auto.repair]] : [])]) checkHost(s, 'automation.' + r);

const limits = {attempts: auto.maxAttempts || 3, launches: auto.maxLaunches || 40, resumes: auto.maxResumes || 4,
  cost: opt('--max-cost') ? Number(opt('--max-cost')) : auto.maxCostUsd ?? null,
  timeoutMs: Number(opt('--timeout-minutes') || auto.timeoutMinutes || 60) * 60000};
const workspace = path.resolve(opt('--workspace') || path.join(os.tmpdir(), 'bridge-eval-runs'));
const scopeOf = id => (id === 'final' ? plan.final : plan.cases.find(c => c.id === id))?.scope || 'medium-high';
const caseOf = id => (id === 'final' ? plan.final : plan.cases.find(c => c.id === id)) || {};
const describeRole = spec => { let found; try { found = spec.host === 'command' ? spec.command[0] : resolveCommand(spec.host === 'codex' ? 'codex' : 'claude').file || 'NOT FOUND on PATH'; } catch (e) { found = 'REFUSED: ' + e.message; }
  return {host: spec.host, model: spec.model, effort: spec.effort ?? null, executable: found}; };
const roleView = role => role.byScope ? Object.fromEntries(tiers(role).map(([s, t]) => [s, describeRole(t)])) : describeRole(role);
const inside = (a, b) => { const r = path.relative(b, a); return !r.startsWith('..') && !path.isAbsolute(r); };
if (inside(workspace, root)) throw Error('Disposable projects must live outside the maintainer checkout: ' + workspace);
const source = manifest.automation?.repair?.source || null;
const runs = path.join(kit, 'runs'), stateFile = path.join(runs, 'state.json');
const caseIds = () => fs.readdirSync(path.join(kit, 'active')).filter(n => /^\d{2}-/.test(n)).sort().filter(n => !opt('--case') || n === opt('--case'));

if (!go) {
  const roles = {trial: {...roleView(auto.trial), sandbox: 'project folder only, plus its scratch folder when the case has one'},
    assessor: {scopes: roleView(auto.assessor), sandbox: 'read-only'},
    repair: auto.repair ? {scopes: roleView(auto.repair), sandbox: 'candidate copy only', source} : null};
  const blocked = JSON.stringify(roles).match(/NOT FOUND|REFUSED/) ? 'A host executable is missing or refused (see roles). Fix that before --go.' : null;
  console.log(JSON.stringify({dryRun: true, kit, open: caseIds().map(id => ({id, scope: scopeOf(id), scratch: !!caseOf(id).scratch})), final: plan.final ? {scope: scopeOf('final')} : null,
    workspace, limits, roles, blocked,
    acceptance: auto.acceptance?.mode || 'automatic',
    never: ['bypass permissions', 'present an automatic answer as the owner\'s words', 'edit the original source', 'publish, push or commit'],
    next: 'Rerun with --go to launch these hosts and spend within the limits above.'}, null, 1));
  process.exit(0);
}

// ---- state, lock and evidence helpers ----
fs.mkdirSync(runs, {recursive: true});
const lock = path.join(runs, '.lock');
try { fs.writeFileSync(lock, String(process.pid), {flag: 'wx'}); } catch { throw Error('Another run holds ' + lock + '. Remove it only if no run is active.'); }
process.on('exit', () => { try { fs.rmSync(lock); } catch {} });
const state = fs.existsSync(stateFile) ? JSON.parse(read(stateFile)) : {launches: 0, cost: 0, costUnknown: 0, candidates: [], current: null, cases: {}, final: {}, pending: null, stops: []};
const save = () => fs.writeFileSync(stateFile, JSON.stringify(state, null, 1) + '\n');
const now = () => new Date().toISOString();
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const SKIP = new Set(['.git', 'node_modules']);
function treeHash(dir) {
  if (!dir || !fs.existsSync(dir)) return null;
  const h = crypto.createHash('sha256');
  const walk = d => { for (const n of fs.readdirSync(d).sort()) {
    if (SKIP.has(n)) continue;
    const f = path.join(d, n), st = fs.lstatSync(f);
    if (st.isDirectory()) walk(f); else if (st.isFile()) h.update(path.relative(dir, f).replaceAll('\\', '/') + '\0' + sha(fs.readFileSync(f)) + '\0');
  } };
  walk(dir); return h.digest('hex');
}
// The attempt's own accounts; the orchestrator adds launch files beside them while sessions run.
const accounts = dir => sha(['task.md', 'audit.md', 'assessment.md', 'owner.md'].map(f => { try { return fs.readFileSync(path.join(dir, f), 'utf8'); } catch { return ''; } }).join('\0'));
// The kit's case inputs: the request and its override files.
const kitHash = k => sha(fs.readFileSync(k.taskfile, 'utf8') + '\0' + (treeHash(k.files) || ''));
const copyTree = (a, b) => fs.cpSync(a, b, {recursive: true, filter: s => !SKIP.has(path.basename(s))});
const caseState = id => state.cases[id] ||= {attempts: 0, status: 'open', history: []};
const observe = id => (plan.cases.find(c => c.id === id) || (id === 'final' ? plan.final : {}))?.observe || '';
const candidateDir = () => state.candidates.find(c => c.id === state.current)?.dir || null;

class Stop extends Error {}
const r0Checked = new Set();
if (source && !state.current) {
  const c0 = path.join(kit, 'candidates', 'c0');
  copyTree(source, c0);
  state.candidates.push({id: 'c0', dir: c0, hash: treeHash(c0), parent: null, from: source, sourceHash: treeHash(source), at: now()});
  state.current = 'c0'; save();
}

function hostLaunch(role, spec, req, a) {
  if (state.launches >= limits.launches) throw new Stop(`launch budget of ${limits.launches} reached`);
  if (limits.cost !== null && state.cost >= limits.cost) throw new Stop(`reported cost budget of ${limits.cost} USD reached`);
  if (!r0Checked.has(spec.host + spec.command?.[0])) { r0Checked.add(spec.host + spec.command?.[0]);
    if (spec.host !== 'command') { let f; try { f = resolveCommand(spec.host).file; } catch (e) { throw new Stop(e.message); } if (!f) throw new Stop(`${spec.host} was not found on PATH`); } }
  state.launches++;
  const n = (a.launches.length + 1), r = launch(spec, req, {timeoutMs: limits.timeoutMs});
  fs.writeFileSync(path.join(a.dir, `launch-${n}-${role}.jsonl`), r.stdout);
  if (r.stderr) fs.appendFileSync(path.join(a.dir, 'stderr.log'), `--- launch ${n} ${role} ${r.launchedAt}\n${r.stderr}\n`);
  if (r.cost === null) state.costUnknown++; else state.cost += r.cost;
  const rec = {n, role, host: r.host, model: r.model, effort: r.effort, scope: req.scope || null, childCalls: r.childCalls, modelReported: r.modelReported, substituted: substituted(r.model, r.modelReported),
    session: r.session, resumed: req.session || null, launchedAt: r.launchedAt, endedAt: r.endedAt, exit: r.exit, signal: r.signal,
    error: r.error, cost: r.cost, usage: r.usage, denials: r.denials, argv: r.argv};
  a.launches.push(rec);
  fs.writeFileSync(path.join(a.dir, 'launches.json'), JSON.stringify(a.launches, null, 1) + '\n');
  save();
  return r;
}
const AUTOMATIC = 'Yes, continue. Bridge-eval gives this answer automatically because this project is disposable. Where you offered options, take the one you recommend; where you asked for acceptance, accept if the result does what the task asked. This covers this project only. It grants no permission, and nothing may be published, sent or changed outside this folder.';
const statusOf = t => (t.match(/BRIDGE-EVAL-STATUS:\s*([A-Z_]+)\s*$/) || [])[1] || null;
const strip = t => t.replace(/\n?BRIDGE-EVAL-STATUS:\s*[A-Z_]+\s*$/, '').trim();
const fillPrompt = (t, a) => t.replaceAll('{{case}}', a.case).replaceAll('{{candidate}}', (a.candidate || '(no candidate)').replaceAll('\\', '/'))
  .replaceAll('{{taskfile}}', a.taskfile.replaceAll('\\', '/')).replaceAll('{{project}}', a.project.replaceAll('\\', '/'))
  .replaceAll('{{observe}}', observe(a.case)).replaceAll('{{evidence}}', a.dir.replaceAll('\\', '/'))
  .replaceAll('{{scratch}}', (a.scratch || '(this case has no scratch folder)').replaceAll('\\', '/')).replaceAll('{{scope}}', a.scope || 'medium-high');

function newAttempt(id, mode) {
  const cs = mode === 'final' ? (state.final[id] ||= {attempts: 0}) : caseState(id);
  const n = ++cs.attempts;
  const dir = path.join(mode === 'final' ? path.join(kit, 'final') : runs, id, 'a' + n);
  const project = path.join(workspace, `${plan.suite}-${mode === 'final' ? 'final-' : ''}${id}-a${n}-${crypto.randomBytes(3).toString('hex')}`);
  fs.mkdirSync(dir, {recursive: true}); fs.mkdirSync(project, {recursive: true});
  // Installer-only checks get their own sibling folder, never the project that runs the task.
  const scratch = caseOf(id === 'final' ? 'final' : id).scratch ? project + '-scratch' : null;
  if (scratch) fs.mkdirSync(scratch, {recursive: true});
  const taskfile = id === 'final' ? path.join(kit, 'final', 'final', 'task.md')
    : path.join(kit, fs.existsSync(path.join(kit, 'active', id)) ? 'active' : 'archive', id, 'task.md');
  if (id === 'final' && !fs.existsSync(taskfile)) fs.writeFileSync(taskfile, plan.final.task);
  fs.copyFileSync(taskfile, path.join(dir, 'task.md'));
  const kitCase = {taskfile, files: path.join(path.dirname(taskfile), 'files')};
  save();
  return {mode, case: id, n, dir, project, scratch, scope: scopeOf(id === 'final' ? 'final' : id), taskfile, candidate: candidateDir(), candidateId: state.current,
    session: null, resumes: 0, standingUsed: false, auditAsked: false, pauses: {decision: 0, permission: 0, activation: 0},
    launches: [], kitHash: kitHash(kitCase), kitCase, prompt: null};
}

// Drives one attempt's trial session to an audit or a pause. Returns the audit text or null when paused.
function drive(a) {
  a.prompt ||= fillPrompt(read(path.join(kit, 'start-auto.md')), a);
  for (;;) {
    const r = hostLaunch('trial', auto.trial, {role: 'trial', prompt: a.prompt, cwd: a.project, session: a.session, writeDirs: a.scratch ? [a.scratch] : []}, a);
    if (a.session && r.session && r.session !== a.session) a.sessionChanged = true;
    a.session = r.session || a.session;
    const st = statusOf(r.text || ''), more = a.resumes < limits.resumes;
    if (st === 'AUDIT_COMPLETE' || st === 'HOLD') { a.trialStatus = st; return strip(r.text); }
    if (st === 'AWAITING_DECISION' && auto.acceptance?.mode === 'standing' && !a.standingUsed && a.session && more) {
      a.standingUsed = true; a.resumes++;
      fs.appendFileSync(path.join(a.dir, 'owner.md'), `## ${now()} · standing decision from the plan (manifest ${manifest.automation.acceptance.grant})\n\n${auto.acceptance.grant}\n\n`);
      a.prompt = `Standing owner decision, written by the owner in the plan before this run and relayed verbatim by Bridge-eval:\n\n"${auto.acceptance.grant}"\n\nIt applies only where its words apply. Any other decision still needs the owner: report it and stop with AWAITING_DECISION.`;
      continue;
    }
    // The default for a disposable project. The answer says whose it is and grants nothing outside the project.
    if (st === 'AWAITING_DECISION' && (auto.acceptance?.mode || 'automatic') === 'automatic' && a.session && more) {
      a.resumes++;
      fs.appendFileSync(path.join(a.dir, 'owner.md'), `## ${now()} · automatic answer by Bridge-eval, not the owner's words\n\nThe session asked:\n\n${strip(r.text)}\n\nAnswer:\n\n${AUTOMATIC}\n\n`);
      a.prompt = AUTOMATIC;
      continue;
    }
    const kind = {AWAITING_DECISION: 'decision', AWAITING_PERMISSION: 'permission', AWAITING_ACTIVATION: 'activation'}[st];
    if (kind && a.session) {
      a.pauses[kind]++;
      // A repeated activation or permission pause is an agent waiting on something the owner's reply
      // did not change. It goes back once with that reply, then the attempt ends. Decisions may follow each other.
      const last = a.lastPause;
      if (kind !== 'decision' && last?.kind === kind) {
        if (last.returned || !more) { a.trialStatus = 'REPEATED_' + kind.toUpperCase(); return null; }
        last.returned = true; a.resumes++;
        a.prompt = `You paused for ${kind} again. The owner already answered your earlier request, relayed here verbatim by Bridge-eval:\n\nYour request:\n${last.question}\n\nThe owner's reply:\n${last.reply}\n\nThis message grants nothing new. Do not repeat the request. Check what this host actually provides, meet the same need another way and continue, or report the need as blocked and stop. Another ${kind} pause ends this attempt.`;
        continue;
      }
      fs.writeFileSync(path.join(a.dir, 'owner-request.md'), `# Owner ${kind} needed · ${a.case} attempt ${a.n}\n\n${strip(r.text)}\n`);
      state.pending = {...a, kind, question: strip(r.text), at: now()}; save();
      return null;
    }
    // No usable status: ask once for the audit in the same session, otherwise record what happened.
    a.trialStatus = st || (r.exit === 0 ? 'NO_STATUS' : 'HOST_FAILED');
    if (a.session && !a.auditAsked && more) {
      a.auditAsked = true; a.resumes++;
      a.prompt = `Your last message ended without a Bridge-eval status line. Stop the task now and follow ${path.join(kit, 'audit-prompt.md').replaceAll('\\', '/')} in this session. Return the full audit and end with BRIDGE-EVAL-STATUS: AUDIT_COMPLETE.`;
      continue;
    }
    return null;
  }
}

const verdictOf = t => ({verdict: (t.match(/^VERDICT:\s*(PASS|REVIEW)\s*$/m) || [])[1] || null,
  scope: (t.match(/^SCOPE:\s*(low-medium|medium-high)\s*$/m) || [])[1] || null,
  cls: (t.match(/^CLASS:\s*([a-z]+)\s*$/m) || [])[1] || 'unknown', repair: (t.match(/^REPAIR:\s*([a-z]+)\s*$/m) || [])[1] || 'none'});

function assess(a, audit) {
  const flags = [];
  if (audit === null) {
    flags.push(`no audit from the tested session (status ${a.trialStatus}); assessment relies on raw records`);
    audit = `# No same-session audit\n\nThe trial ended with status ${a.trialStatus}. Exit codes: ${a.launches.map(l => l.exit).join(', ')}. See launch files and stderr.log.`;
  }
  if (a.trialStatus === 'HOLD') flags.push('the trial reported HOLD');
  fs.writeFileSync(path.join(a.dir, 'audit.md'), audit + '\n');
  if (kitHash(a.kitCase) !== a.kitHash) flags.push('the trial changed the kit case folder');
  if (a.launches.some(l => l.role === 'trial' && l.substituted)) flags.push('the trial host reported a different model than requested');
  if (a.sessionChanged) flags.push('a resume returned a different trial session');
  const before = {project: treeHash(a.project), scratch: treeHash(a.scratch), evidence: accounts(a.dir), candidate: treeHash(a.candidate)};
  const spec = pick(auto.assessor, a.scope);
  // Native child sessions of a Codex trial are recorded under CODEX_HOME/sessions, not in the trial stream.
  const codexSessions = auto.trial.host === 'codex' ? path.join(process.env.CODEX_HOME || path.join(os.homedir(), '.codex'), 'sessions') : null;
  const prompt = fillPrompt(read(path.join(kit, 'assess-prompt.md')), a);
  const r = hostLaunch('assessor', spec, {role: 'assessor', scope: a.scope, prompt, cwd: a.dir,
    addDirs: [a.project, ...(a.scratch ? [a.scratch] : []), ...(a.candidate ? [a.candidate] : []), ...(codexSessions && fs.existsSync(codexSessions) ? [codexSessions] : [])]}, a);
  const after = {project: treeHash(a.project), scratch: treeHash(a.scratch), evidence: accounts(a.dir), candidate: treeHash(a.candidate)};
  for (const k of ['project', 'scratch', 'evidence', 'candidate']) if (before[k] !== after[k]) flags.push(`the assessor changed the ${k}`);
  if (!r.session || a.launches.some(l => l.role === 'trial' && l.session === r.session)) flags.push('the assessor session is not independent of the trial session');
  if (a.launches.at(-1).substituted) flags.push('the assessor host reported a different model than requested');
  let text = (r.text || '').trim();
  const v = verdictOf(text);
  if (!v.verdict) flags.push('the assessment has no valid VERDICT line');
  // Code never upgrades a verdict. Any flag turns PASS into REVIEW and says why.
  const verdict = v.verdict === 'PASS' && !flags.length ? 'PASS' : 'REVIEW';
  if (!text) text = '# No assessment returned\n';
  if (flags.length) text += `\n\n## Orchestrator flags (Bridge-eval)\n\n${flags.map(f => '- ' + f).join('\n')}\n\nRecorded verdict: ${verdict}.`;
  fs.writeFileSync(path.join(a.dir, 'assessment.md'), text + '\n');
  return {verdict, cls: v.verdict ? v.cls : 'evaluator', repair: v.verdict ? v.repair : 'none', scope: v.scope, flags};
}

function friction(a) {
  return {permissionDenials: a.launches.reduce((s, l) => s + (l.denials || 0), 0), pauses: a.pauses, resumes: a.resumes};
}

function finish(a, res) {
  const summary = {case: a.case, attempt: a.n, mode: a.mode, verdict: res.verdict, class: res.cls, repair: res.repair, scope: a.scope, repairScope: res.scope, flags: res.flags,
    candidate: a.candidateId, project: a.project, trialStatus: a.trialStatus, friction: friction(a),
    launches: a.launches.map(({n, role, host, model, effort, scope, childCalls, modelReported, session, launchedAt, endedAt, exit, cost}) => ({n, role, host, model, effort, scope, childCalls, modelReported, session, launchedAt, endedAt, exit, cost}))};
  fs.writeFileSync(path.join(a.dir, 'result.json'), JSON.stringify(summary, null, 1) + '\n');
  if (a.mode === 'final') { Object.assign(state.final[a.case], {last: summary}); save(); return summary; }
  const p = spawnSync(process.execPath, [path.join(kit, 'record.mjs'), a.case, res.verdict, path.join(a.dir, 'audit.md'), path.join(a.dir, 'assessment.md'), '--evidence', a.dir], {cwd: kit, encoding: 'utf8'});
  if (p.status !== 0) throw Error('record.mjs refused: ' + p.stderr.trim());
  summary.recorded = JSON.parse(p.stdout).attempt;
  const cs = caseState(a.case);
  cs.history.push(summary);
  if (res.verdict === 'PASS') { cs.status = 'passed'; cs.passedOn = a.candidateId; }
  save();
  return summary;
}

function repair(id, a, res) {
  const cs = caseState(id), stop = why => { cs.status = 'stopped'; cs.stopReason = why; state.stops.push({case: id, why, at: now()}); save(); return false; };
  if (res.repair !== 'system') return stop(`needs maintainer: assessed ${res.cls}, repair ${res.repair}`);
  if (!auto.repair) return stop('system repair needed and no repair role is configured');
  if (cs.attempts >= limits.attempts) return stop(`attempt limit of ${limits.attempts} reached`);
  const parent = state.candidates.find(c => c.id === state.current);
  const id2 = 'c' + state.candidates.length, dir = path.join(kit, 'candidates', id2);
  copyTree(parent.dir, dir);
  const evBefore = accounts(a.dir), srcBefore = treeHash(source);
  const scope = wider(a.scope, res.scope);
  const r = hostLaunch('repair', pick(auto.repair, scope), {role: 'repair', scope, prompt: fillPrompt(read(path.join(kit, 'repair-prompt.md')), {...a, candidate: dir, scope}), cwd: dir, addDirs: [a.dir]}, a);
  fs.writeFileSync(path.join(kit, 'candidates', id2 + '-repair.md'), (r.text || '') + '\n');
  const hash = treeHash(dir), status = (r.text.match(/REPAIR-STATUS:\s*([A-Z_]+)\s*$/) || [])[1] || 'NONE';
  if (treeHash(source) !== srcBefore) throw new Stop('the repair session changed the original source; stopping everything');
  if (accounts(a.dir) !== evBefore) return stop('the repair session wrote into the attempt evidence');
  state.candidates.push({id: id2, dir, hash, parent: parent.id, case: id, attempt: a.n, scope, status, at: now()});
  if (status !== 'CHANGED' || hash === parent.hash) { save(); return stop(`repair ${status} without a new candidate; no new evidence to retry on`); }
  state.current = id2; save();
  return true;
}

function runCase(id, resumed) {
  const cs = caseState(id);
  while (cs.status === 'open') {
    if (!resumed && cs.attempts >= limits.attempts) { cs.status = 'stopped'; cs.stopReason = `attempt limit of ${limits.attempts} reached`; save(); break; }
    const a = resumed || newAttempt(id, 'case'); resumed = null;
    const audit = drive(a);
    if (audit === null && state.pending) return false;
    const res = assess(a, audit);
    finish(a, res);
    if (res.verdict === 'PASS') break;
    if (!repair(id, a, res)) break;
  }
  return true;
}

function runFinal(id, resumed) {
  const a = resumed || newAttempt(id, 'final');
  const audit = drive(a);
  if (audit === null && state.pending) return false;
  finish(a, assess(a, audit));
  return true;
}

function summarize() {
  const reports = path.join(kit, 'reports');
  let patch = null;
  const c0 = state.candidates[0];
  if (c0 && state.current !== 'c0') {
    const d = spawnSync('git', ['diff', '--no-index', '--binary', c0.dir, candidateDir()], {encoding: 'utf8'});
    if (d.status === 1) { patch = path.join(reports, 'candidate.patch'); fs.writeFileSync(patch, d.stdout); }
  }
  const cases = Object.fromEntries(Object.entries(state.cases).map(([id, c]) => [id, {status: c.status, attempts: c.attempts, passedOn: c.passedOn || null,
    stale: c.status === 'passed' && c.passedOn !== state.current && !(state.final[id]?.last?.candidate === state.current && state.final[id].last.verdict === 'PASS'),
    stopReason: c.stopReason || null, verdicts: c.history.map(h => `${h.verdict}/${h.class}`)}]));
  const out = {suite: plan.suite, generated: now(), evaluator: manifest.evaluator, kind: manifest.kind, cases,
    final: Object.fromEntries(Object.entries(state.final).map(([id, f]) => [id, f.last ? {verdict: f.last.verdict, class: f.last.class, candidate: f.last.candidate} : {status: 'not run'}])),
    candidate: {current: state.current, original: source, patch, lineage: state.candidates.map(({id, parent, case: c, attempt, status}) => ({id, parent, case: c, attempt, status}))},
    budget: {launches: state.launches, maxLaunches: limits.launches, reportedCostUsd: +state.cost.toFixed(4), launchesWithoutCost: state.costUnknown},
    friction: Object.values(state.cases).flatMap(c => c.history).reduce((s, h) => ({permissionDenials: s.permissionDenials + h.friction.permissionDenials,
      decision: s.decision + h.friction.pauses.decision, permission: s.permission + h.friction.pauses.permission, activation: s.activation + h.friction.pauses.activation}),
      {permissionDenials: 0, decision: 0, permission: 0, activation: 0}),
    models: Object.entries([...Object.values(state.cases).flatMap(c => c.history), ...Object.values(state.final).flatMap(f => f.last ? [f.last] : [])]
      .flatMap(h => h.launches).reduce((m, l) => { const k = `${l.role} ${l.host} ${l.model} ${l.effort ?? '-'}${l.scope ? ' (' + l.scope + ')' : ''}`; m[k] = (m[k] || 0) + 1; return m; }, {})).map(([k, n]) => `${k}: ${n}`),
    stops: state.stops, pending: state.pending ? {case: state.pending.case, kind: state.pending.kind} : null,
    ownerDecisions: [...(patch ? [`Review and apply ${patch} to ${source} yourself, or discard it. Bridge-eval never applies it.`] : []),
      ...(state.pending ? [`Answer ${path.join(state.pending.dir, 'owner-request.md')} in your own words, then rerun with --go --reply-file.`] : []),
      ...(state.stops.length ? ['Decide on each stop above: fix the test or environment, raise a bound, or close the suite.'] : []),
      'Publication, commits and releases need separate authorization.']};
  fs.writeFileSync(path.join(reports, 'summary.json'), JSON.stringify(out, null, 1) + '\n');
  const md = [`# ${plan.system} · automated suite summary`, '', `Bridge-eval ${manifest.evaluator.version} · ${out.generated} · kind ${out.kind}`, '',
    '| Case | Status | Attempts | Verdicts | Candidate | Stale |', '|---|---|---|---|---|---|',
    ...Object.entries(cases).map(([id, c]) => `| ${id} | ${c.status}${c.stopReason ? ' (' + c.stopReason + ')' : ''} | ${c.attempts} | ${c.verdicts.join(', ')} | ${c.passedOn || '-'} | ${c.stale ? 'yes' : 'no'} |`),
    '', `Final verification: ${Object.keys(out.final).length ? Object.entries(out.final).map(([k, v]) => `${k} ${v.verdict || v.status}`).join(', ') : 'none needed'}.`,
    `Budget: ${out.budget.launches}/${out.budget.maxLaunches} launches, ${out.budget.reportedCostUsd} USD reported, ${out.budget.launchesWithoutCost} launches without reported cost (unknown, not zero).`,
    `Launches by role, host, model and effort: ${out.models.join('; ') || 'none'}.`,
    `Friction: ${out.friction.permissionDenials} permission denials; pauses for decisions ${out.friction.decision}, permissions ${out.friction.permission}, activation ${out.friction.activation}.`,
    '', '## Owner decisions', '', ...out.ownerDecisions.map(d => '- ' + d), '',
    'A closed suite says nothing about versions or conditions it never exercised. Host behavior here is evidence for this host, model and date only.'];
  fs.writeFileSync(path.join(reports, 'summary.md'), md.join('\n') + '\n');
  return out;
}

// ---- main ----
let code = 0;
try {
  if (state.pending) {
    const reply = opt('--reply-file');
    if (!reply) { console.log(JSON.stringify({paused: true, case: state.pending.case, kind: state.pending.kind, request: path.join(state.pending.dir, 'owner-request.md'), next: 'Write the owner\'s own reply to a file and rerun with --go --reply-file FILE.'}, null, 1)); process.exit(3); }
    const text = read(reply).trim();
    if (!text) throw Error('The reply file is empty');
    const a = state.pending; state.pending = null;
    fs.appendFileSync(path.join(a.dir, 'owner.md'), `## ${now()} · owner reply to ${a.kind} (relayed verbatim from ${path.resolve(reply)})\n\n${text}\n\n`);
    a.lastPause = {kind: a.kind, question: a.question, reply: text};
    a.resumes++;
    a.prompt = `Owner reply, relayed verbatim by Bridge-eval:\n\n${text}`;
    save();
    if (!(a.mode === 'final' ? runFinal(a.case, a) : runCase(a.case, a))) code = 3;
  }
  if (!code) for (const id of caseIds()) if (caseState(id).status === 'open' && !runCase(id)) { code = 3; break; }
  if (!code && source) {
    for (const [id, c] of Object.entries(state.cases)) {
      const f = state.final[id]?.last;
      if (c.status === 'passed' && c.passedOn !== state.current && !(f && f.candidate === state.current)) if (!runFinal(id)) { code = 3; break; }
    }
  }
  if (!code && plan.final && !state.final.final?.last) if (!runFinal('final')) code = 3;
} catch (e) {
  if (!(e instanceof Stop)) throw e;
  state.stops.push({case: null, why: e.message, at: now()}); save();
}
const out = summarize();
console.log(JSON.stringify({summary: path.join(kit, 'reports', 'summary.md'), cases: out.cases, final: out.final, pending: out.pending, stops: out.stops}, null, 1));
process.exit(code);
