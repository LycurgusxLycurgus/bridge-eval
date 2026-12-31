import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {optimize} from './full.mjs';

// A scripted model behind the real runner: it reads the message from standard input and answers by what the message asks.
const MODEL=`let t='';process.stdin.on('data',d=>t+=d).on('end',()=>{
  t=JSON.parse(t).prompt;const last=t.slice(t.lastIndexOf('(End of the principles.')+1), has=s=>last.includes(s), row=(k,n,m)=>({[k]:n,mark:m?'pass':'fail',evidence:'EVIDENCE '+n});
  const contract={goal:'GOAL',parts:['PART'],rules:[{kind:'law',text:'RULE',when:'always'}],defects:[]};
  const say=x=>{for(const e of [{type:'session',id:'1',model:'scripted'},{type:'message',text:typeof x==='string'?x:JSON.stringify(x)}])console.log(JSON.stringify(e))};
  if(has('task: decide what one prompt needs'))return say({route:'correct',finding:'FINDING',evidence:['E'],consequence:'C',decisions:['DECIDE'],protect:[],failed_repair:'',next_repair:'THE REPAIR',next:'N',goal_question:null});
  if(has('task: prepare two'))return say({decision:'THE DECISION',contrast:'THE CONTRAST',cases:['A','B'].map(x=>({input:'INPUT '+x,base:null,exposes:'EXPOSES '+x,limits:'LIMITS '+x}))});
  if(has('in one line, to deliver'))return say('work: LINE');
  if(has('task: recover'))return say(contract);
  if(has('task: What is'))return say('{"language":[]}');
  if(has('task: write one')||has('task: finish'))return say('[0] work:\\n  - include: BETTER, written at length');
  if(has('task: reduce'))return say('[0] work: SHORT');
  if(has('task: identify'))return say({differences:[]});
  if(has('Use this prompt to answer'))return say('ANSWER '+(has('INPUT B')?'B ':'A ')+(has('ORIGINAL')?'ORIGINAL':has('LINE')?'LINE':'BETTER'));
  const ok=!/ANSWER B (ORIGINAL|LINE)/.test(last);
  say({parts:[row('part',1,ok)],rules:[row('rule',1,true)],lessons:ok?[]:[{parts:[1],rules:[],behavior:'LESSON',impact:'I',protect:'P'}]});
})`;
const host={host:'command',model:'scripted',effort:'low',command:[process.execPath,'-e',MODEL]};

test('Full runs both cases with saved calls, resumes after its limit and reports how it ended',async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'full-'));
  const plan={name:'N',original:'ORIGINAL prompt, long enough to be shortened by a rewrite',kind:'specific',hosts:{medium:host,large:host},registry:{scripted:{size:'large'}},atOnce:4,limit:9};
  await assert.rejects(optimize(plan,dir),/Launch limit/);
  const saved=()=>fs.readdirSync(dir).filter(f=>f.endsWith('.launch')).length;
  assert.equal(saved(),9);
  const {result,calls,report}=await optimize({...plan,limit:60},dir), total=saved();
  assert.deepEqual(result.versions.map(v=>v.name),['line','original','correct-1','full']);
  assert.equal(result.winner.name,'full');
  assert.equal(calls.length,total);
  await optimize({...plan,limit:60},dir);
  assert.equal(saved(),total);
  const text=fs.readFileSync(report,'utf8');
  for(const s of ['Winner: full','Case 1: the goal is met. Case 2: the goal is met.','THE DECISION','THE CONTRAST','EXPOSES B','LIMITS B','| original | correct-1 | gained nothing; lost nothing | gained own part 1; lost nothing | replaced it','Repair: THE REPAIR','FINDING','It does not establish how often','signal, default-practices, prompt-correction'])assert.ok(text.includes(s),s);
  assert.ok(text.indexOf('Winner:')<text.indexOf('## Versions'));
  fs.rmSync(dir,{recursive:true,force:true});
});
