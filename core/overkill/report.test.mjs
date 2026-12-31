import test from 'node:test';
import assert from 'node:assert/strict';
import {prepare,read,decide} from './council.mjs';
import {report,wins,regressions} from './report.mjs';

const seen={R1:{met:true,evidence:'seen'},R2:{met:true,evidence:'seen'}};
const make=()=>prepare([{request:'Edit',goal:'Goal',rules:['Law 1','Law 2','Law 3'],candidate:'new',control:'old'}],()=>0);
const batch=make();
const judged=pick=>read(JSON.stringify([{case:1,reasons:['why'],rows:[
  {answers:seen,pairs:[{prefer:'A',interpretation:'clearer'}]},{answers:seen,pairs:[{prefer:'B',interpretation:'safer'}]},
  {answers:seen,pairs:[{prefer:pick,interpretation:null}]},{answers:{...seen,R2:{met:null,evidence:'no chance'}},pairs:[null]}]}]),batch);
const score=(pick,costs)=>{const p={...decide(batch,[judged(pick)],costs),key:batch.key};return {p,n:wins(p)}};

test('evidence settles first, cost settles only the rest, and equal cost follows the pick',()=>{
  for(const pick of ['A','B']){
    assert.deepEqual(score(pick,{candidate:5,control:9}).n,
      {evidence:{candidate:1,control:1},efficiency:{candidate:1,control:0},judge:{candidate:0,control:0},unsettled:0,untested:1});
    assert.deepEqual(score(pick,{candidate:9,control:5}).n.efficiency,{candidate:0,control:1});
    for(const costs of [{candidate:5,control:5},{candidate:5},{}]){
      const n=score(pick,costs).n;
      assert.equal(n.unsettled,0);
      assert.equal(n.judge[pick==='A'?'candidate':'control'],1);
    }
  }
  assert.equal(decide(batch,[judged('A')],{candidate:0,control:5}).cases[0].rows[2].support,'efficiency');
  assert.equal(decide(batch,[judged('B')],{candidate:5,control:5}).cases[0].rows[2].settled,'control');
});
test('many cheap rows never outvote the evidence',()=>{
  const b=make();
  const rows=[{answers:seen,pairs:[{prefer:'A',interpretation:'better'}]},...[1,2,3].map(()=>({answers:seen,pairs:[{prefer:'A',interpretation:null}]}))];
  const p={...decide(b,[read(JSON.stringify([{case:1,reasons:['x'],rows}]),b)],{candidate:9,control:1}),key:b.key};
  assert.deepEqual([wins(p).efficiency.control,p.best],[3,'candidate']);
});
test('support table adds judge wins only when used and names the whole verdict',()=>{
  const {p}=score('A',{candidate:5,control:10});
  const basic=report([{proof:p,labels:{candidate:'New',control:'Old'},stats:{candidate:{tokens:5,cached:900,seconds:1},control:{tokens:10,cached:0,seconds:2}}}]);
  assert.match(basic,/\| New \| 2 \| 1 \| \w+ \|/);
  assert.match(basic,/\| New vs Old \| 1 \| 1 \| 1 \| 0 \| 1 \|/);
  assert.doesNotMatch(basic,/Judge's choice/);
  const judgedProof=structuredClone(p);
  judgedProof.cases[0].rows[2]={...judgedProof.cases[0].rows[2],settled:'candidate',support:'judge'};
  judgedProof.verdict={winner:'candidate',support:'judge',blocked:[]};
  const text=report([{proof:judgedProof,labels:{candidate:'New',control:'Old'},stats:{candidate:{tokens:5},control:{tokens:10}}}]);
  assert.match(text,/Judge's choice wins/);
  assert.match(text,/New won by the judge's choice/);
});
test('one-turn efficiency uses comparison character costs and omits token measurements',()=>{
  const p={...decide(batch,[judged('A')]),key:batch.key};
  const row=(proof,candidate,control)=>({proof,labels:{candidate,control},stats:{candidate:{tokens:4,cached:7,seconds:1},control:{tokens:8,cached:0,seconds:2}}});
  const original={...p,costs:{candidate:100,control:0}};
  const revised={...p,costs:{candidate:75,control:100},verdict:{winner:'candidate',support:'efficiency',blocked:[]}};
  const text=report([row(original,'original','bare'),row(revised,'revision','original')],'Prompt',{oneTurn:true});
  assert.match(text,/\| original \| 100 \| 0\.0% \|/);
  assert.match(text,/\| no prompt \| 0 \| 100\.0% \|/);
  assert.match(text,/\| revision \| 75 \| 25\.0% \|/);
  assert.match(text,/revision wins by a shorter prompt/);
  assert.doesNotMatch(text,/Tokens|Cached|Calls|Time|extra cost over bare/i);
  assert.match(text,/By judge's choice \|/);
});
test('workflow reports retain token tables and a longer candidate has negative prompt savings',()=>{
  const {p}=score('A',{candidate:5,control:10});
  const text=report([{proof:p,labels:{candidate:'Revision',control:'Original'},stats:{candidate:{tokens:12,cached:900,seconds:1},control:{tokens:10,cached:0,seconds:2}}}]);
  assert.match(text,/\| Revision \| 12 \| 900 \| 1 \| 1\.0 s \|/);
  assert.match(text,/\| Revision vs Original \| -20\.0% \|/);
});
test('regressions find the first evidence loss, its owned lines and relevant edits',()=>{
  const comparison=(version,settled)=>({labels:{candidate:version,control:'original'},cases:[{rows:[
    {label:'Goal — deliver',settled:'candidate',support:'evidence',why:'Both work.'},
    {label:'Rule 1 — Law 1: cite',settled,support:'evidence',why:'The rewrite omits the source.'}
  ]}]});
  const result={texts:{original:'source', 'pre-revision':'[1] cite: source',revision:'[1] cite: short'},
    comparisons:{'pre-revision-original':comparison('pre-revision','control'),'revision-original':comparison('revision','control')},
    owners:{'pre-revision':{text:'cite: source',owners:[{line:1,rows:[1]}]},revision:{text:'cite: short',owners:[{line:1,rows:[1]}]}},
    edits:{applied:[{lines:[1],rows:[1],before:['[1] cite: source'],text:'[1] cite: short'}]}};
  const text=regressions(result);
  assert.match(text,/## Where to look after a loss/);
  assert.match(text,/### pre-revision[\s\S]*### revision/);
  assert.match(text,/First version that lost it: pre-revision/);
  assert.match(text,/line 1: cite: source/);
  assert.match(text,/before \[1\] cite: source; after \[1\] cite: short/);
  assert.match(text,/not a proven cause/);
  assert.equal(regressions({texts:{original:'x'},comparisons:{}}),'');
});

test('one-turn comparison explains whole verdict, groups and recorded results',()=>{
  const {p}=score('A',{candidate:5,control:10});
  p.cases[0].rows.push({...p.cases[0].rows[0],settled:'control',support:'efficiency'});
  p.verdict={winner:'control',support:'evidence',blocked:[]};
  p.reason='The important difference matters more.';
  p.costs={candidate:5,control:10};
  p.cases[0].rows.push({...p.cases[0].rows[0],settled:'candidate',support:'efficiency'});
  p.groups=[{side:'control',rows:[1],reason:'Safer'}];
  const text=report([{proof:p,labels:{candidate:'New',control:'Old'},stats:{candidate:{},control:{}},executor:'Large',registered:true}],'Prompt',{oneTurn:true});
  assert.match(text,/### New vs Old · Large · recorded for later, decides nothing/);
  assert.match(text,/\*\*Old wins by evidence\.\*\* The important difference matters more\./);
  assert.match(text,/\| Old \| Lost \| 2 \| 1 \| 1 \| 0 \|/);
  assert.match(text,/\*\*Goal and 5 rules · 4 rules scored · 1 untested · 0 unresolved\*\*/);
  assert.doesNotMatch(text,/The winner won fewer rules/);
  const goalWinner={...p,verdict:{winner:'candidate',support:'evidence',blocked:[]},cases:structuredClone(p.cases)};
  goalWinner.cases[0].rows[2].settled='control';
  goalWinner.cases[0].rows[5].settled='control';
  const goalText=report([{proof:goalWinner,labels:{candidate:'New',control:'Old'},stats:{candidate:{},control:{}}}],'Prompt',{oneTurn:true});
  assert.match(goalText,/\| New \| Won by evidence \| 0 \| 0 \| 0 \| 0 \|/);
  assert.match(goalText,/The winner won fewer rules\. The whole judgment weighs what each difference changes, not how many rules it wins\./);
  assert.match(text,/\| Safer \| 1 \|/);
  assert.match(text,/\| Not grouped, see the table below \| Goal \|/);
  assert.match(text,/\| Even on evidence, shorter prompt \| 4 \|/);
  assert.match(text,/\*\*Untested:\*\* 3\./);
  assert.match(text,/\*\*Prompt length:\*\* New 5 characters, Old 10\./);
  const noGroups={...p,groups:undefined,verdict:{winner:'control',support:'evidence',blocked:[]}};
  noGroups.cases=structuredClone(p.cases);
  noGroups.cases[0].rows[2].settled='candidate';
  noGroups.cases[0].rows[2].support='judge';
  assert.match(report([{proof:noGroups,labels:{candidate:'New',control:'Old'},stats:{candidate:{},control:{}}}],'Prompt',{oneTurn:true}),/Even, judge's choice/);
});

test('regressions include repair edits',()=>{
  const row={label:'Rule',settled:'control',support:'evidence',why:'Missing'};
  const text=regressions({texts:{repair:'fixed'},comparisons:{'repair-original':{labels:{candidate:'repair',control:'original'},cases:[{rows:[row]}]}},
    owners:{repair:{text:'fixed',owners:[{line:1,rows:[0]}]}},repair:{edits:{applied:[{lines:[1],rows:[0],before:['old'],text:'fixed'}]}}});
  assert.match(text,/### repair/);
  assert.match(text,/before old; after fixed/);
});
