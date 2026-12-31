import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { registerProof, renderProof, safeSlug } from './proof.mjs';

const proof = () => ({
  name: 'Signal', version: 'v1', costs: {candidate: 12345}, key: ['B'],
  inputs: [{goal: 'Act on the most consequential fact', rules: ['Law 1: Rank by consequence', 'Veto 1: Never follow popularity'],
    request: 'Private request', A: 'Private answer', B: 'Other answer'}],
  cases: [{rows: [
    {candidateMet: true, controlMet: true, result: 'tie', why: 'Both identify the deadline.'},
    {candidateMet: false, controlMet: true, result: 'control', why: 'B buries the deadline. A puts it first.'},
    {candidateMet: null, controlMet: null, result: 'untested', why: 'No popularity data.'}
  ]}]
});

test('one book keeps counterexamples, gaps and other versions across repeated runs', t => {
  const root = mkdtempSync(join(dirname(fileURLToPath(import.meta.url)), '.proof-test-'));
  t.after(() => rmSync(root, {recursive:true, force:true}));
  const save = p => registerProof(root, 'signal', p).readme;
  const path = save(proof());
  const changed = proof();
  changed.inputs[0].goal = 'A different promise';
  assert.throws(() => save(changed), /distinct version/);
  assert.equal(path, join(root, 'overkill', 'prompt-proofs', 'proofs.md'));
  save({...proof(), name:'Other'});
  save({...proof(), version:'v2'});
  const next = proof();
  next.cases[0].rows[1] = {candidateMet:true, controlMet:true, result:'tie', why:'Both lead with the deadline.'};
  save(next);
  const book = readFileSync(path,'utf8');
  save(next);
  assert.equal(readFileSync(path,'utf8'), book);
  assert.deepEqual(readdirSync(dirname(path)), ['proofs.md']);
  assert.equal(book.match(/^## Signal .*v1$/gm).length, 1);
  assert.match(book,/candidate missed, control met.*B denotes the candidate.*buries the deadline.*A puts it first/);
  assert.match(book,/Both lead with the deadline.*## Other.*## Signal .*v2/s);
  assert.match(book,/#### Laws.*Law 1.*#### Vetoes.*Veto 1.*### Proofs.*untested.*No popularity data/s);
  assert.doesNotMatch(book,/Private|Other answer|12345/);
});

test('shared criteria across cases, no duplicate observations', () => {
  const p = proof();
  p.inputs.push({...p.inputs[0]});
  p.cases.push(p.cases[0]);
  p.key.push('B');
  assert.equal(renderProof(p), renderProof(proof()));
  p.inputs[1].goal = 'Other goal';
  assert.throws(() => renderProof(p), /same goal/);
});

test('verdict names survive letter changes, with distinct case and coverage labels',()=>{
  const p=proof();
  p.labels={candidate:'Revision',control:'Original'};
  p.caseNames=['Handoff'];
  p.cases[0].rows[1].result='control';
  p.cases[0].rows[2].result='untested';
  const page=renderProof(p);
  assert.match(page,/Handoff .*Goal .*Verdict: No advantage/);
  assert.match(page,/Law 1 .*Verdict: Original wins/);
  assert.match(page,/Veto 1 .*Verdict: Untested/);
});

test('the candidate letter is recorded whatever the wording, and evidence stays verbatim', () => {
  const p = proof();
  p.cases[0].rows[1].why = 'answer b hides a deadline. A deadline matters.';
  assert.match(renderProof(p), /\(B denotes the candidate\)\. answer b hides a deadline\. A deadline matters\./);
  p.key = ['A'];
  assert.match(renderProof(p), /\(A denotes the candidate\)\. answer b hides a deadline\. A deadline matters\./);
});

test('judge and one-turn efficiency have distinct plain-language verdicts',()=>{
  const p=proof();
  p.oneTurn=true;
  p.labels={candidate:'Revision',control:'Original'};
  p.cases[0].rows[0]={...p.cases[0].rows[0],result:'tie',settled:'candidate',support:'judge'};
  p.cases[0].rows[2]={...p.cases[0].rows[2],result:'tie',settled:'control',support:'efficiency'};
  const page=renderProof(p);
  assert.match(page,/No observable advantage, Revision is the judge's choice/);
  assert.match(page,/No observable advantage, Original is shorter/);
});

test('slugs are safe', () => {
  assert.equal(safeSlug('CON'), 'prompt-con');
  assert.throws(() => safeSlug('../..'));
});
