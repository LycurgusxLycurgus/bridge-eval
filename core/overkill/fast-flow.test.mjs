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
    assert.deepEqual([r.type,p.opened.create.map(f=>f.path).sort()],['project',start.length?['AGENTS.md','old.txt','run.mjs']:['AGENTS.md']]);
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


test('contract type and form stay independent and project conversations start fresh',async()=>{
  for(const form of ['text','files'])for(const type of ['conversation','project']){
    const w=world({}, {contract:JSON.stringify({...contract,type}),...(form==='files'?{'distill-full':JSON.stringify({files:[]} )}:{})}), opened=[],fresh=[];
    const input=form==='text'?original:[{path:'AGENTS.md',content:original}];
    const open=async(name,files)=>{opened.push(files);return {say:async(id,text)=>({text:'answer',commands:[]}),fresh:async()=>{fresh.push(name);return {changes:'left'}},end:async()=>({starting:files,diff:'',files})}};
    const r=await fastFlow({original:input,case:{input:'first',person:'private',later:['later']},call:w.call,open});
    assert.equal(r.type,type);assert.equal(r.form,form);
    const run=r.versions[0].run;
    assert.equal(run.turns.filter(t=>t.fresh).length,type==='project'?1:0);
    if(type==='project'){assert.ok(opened.every(f=>f[0].path==='AGENTS.md'));assert.ok(fresh.length);assert.match(w.sent.find(x=>x.id==='person-original-2').text,/A new conversation begins/)}
  }
});


test('a project repair retries selected and failed marks from a later conversation',async()=>{
  const w=world({original:'fff',correct:'pfp'}, {contract:JSON.stringify({...contract,type:'project'}),
    'draft-correct':JSON.stringify({files:[{path:'AGENTS.md',content:'draft'}]}),
    'final-correct-final-1':JSON.stringify({files:[{path:'AGENTS.md',content:'fixed'}]}),
    'focus-correct-final-1':JSON.stringify({from:2,parts:[],rules:[],why:'local'}),
    'judge-correct-final-1':JSON.stringify({parts:[{part:2,mark:'pass',evidence:'fixed'}],rules:[],lessons:[]})});
  const opens=[];const open=async(name,files,from)=>{opens.push({name,from});return {say:async()=>({text:'answer',commands:[]}),fresh:async()=>({changes:'left'}),end:async()=>({starting:files,diff:'',files})}};open.resumes=true;
  const r=await fastFlow({original:[{path:'AGENTS.md',content:'old'}],case:{input:'first',person:'private',later:['later']},call:w.call,open});
  const v=r.versions.find(v=>v.name==='correct-final-1');assert.equal(v.tried.from,2);assert.deepEqual(v.tried.selected,['own part 2']);assert.equal(v.own.parts[0].carried,true);assert.equal(v.own.rules[0].carried,true);assert.equal(opens.find(x=>x.name===v.name).from.version,'correct');
});

test('a change that reaches the first conversation is tried whole, and a second repair starts from files that exist',async()=>{
  const later={original:'fff',correct:'pff'},flow=text=>JSON.stringify({files:[{path:'AGENTS.md',content:text}]}),answers=(first,second)=>({contract:JSON.stringify({...contract,type:'project'}),'draft-correct':flow('draft'),'final-correct-final-1':flow('one'),'final-correct-final-2':flow('two'),
    'focus-correct-final-1':JSON.stringify({from:first,parts:[],rules:[],why:'W'}),'focus-correct-final-2':JSON.stringify({from:second,parts:[2],rules:[],why:'W'}),
    'judge-correct-final-1':first===1?marked('pfp'):JSON.stringify({parts:[{part:2,mark:'fail',evidence:'E'}],rules:[{rule:1,mark:'pass',evidence:'E'}],lessons:[{parts:[2],rules:[],behavior:'B',impact:'I',protect:'P'}]}),
    'judge-correct-final-2':JSON.stringify({parts:[{part:2,mark:'pass',evidence:'E'}],rules:[],lessons:[]})});
  for(const [first,base] of [[1,'correct-final-1'],[2,'correct']]){
    const w=world(later,answers(first,2)),opens={};
    const open=async(name,files,from)=>{opens[name]=from;return {say:async()=>({text:'answer',commands:[]}),fresh:async()=>({changes:'left'}),end:async()=>({starting:files,diff:'',files})}};open.resumes=true;
    const r=await fastFlow({original:[{path:'AGENTS.md',content:'old'}],case:{input:'first',person:'private',later:['later']},call:w.call,open});
    assert.equal(!!opens['correct-final-1'],first!==1);
    // The first repair saved no files before conversation 2 when it began there, so the second takes them from the draft.
    assert.equal(opens['correct-final-2'].version,base);
    assert.deepEqual([r.winner.name,r.winner.perfect,r.winner.run.turns.filter(t=>t.fresh).length],['correct-final-2',true,1]);
  }
});
