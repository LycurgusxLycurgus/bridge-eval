import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fastFlow} from './fast-flow.mjs';

const contract={goal:'GOAL',parts:['ONE','TWO'],rules:[{kind:'law',text:'RULE',when:'always'}],defects:[]};
const agreedContract={...contract,goal:'AGREED GOAL',rules:[{kind:'law',text:'AGREED RULE',when:'always'}]};
const proposal={result:'RESULT',line:'LINE',contract:agreedContract,kept:{parts:[1,2],rules:[1]},changes:[],questions:[]};
const marked=m=>JSON.stringify({parts:[1,2].map(part=>({part,mark:m[part-1]==='p'?'pass':'fail',evidence:'EVIDENCE'})),rules:[{rule:1,mark:m[2]==='p'?'pass':'fail',evidence:'EVIDENCE'}],lessons:m.includes('f')?[{parts:[1,2].filter(n=>m[n-1]==='f'),rules:m[2]==='f'?[1]:[],behavior:'LESSON',impact:'I',protect:'P'}]:[]});
const world=(marks={},extra={})=>{const sent=[];return {sent,call:async(id,size,text)=>{
  sent.push({id,size,text});
  if(id in extra)return typeof extra[id]==='function'?extra[id](text):extra[id];
  if(id==='contract')return JSON.stringify(contract);
  if(id==='prepare')return JSON.stringify({input:'CASE INPUT',person:'PRIVATE ACCOUNT'});
  if(id.startsWith('person-'))return JSON.stringify({state:'done',reply:''});
  if(id.startsWith('judge-'))return marked(marks[id.slice(6)]??'ppp');
  if(id.startsWith('design'))return JSON.stringify(proposal);
  if(id.startsWith('look-'))return JSON.stringify({failures:JSON.parse(text.match(/Material:\n(.+)\n/)[1]).failures.map(f=>({id:f.id,choice:'X',in_a:true,a:'A',in_b:false,b:'B',reason:'R'}))});
  if(id==='diagnose')return JSON.stringify({route:'correct',finding:'F',decisions:['DECISION'],protect:['KEEP']});
  if(id.startsWith('draft-')||id.startsWith('final-'))return 'A revised flow '+id;
  if(id.startsWith('distill-'))return 'short '+id;
  if(id.startsWith('preserve-'))return '{"differences":[]}';
  return 'ANSWER '+id}}};
const original='A long flow that guides an assistant through the entire conversation.';

test('a perfect conversation goes to optimization with medium calls only for the conversation',async()=>{
  const w=world();await fastFlow({original,call:w.call});
  assert.deepEqual(w.sent.map(s=>s.id),['contract','prepare','answer-original-1','person-original-1','judge-original','distill-full','preserve-full','answer-full-1','person-full-1','judge-full']);
  assert.deepEqual(w.sent.filter(s=>s.size==='medium').map(s=>s.id),['prepare','answer-original-1','person-original-1','answer-full-1','person-full-1']);
  assert.ok(w.sent.every(s=>!s.text.includes('{{')));
});

test('the last person reply reaches the agent whether done, blocked or out of turns',async()=>{
  for(const [state,reply,count,end] of [['done','last',2,'done'],['blocked','last',2,'blocked'],['continue','last',9,'out of turns'],['done','',1,'done']]){const w=world({}, {'person-original-1':JSON.stringify({state,reply}),...Object.fromEntries(Array.from({length:7},(_,i)=>['person-original-'+(i+2),JSON.stringify({state,reply})]))});
  const r=await fastFlow({original,call:w.call});
  const v=r.versions.find(v=>v.name==='original');
  assert.equal(v.run.turns.filter(t=>t.who==='Assistant').length,count);
  assert.equal(v.run.state,end);
  if(reply)assert.ok(w.sent.find(s=>s.id==='answer-original-'+count).text.includes(reply))};
});

test('a successful correction ends without optimization and writers receive decisions rather than evidence',async()=>{
  const w=world({original:'pfp',correct:'ppf','correct-final-1':'ppp'});
  const r=await fastFlow({original,call:w.call});
  assert.equal(r.winner.name,'correct-final-1');
  assert.ok(!w.sent.some(s=>s.id.startsWith('distill-')));
  for(const s of w.sent.filter(s=>/^(draft|final|distill|preserve)-/.test(s.id)))assert.doesNotMatch(s.text,/CASE INPUT|PRIVATE ACCOUNT|ANSWER|EVIDENCE/);
  assert.match(w.sent.find(s=>s.id==='draft-correct').text,/DECISION/);
  assert.match(w.sent.find(s=>s.id==='final-correct-final-1').text,/LESSON/);
});

test('a rewrite that loses meaning on paper is not run and gets one partial rewrite',async()=>{
  const w=world({}, {'preserve-full':JSON.stringify({differences:[{source:'S',proposal:'',consequence:'LOST'}]})});
  const r=await fastFlow({original,call:w.call});
  assert.ok(!w.sent.some(s=>s.id==='answer-full-1'));
  assert.match(w.sent.find(s=>s.id==='distill-partial').text,/LOST/);
  assert.equal(r.winner.name,'partial');
});

test('a perfect shorter line ends the work and hold has no winner',async()=>{
  const w=world();
  const r=await fastFlow({original,call:w.call,shortcut:async()=> 'short line'});
  assert.equal(r.winner.name,'line');
  assert.equal(r.winner.shown,true);
  assert.ok(!w.sent.some(s=>s.id==='answer-original-1'));
  const h=world({original:'pfp'},{diagnose:JSON.stringify({route:'hold',next:'NEXT'})});
  assert.equal((await fastFlow({original,call:h.call})).winner,null);
});

const names=r=>r.versions.map(v=>v.name);
const sentTo=(w,id)=>w.sent.find(s=>s.id===id)?.text;

test('repairs start from the best version, stop when one passes nothing more, and a missed goal leads to redesign',async()=>{
  const two=world({original:'fff',correct:'pff','correct-final-1':'pfp','correct-final-2':'ppp'}),r=await fastFlow({original,call:two.call});
  assert.deepEqual([names(r),r.winner.name,r.steps],[['original','correct','correct-final-1','correct-final-2'],'correct-final-2',['diagnosis: correct']]);
  assert.ok(sentTo(two,'final-correct-final-2').includes('A revised flow final-correct-final-1'));
  // A repair that passes no more ends the repairs.
  const w=world({original:'fff',correct:'pff','correct-final-1':'fpf'}),missed=await fastFlow({original,call:w.call});
  assert.deepEqual(names(missed),['original','correct','correct-final-1','redesign']);
  assert.deepEqual(missed.steps,['diagnosis: correct','correction missed the goal: redesign','redesign']);
  assert.match(sentTo(w,'design'),/"still_missing":\[\{.*LESSON/);
  assert.ok(sentTo(w,'judge-redesign').includes('AGREED RULE'));
  assert.equal(w.sent.filter(s=>s.id==='diagnose').length,1);
  // Never more than two.
  const three=world({original:'fff',correct:'fff','correct-final-1':'pff','correct-final-2':'pfp'}),last=await fastFlow({original,call:three.call});
  assert.deepEqual(names(last),['original','correct','correct-final-1','correct-final-2','redesign']);
});

test('a proposal waits for the person and goes on with the same case once agreed',async()=>{
  for(const change of [{questions:[{question:'Q',example:'E',recommendation:'R'}]},{kept:{parts:[1,2],rules:[]}}]){
    const w=world({original:'pfp'},{diagnose:'{"route":"redesign","finding":"F","decisions":["DECISION"],"protect":[]}',design:JSON.stringify({...proposal,...change})}),r=await fastFlow({original,call:w.call});
    assert.deepEqual([r.proposal,r.winner,w.sent.at(-1).id],[true,null,'design']);
    w.sent.length=0;
    const next=await fastFlow({original,mode:'redesign',design:r.design,call:w.call});
    assert.deepEqual(w.sent.slice(0,2).map(s=>s.id),['draft-redesign','answer-redesign-1']);
    assert.ok(w.sent[0].text.includes('DECISION')&&w.sent[1].text.includes('CASE INPUT'));
    assert.deepEqual([next.winner.name,next.before.goal],['redesign','GOAL']);
  }
  const asks={diagnose:'{"route":"correct","finding":"F","decisions":["DECISION"],"protect":[],"goal_question":"WHICH"}'};
  assert.equal((await fastFlow({original,call:world({original:'pfp'},asks).call})).proposal,true);
  const w=world({original:'pfp'},asks),r=await fastFlow({original,decisions:'THIS ONE',call:w.call});
  assert.ok(r.winner.name==='correct'&&sentTo(w,'diagnose').includes('THIS ONE'));
});

// A scripted project: each version opens its own copy, and the agent writes one file.
const place=()=>{const opened={};return {opened,open:async(name,files)=>{opened[name]=files;
  return {say:async(id,text)=>({text:'DID '+text,commands:[{command:'COMMAND '+id,exit:0,output:'OUTPUT'}]}),end:async()=>({starting:files,diff:'THE DIFF',files:[...files,{path:'made.txt',content:'MADE'}]})};
}}};
const project=[{path:'AGENTS.md',content:'Long instructions for the agent of this project.'},{path:'run.mjs',content:'RUN'},{path:'old.txt',content:'OLD'}];
const files=(...list)=>JSON.stringify({files:list.map(([path,content])=>({path,content}))});

test('a flow is created from an idea, as a conversation or inside a project',async()=>{
  const w=world({create:'pff'}),r=await fastFlow({mode:'create',idea:'THE IDEA',call:w.call});
  assert.deepEqual([w.sent[0].id,r.type,r.before,r.winner.name],['design','conversation',null,'create-final-1']);
  assert.ok(sentTo(w,'draft-create').includes('THE IDEA')&&sentTo(w,'draft-create').includes('create a conversation flow'));
  for(const start of [[],project]){
    const p=place(),w=world({},{'draft-create':files(['AGENTS.md','NEW'])}),r=await fastFlow({mode:'create',idea:'THE IDEA',files:start,call:w.call,open:p.open});
    assert.deepEqual([r.type,p.opened.create.map(f=>f.path).sort()],['environment',start.length?['AGENTS.md','old.txt','run.mjs']:['AGENTS.md']]);
    assert.equal(p.opened.create.find(f=>f.path==='AGENTS.md').content,'NEW');
  }
});

test('a project runs from complete files, and the judge sees commands, changes and files',async()=>{
  const p=place(),w=world({original:'pfp',correct:'ppf'},{'draft-correct':files(['run.mjs','FIXED'],['old.txt',null]),'final-correct-final-1':files(['run.mjs','FIXED'])});
  const r=await fastFlow({original:project,call:w.call,open:p.open});
  assert.deepEqual(p.opened.correct,[project[0],{path:'run.mjs',content:'FIXED'}]);
  // A repair that changes nothing is not run.
  assert.deepEqual([names(r),r.winner.name],[['original','correct'],'correct']);
  for(const s of ['COMMAND answer-original-1','THE DIFF','made.txt'])assert.ok(sentTo(w,'judge-original').includes(s),s);
  assert.ok(!w.sent.some(s=>s.id.startsWith('answer-')));
  const q=place();await fastFlow({original:project,call:world().call,open:q.open,shortcut:async()=>'THE LINE'});
  assert.deepEqual(q.opened.line.sort((a,b)=>a.path.localeCompare(b.path)),[{path:'AGENTS.md',content:'THE LINE'},project[2],project[1]]);
});

test('a lost mark is looked at again in both runs, and a tie keeps the flow in use',async()=>{
  const lost=world({full:'ppf',partial:'ppf'}),kept=await fastFlow({original,call:lost.call});
  assert.deepEqual([names(kept),kept.winner.name],[['original','full','partial'],'original']);
  assert.match(sentTo(lost,'distill-partial'),/RULE[\s\S]*LESSON/);
  const shared=world({full:'ppf'},{'look-full':'{"failures":[{"id":"own rule 1","choice":"X","in_a":true,"a":"A","in_b":true,"b":"B","reason":"R"}]}'}),r=await fastFlow({original,call:shared.call});
  assert.deepEqual([names(r),r.winner.name,r.versions[0].failed.map(f=>f.id)],[['original','full'],'full',['own rule 1']]);
  const same=world({},{'distill-full':original.replace('long','LONG')});
  assert.equal((await fastFlow({original,call:same.call})).winner.name,'original');
});
