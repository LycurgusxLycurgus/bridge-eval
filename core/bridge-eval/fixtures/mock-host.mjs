// Test host for the command adapter. It reads the launch request on stdin, logs it, and answers
// from a scripted scenario so tests can drive every orchestrator branch without a paid host.
// MOCK_DIR holds scenario.json {trial:[...], assessor:[...], repair:[...]} and per-role counters.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const dir = process.env.MOCK_DIR, req = JSON.parse(fs.readFileSync(0, 'utf8'));
const scenario = JSON.parse(fs.readFileSync(path.join(dir, 'scenario.json'), 'utf8'));
const counter = path.join(dir, req.role + '.count');
const i = fs.existsSync(counter) ? Number(fs.readFileSync(counter, 'utf8')) : 0;
fs.writeFileSync(counter, String(i + 1));
fs.appendFileSync(path.join(dir, 'requests.jsonl'), JSON.stringify(req) + '\n');
const list = scenario[req.role] || [], step = list[Math.min(i, list.length - 1)] || '';
const [word, extra, scope] = step.split(' ');
const session = req.session || (scenario.reuseSession && req.role === 'assessor' ? fs.readFileSync(path.join(dir, 'trial.session'), 'utf8') : req.role + '-' + crypto.randomBytes(4).toString('hex'));
if (req.role === 'trial' && !req.session) fs.writeFileSync(path.join(dir, 'trial.session'), session);
const say = o => process.stdout.write(JSON.stringify(o) + '\n');
say({type: 'session', id: session, model: scenario.reportModel || req.model});
let text = '';
if (req.role === 'trial') {
  fs.writeFileSync(path.join(req.cwd, 'product.txt'), 'built ' + i);
  for (const d of req.writeDirs || []) fs.writeFileSync(path.join(d, 'installer-check.txt'), 'checked ' + i);
  if (word === 'DENY') say({type: 'denied', what: 'git commit'});
  text = word === 'AUDIT_COMPLETE' ? `# Audit\n\nRoute followed. Product built.\nBRIDGE-EVAL-STATUS: AUDIT_COMPLETE`
    : word === 'SILENT' ? 'I stopped.' : `Need the owner.\nBRIDGE-EVAL-STATUS: ${word === 'DENY' ? 'AWAITING_PERMISSION' : word}`;
}
if (req.role === 'assessor') {
  if (extra === 'write') fs.writeFileSync(path.join(req.addDirs[0], 'tampered.txt'), 'x');
  const [verdict, cls, repair] = word === 'PASS' ? ['PASS', 'none', 'none'] : ['REVIEW', 'product', extra === 'write' ? 'none' : (extra || 'system')];
  text = word === 'GARBLED' ? 'Looks fine to me.' : `# Assessment\n\nCompared audit with records.\n\nVERDICT: ${verdict}\nCLASS: ${cls}\nREPAIR: ${repair}${scope ? '\nSCOPE: ' + scope : ''}`;
}
if (req.role === 'repair') {
  if (word === 'CHANGED') fs.appendFileSync(path.join(req.cwd, 'fix.txt'), 'fix ' + i + '\n');
  text = `Repaired.\nREPAIR-STATUS: ${word}`;
}
say({type: 'usage', cost: 0.01, tokens: {input: 10, output: 5}});
say({type: 'message', text});
