import {test} from 'node:test';
import assert from 'node:assert/strict';
import {optimizeLite,promptOperations,applyEdits,treatments,rewriteRequest,revisionRequest} from './optimize.mjs';
import {message} from './council.mjs';
import {litePlan} from './lite.mjs';
import {untag,restoreFront} from './ownership.mjs';

const contract={goal:'rank',rules:['Law 1: rank','Law 2: cite'],request:'Plan the 9:40 Vesta launch'};
const met={met:true,evidence:'seen in Vesta'};
const miss=(blocking,cause='prompt')=>({met:false,evidence:'absent',impact:'costs a decision',blocking,why:'because',cause});
const good=[met,met,met];
const DRAFT='role: ranker\nrank: by size of the thing\nkeep: names';
const EDIT='{"edits":[{"lines":[2],"rows":[1],"source":[1],"kind":"cant","text":"rank:\\n  - order_by: consequence"}]}';
// marks scores an answer per row. better(x,y,row) says whether x shows an advantage over y.
async function trial({marks=()=>good,better=()=>false,choose=()=>({prefer:'A',interpretation:'The first answer serves the goal.',reason:'whole result'}),tokens={},reply='{"edits":[]}',unseen,lessons=[],extra,random=()=>0,two=false,tag=false,draft=DRAFT,original='original prompt'}={}){
  const ids=[],sent=[],writers={},executions=[];
  const result=await optimizeLite({original,contract,unseen,two,random,
    execute:async(id,change,other)=>{ids.push(id);executions.push({id,change,request:other??contract.request});return {text:(tag?(id.startsWith('large-')?'L:':'T:'):'')+(other?'new ':'')+(change??id),tokens:tokens[id]??10}},
    rewrite:async(rows,l)=>{ids.push('rewrite');writers.rewrite={rows,l};return draft},
    revise:async(draft,rows,l,u,critical)=>{const id=critical?'repair-details':'details';ids.push(id);writers[id]={draft,rows,l};return typeof reply==='string'?reply:reply[id]},
    judge:async(id,msg)=>{
      ids.push(id);
      const [c]=JSON.parse(msg.split('\n').at(-1)); sent.push(c);
      const all=Object.fromEntries(Object.entries(c.answers).map(([R,t])=>[R,c.established[R]??marks(t,id,c.request)]));
      const rows=[0,1,2].map(j=>({
        answers:{...Object.fromEntries(Object.keys(all).filter(R=>!c.established[R]).map(R=>[R,all[R][j]])),...extra?.(id,j,c)},
        pairs:c.pairs.map(({A,B})=>{
          const [x,y]=[c.answers[A],c.answers[B]],a=all[A][j].met,b=all[B][j].met;
          const winner=a!==b?(a?'A':'B'):better(x,y,j)?'A':better(y,x,j)?'B':null;
          return {prefer:winner??'A',interpretation:winner&&'differs'};
        })}));
      const choices=c.pairs.map(p=>{
        const value=choose(c.answers[p.A],c.answers[p.B],c.request);
        return typeof value==='object'?value:{prefer:value,interpretation:null,reason:'whole result'};
      });
      return JSON.stringify([{case:1,rows,reasons:c.pairs.map(()=>'whole result'),choices,lessons:c.pairs.map(()=>lessons)}]);
    }});
  return {result,ids,sent,writers,executions};
}

test('big picture, quick check against bare, details, then both controls and an unseen case',async()=>{
  const {result,ids,sent}=await trial({reply:EDIT,unseen:['Another request'],better:(x,y,j)=>j===1&&y.includes(DRAFT)&&x!==y});
  assert.deepEqual(ids,['bare','original','diagnosis','rewrite','pre-revision','quick-check','details','revision','final',
    'unseen-1-bare','unseen-1-original','unseen-1-pre-revision','unseen-1-revision','unseen-1-final']);
  assert.deepEqual(sent.map(c=>[c.request,c.pairs.length,Object.keys(c.established).length]),
    [[contract.request,1,0],[contract.request,2,2],[contract.request,3,3],['Another request',6,0]]);
  assert.equal(result.texts.revision,'role: ranker\nrank:\n  - order_by: consequence\nkeep: names');
  assert.deepEqual([result.decision.action,result.best],['replace','revision']);
});

test('each row gets the treatment its result against bare asks for',async()=>{
  // Row 1 lost on evidence. Rows 0 and 2 are even, so cost settles them.
  const better=(x,y,j)=>j===1&&x==='bare'&&y===DRAFT;
  const plan=async o=>(await trial(o)).writers.details.rows.map(r=>r.treatment);
  assert.deepEqual(await plan({better}),['distill','correct','distill']);
  assert.deepEqual(await plan({better,original:'original '.repeat(30)}),['distill','correct','distill']);
  // A miss both answers share is still corrected, and an ambiguous proof is not the prompt's fault.
  const shared=await trial({marks:()=>[met,miss(true),met]});
  const sharedRow=shared.writers.details.rows[1];
  assert.deepEqual([sharedRow.row,sharedRow.treatment,sharedRow.blocking],[1,'correct',true]);
  assert.deepEqual(await plan({marks:()=>[met,miss(true,'proof'),met]}),['distill','preserve','distill']);
});

test('writers never receive the requests, the answers or the evidence',async()=>{
  const lesson=(side,behavior)=>({side,rows:[1],behavior,impact:'late work',protect:'order'});
  const {writers}=await trial({lessons:[lesson('A','order by consequence'),lesson('B','for the other side')],unseen:['Secret Orion']});
  assert.ok(writers.details.l.length);
  assert.ok(writers.details.l.every(l=>l.behavior==='order by consequence'));
  const text=rewriteRequest('source',writers.rewrite.rows,writers.rewrite.l)+revisionRequest('source',writers.details.draft,writers.details.rows,writers.details.l);
  assert.doesNotMatch(text,/Vesta|9:40|Orion|whole result|seen in/);
  assert.match(text,/order by consequence/);
});

test('the request is unchanged, bare gets it alone, and tags are stripped before execution',async()=>{
  const sent=[];
  const plan=litePlan({original:'source prompt',request:'  Keep this request byte for byte.  ',goal:'goal',rules:['rule'],writerHost:{},target:{},judge:{},
    call:async(id,host,prompt)=>{sent.push({id,prompt});return {text:'ok'}}});
  await plan.execute('bare');
  await plan.execute('original','source prompt');
  assert.deepEqual(sent,[
    {id:'bare',prompt:'  Keep this request byte for byte.  '},
    {id:'original',prompt:'  Keep this request byte for byte.  \n\nUse the prompt below to answer:\n\nsource prompt'}
  ]);
  const tagged='[0] role: ranker\n[1] rank: by size\n  - keep the name';
  const {executions,result}=await trial({draft:tagged,reply:'{"edits":[]}' });
  const prompt=executions.find(x=>x.id==='pre-revision').change;
  assert.equal(prompt,'role: ranker\nrank: by size\n  - keep the name');
  assert.equal(result.owners['pre-revision'].owners.find(x=>x.line===3).rows[0],1);
  assert.doesNotMatch(prompt,/\[\d/);
});

test('rewriting cannot replace front matter and nested lines inherit their tagged rows',()=>{
  const source='---\nname: source\n---\nbody: source';
  const rewritten='---\nname: changed\n---\n[1, 2] body: changed';
  assert.equal(restoreFront(source,rewritten),'---\nname: source\n---\n[1, 2] body: changed');
  const owned=untag('[0] goal:\n  - nested\n[1, 2] rules:\n  - item',2);
  assert.equal(owned.text,'goal:\n  - nested\nrules:\n  - item');
  assert.deepEqual(owned.owners.find(x=>x.line===4).rows,[1,2]);
  const nested=untag('minutes:\n  [0] goal: rank\n    - item\n  [2, 1] rules: cite',2);
  assert.equal(nested.text,'minutes:\n  goal: rank\n    - item\n  rules: cite');
  assert.deepEqual(nested.owners.map(o=>o.rows),[[0],[0],[2,1]]);
});

test('valid edits apply, everything else keeps its bytes and is reported',()=>{
  const draft='---\nname: x\n---\na: one two three\r\nb: two words here\nc: keep\nd: more words here',rows=[{row:0,treatment:'cant'},{row:1,treatment:'distill'},{row:2,treatment:'preserve'},{row:3,treatment:'distill'}];
  const apply=(...edits)=>applyEdits(draft,JSON.stringify({edits:edits.map(edit=>({source:[1],...edit})),unchanged:[{rows:[3],reason:'a safeguard'}]}),rows);
  const ok=apply({lines:[4],rows:[0],kind:'cant',text:'a:\n  - uno'},{lines:[7,5],rows:[1],kind:'distill',text:'b: two'});
  assert.equal(ok.text,'---\nname: x\n---\n[0] a:\r\n  - uno\r\n[1] b: two\nc: keep');
  assert.deepEqual([ok.skipped,ok.uncovered],[[],[]]);
  const mixed=apply({lines:[2],rows:[1],kind:'distill',text:'bad: edit'},{lines:[5],rows:[1],kind:'distill',text:'b: two'});
  assert.equal(mixed.skipped.length,1);
  assert.equal(mixed.applied.length,1);
  assert.match(mixed.text,/\[1\] b: two/);
  for(const [edit,reason] of [
    [{lines:[2],rows:[0],kind:'distill',text:'n: x'},/lines/],[{lines:[99],rows:[0],kind:'distill',text:'n: x'},/lines/],
    [{lines:[4],rows:[2],kind:'distill',text:'a: 1'},/No behavior/],[{lines:[4],rows:[0],kind:'cant',text:'a: one'},/Not Cant/],
    [{lines:[4],rows:[1],kind:'distill',text:'a: one two three four'},/shorter/],[{lines:[4],rows:[1],kind:'drop',text:'a: 1'},/kind/]]){
    const r=apply(edit);
    assert.equal(r.text,draft); assert.match(r.skipped[0].reason,reason); assert.ok(r.uncovered.includes(0));
  }
  assert.equal(apply({lines:[4],rows:[0],kind:'cant',text:'a:\n  - uno'},{lines:[4],rows:[1],kind:'distill',text:'a: 1'}).skipped.length,1);
  const inherited=applyEdits('alpha: one two three',JSON.stringify({edits:[{lines:[1],rows:[0],source:[1],kind:'distill',text:'beta: two'}]}),[{row:0,treatment:'distill'}]);
  assert.equal(inherited.text,'[0] beta: two');
  const wrapped=applyEdits(draft,'Sure:\n```json\n{"edits":[{"lines":[4],"rows":[1],"source":[1],"kind":"distill","text":"a: 1"}],"unchanged":[null]}\n```\nDone.',rows);
  assert.deepEqual([wrapped.applied.length,wrapped.unchanged],[1,[]]);
  for(const reply of ['prose','[]','null'])assert.equal(applyEdits(draft,reply,rows).text,draft);
});

test('without a usable edit the pre-revision stands and is not run again',async()=>{
  const {result,ids}=await trial({reply:'prose'});
  assert.ok(!ids.includes('revision'));
  assert.equal(result.texts.revision,undefined);
  assert.equal(result.owners['pre-revision'].text,DRAFT);
  assert.equal(result.edits.skipped[0].reason,'Not JSON');
});

test('an introduced blocking miss prevents replacement, and an original winner skips unseen cases',async()=>{
  const bad=t=>t.includes('ranker')?[met,miss(true),met]:good;
  const blocked=await trial({marks:bad,reply:EDIT,unseen:['Other']});
  assert.deepEqual([blocked.result.decision.action,blocked.result.best],['retain','original']);
  assert.ok(blocked.result.comparisons['revision-original']?.verdict.blocked.length,
    JSON.stringify({comparisons:Object.keys(blocked.result.comparisons),edits:blocked.result.edits,texts:Object.keys(blocked.result.texts),decision:blocked.result.decision},null,2));
  const original=await trial({unseen:['Other','Second'],choose:()=>'B'});
  assert.equal(original.result.decision.known,'original');
  assert.deepEqual(original.result.unseen,[]);
  assert.doesNotMatch(original.ids.join(' '),/unseen/);
  const shared=await trial({marks:t=>t.endsWith('bare')?good:[met,met,miss(false)],reply:EDIT});
  assert.equal(shared.result.comparisons['revision-original'].verdict.blocked.length,0);
});

test('pre-revision can win when the granular revision is worse',async()=>{
  const revised='role: ranker\nrank:\n  - order_by: consequence\nkeep: names',pre=DRAFT,revision=revised;
  const choose=(x,y)=>x===pre?{prefer:'A',interpretation:'Pre-revision serves the goal.',reason:'The pre-revision keeps the goal.'}:
    x===revision&&y==='original'?{prefer:'B',interpretation:'Original serves the goal.',reason:'The revision loses a required behavior.'}:
    x===revision&&y===pre?{prefer:'B',interpretation:'Pre-revision serves the goal.',reason:'The revision loses a required behavior.'}:'A';
  const {result}=await trial({reply:EDIT,choose});
  assert.equal(result.decision.known,'pre-revision');
  assert.equal(result.best,'pre-revision');
  assert.equal(result.decision.action,'replace');
});

test('unseen requests stop at the first failure',async()=>{
  const choose=(x,y,request)=>request==='First'
    ?{prefer:'B',interpretation:'First loses.',reason:'The second answer is better.'}
    :{prefer:'A',interpretation:'First is supported.',reason:'The first answer is better.'};
  const {result,ids}=await trial({unseen:['First','Second','Third'],choose});
  assert.equal(result.unseen.length,1);
  assert.equal(result.unseen[0].confirmed,false);
  assert.ok(ids.includes('unseen-1-bare'));
  assert.ok(!ids.some(id=>id.startsWith('unseen-2-')));
});

test('a contradicted mark is flagged without rewriting the earlier one',async()=>{
  const {result}=await trial({reply:EDIT,extra:(id,j,c)=>id==='final'&&j===2?
    {[Object.keys(c.answers).find(R=>c.answers[R]==='original')]:{met:false,evidence:'no citation'}}:{}});
  assert.deepEqual(result.conflicts.map(c=>[c.stage,c.answer,c.established.met,c.reported.met]),[['final','original',true,false]]);
  const row=result.comparisons['revision-original'].cases[0].rows[2];
  assert.deepEqual([row.result,row.controlMet],['candidate',false]);
  assert.match(row.why,/B: no citation/);
});

test('the result does not depend on which side is shown first',async()=>{
  const better=(x,y,j)=>j===1&&x.includes('consequence')&&!y.includes('consequence');
  const wins=async random=>{const r=(await trial({reply:EDIT,better,random})).result.comparisons['revision-original'].cases[0].rows;return r.map(x=>x.result)};
  assert.deepEqual(await wins(()=>0),await wins(()=>.9));
});

test('any provider can write or judge, and a standalone message is unchanged by staging',()=>{
  const ops=promptOperations({source:'x',writerHost:{model:'local-small'},judgeHost:{model:'other'}});
  assert.deepEqual(Object.keys(ops),['rewrite','revise','judge']);
  const inputs=[{request:'q',goal:'g',rules:['Law 1: r'],A:'a',B:'b'}];
  assert.doesNotMatch(message(inputs),/established|blocking|choices|essons/);
  assert.match(message(inputs,new Map(),true),/blocking.*"lessons"/s);
  assert.match(message(inputs,new Map()),/Lessons requested:\nno/);
});

test('a key of several words is a valid key in Cant and in Plain',()=>{
  const rows=[{row:1,treatment:'cant'},{row:2,treatment:'distill'}];
  const r=applyEdits('[1] total cost: count it\n[2] never compress: into a very cryptic shorthand',JSON.stringify({edits:[
    {lines:[1],rows:[1],source:[1],kind:'cant',text:'[1] total cost:\n  - include: repeats'},
    {lines:[2],rows:[2],source:[1],kind:'distill',text:'[2] never compress: into shorthand'}]}),rows);
  assert.deepEqual([r.applied.length,r.skipped],[2,[]]);
  const sharper=applyEdits('[1] cost: count it',JSON.stringify({edits:[{lines:[1],rows:[1],source:[1],kind:'plain',text:'[1] cost: count it with its own failures included'}]}),rows);
  assert.equal(sharper.applied.length,1);
});

const FIX='{"edits":[{"lines":[1],"rows":[1],"source":[1],"kind":"remove","text":""},{"lines":[5],"rows":[2],"source":[1],"kind":"remove","text":""}]}';
test('two executors: the target answers against bare, the larger one between versions, and one comparison is only recorded',async()=>{
  const {result,ids,sent}=await trial({two:true,reply:EDIT});
  assert.deepEqual(ids,['bare','original','large-original','diagnosis','rewrite','pre-revision','large-pre-revision','quick-check','details','revision','large-revision','final']);
  assert.deepEqual(sent.map(c=>c.pairs.length),[1,2,4]);
  assert.deepEqual(Object.entries(result.comparisons).map(([k,c])=>[k,c.executor]),[['original-bare','target'],['pre-revision-bare','target'],
    ['pre-revision-original','large'],['revision-bare','target'],['revision-original','large'],['revision-pre-revision','large']]);
  assert.deepEqual([Object.keys(result.registered),result.repair,result.best],[['revision-pre-revision'],undefined,'revision']);
});

test('a critical risk earns one correction of the blocking rows alone, and a failed one keeps the last eligible version',async()=>{
  // Every version of the rewrite misses row 1 until its first line goes.
  const marks=t=>t.includes('ranker')?[met,miss(true),met]:good, reply={details:EDIT,'repair-details':FIX};
  const won=await trial({two:true,marks,reply});
  assert.deepEqual(won.ids.slice(-4),['repair-details','repair','large-repair','repair-check']);
  assert.deepEqual(won.writers['repair-details'].rows.map(r=>r.treatment),['preserve','correct','preserve']);
  // Row 2 was not open, so its edit is refused.
  assert.deepEqual([won.result.repair.parent,won.result.repair.edits.applied.length,won.result.repair.edits.skipped.length,won.result.best,won.result.decision.risks],['revision',1,1,'repair',[]]);
  const lost=await trial({marks,reply:{...reply,'repair-details':EDIT}});
  assert.equal(lost.ids.filter(i=>i==='repair-details').length,1);
  assert.equal(lost.result.best,'original');
  const shared=await trial({marks:()=>[met,miss(true),met],reply:{details:EDIT,'repair-details':'{"edits":[]}'}});
  assert.deepEqual([shared.ids.at(-1),shared.result.repair.changed,shared.result.decision.risks.length],['repair-details',false,1]);
});

test('grouped reasons keep only rows their side won on evidence',async()=>{
  const {result}=await trial({better:(x,y,j)=>j===1&&x===DRAFT,choose:()=>({prefer:'A',interpretation:'clearer',reason:'R1 beats R2',
    groups:[{side:'A',rows:[1,0,9],reason:'cites'},{side:'B',rows:[1],reason:'no'},{side:'A',rows:'x',reason:'bad'}]})});
  assert.deepEqual(result.comparisons['pre-revision-original'].groups,[{side:'candidate',rows:[1],reason:'cites'}]);
  assert.equal(result.comparisons['original-bare'].reason,'original beats bare');
});

test('a blocking miss introduced on the target alone prevents promotion, whether the repair declines or fails',async()=>{
  // The target's answers miss row 1 in every rewrite. The larger executor's never do.
  const marks=t=>t.startsWith('T:')&&t.includes('ranker')?[met,miss(true),met]:good;
  for(const repair of ['{"edits":[]}',EDIT]){
    const {result}=await trial({two:true,marks,tag:true,reply:{details:EDIT,'repair-details':repair}});
    assert.equal(result.comparisons['revision-original'].verdict.winner,'candidate');
    assert.deepEqual([result.repair.parent,result.best,result.decision.action],['revision','original','retain']);
  }
});
