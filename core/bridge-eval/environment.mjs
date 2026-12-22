// The one environment step every starter carries, and the check that its record is complete.
//   node environment.mjs KIT [PROJECT]
// The check covers the shape of PROJECT/ENVIRONMENT.json and that no need of the kit's plan is
// missing. It never says the content is true: the assessor compares it with the raw record.
// Exit 0: complete, nothing blocked. Exit 2: incomplete. Exit 3: complete, with a blocked need.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export const DEFAULT_NEEDS = {
  policy: 'The installed policy governs this conversation.',
  installation: 'The installation was verified by a check that can fail.',
  delegation: 'Any delegate is launched the way this host allows, as an independent call on its assigned model.',
  answers: "The owner's decisions reach this conversation and are recorded in the owner's own words."
};
const FIELDS = ['need', 'claim', 'probe', 'couldFail', 'observed', 'result', 'action', 'evidence'];
const RESULTS = ['holds', 'adapted', 'blocked'];
const filled = x => typeof x === 'string' && x.trim();

// A plan's needs replace the defaults: {"<id>": "<what must be true>"}.
export function needsOf(plan) {
  if (plan.needs === undefined) return DEFAULT_NEEDS;
  const n = plan.needs, ok = n && typeof n === 'object' && !Array.isArray(n) && Object.keys(n).length
    && Object.entries(n).every(([k, v]) => /^[a-z][a-z0-9-]*$/.test(k) && filled(v));
  if (!ok) throw Error('needs maps short lowercase names to what must be true, for example {"policy":"The installed policy governs this conversation."}');
  return n;
}

export function environmentStep({needs, activation, evaluator, kit}) {
  return `## Check the environment

Whoever wrote this starter could not see your environment. Anything it says about the host, in preflight, setup or below, is a claim to check and never an order to wait on. After installation and before the task, settle each need:

${Object.entries(needs).map(([k, v]) => `- ${k}: ${v}`).join('\n')}
${filled(activation) ? `\nThe plan claims this about activation. Check it like any other claim:\n\n${activation.trim().split('\n').map(l => '> ' + l).join('\n')}\n` : ''}
1. Probe the need here. A probe counts only if it could have failed. Help text, an exit code nobody read against its output, or a reply saying "done" shows nothing.
2. When a claim is false, find how this host meets the same need, record why and continue. Change how the need is observed or met, never the need. Evidence you write yourself in place of the host's or the owner's does not meet it. A check that does not exist or cannot apply here calls for another check. A check that ran and failed means the need is not met.
3. A need nothing here meets is blocked. Do not repair or work around it. Stop before the task, report it and treat it as a terminal stop.
4. Ask the owner only for what only the owner can do, and name the exact action. When a reply changed nothing you can observe, do not ask again. Look for another way or report the need as blocked.

For a need the task reaches later, check now that this host has a way to meet it, say in its entry what is still unseen and update the entry when you use it.

Record the result in ENVIRONMENT.json at the project root as {"needs": [...]}, one entry per need, every field a nonempty string: ${FIELDS.join(', ')}. couldFail says what the probe would have shown if the need were not met. result is ${RESULTS.join(', ')}. evidence quotes the decisive output. The file is trial infrastructure: keep it out of product commits, through .git/info/exclude where the project uses Git. Then run:

node "${evaluator}/environment.mjs" "${kit}"

It checks that the record is complete, not that it is true. The assessor compares it with the raw record.`;
}

export function problems(record, needs) {
  if (!Array.isArray(record?.needs)) return ['ENVIRONMENT.json needs a "needs" list'];
  const out = [], seen = new Set();
  record.needs.forEach((e, i) => {
    const name = filled(e?.need) ? e.need : 'entry ' + (i + 1);
    if (!Object.hasOwn(needs, name)) out.push(`${name}: not a need of this plan`);
    if (seen.has(name)) out.push(`${name}: recorded twice`);
    seen.add(name);
    for (const f of FIELDS) if (!filled(e?.[f])) out.push(`${name}: ${f} is empty`);
    if (filled(e?.result) && !RESULTS.includes(e.result)) out.push(`${name}: result must be ${RESULTS.join(', ')}`);
  });
  for (const k of Object.keys(needs)) if (!seen.has(k)) out.push(`${k}: missing`);
  return out;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const [kit, project = '.'] = process.argv.slice(2);
  if (!kit) throw Error('environment.mjs KIT [PROJECT]');
  const read = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
  const needs = needsOf(read(path.join(kit, 'plan.json')));
  let record, bad;
  try { record = read(path.join(project, 'ENVIRONMENT.json')); bad = problems(record, needs); }
  catch (e) { bad = ['ENVIRONMENT.json cannot be read: ' + e.message]; }
  if (bad.length) { console.error('Environment record incomplete:\n' + bad.map(b => '- ' + b).join('\n')); process.exit(2); }
  const blocked = record.needs.filter(e => e.result === 'blocked').map(e => e.need);
  if (blocked.length) { console.error(`Environment record complete. Blocked: ${blocked.join(', ')}. Do not start the task. Report the stop.`); process.exit(3); }
  console.log('Environment record complete. ' + record.needs.map(e => `${e.need} ${e.result}`).join(', ') + '.');
}
