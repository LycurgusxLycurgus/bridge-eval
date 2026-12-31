import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,readFileSync,existsSync,unlinkSync,rmSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {after} from 'node:test';
import {compare,runner,tokens} from './compare.mjs';
import {prepare,message,read,decide} from '../overkill/council.mjs';
import {optimize} from './lite.mjs';
import {staged} from './staged.mjs';
const rooms=[];
const room=()=>{const dir=mkdtempSync(join(dirname(fileURLToPath(import.meta.url)),'.compare-test-'));rooms.push(dir);return dir};
after(()=>{for(const dir of rooms)rmSync(dir,{recursive:true,force:true})});
const pair={request:'Edit',goal:'Faithful',rules:['Keep uncertainty'],candidate:'might',control:'will'};
// One pair per case, side A first: R1 is A and R2 is B.
const row=({A,B,winner,why})=>({answers:{R1:{met:A,evidence:why},R2:{met:B,evidence:why}},
  pairs:[winner==='untested'?null:{prefer:winner==='tie'?'A':winner,interpretation:winner==='tie'?null:why}]});
const vote=(n,winner)=>({case:n,rows:[1,2].map(()=>row({A:true,B:true,winner,why:'checked'})),reasons:['checked']});
test('a successful process with a denied workspace operation is not a completed workflow',async()=>{
  const dir=room(),file=join(dir,'blocked.cjs');
  writeFileSync(file,`console.log(JSON.stringify({type:'denied'}));console.log(JSON.stringify({type:'message',text:'Cannot access the workspace'}))`);
  const host={host:'command',model:'claude-opus-5-6',command:[process.execPath,file]};
  await assert.rejects(runner(dir,1)('trial',host,'edit',dir),/denied/);
  const record=JSON.parse(readFileSync(join(dir,'trial.json')));
  assert.equal(record.denials,1);
  assert.equal(record.ok,false);
});
test('recorded calls save the exact prompt and raw reply, and replays fill missing files',async()=>{
  const dir=room(),file=join(dir,'host.cjs');
  writeFileSync(file,"console.log(JSON.stringify({type:'message',text:'raw reply'}))");
  const host={host:'command',model:'claude-opus-5-6',command:[process.execPath,file]};
  const call=runner(dir,1,process.env,true);
  await call('trial',host,'  exact prompt\nwith spaces  ',dir);
  const prompt=join(dir,'replay','trial.txt'),response=join(dir,'replay','trial.response.txt');
  assert.equal(readFileSync(prompt,'utf8'),'  exact prompt\nwith spaces  ');
  assert.equal(readFileSync(response,'utf8'),'raw reply');
  unlinkSync(prompt);unlinkSync(response);
  await call('trial',host,'  exact prompt\nwith spaces  ',dir);
  assert.equal(readFileSync(prompt,'utf8'),'  exact prompt\nwith spaces  ');
  assert.equal(readFileSync(response,'utf8'),'raw reply');
  // An earlier failed attempt may have left its own reply here. The accepted one replaces it.
  writeFileSync(response,'');
  await call('trial',host,'  exact prompt\nwith spaces  ',dir);
  assert.equal(readFileSync(response,'utf8'),'raw reply');
});
test('blind mapping, no vote on missing evidence, ties consider tokens',()=>{
  const batch=prepare([pair],()=>.8);
  const judge=w=>read(JSON.stringify([vote(1,w)]),batch);
  assert.equal(decide(batch,[judge('B')]).cases[0].score.candidate,2);
  assert.throws(()=>read('[]',batch));
  assert.throws(()=>decide(batch,[]));
  assert.equal(decide(batch,[judge('tie')],{candidate:7,control:10}).best,'candidate');
  assert.equal(decide(batch,[judge('A'),judge('B')]).unresolved,1);
  assert.equal(tokens({usage:{input_tokens:8,output_tokens:2,cached_input_tokens:4}}),6);
  assert.equal(tokens({usage:{input_tokens:8,output_tokens:2,cache_creation_input_tokens:5,cache_read_input_tokens:900}}),15);
  assert.equal(tokens({}),null);
});
test('Full uses one unchanged batch per family',async()=>{
  const seen=[];
  const opts={cases:[pair,{...pair,request:'Edit again'}],mode:'full',dir:room(),judges:[{model:'gpt-6.3-astra'},{model:'claude-opus-5-6'}],call:async(id,j,p)=>{
    seen.push(p);return {text:JSON.stringify([vote(1,'A'),vote(2,'tie')])};
  }};
  await compare(opts);
  assert.equal(seen.length,2); assert.equal(seen[0],seen[1]);
  await assert.rejects(compare({...opts,judges:[{model:'gpt-6.3-astra'},{model:'gpt-sol'}]}));
});
test('goal and rules have equal votes even when both sides pass',()=>{
  const batch=prepare([{...pair,rules:['first','second','third']}],()=>0);
  const rows=['A','B','A','tie'].map(winner=>({A:true,B:true,winner,why:'evidence'}));
  const score=()=>decide(batch,[read(JSON.stringify([{case:1,rows:rows.map(row),reasons:['checked']}]),batch)]);
  assert.deepEqual(score().cases[0].score,{candidate:2,control:1,tie:1,unresolved:0});
  assert.equal(score().best,'candidate');
  rows[0]={A:false,B:false,winner:'tie',why:'no outcome'};
  assert.equal(score().best,'neither');
  rows[0].winner='C';
  assert.throws(score,/Invalid judgment/);
});
test('the whole Lite flow writes prompt, ownership, proof and replay artifacts, and a replay costs nothing',async()=>{
  const dir=room(),file=join(dir,'host.cjs');
  writeFileSync(file,`const req=JSON.parse(require('fs').readFileSync(0,'utf8'));
  const vote=${JSON.stringify(vote(1,'tie'))};
  vote.choices=[{prefer:'A',interpretation:null,reason:'checked'}];vote.lessons=[[]];
  if(req.prompt.startsWith('Judge each')&&JSON.parse(req.prompt.split('\\n').at(-1))[0].pairs.length===2){vote.rows.forEach(r=>r.pairs.push(r.pairs[0]));vote.reasons.push('checked');vote.choices.push(vote.choices[0]);vote.lessons.push([]);}
  console.log(JSON.stringify({type:'message',text:req.prompt.startsWith('Judge each')?JSON.stringify([vote]):'example'}));`);
  const host={host:'command',model:'claude-opus-5-6',command:[process.execPath,file]};
  const p={...pair,original:'test',writerHost:host,target:host,judge:host};
  const before={TEMP:process.env.TEMP,TMP:process.env.TMP};
  process.env.TEMP=dir;process.env.TMP=dir;
  let summary;
  try{
    summary=await optimize(p,dir);
    assert.equal(await optimize(p,dir),summary);
    assert.match(summary,/Total tokens across 7 calls/);
  }finally{
    for(const [key,value] of Object.entries(before))if(value===undefined)delete process.env[key];else process.env[key]=value;
  }
  assert.ok(readFileSync(join(dir,'proof.json'),'utf8').includes('checked'));
  assert.ok(existsSync(join(dir,'pre-revision.md')));
  assert.ok(existsSync(join(dir,'best.md')));
  assert.ok(existsSync(join(dir,'ownership.json')));
  assert.ok(existsSync(join(dir,'lite.md')));
  assert.ok(!existsSync(join(dir,'revision.md')));
  const manifest=JSON.parse(readFileSync(join(dir,'replay','manifest.json'),'utf8'));
  assert.ok(manifest.every(x=>x.fingerprint&&x.model&&Number.isInteger(x.promptLength)));
  assert.ok(manifest.find(x=>x.id==='diagnosis').identities.length);
  assert.equal(readFileSync(join(dir,'replay','rewrite.txt'),'utf8').startsWith('Signal and Default Practices: '),true);
  assert.doesNotMatch(readFileSync(join(dir,'replay','diagnosis.txt'),'utf8'),/Default Practices/);
  await assert.rejects(runner(dir,7)('extra',host,'x'),/limit/);
  await assert.rejects(optimize({...p,request:'different'},dir),/Stale/);
});
test('staged completes a scripted known and unseen run and reports its call order',async()=>{
  const dir=room(),calls=[];
  const answer=id=>id+' answer';
  const textFor=(c,ref)=>c.answers[ref];
  const pick=(c,pair)=>{
    const values=[pair.A,pair.B].map(ref=>[ref,textFor(c,ref)]);
    const best=values.find(([,text])=>text.includes('pre-revision'))||values.find(([,text])=>text.includes('original'));
    const ref=best?.[0];
    return {prefer:ref===pair.B?'B':'A',interpretation:values.some(([,text])=>text.includes('pre-revision'))
      ?'The pre-revision answer preserves the requirement.':null,reason:'The chosen answer best serves the goal.'};
  };
  const summary=await staged({dir,root:dir,scope:'prompt',name:'Scripted Lite',version:'test',caseName:'Known case',
    original:'original prompt',contract:{request:'known request',goal:'deliver the result',rules:['Law 1: preserve required details']},
    unseen:['unseen request'],
    execute:async(id,change,request)=>{calls.push('run:'+id);return {text:answer(id),tokens:10,seconds:1};},
    rewrite:async()=>{calls.push('rewrite');return '[0] role: helper\n[1] preserve: required details';},
    revise:async()=>{calls.push('revise');return '{"edits":[]}';},
    judge:async(id,prompt)=>{
      calls.push('judge:'+id);
      const [c]=JSON.parse(prompt.split('\n').at(-1));
      const unknown=Object.fromEntries(Object.keys(c.answers).filter(ref=>!c.established?.[ref]).map(ref=>[ref,{met:true,evidence:'The answer preserves the required details.'}]));
      const choices=c.pairs.map(pair=>pick(c,pair));
      const rows=c.rules.concat(['goal']).map(()=>({answers:unknown,
        pairs:c.pairs.map(pair=>({prefer:pick(c,pair).prefer,interpretation:'The selected answer preserves the requirement.'}))}));
      return JSON.stringify([{case:1,rows,choices,reasons:choices.map(()=> 'The pre-revision answer best serves the goal.'),lessons:choices.map(()=>[])}]);
    }});
  assert.equal(summary.split('\n')[0],'On the known case, pre-revision won and beat the bare request; 1 unseen case confirmed it. Kept pre-revision.');
  assert.deepEqual(calls,['run:bare','run:original','judge:diagnosis','rewrite','run:pre-revision','judge:quick-check','revise',
    'run:unseen-1-bare','run:unseen-1-original','run:unseen-1-pre-revision','judge:unseen-1-final']);
  assert.match(summary,/# Known case/);
  assert.match(summary,/# Unseen case 1/);
  assert.match(summary,/Characters/);
  assert.match(summary,/no prompt/);
});
test('untested veto gets no vote and an untested goal cannot declare BEST',()=>{
  const batch=prepare([pair],()=>0);
  const gap={A:null,B:null,winner:'untested',why:'No conflicting claim was present'};
  const win={A:true,B:false,winner:'A',why:'A retains uncertainty'};
  const score=rows=>decide(batch,[read(JSON.stringify([{case:1,rows:rows.map(row),reasons:['scope']}]),batch)]);
  assert.equal(score([win,gap]).cases[0].score.untested,1);
  assert.equal(score([gap,win]).best,'unresolved');
});
test('a shared answer is checked once, each pair keeps its own preference and evidence',()=>{
  const other={...pair,control:'maybe'};
  // Pair 1: A=might, B=will. Pair 2: A=maybe, B=might.
  let i=0; const batch=prepare([pair,other],()=>[0,.8][i++]);
  const text=message(batch.inputs), sent=JSON.parse(text.trim().split('\n').at(-1));
  assert.deepEqual(sent.map(c=>[c.answers,c.pairs]),[[{R1:'might',R2:'will',R3:'maybe'},[{A:'R1',B:'R2'},{A:'R3',B:'R1'}]]]);
  assert.doesNotMatch(text,/candidate|control/);
  const met=(R1,R2,R3)=>Object.fromEntries(Object.entries({R1,R2,R3}).map(([k,met])=>[k,{met,evidence:'"'+k+'"  quoted'}]));
  const reply=(...rows)=>JSON.stringify([{case:1,rows,reasons:['first','second']}]);
  const goal={answers:met(true,false,true),pairs:[{prefer:'A',interpretation:'A keeps the doubt.'},{prefer:'A',interpretation:null}]};
  const rule={answers:met(true,true,null),pairs:[{prefer:'B',interpretation:'B is shorter.'},null]};
  const [one,two]=read(reply(goal,rule),batch);
  assert.deepEqual([one,two].map(v=>[v.n,v.reason,v.rows.map(r=>r.winner)]),[[1,'first',['A','B']],[2,'second',['tie','untested']]]);
  assert.equal(one.rows[0].why,'A: "R1"  quoted B: "R2"  quoted A keeps the doubt.');
  assert.equal(two.rows[0].why,'A: "R3"  quoted B: "R1"  quoted No observable advantage.');
  assert.equal(two.rows[0].preference,'A');
  assert.match(decide(batch,[[one,two]]).cases[0].rows[0].why,/A keeps the doubt/);
  const bad=(change,at=0)=>{const r=structuredClone([goal,rule]);change(r[at]);assert.throws(()=>read(reply(...r),batch),/Invalid judgment/)};
  const mispicked=structuredClone(goal);mispicked.pairs[0]={prefer:'B',interpretation:null};
  assert.equal(read(reply(mispicked,rule),batch)[0].rows[0].winner,'A'); // fulfillment overrides the pick
  bad(r=>r.pairs[1].prefer='tie');           // preference is binary
  bad(r=>delete r.pairs[1].interpretation);
  bad(r=>delete r.answers.R3);
});
