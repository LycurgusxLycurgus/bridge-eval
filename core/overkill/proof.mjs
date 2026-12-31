import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export function safeSlug(value) {
  const slug = String(value ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').slice(0, 80).replace(/^-+|-+$/g, '');
  if (!slug) throw new Error('A prompt proof needs a name with letters or numbers.');
  // Windows refuses these as folder names.
  return /^(con|prn|aux|nul|com\d|lpt\d)$/.test(slug) ? `prompt-${slug}` : slug;
}

const text = value => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\s+/g, ' ').trim();
const status = value => value === true ? 'met' : value === false ? 'missed' : 'untested';

export function renderProof(proof) {
  const {goal, rules} = proof.inputs[0];
  const group = pattern => rules.filter(rule => pattern.test(rule)).map(rule => '- ' + text(rule)).join('\n') || 'None.';
  const observations = new Set();
  if (proof.scope) observations.add('Observed scope: ' + text(proof.scope));
  if (proof.inputs.length !== proof.cases.length || rules.some(rule => !/^(Law|Veto)\b/i.test(rule)))
    throw Error('Expected matching cases and named laws or vetoes');
  proof.cases.forEach(({rows}, i) => {
    const input = proof.inputs[i];
    if (input.goal !== goal || JSON.stringify(input.rules) !== JSON.stringify(rules) || rows.length !== rules.length + 1)
      throw Error('Use the same goal and rules for every case');
    rows.forEach(({candidateMet, controlMet, why, result, settled, support}, j) => {
      const ref = j ? text(rules[j-1]).match(/^(?:Law|Veto)\s+\d+\b/i)?.[0] ?? text(rules[j-1]) : 'Goal';
      const evidence = text(why);
      const attribution = ' (' + proof.key[i] + ' denotes the candidate)';
      const side = k => text(proof.labels?.[k] || k);
      const verdict = ['candidate','control'].includes(result) ? side(result)+' wins' :
        support==='efficiency' ? 'No observable advantage, '+side(settled)+(proof.oneTurn?' is shorter':' costs less') :
        support==='judge' ? "No observable advantage, "+side(settled)+" is the judge's choice" :
        ({tie:'No advantage',untested:'Untested',unresolved:'Unresolved'})[result] ?? 'Unknown';
      const context = [proof.caseNames?.[i], proof.labels && side('candidate')+' vs '+side('control'), ref].filter(Boolean).join(' · ');
      observations.add(`- **${context} — Verdict: ${verdict}**  \n  candidate ${status(candidateMet)}, control ${status(controlMet)}${attribution}. ${evidence}`);
    });
  });
  return [`## ${text(proof.name) + (proof.version ? ' \u00b7 ' + text(proof.version) : '')}`, '### Goal', text(goal),
    '### Rules', '#### Laws', group(/^Law\b/i), '#### Vetoes', group(/^Veto\b/i),
    '### Proofs', ...observations].join('\n\n') + '\n';
}

export function registerProof(root, slug, proof) {
  return updateBook(join(root, 'overkill', 'prompt-proofs'),slug,proof);
}

export function updateBook(dir, slug, proof) {
  const readme = join(dir, 'proofs.md');
  const book = existsSync(readme) ? readFileSync(readme, 'utf8') : '# Prompt proofs\n';
  const page = renderProof({...proof, name: proof.name || safeSlug(slug)});
  const [contract, evidence] = page.split(/^### Proofs\n/m);
  const sections = book.split(/(?=^## )/m);
  const index = sections.findIndex(section => section.replaceAll('\r\n', '\n').startsWith(contract + '### Proofs\n'));
  if (index < 0) {
    if (sections.some(section=>section.split(/\r?\n/)[0]===contract.split('\n')[0]))
      throw Error('Goal or rules changed. Give the revised contract a distinct version.');
    sections.push('\n' + page);
  } else {
    const seen = new Set(sections[index].replaceAll('\r\n','\n').split('### Proofs\n')[1].trim().split(/\n\n+/));
    const additions = evidence.trim().split(/\n\n+/).filter(line => line && !seen.has(line));
    if (additions.length) sections[index] += '\n' + additions.join('\n\n') + '\n\n';
  }
  mkdirSync(dir, { recursive: true });
  writeFileSync(readme, sections.join(''));
  return { readme };
}
