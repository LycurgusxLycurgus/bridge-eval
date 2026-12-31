import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {guided,render,lineMessage,queue} from './fast.mjs';

const whole=name=>fs.readFileSync(new URL('./specialists/'+name+'.md',import.meta.url),'utf8').replaceAll('\r\n','\n').trim();
test('each deciding call carries its specialists whole, and the task comes last',()=>{
  const pair=['signal','default-practices'],writing=[...pair,'prompt-correction'],reading=[...pair,'pro-agentic'],all=[...writing,'pro-agentic'];
  for(const [id,names] of Object.entries({contract:pair,'contract-base':pair,design:pair,'design-2':pair,prepare:pair,line:pair,'line-agreed':pair,diagnose:reading,'draft-correct':writing,'final-create-final':writing,
    'judge-original':writing,'judge-alone-base':writing,'distill-full':pair,'preserve-partial':pair})){
    const m=guided(id,'THE TASK');
    assert.ok(m.endsWith('THE TASK'),id);
    for(const n of all)assert.equal(m.split(whole(n)).length-1,names.includes(n)?1:0,id+' '+n);
  }
  for(const id of ['first-reply','class','answer-line','explore-create','look-full'])assert.equal(guided(id,'THE TASK'),'THE TASK');
});

test('the line is asked from the contract alone',()=>{
  const m=lineMessage('amplifying',{goal:'GOAL $& X',parts:['P'],rules:[]});
  assert.ok(m.includes('GOAL $& X')&&m.includes('"class":"amplifying"')&&!m.includes('{{'));
});

const mark=(mark,evidence)=>({mark,evidence});
const version=(name,more)=>({name,under:'original',prompt:'PROMPT '+name,length:9,...more});
const result=more=>({kind:'specific',why:'W',steps:[],diagnosis:null,before:null,design:null,versions:[],winner:null,gain:null,baseProof:null,case:{input:'INPUT'},proof:{goal:'G',parts:['P'],rules:[{kind:'law',text:'L',when:'always'},{kind:'veto',text:'V',when:'always'}],defects:['D'],proofs:[]},...more});
test('the report shows laws, vetoes, untested rows and conflicts',()=>{
  const r=result({}),empty=render('N',r,[]);
  assert.match(empty,/Law 1 \| L \(always\) \| not tested/);
  assert.match(empty,/Veto 2/);
  assert.match(empty,/- D/);
  r.proof.proofs=[{version:'line',parts:[mark('pass','A')],rules:[mark('pass','B'),mark('fail','C')]}];
  assert.match(render('N',r,[]),/Veto 2 \| V \(always\) \| fails, 0 of 1 \| line: C/);
});

test('the report hides no loss: what fails, what a line leaves out, what paper and the second look found',()=>{
  const own={parts:[mark('pass','A')],rules:[mark('pass','B'),mark('fail','C')]},lost=[{source:'OLD WORDS',proposal:'',consequence:'EFFECT'}];
  const line=version('line',{own,goal:true,passed:[],failed:[{id:'own rule 2',evidence:'STILL FAILS'}],shown:true,differences:lost});
  const full=version('full',{differences:[{source:'S',proposal:'T',consequence:'PAPER LOSS'}]});
  const partial=version('partial',{own,goal:true,passed:[],failed:[],looked:[{id:'own rule 2',choice:'X',in_a:true,a:'QUOTE A',in_b:true,b:'QUOTE B'}]});
  const shown=render('N',result({versions:[line,full,partial],winner:line,steps:['diagnosis: optimize'],diagnosis:{route:'optimize',finding:'FINDING'}}),[]);
  for(const s of ['own rule 2: STILL FAILS','it does not say this','OLD WORDS: EFFECT','S → T: PAPER LOSS','QUOTE A | QUOTE B | in both','optimize: FINDING','not run'])assert.ok(shown.includes(s),s);
});

test('launches wait their turn and stop after a failure',async()=>{
  const slot=queue(2);let live=0,most=0,started=0;
  const work=fail=>()=>{started++;live++;most=Math.max(most,live);return new Promise((ok,no)=>setTimeout(()=>{live--;fail?no(Error('down')):ok(1)},5))};
  assert.deepEqual(await Promise.all([1,2,3,4,5].map(()=>slot(work()))),[1,1,1,1,1]);
  assert.equal(most,2);
  started=0;
  const ends=await Promise.allSettled([slot(work(true)),slot(work()),slot(work()),slot(work())]);
  assert.equal(started,2);
  assert.deepEqual(ends.map(e=>e.status),['rejected','fulfilled','rejected','rejected']);
});

test('a proposal shows what falls, what nobody accounted for and what to answer',()=>{
  const contract={goal:'NEW GOAL',parts:['P'],rules:[{kind:'veto',text:'V',when:'always'}],defects:[]};
  const design={result:'RESULT',line:'LINE',contract,kept:{parts:[1],rules:[]},changes:[{source:'OLD WORDS',parts:[],rules:[2],treatment:'remove',replacement:'',reason:'WHY',consequence:'EFFECT'}],questions:[{question:'Q?',example:'E',recommendation:'R'}],unaccounted:{parts:[],rules:[3]}};
  const shown=render('N',result({proposal:true,why:'A proposal.',versions:[version('original',{own:{parts:[mark('fail','E')],rules:[]},goal:false,failed:[{id:'own part 1',evidence:'E'}]})],design,before:{goal:'OLD GOAL',parts:['O'],rules:[]}}),[]);
  for(const s of ['NEW GOAL','> OLD WORDS','**remove** rule 2','WHY','EFFECT','Kept as they were: part 1','Numbered parts and rules not accounted for: rule 3','Q?','OLD GOAL','PROMPT original','own part 1'])assert.ok(shown.includes(s),s);
  assert.ok(render('N',{...result({proposal:true,why:'A proposal.',design}),kind:null,proof:null,case:{input:null}},[]).includes('NEW GOAL'));
});
