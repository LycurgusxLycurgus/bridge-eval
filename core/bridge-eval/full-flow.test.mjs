import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {optimize} from './full-flow.mjs';
const folder=async work=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'full-flow-'));try{return await work(dir)}finally{fs.rmSync(dir,{recursive:true,force:true})}};
const MODEL=`let t='';process.stdin.on('data',d=>t+=d).on('end',()=>{
  const q=JSON.parse(t),fs=require('fs');t=q.prompt;const last=t.slice(t.lastIndexOf('(End of the principles.')+1), has=s=>last.includes(s);
  const say=(x,more=[])=>{for(const e of [{type:'session',id:q.session||'S'+process.pid,model:'scripted'},...more,{type:'message',text:typeof x==='string'?x:JSON.stringify(x)}])console.log(JSON.stringify(e))};
  if(has('in one line, to deliver'))return say('work: LINE');
  if(has('task: recover'))return say({goal:'GOAL',parts:['PART'],rules:[{kind:'law',text:'RULE',when:'always'}],defects:[]});
  if(has('task: propose'))return say({result:'RESULT',line:'L',contract:{goal:'AGREED',parts:['P'],rules:[],defects:[]},kept:{parts:[],rules:[]},changes:[],questions:[{question:'THE QUESTION',example:'E',recommendation:'R'}]});
  if(has('task: prepare two'))return say({decision:'DECISION',contrast:'CONTRAST',cases:['A','B'].map(x=>({input:'FIRST WORDS '+x,person:'THE ACCOUNT '+x,exposes:'SHOWS '+x,limits:'LIMITS '+x}))});
  if(has('task: answer the assistant'))return say(has('SECOND WORDS')?{reply:'',state:'done'}:{reply:'SECOND WORDS',state:'continue'});
  if(has('task: decide what one flow needs next from its runs'))return say({route:'correct',finding:'FINDING',evidence:['E'],consequence:'C',decisions:['DECIDE'],protect:[],failed_repair:'',next_repair:'REPAIR',next:'N',goal_question:null});
  if(has('task: write the complete'))return say({files:[{path:'AGENTS.md',content:'BETTER instructions'}]});
  if(has('Judge one run')){const ok=has('WROTE BETTER');return say({parts:[{part:1,mark:ok?'pass':'fail',evidence:'EVIDENCE'}],rules:[{rule:1,mark:'pass',evidence:'EVIDENCE'}],lessons:ok?[]:[{parts:[1],rules:[],behavior:'LESSON',impact:'I',protect:'P'}]})}
  if(has('task: identify'))return say({differences:[]});
  const read=fs.readFileSync('AGENTS.md','utf8').split(' ')[0];
  fs.appendFileSync('out.txt','WROTE '+read+' '+(q.session||'new')+'\\n');
  say('REPLY to '+t,[{type:'command',command:'write out.txt',exit:0,output:'saved by '+read}]);
})`;
const host={host:'command',model:'scripted',effort:'low',command:[process.execPath,'-e',MODEL]};
const hosts={medium:host,large:host},registry={scripted:{size:'large'}};

test('a project is improved for two people in separate copies, resumes after its limit and reports every run',()=>folder(async base=>{
  const brought=path.join(base,'flow'),dir=path.join(base,'results'),put=(name,x)=>fs.writeFileSync(path.join(brought,name),x);
  fs.mkdirSync(brought);put('AGENTS.md','ORIGINAL instructions for the agent');put('notes.txt','OUTSIDE SECRET');put('image.png',Buffer.from([137,0,255]));
  const plan={name:'N',project:'./flow',flow:['AGENTS.md'],hosts,registry},launched=()=>fs.readdirSync(dir).filter(f=>f.endsWith('.launch')).length;
  await assert.rejects(optimize({...plan,limit:5},dir),/Launch limit/);
  assert.equal(launched(),5);
  const {result,report}=await optimize({...plan,limit:100},dir),total=launched();
  await optimize({...plan,limit:100},dir);
  assert.equal(launched(),total);
  assert.deepEqual([result.versions.map(v=>v.name),result.winner.name],[['line','original','correct-1'],'correct-1']);
  // One session for each version and person, and a clean start for each.
  const sessions=result.versions.flatMap(v=>v.cases).map(c=>{const lines=c.run.files.find(f=>f.path==='out.txt').content.trim().split('\n');
    assert.deepEqual([lines.length,/ new$/.test(lines[0])],[2,true]);return lines[1].split(' ').at(-1)});
  assert.equal(new Set(sessions).size,6);
  assert.deepEqual([fs.readdirSync(brought).sort(),fs.readFileSync(path.join(brought,'AGENTS.md'),'utf8')],[['AGENTS.md','image.png','notes.txt'],'ORIGINAL instructions for the agent']);
  assert.deepEqual(fs.readdirSync(path.join(dir,'winner')),['AGENTS.md']);
  const sent=fs.readdirSync(path.join(dir,'replay')).filter(f=>f.endsWith('.txt')).map(f=>fs.readFileSync(path.join(dir,'replay',f),'utf8'));
  assert.ok(sent.length>10&&sent.every(t=>!t.includes('OUTSIDE SECRET')));
  const text=fs.readFileSync(report,'utf8'),order=['Winner: correct-1','Case 1: the goal is met. Case 2: the goal is met.','## The flow to use','BETTER instructions','## Versions','## Case 1','SHOWS A','LIMITS A','THE ACCOUNT A','## Case 2','SHOWS B','LIMITS B','THE ACCOUNT B','## Run: original, case 1','## Run: original, case 2','## Calls'].map(x=>{const i=text.indexOf(x);assert.ok(i>=0,x);return i});
  assert.deepEqual(order,[...order].sort((a,b)=>a-b));
}));

test('a creation with a question is filed for the person to answer',()=>folder(async base=>{
  const {report}=await optimize({name:'N',mode:'create',idea:'THE IDEA',hosts,registry},path.join(base,'r'));
  assert.equal(path.basename(report),'proposal.md');
  assert.ok(fs.readFileSync(report,'utf8').includes('THE QUESTION')&&fs.existsSync(path.join(base,'r','proposal.json')));
}));
