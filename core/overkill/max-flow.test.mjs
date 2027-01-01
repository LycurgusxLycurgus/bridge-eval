import {test} from 'node:test';
import assert from 'node:assert/strict';
import {maxFlow} from './max-flow.mjs';

const contract={goal:'GOAL',parts:['ONE','TWO'],rules:[{kind:'law',text:'RULE',when:'always'}],defects:[]};
const proposal={result:'RESULT',line:'LINE',contract,kept:{parts:[1,2],rules:[1]},changes:[],questions:[]};
const marked=m=>JSON.stringify({parts:[1,2].map(part=>({part,mark:m[part-1]==='p'?'pass':'fail',evidence:'EVIDENCE'})),rules:[{rule:1,mark:m[2]==='p'?'pass':'fail',evidence:'EVIDENCE'}],lessons:m.includes('f')?[{parts:[1,2].filter(n=>m[n-1]==='f'),rules:m[2]==='f'?[1]:[],behavior:'LESSON',impact:'I',protect:'P'}]:[]});
const route=(route,next_repair,more={})=>JSON.stringify({route,finding:'F',evidence:['EVIDENCE'],consequence:'C',decisions:['DECIDE'],protect:['KEEP'],failed_repair:'',next_repair,next:'NEXT',goal_question:null,...more});
// marks: by "version-case". Everything else passes. extra replaces any other reply.
const world=(marks={},extra={})=>{const sent=[];return {sent,call:async(id,size,text)=>{
  sent.push({id,size,text});
  if(id in extra)return extra[id];
  const step=id.split('-')[0];
  if(step==='contract')return JSON.stringify(contract);
  if(step==='prepare')return JSON.stringify({decision:'D',contrast:'C',cases:[1,2].map(i=>({input:'PRIVATE INPUT '+i,person:'PRIVATE PERSON '+i,exposes:'E',limits:'L'}))});
  if(step==='person')return JSON.stringify({state:'done',reply:''});
  if(step==='judge')return marked(marks[id.slice(6)]??'ppp');
  if(step==='diagnose')return route('correct','REPAIR '+id);
  if(step==='design')return JSON.stringify(proposal);
  if(step==='look')return JSON.stringify({failures:JSON.parse(text.match(/Material:\n(.+)\n/)[1]).failures.map(f=>({id:f.id,choice:'X',in_a:true,a:'A',in_b:false,b:'B',reason:'R'}))});
  if(step==='draft'||step==='final')return 'A revised flow '+id;
  if(step==='distill')return 'short '+id;
  if(step==='preserve')return '{"differences":[]}';
  return 'PRIVATE ANSWER '+id;
}}};
const original='A long flow that guides an assistant through the entire conversation.';
const run=async(marks,extra,more)=>{const w=world(marks,extra),r=await maxFlow({original,call:w.call,...more});return {r,sent:w.sent,names:r.versions.map(v=>v.name),ids:w.sent.map(s=>s.id)}};
const none=(ids,start)=>assert.ok(!ids.some(id=>id.startsWith(start)),start);

test('it prepares both cases once, keeps a supplied one and refuses what is not a case',async()=>{
  const one={input:'PRIVATE BROUGHT',person:'PRIVATE BROUGHT PERSON'},{r,ids}=await run({},{},{case:one});
  assert.deepEqual(r.cases.map(c=>c.input),['PRIVATE BROUGHT','PRIVATE INPUT 2']);
  assert.equal(ids.filter(id=>id==='prepare').length,1);
  for(const cases of [[one,one,one],[{input:'X'}]])await assert.rejects(run({},{},{cases}),/at most two cases/);
});

test('each person is judged alone, both are diagnosed together, and an edit that loses a goal part in one case is not kept',async()=>{
  const {r,sent,names,ids}=await run({'original-1':'pfp','correct-1-2':'fpp'});
  assert.deepEqual([names,r.rounds.map(x=>x.kept),r.winner.name],[['original','correct-1','correct-2'],[false,true],'correct-2']);
  const second=sent.find(s=>/^(draft|final)-correct-2$/.test(s.id)).text;
  assert.ok(second.includes(original)&&!second.includes('A revised flow'));
  for(const {id,text} of sent.filter(s=>s.id.startsWith('judge-')))for(const n of [1,2])assert.equal(text.includes('PRIVATE PERSON '+n),id.endsWith('-'+n),id);
  const both=sent.find(s=>s.id==='diagnose-1').text;
  assert.ok(both.includes('PRIVATE PERSON 1')&&both.includes('PRIVATE PERSON 2'));
  for(const {id,size} of sent)assert.equal(size,/^(prepare|answer|person)/.test(id)?'medium':'large',id);
  // A corrected flow ends there.
  none(ids,'distill-');
});

test('writers never receive the cases, the runs or the evidence, on any route',async()=>{
  const correct=await run({'original-1':'pff','correct-1-1':'pfp'}), shorter=await run({'full-1':'ppf'});
  const redesign=await run({'original-1':'pfp'},{'diagnose-1':route('redesign','',{finding:'PRIVATE WORDS',consequence:'PRIVATE EFFECT'})});
  const writers=[correct,shorter,redesign].flatMap(x=>x.sent).filter(s=>/^(draft|final|distill|preserve|design)/.test(s.id));
  for(const step of ['draft-correct','final-','distill-full','distill-partial','preserve-','design','draft-redesign'])assert.ok(writers.some(s=>s.id.startsWith(step)),step);
  for(const {id,text} of writers)assert.doesNotMatch(text,/PRIVATE|EVIDENCE/,id);
  assert.ok(shorter.sent.every(s=>!s.text.includes('{{')));
});

test('a flow that already works is shortened, and a rule lost in one case is looked at again only there',async()=>{
  const perfect=await run();
  assert.equal(perfect.r.winner.name,'full');
  const {r,ids}=await run({'full-2':'ppf','partial-2':'ppf'});
  assert.deepEqual([ids.filter(id=>id.startsWith('look-')).every(id=>id.endsWith('-2')),ids.includes('look-full-2'),r.winner.name],[true,true,'original']);
});

test('when no distinct repair is left the flow is redesigned, repaired again and ends honestly',async()=>{
  const {r,names,ids}=await run({'original-2':'pfp','correct-1-2':'pfp','redesign-2':'pfp','repair-agreed-3-2':'pfp'},{'diagnose-2':route('correct',' repair DIAGNOSE-1'),'diagnose-agreed-4':route('hold','')});
  assert.deepEqual([names,r.proposal,r.winner.goal],[['original','correct-1','redesign','repair-agreed-3'],false,false]);
  assert.match(r.why,/misses the goal/);
  assert.equal(new Set(ids).size,ids.length);
  none(ids,'distill-');
});

test('a question goes back to the person, and the agreed design goes on with the same two cases',async()=>{
  const {r}=await run({'original-1':'pfp'},{'diagnose-1':route('redesign','',{goal_question:'WHICH'})});
  assert.deepEqual([r.proposal,r.winner],[true,null]);
  const next=await run({},{},{mode:'redesign',design:r.design});
  none(next.ids,'prepare');
  assert.deepEqual(next.r.cases.map(c=>c.input),['PRIVATE INPUT 1','PRIVATE INPUT 2']);
  assert.equal(next.r.winner.name,'redesign');
});

test('a line that does the same for both people wins and shows what it does not say',async()=>{
  const {r}=await run({},{'preserve-line':'{"differences":[{"source":"OLD","proposal":"","consequence":"LOSS"}]}'},{shortcut:async()=>'short line'});
  assert.deepEqual([r.winner.name,r.winner.shown,r.winner.differences.length],['line',true,1]);
  assert.notEqual((await run({'line-2':'fpp'},{},{shortcut:async()=>'short line'})).r.winner.name,'line');
});

const project=[{path:'AGENTS.md',content:'Long instructions for the agent of this project.'},{path:'run.mjs',content:'RUN'}];
const files=(...list)=>JSON.stringify({files:list.map(([path,content])=>({path,content}))});
const place=()=>{const opened=[];return {opened,open:async(name,files)=>{opened.push([name,files]);
  return {say:async(id,text)=>({text:'DID '+text,commands:[]}),end:async()=>({starting:files,diff:'',files})};
}}};

test('each use of a project has its own complete copy, and a repair that changes nothing is not run',async()=>{
  const p=place(),{names}=await run({'original-1':'pfp','correct-1-1':'pfp'},{'draft-correct-1':files(['run.mjs','FIXED']),'draft-correct-2':files(['run.mjs','RUN']),'diagnose-3':route('correct',''),'draft-redesign':files(['run.mjs','AGAIN'])},{original:project,open:p.open});
  assert.deepEqual(names,['original','correct-1','redesign']);
  assert.equal(p.opened.length,6);
  assert.equal(new Set(p.opened.map(([name])=>name)).size,6);
  for(const [,f] of p.opened.slice(2,4))assert.deepEqual(f,[project[0],{path:'run.mjs',content:'FIXED'}]);
});

test('a flow is created from an idea, as a conversation or inside a project, and ends there',async()=>{
  const talk=await run({},{},{mode:'create',original:undefined,idea:'THE IDEA'});
  assert.deepEqual([talk.r.type,talk.r.winner.name],['conversation','create']);
  assert.ok(talk.sent.find(s=>s.id==='draft-create').text.includes('THE IDEA'));
  const p=place(),made=await run({},{'draft-create':files(['AGENTS.md','NEW'])},{mode:'create',original:undefined,idea:'THE IDEA',files:project,open:p.open});
  assert.deepEqual([made.r.type,p.opened.length,p.opened[0][1].find(f=>f.path==='AGENTS.md').content],['project',2,'NEW']);
  for(const {ids} of [talk,made])none(ids,'distill-');
});

test('a repair of a project is tried for each person only from where the change could matter',async()=>{
  const opened={},open=async(name,files,from)=>{opened[name]=from;return {say:async()=>({text:'DID',commands:[]}),fresh:async()=>({changes:'LEFT'}),end:async()=>({starting:files,diff:'',files})}};open.resumes=true;
  const people=[1,2].map(i=>({input:'PRIVATE INPUT '+i,person:'PRIVATE PERSON '+i,later:['PRIVATE LATER '+i]})),focus=JSON.stringify({from:2,parts:[2],rules:[],why:'W'}),two=JSON.stringify({parts:[{part:2,mark:'pass',evidence:'EVIDENCE'}],rules:[],lessons:[]});
  const {r,sent}=await run({'original-1':'pfp'},{'draft-correct-1':files(['run.mjs','FIXED']),'focus-correct-1-1':focus,'focus-correct-1-2':JSON.stringify({from:1,parts:[],rules:[],why:'W'}),'judge-correct-1-1':two},{original:project,open,cases:people});
  assert.deepEqual([r.type,r.winner.name,opened['correct-1-1']?.version,opened['correct-1-2']],['project','correct-1','original-1',undefined]);
  assert.deepEqual([r.winner.cases[0].tried.carried,r.winner.cases[1].tried],[['own part 1','own rule 1'],undefined]);
  for(const {id,text} of sent.filter(s=>/^(draft|focus)/.test(s.id)))assert.equal(/PRIVATE PERSON|EVIDENCE/.test(text),false,id);
});
