import {test} from 'node:test';
import assert from 'node:assert/strict';
import {max,replaces} from './max.mjs';

const contract={goal:'GOAL',parts:['PART ONE','PART TWO'],rules:[{kind:'law',text:'RULE',when:'always'},{kind:'law',text:'RULE B',when:'always'}],defects:[]};
const proposal={result:'RESULT',line:'NATURAL LINE',contract:{...contract,goal:'AGREED GOAL'},kept:{parts:[1,2],rules:[1,2]},changes:[],questions:[]};
// Two parts, then two rules, as in 'pfpp'.
const marked=m=>{const row=(k,n,i)=>({[k]:n,mark:m[i]==='p'?'pass':'fail',evidence:'EVIDENCE'}),bad=a=>a.filter(x=>x.mark==='fail');
  const parts=[row('part',1,0),row('part',2,1)],rules=[row('rule',1,2),row('rule',2,3)];
  return JSON.stringify({parts,rules,lessons:m.includes('f')?[{parts:bad(parts).map(x=>x.part),rules:bad(rules).map(x=>x.rule),behavior:'LESSON',impact:'I',protect:'P'}]:[]})};
const route=(route,next_repair,more)=>JSON.stringify({route,finding:'F',evidence:['EVIDENCE'],consequence:'C',decisions:['DECIDE'],protect:['KEEP'],failed_repair:'',next_repair,next:'NEXT',goal_question:null,...more});
// said: the marks of "version-case". Everything else passes. extra replaces any other reply.
const world=(said={},extra={},sent=[])=>({sent,ids:()=>sent.map(s=>s.id),call:async(id,size,text)=>{
  sent.push({id,size,text});
  if(id in extra)return extra[id];
  const step=id.split('-')[0], material=()=>JSON.parse(text.match(/Material:\n(.+)\n/)[1]);
  if(step==='first')return 'FIRST REPLY';
  if(step==='class')return '[{"id":"1","label":"SPECIFIC"}]';
  if(step==='prepare')return JSON.stringify({decision:'D',contrast:'X',cases:[0,1].map(i=>({input:'PRIVATE MADE '+id+i,base:'tested',exposes:'E',limits:'L'}))});
  if(step==='contract')return JSON.stringify(contract);
  if(step==='design')return JSON.stringify(proposal);
  if(step==='judge')return marked(said[id.slice(6)]??'pppp');
  if(step==='diagnose')return route('correct','REPAIR '+id);
  if(step==='explore')return '{"language":[]}';
  if(step==='draft'||step==='final')return `[0] work:\n  - include: ${id} written at length`;
  if(step==='distill')return `[0] work: ${id}`;
  if(step==='preserve')return '{"differences":[]}';
  if(step==='look')return JSON.stringify({failures:material().failures.map(f=>({id:f.id,choice:'X',in_a:true,a:'A',in_b:false,b:'B',reason:'R'}))});
  return 'PRIVATE ANSWER '+id;
}});
const plan={original:'THE ORIGINAL PROMPT, WHICH IS LONG ENOUGH TO BE SHORTENED SEVERAL TIMES',inputs:['PRIVATE ONE','PRIVATE TWO'],kind:'specific'};
const run=(said,extra,more)=>{const w=world(said,extra);return max({...plan,call:w.call,...more}).then(r=>({r,...w}))};
const names=r=>r.versions.map(v=>v.name);
const looks=ids=>ids.filter(id=>id.startsWith('look-'));

test('an edit is kept or refused case by case, and a goal part is never traded',()=>{
  const ids=['own part 1','own part 2','own rule 1','own rule 2'], v=(...cases)=>({cases:cases.map(m=>({passed:ids.filter((_,i)=>m[i]==='p')}))});
  for(const [best,next,kept] of [
    [['pfpp','pppp'],['pppp','pppp'],true],[['ppfp','pppp'],['pppp','pppp'],true],[['pppp','pppp'],['pppp','pppp'],false],
    [['pfpp','pppp'],['pppf','pppp'],true],[['pfpp','pppp'],['pppp','ppfp'],true],[['ppfp','pppp'],['pppf','pppp'],false],[['ppfp','ppfp'],['pppp','ppff'],false],
    [['pfpp','pppp'],['pppp','fppp'],false],[['fppp','pfpp'],['pfpp','fppp'],false]])assert.equal(replaces(v(...best),v(...next)),kept,best+' '+next);
});

test('it prepares both cases once, repairs from the best version and tells writers nothing about the cases',async()=>{
  const {r,sent,ids}=await run({'original-1':'pfpp','correct-1-1':'fppp','correct-2-1':'pppf'},{},{inputs:undefined,input:'PRIVATE ONE'});
  assert.deepEqual([r.cases[0].input,r.cases[1].input],['PRIVATE ONE','PRIVATE MADE prepare1']);
  assert.deepEqual(names(r),['original','correct-1','correct-2','correct-3','full']);
  assert.deepEqual(r.rounds.map(x=>x.kept),[false,true,true]);
  assert.deepEqual([r.winner.name,r.winner.goal],['full',true]);
  // The second attempt starts from the original again, and knows what the first one tried.
  const second=sent.find(s=>/^(draft|final)-correct-2$/.test(s.id)).text;
  assert.ok(second.includes(plan.original)&&second.includes('REPAIR diagnose-1')&&!second.includes('draft-correct-1 written'));
  assert.ok(sent.find(s=>s.id==='final-correct-3').text.includes('correct-2 written'));
  const writers=sent.filter(s=>/^(explore|draft|final|distill|preserve|design)-?/.test(s.id));
  assert.ok(writers.length>7);
  for(const {id,text} of writers)assert.ok(!/PRIVATE|EVIDENCE/.test(text),id);
  assert.equal(new Set(ids()).size,ids().length);
});

test('repairs that run out lead to a redesign, and then to an honest stop',async()=>{
  const said=Object.fromEntries(['original','correct-1','redesign','repair-agreed-3'].map(n=>[n+'-2','pfpp']));
  const {r}=await run(said,{'diagnose-2':route('correct','repair DIAGNOSE-1 '),'diagnose-agreed-4':route('hold','')});
  assert.deepEqual(names(r),['original','correct-1','redesign','repair-agreed-3']);
  assert.match(r.why,/No distinct repair is left.*misses the goal/);
  assert.deepEqual([r.proposal,r.winner.name],[false,'redesign']);
});

test('only a choice about the goal goes back to the person, and the agreed design goes on with the same cases',async()=>{
  const {r,ids}=await run({'original-1':'pfpp'},{'diagnose-1':route('redesign','',{goal_question:'WHICH'})}), first=ids();
  assert.deepEqual([r.proposal,r.winner],[true,null]);
  const {r:next,sent}=await run({},{},{mode:'redesign',inputs:undefined,design:r.design});
  assert.ok(sent.find(s=>s.id==='answer-redesign-2').text.includes('PRIVATE TWO'));
  assert.ok(!sent.some(s=>s.id.startsWith('prepare')||s.id==='class'));
  assert.equal(next.winner.name,'full-agreed');
  // The agreed run repeats no call name of the run that proposed it, even when its first draft needs repair.
  const again=await run({'redesign-1':'pfpp','original-1':'pfpp'},{},{mode:'redesign',inputs:undefined,design:r.design});
  assert.ok(again.ids().includes('answer-repair-agreed-1-1')&&again.ids().includes('diagnose-agreed-1'));
  assert.ok(!again.ids().some(id=>first.includes(id)));
});

test('a proposal that forgets a part completes itself first, and never reads the cases',async()=>{
  const forgot=JSON.stringify({...proposal,kept:{parts:[1],rules:[1,2]}}), redesign=route('redesign','',{finding:'PRIVATE WORDS',consequence:'PRIVATE EFFECT'});
  const {r,sent}=await run({'original-1':'pfpp'},{design:forgot,'diagnose-1':redesign});
  assert.deepEqual([r.proposal,r.winner.name,names(r)],[false,'full-agreed-2',['original','redesign-2','full-agreed-2']]);
  assert.ok(sent.filter(s=>s.id.startsWith('design')).every(s=>!s.text.includes('PRIVATE')));
  const still=await run({'original-1':'pfpp'},{design:forgot,'design-2':forgot,'diagnose-1':redesign});
  assert.deepEqual([still.r.proposal,still.r.design.unaccounted.parts],[true,[2]]);
});

test('a new repair is tried even after two that failed in the same place, and a hold returns the best version',async()=>{
  const {r}=await run({'original-1':'pfpp','correct-1-1':'pfpp','correct-2-1':'pfpp'});
  assert.deepEqual([names(r),r.winner.name],[['original','correct-1','correct-2','correct-3','full'],'full']);
  const held=await run({'original-1':'pfpp'},{'diagnose-1':route('hold','')});
  assert.deepEqual([held.r.winner.name,held.r.proposal],['original',false]);
});

test('a rewrite that loses meaning or a result is repaired against the whole source, and stops when nothing is recovered',async()=>{
  const lost=n=>JSON.stringify({differences:Array(n).fill({source:'OLD',proposal:'',consequence:'LOSS'})});
  const {r,sent}=await run({'partial-2':'ppfp'},{'preserve-full':lost(2)});
  assert.deepEqual(names(r),['original','full','partial','partial-2']);
  assert.ok(!sent.some(s=>s.id==='answer-full-1'));
  assert.deepEqual(looks(sent.map(s=>s.id)),['look-partial-2']);
  assert.ok(sent.filter(s=>s.id.startsWith('distill-')).every(s=>s.text.includes(plan.original)));
  assert.equal(r.winner.name,'partial-2');
  const same=await run({},{'preserve-full':lost(1),'preserve-partial':lost(1)});
  assert.deepEqual([names(same.r),same.r.winner.name],[['original','full','partial'],'original']);
});

test('a second look that shows the goal missed leaves optimization and repairs again',async()=>{
  const shared=JSON.stringify({failures:[{id:'own part 2',choice:'X',in_a:true,a:'A',in_b:true,b:'B',reason:'R'}]});
  const {r}=await run({'full-1':'pfpp'},{'look-full-1':shared});
  assert.deepEqual(names(r),['original','full','correct-1','full-again']);
  assert.equal(r.versions[0].goal,false);
  assert.equal(r.winner.name,'full-again');
});

test('a shorter line with the same results wins and shows what it does not say',async()=>{
  const {r}=await run({'original-1':'ppfp','line-1':'ppfp'},{'preserve-line':'{"differences":[{"source":"OLD","proposal":"","consequence":"LOSS"}]}','diagnose-1':route('optimize','')},{shortcut:async()=>'work: SHORT LINE'});
  assert.deepEqual([r.winner.name,r.winner.shown,r.winner.differences.length],['line',true,1]);
  const worse=await run({'line-2':'fppp'},{},{shortcut:async()=>'work: SHORT LINE'});
  assert.equal(worse.r.winner.name,'full');
});

test('an amplifier is compared with each prompt alone, and a prepared case that needs no help is replaced',async()=>{
  const prompts=[{id:'tested',use:'U',contract:{...contract,goal:'BASE GOAL'},prompt:'BASE PROMPT'}], amp={kind:'amplifying',inputs:undefined,prompts};
  const {r,sent}=await run({'alone-1':'pfpp','alone-2-again':'pfpp','alone-1-base':'fppp','original-1-base':'fppp'},{},amp);
  assert.deepEqual(sent.filter(s=>s.id.startsWith('prepare')).map(s=>s.id),['prepare','prepare-2']);
  assert.equal(r.cases[1].input,'PRIVATE MADE prepare-21');
  // A part the prompt already misses alone is not the amplifier's fault.
  assert.deepEqual([r.versions[0].goal,r.versions[0].perfect,r.gain],[true,true,[true,true]]);
  for(const {id,text} of sent.filter(s=>/^(explore|draft|final|distill)-/.test(s.id)))assert.ok(!/BASE PROMPT|BASE GOAL/.test(text),id);
  const none=await run({},{},{...amp,inputs:['PRIVATE ONE','PRIVATE TWO'],base:'tested'});
  assert.match(none.r.why,/Choose other cases/);
});

test('creation starts from an agreed idea and a line that gets most of it',async()=>{
  const {r,sent}=await run({'line-agreed-1':'pfpp'},{},{mode:'create',original:undefined,idea:'IDEA',inputs:undefined,shortcut:async()=>'work: SHORT LINE'});
  assert.deepEqual(names(r),['line-agreed','create','full-agreed']);
  assert.ok(sent.find(s=>s.id==='draft-create').text.includes('work: SHORT LINE'));
  assert.equal(r.winner.name,'full-agreed');
});
