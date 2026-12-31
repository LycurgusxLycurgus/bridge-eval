import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fast,measure,choose,tested} from './fast.mjs';

const contract={goal:'GOAL',parts:['PART ONE','PART TWO'],rules:[{kind:'law',text:'RULE',when:'always'}],defects:[]};
const agreedContract={...contract,goal:'AGREED GOAL',rules:[{kind:'law',text:'AGREED RULE',when:'always'}]};
const proposal={result:'RESULT',line:'NATURAL LINE',contract:agreedContract,kept:{parts:[1,2],rules:[1]},changes:[{source:'X',parts:[],rules:[],treatment:'remove',replacement:'',reason:'R',consequence:'C'}],questions:[]};
// marks: two parts and one rule, as in 'pfp'.
const marked=m=>{const mark=i=>m[i]==='p'?'pass':'fail',failed=m.includes('f');
  return JSON.stringify({parts:[1,2].map(part=>({part,mark:mark(part-1),evidence:'EVIDENCE'})),rules:[{rule:1,mark:mark(2),evidence:'EVIDENCE'}],
    lessons:failed?[{parts:[1,2].filter(n=>m[n-1]==='f'),rules:m[2]==='f'?[1]:[],behavior:'LESSON',impact:'I',protect:'P'}]:[]})};
// said maps the id of a judgment, without "judge-", to its marks. Everything else passes. extra replaces any other reply.
const world=(said={},extra={},sent=[])=>({sent,ids:()=>sent.map(s=>s.id),call:async(id,size,text)=>{
  sent.push({id,size,text});
  if(id in extra)return typeof extra[id]==='function'?extra[id](text):extra[id];
  const step=id.split('-')[0];
  if(step==='first')return 'FIRST REPLY';
  if(step==='class')return '[{"id":"1","label":"SPECIFIC"}]';
  if(step==='prepare')return JSON.stringify({input:'MADE INPUT',base:'second',limits:'LIMITS'});
  if(step==='contract')return JSON.stringify(contract);
  if(step==='design')return JSON.stringify(proposal);
  if(step==='judge')return marked(said[id.slice(6)]??'ppp');
  if(step==='diagnose')return JSON.stringify({route:'correct',finding:'F',evidence:[],consequence:'C',decisions:['DECIDE'],protect:['KEEP'],next:'NEXT',goal_question:null});
  if(step==='explore')return '{"language":[]}';
  if(step==='draft'||step==='final')return `[0] work:\n  - include: ${id} written at length`;
  if(step==='distill')return `[0] work: ${id}`;
  if(step==='preserve')return '{"differences":[]}';
  if(step==='look')return JSON.stringify({failures:JSON.parse(text.match(/Material:\n(.+)\n/)[1]).failures.map(f=>({id:f.id,choice:'X',in_a:true,a:'A',in_b:false,b:'B',reason:'R'}))});
  return 'ANSWER '+id;
}});
const plan={original:'THE ORIGINAL PROMPT, WHICH IS LONG ENOUGH TO BE SHORTENED',input:'PRIVATE INPUT',kind:'specific'};
const names=r=>r.versions.map(v=>v.name);

test('a perfect prompt goes straight to optimization, with a medium model only for the start',async()=>{
  const {sent,call,ids}=world(),r=await fast({original:plan.original,call});
  assert.deepEqual(ids(),['first-reply','class','contract','prepare','answer-original','judge-original','distill-full','preserve-full','answer-full','judge-full']);
  assert.deepEqual(sent.filter(s=>s.size==='medium').map(s=>s.id),['first-reply','class','prepare']);
  assert.equal(sent[0].text,plan.original);
  assert.deepEqual([r.winner.name,r.winner.prompt,r.case.input,r.case.limits],['full','work: distill-full','MADE INPUT','LIMITS']);
  assert.ok(sent.every(s=>!s.text.includes('{{')));
});

test('a correction that works is optimized, and no writer sees the input or the evidence',async()=>{
  const {sent,call}=world({original:'pfp',correct:'ppf'}),r=await fast({...plan,call});
  assert.deepEqual(names(r),['original','correct','correct-final','full']);
  assert.equal(r.winner.name,'full');
  const writers=sent.filter(s=>/^(explore|draft|final|distill|preserve)-/.test(s.id));
  assert.ok(writers.length>5);
  for(const {id,text} of writers)assert.ok(!/PRIVATE INPUT|EVIDENCE/.test(text),id);
  assert.match(sent.find(s=>s.id==='draft-correct').text,/DECIDE[\s\S]*LESSON[\s\S]*KEEP/);
});

test('two rounds of correction that miss the goal lead to a redesign, judged by the agreed result',async()=>{
  const {sent,call}=world({original:'pfp',correct:'pfp','correct-final':'pfp'}),r=await fast({...plan,original:'---\nname: x\n---\nOLD',call});
  assert.deepEqual(names(r),['original','correct','correct-final','redesign','full']);
  assert.deepEqual(r.steps,['diagnosis: correct','correction missed the goal: redesign','redesign','optimization']);
  assert.match(sent.find(s=>s.id==='design').text,/"still_missing":\[\{.*LESSON/);
  for(const id of ['judge-redesign','judge-full'])assert.ok(sent.find(s=>s.id===id).text.includes('AGREED RULE'),id);
  assert.ok(r.winner.prompt.startsWith('---\nname: x\n---\nwork'));
  assert.deepEqual(r.proof.proofs.map(p=>p.version),['redesign','full']);
});

test('a redesign stops for the person when it asks, or when it leaves a rule out',async()=>{
  const redesign={diagnose:'{"route":"redesign","finding":"F","decisions":["DECIDE"],"protect":[]}'};
  const asked=await fast({...plan,call:world({original:'pfp'},{diagnose:redesign.diagnose.replace('}',',"goal_question":"WHICH"}')}).call});
  assert.equal(asked.proposal,true);
  for(const change of [{questions:[{question:'Q',example:'E',recommendation:'R'}]},{kept:{parts:[1,2],rules:[]}}]){
    const {sent,call,ids}=world({original:'pfp'},{...redesign,design:JSON.stringify({...proposal,...change})}),r=await fast({...plan,call});
    assert.deepEqual([r.proposal,r.winner,ids().at(-1)],[true,null,'design']);
    sent.length=0;
    // Agreed, it goes on from the design alone, with the case and the diagnosis it came from.
    const next=await fast({original:plan.original,mode:'redesign',design:r.design,call});
    assert.deepEqual(ids().slice(0,3),['explore-redesign','draft-redesign','answer-redesign']);
    assert.ok(sent[1].text.includes('DECIDE')&&sent[2].text.includes('PRIVATE INPUT'));
    assert.equal(next.winner.name,'full');
    assert.deepEqual([next.before.goal,next.design.unaccounted],['GOAL',r.design.unaccounted]);
    sent.length=0;
    await fast({original:plan.original,mode:'redesign',decisions:'MORE',previous:r.design,call});
    const revised=sent.find(s=>s.id==='design-2').text;
    assert.ok(revised.includes('MORE')&&!revised.includes('PRIVATE INPUT'));
  }
});

test('an idea is created from the agreed result, and a hold repairs the case first',async()=>{
  const {sent,call,ids}=world({create:'pff','create-final':'ppf'}),r=await fast({mode:'create',idea:'IDEA',call});
  assert.deepEqual(ids().slice(0,3),['design','first-reply','class']);
  assert.equal(sent[1].text,'NATURAL LINE');
  assert.deepEqual([names(r),r.before],[['create','create-final','full'],null]);
  const held=await fast({...plan,call:world({original:'pfp'},{diagnose:'{"route":"hold","finding":"F","next":"NEXT"}'}).call});
  assert.deepEqual([held.winner,held.why],[null,'Repair this first. NEXT']);
});

test('a prompt that never meets the goal is returned as it is',async()=>{
  const {call,ids}=world({redesign:'pfp','redesign-final':'pff'}),r=await fast({...plan,mode:'redesign',call});
  assert.deepEqual([r.winner.name,r.winner.goal],['redesign',false]);
  assert.ok(!ids().some(id=>id.startsWith('distill')));
});

test('an amplifier does not pay for what the prompt it improves already fails alone',async()=>{
  const amplifier={...plan,kind:'amplifying',base:'BASE'};
  const good=world({alone:'fpp','alone-base':'pfp','original-base':'pfp','full-base':'pfp'}),r=await fast({...amplifier,call:good.call});
  assert.deepEqual([r.diagnosis.route,r.winner.name,r.winner.goal,r.gain],['optimize','full',true,true]);
  assert.deepEqual(r.winner.failed.map(f=>f.id),['base part 2']);
  assert.ok(good.sent.find(s=>s.id==='answer-original').text.endsWith(plan.original));
  // The same failure counts when the prompt passed it alone.
  const harmful=world({alone:'fpp','original-base':'pfp'}),worse=await fast({...amplifier,call:harmful.call});
  assert.equal(worse.diagnosis.route,'correct');
  // Its writer never sees the prompt it is tested with.
  for(const s of harmful.sent.filter(s=>/^(explore|draft|final)-/.test(s.id)))assert.ok(!s.text.includes('BASE'),s.id);
  assert.match((await fast({...amplifier,call:world().call})).why,/Choose another case/);
});

test('an amplifier alone improves a tested prompt, whose contract is not written again',async()=>{
  const prompts=['first','second'].map(id=>({id,use:id+' use',contract,prompt:'TEXT OF '+id})), {sent,call,ids}=world({alone:'fpp'});
  const r=await fast({original:plan.original,kind:'amplifying',prompts,call});
  assert.deepEqual([r.case.base,r.case.chosen],['TEXT OF second','second']);
  assert.ok(!ids().includes('contract-base')&&!sent.find(s=>s.id==='prepare').text.includes('TEXT OF'));
  assert.match((await fast({original:plan.original,kind:'amplifying',prompts:prompts.slice(0,1),call})).why,/None of the tested ones fits/);
  assert.equal((await fast({...plan,kind:'amplifying',base:'second',prompts,call})).case.chosen,'second');
});

test('meaning lost on paper is never run, and one partial rewrite restores it',async()=>{
  const lost='{"differences":[{"source":"S","proposal":"","consequence":"LOST"}]}', {sent,call,ids}=world({},{'preserve-full':lost}),r=await fast({...plan,call});
  assert.ok(!ids().includes('answer-full')&&sent.find(s=>s.id==='distill-partial').text.includes('LOST'));
  assert.deepEqual([names(r),r.winner.name],[['original','full','partial'],'partial']);
  assert.equal((await fast({...plan,call:world({},{'preserve-full':lost,'preserve-partial':lost}).call})).winner.name,'original');
});

test('a second look separates what the rewrite lost from what both answers share',async()=>{
  const look=(in_a,in_b)=>JSON.stringify({failures:[{id:'own rule 1',choice:'X',in_a,a:'A',in_b,b:'B',reason:'R'}]});
  const run=reply=>{const w=world({full:'ppf'},{'look-full':reply});return fast({...plan,call:w.call}).then(r=>({r,ids:w.ids()}))};
  const real=await run(look(true,false));
  assert.deepEqual([real.r.winner.name,real.ids.includes('distill-partial')],['partial',true]);
  const shared=await run(look(true,true));
  assert.deepEqual([shared.r.winner.name,shared.ids.includes('distill-partial')],['full',false]);
  assert.ok(shared.r.versions.every(v=>v.failed.some(f=>f.id==='own rule 1')));
  // A shared failure of the goal is said, even when the first reading missed it.
  const part=world({full:'fpp'},{'look-full':JSON.stringify({failures:[{id:'own part 1',choice:'X',in_a:true,a:'A',in_b:true,b:'B',reason:'R'}]})}),both=await fast({...plan,call:part.call});
  assert.deepEqual([both.winner.goal,/misses the goal too/.test(both.why)],[false,true]);
  const mistaken=await run(look(false,false));
  assert.deepEqual([mistaken.r.winner.name,mistaken.r.winner.failed],['full',[]]);
  // The proof says what the second look decided.
  const proofs=x=>x.r.proof.proofs.map(p=>p.rules[0].mark);
  assert.deepEqual([proofs(shared),proofs(mistaken)],[['fail','fail'],['pass','pass']]);
  await assert.rejects(run('{"failures":[]}'),/Unreadable second look/);
});

test('one line can end the work, replace the prompt or start the draft',async()=>{
  const shortcut=async({id})=>'line: '+id, run=async(said,extra={},more={})=>{const w=world(said,extra);return {...w,r:await fast({...plan,shortcut,call:w.call,...more})}};
  const perfect=await run({});
  assert.deepEqual([perfect.r.winner.prompt,perfect.ids().includes('answer-original'),perfect.ids().at(-1)],['line: line',false,'preserve-line']);
  // As good as the prompt, failure included.
  const equal=await run({line:'ppf',original:'ppf'},{diagnose:'{"route":"optimize","finding":"F"}'});
  assert.deepEqual([equal.r.why,equal.r.winner.name],['One line does as well as the prompt.','line']);
  const behind=await run({line:'ppf'});
  assert.equal(behind.r.winner.name,'full');
  // A line longer than the prompt saves nothing.
  assert.notEqual((await run({},{},{original:'SHORT'})).r.winner.name,'line');
  const corrected=await run({line:'ppf',original:'pfp',correct:'ppf','correct-final':'ppf'});
  assert.deepEqual([corrected.r.winner.name,corrected.ids().includes('distill-full'),corrected.ids().at(-1)],['line',false,'preserve-line']);
  // A promise in question is settled before a line may win.
  const disputed=await run({original:'pfp'},{contract:JSON.stringify({...contract,defects:['D']}),diagnose:'{"route":"redesign","finding":"F","decisions":[],"protect":[]}'});
  assert.deepEqual([disputed.r.winner.name,disputed.ids().includes('draft-redesign'),disputed.ids().at(-1)],['line-agreed',false,'preserve-line-agreed']);
  const most=await run({'line-agreed':'ppf'},{},{mode:'create',idea:'IDEA'});
  assert.match(most.sent.find(s=>s.id==='draft-create').text,/build the rest of the prompt from it:\nline: line-agreed[\s\S]*still_missing/);
  const little=await run({'line-agreed':'fpf'},{},{mode:'create',idea:'IDEA'});
  assert.ok(!little.sent.find(s=>s.id==='draft-create').text.includes('line: line-agreed'));
  // A line that wins without reaching the goal says what it leaves out too.
  const short=await run({'line-agreed':'pfp',create:'pff','create-final':'fpf'},{},{mode:'create',idea:'IDEA'});
  assert.deepEqual([short.r.winner.name,short.r.winner.shown,short.ids().at(-1)],['line-agreed',true,'preserve-line-agreed']);
  // More than one line is not the shortcut.
  assert.ok(!(await run({},{},{shortcut:async()=>'a: b\nc: d'})).ids().includes('answer-line'));
});

test('the goal decides, then what passed, then length, and a change of meaning never wins',()=>{
  const v=(name,length,marks,differences=[])=>({...measure({name,length,own:JSON.parse(marked(marks)),base:null},null),differences});
  assert.equal(choose('design',[v('a',1,'pfp'),v('b',9,'ppf')]).name,'b');
  assert.equal(choose('design',[v('a',5,'ppp'),v('b',5,'ppp')]).name,'a');
  // In optimization only what the source passed counts.
  assert.equal(choose('optimization',[v('a',9,'ppf'),v('b',5,'ppf'),v('c',7,'ppp'),v('d',1,'ppp',['LOST'])]).name,'b');
});

test('empty material and unreadable judgments are refused',async()=>{
  await assert.rejects(fast({...plan,input:' ',call:world().call}),/empty/);
  await assert.rejects(fast({...plan,call:world({},{'judge-original':'{"parts":[],"rules":[]}'}).call}),/Unreadable judgment/);
});

test('the tested prompts on offer are good, specific and complete',()=>{
  const all=tested();
  assert.ok(all.length>1);
  for(const p of all)assert.ok(p.prompt.trim()&&p.use&&p.contract.parts.length&&p.contract.rules.every(r=>r.text&&r.when),p.id);
});
