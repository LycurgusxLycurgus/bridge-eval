import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {filesOf,projects,optimize} from './fast-flow.mjs';
import {guided,lineMessage,FLOW_HELP} from './fast.mjs';

const folder=async work=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'flow-test-'));try{return await work(dir)}finally{fs.rmSync(dir,{recursive:true,force:true})}};

test('a project brings only its own text files, and nothing is written outside its copy',()=>folder(async dir=>{
  const open=projects(dir,{hosts:{medium:{}}},{launch:async()=>{},slot:f=>f(),calls:[]});
  for(const name of ['../escape','.git/config','a/.GIT/hooks/x'])await assert.rejects(open('original',[{path:name,content:'x'}]),/Outside the project/);
  fs.writeFileSync(path.join(dir,'binary.dat'),Buffer.from([0,1]));
  assert.throws(()=>filesOf(dir),/Not a text file: binary.dat. Name in flow/);
}));

test('the flow is the chosen files and folders, and the rest is only named',()=>folder(async dir=>{
  const put=(name,x)=>{fs.mkdirSync(path.dirname(path.join(dir,name)),{recursive:true});fs.writeFileSync(path.join(dir,name),x)};
  put('AGENTS.md','A\r\nB');put('steps/one.md','1');put('steps/deep/two.md','2');put('steps.txt','no');put('.git/config','no');put('logo.png',Buffer.from([137,80,0,255]));put('old.txt',Buffer.from([0xe9]));
  const {files,around}=filesOf(dir,['AGENTS.md','./steps/']);
  assert.deepEqual([files.map(f=>f.path).sort(),around.sort()],[['AGENTS.md','steps/deep/two.md','steps/one.md'],['logo.png','old.txt','steps.txt']]);
  assert.equal(files.find(f=>f.path==='AGENTS.md').content,'A\nB');
  assert.throws(()=>filesOf(dir,['AGENTS.md','old.txt']),/Not a text file: old.txt. Leave it out of flow/);
  assert.throws(()=>filesOf(dir,['steps']),/The agent loads AGENTS.md by itself/);
  for(const gone of ['missing.md','../x','.git'])assert.throws(()=>filesOf(dir,['AGENTS.md',gone]),/No such file/);
}));

test('each copy holds the rest of the project byte for byte, shows every change to it, and a saved run notices when it changed',()=>folder(async base=>{
  const from=path.join(base,'p'),dir=path.join(base,'r'),image=Buffer.from([137,80,78,71,0,255,13,10]);
  fs.mkdirSync(path.join(from,'lib'),{recursive:true});fs.mkdirSync(dir);
  const put=(name,x)=>fs.writeFileSync(path.join(from,name),x);
  put('AGENTS.md','GUIDE');put('stock.csv','rice,6\r\n');put('image.png',image);put('photo.png',image);put('old.txt','OLD');put('.gitignore','lib\n*.log\n');put('lib/a.js','LIB');
  const {files,around}=filesOf(from,['AGENTS.md']);let place;
  const live={slot:f=>f(),calls:[],launch:async(id,host,text,cwd)=>{
    if(!place){place=cwd;for(const n of around)assert.deepEqual(fs.readFileSync(path.join(cwd,n)),fs.readFileSync(path.join(from,n)),n);
      fs.writeFileSync(path.join(cwd,'stock.csv'),'rice,4\r\n');fs.writeFileSync(path.join(cwd,'photo.png'),Buffer.from([...image].reverse()));fs.rmSync(path.join(cwd,'old.txt'));fs.writeFileSync(path.join(cwd,'new.log'),'NEW')}
    return {session:'S',text:'DONE'};
  }};
  const host={hosts:{medium:{}}},open=()=>projects(dir,host,live,from,around);
  const run=await open()('original',files);await run.say('answer-original-1','GO');
  const end=await run.end();
  assert.deepEqual(end.starting,[{path:'AGENTS.md',content:'GUIDE'}]);
  assert.deepEqual(end.files.map(f=>f.path).sort(),['AGENTS.md','new.log','photo.png','stock.csv']);
  assert.match(end.files.find(f=>f.path==='photo.png').content,/not text, 8 bytes/);
  for(const s of ['+rice,4','-OLD','+NEW','photo.png differ'])assert.ok(end.diff.includes(s),s);
  assert.ok(!end.diff.includes('image.png')&&!end.diff.includes('LIB'));
  assert.deepEqual(fs.readFileSync(path.join(from,'stock.csv'),'utf8'),'rice,6\r\n');
  assert.deepEqual(await (await open()('original',files)).end(),end);
  await assert.rejects(open()('correct',[...files,{path:'Stock.csv',content:'MINE'}]),/would replace a file outside the flow: Stock.csv/);
  put('lib/a.js','OTHER');
  await assert.rejects(open()('original',files),/The project of a saved run changed/);
}));

const whole=name=>fs.readFileSync(new URL('./specialists/'+name+'.md',import.meta.url),'utf8').replaceAll('\r\n','\n').trim();
test('each deciding call carries its specialists whole, and the agent, the person and the second look carry none',()=>{
  const pair=['signal','default-practices'],writing=[...pair,'prompt-correction'],reading=[...pair,'pro-agentic'];
  for(const [id,names] of Object.entries({contract:pair,design:pair,prepare:pair,line:pair,diagnose:reading,'draft-correct':writing,'final-correct-final-1':writing,'judge-original':writing,'distill-full':pair,'preserve-full':pair})){
    const m=guided(id,'THE TASK',FLOW_HELP);
    assert.ok(m.endsWith('THE TASK'),id);
    for(const n of [...writing,'pro-agentic'])assert.equal(m.includes(whole(n)),names.includes(n),id+' '+n);
  }
  for(const id of ['answer-original-1','person-original-1','look-full'])assert.equal(guided(id,'THE TASK',FLOW_HELP),'THE TASK');
  const c={goal:'GOAL',parts:['P'],rules:[]};
  assert.ok(!lineMessage('project',c).includes('amplifying')&&lineMessage('specific',c).includes('\namplifying: '));
});

// A scripted model behind the real runner. As the agent of a project it writes a file in the folder where it runs, and says which session it continues.
const MODEL=`let t='';process.stdin.on('data',d=>t+=d).on('end',()=>{
  const q=JSON.parse(t),fs=require('fs');t=q.prompt;const last=t.slice(t.lastIndexOf('(End of the principles.')+1), has=s=>last.includes(s);
  const say=(x,more=[])=>{for(const e of [{type:'session',id:q.session||'S'+process.pid,model:'scripted'},...more,{type:'message',text:typeof x==='string'?x:JSON.stringify(x)}])console.log(JSON.stringify(e))};
  if(has('in one line, to deliver'))return say('work: LINE');
  if(has('task: recover'))return say({goal:'GOAL',parts:['PART'],rules:[{kind:'law',text:'RULE',when:'always'}],defects:[]});
  if(has('task: propose'))return say({result:'RESULT',line:'L',contract:{goal:'AGREED',parts:['P'],rules:[],defects:[]},kept:{parts:[],rules:[]},changes:[],questions:[{question:'THE QUESTION',example:'E',recommendation:'R'}]});
  if(has('task: prepare'))return say({input:'FIRST WORDS',person:'THE ACCOUNT',limits:'THE LIMITS'});
  if(has('task: answer the assistant'))return say(has('SECOND WORDS')?{reply:'',state:'done'}:{reply:'SECOND WORDS',state:'continue'});
  if(has('task: decide what'))return say({route:'correct',finding:'FINDING',evidence:['E'],consequence:'C',decisions:['DECIDE'],protect:[],next:'N',goal_question:null});
  if(has('task: write the complete'))return say({files:[{path:'AGENTS.md',content:'BETTER instructions'}]});
  if(has('Judge one run')){const ok=has('WROTE BETTER');return say({parts:[{part:1,mark:ok?'pass':'fail',evidence:'EVIDENCE'}],rules:[{rule:1,mark:'pass',evidence:'EVIDENCE'}],lessons:ok?[]:[{parts:[1],rules:[],behavior:'LESSON',impact:'I',protect:'P'}]})}
  if(has('task: identify'))return say({differences:[]});
  const read=fs.readFileSync('AGENTS.md','utf8').split(' ')[0];
  fs.appendFileSync('out.txt','WROTE '+read+' '+(q.session||'new')+'\\n');
  say('REPLY to '+t,[{type:'command',command:'write out.txt',exit:0,output:'saved by '+read}]);
})`;
const host={host:'command',model:'scripted',effort:'low',command:[process.execPath,'-e',MODEL]};
const hosts={medium:host,large:host},registry={scripted:{size:'large'}};

test('a project is corrected in fresh copies, resumes after its limit and reports whole runs',()=>folder(async base=>{
  const brought=path.join(base,'flow'),dir=path.join(base,'plan.json.results');
  fs.mkdirSync(brought);fs.writeFileSync(path.join(brought,'AGENTS.md'),'ORIGINAL instructions for the agent');
  const plan={name:'N',project:'./flow',hosts,registry};
  // Contract, case, line and its two turns so far: the limit falls inside the run of the line.
  await assert.rejects(optimize({...plan,limit:5},dir),/Launch limit/);
  const launched=()=>fs.readdirSync(dir).filter(f=>f.endsWith('.launch')).length;
  assert.deepEqual([launched(),fs.existsSync(path.join(dir,'line.project.json'))],[5,false]);
  const {result,report,calls}=await optimize({...plan,limit:60},dir),total=launched();
  // Only the two replies of the interrupted run were asked for again.
  assert.deepEqual(fs.readdirSync(path.join(dir,'interrupted')).map(f=>f.replace(/^\d+-/,'')).sort(),['answer-line-1.json','person-line-1.json']);
  assert.equal(total,calls.length+2);
  assert.deepEqual([result.versions.map(v=>v.name),result.winner.name],[['line','original','correct'],'correct']);
  // One session per version, and a clean start for each.
  for(const v of result.versions){const lines=v.run.files.find(f=>f.path==='out.txt').content.trim().split('\n');
    assert.deepEqual([lines.length,/ new$/.test(lines[0]),/ S\d+$/.test(lines[1])],[2,true,true],v.name)}
  assert.deepEqual(fs.readdirSync(brought),['AGENTS.md']);
  const judged=fs.readFileSync(path.join(dir,'replay','judge-original.txt'),'utf8');
  for(const s of ['write out.txt','saved by ORIGINAL','+WROTE ORIGINAL new'])assert.ok(judged.includes(s),s);
  await optimize({...plan,limit:60},dir);
  assert.equal(launched(),total);
  assert.equal(fs.readFileSync(path.join(dir,'winner','AGENTS.md'),'utf8'),'BETTER instructions');
  const text=fs.readFileSync(report,'utf8'),at=s=>{const i=text.indexOf(s);assert.ok(i>=0,s);return i};
  const order=['Winner: correct','## The flow to use','BETTER instructions','## Versions','## Diagnosis','FINDING','## What was judged','## The person','THE ACCOUNT','THE LIMITS','## Run: line','$ write out.txt','(exit 0)','> SECOND WORDS','Ended: done.','+WROTE work: new','## Run: original','## Calls'].map(at);
  assert.deepEqual(order,[...order].sort((a,b)=>a-b));
}));

test('only the flow is sent, counted and returned when the project holds more',()=>folder(async base=>{
  const at=n=>path.join(base,'flow',n),dir=path.join(base,'r');fs.mkdirSync(at(''));
  fs.writeFileSync(at('AGENTS.md'),'ORIGINAL instructions for the agent');fs.writeFileSync(at('notes.txt'),'UNRELATED');fs.writeFileSync(at('logo.png'),Buffer.from([137,0,255]));
  const {result,report}=await optimize({name:'N',project:'./flow',flow:['AGENTS.md'],line:false,hosts,registry,limit:60},dir),sent=fs.readdirSync(path.join(dir,'replay')).filter(f=>!f.includes('response')).map(f=>[f,fs.readFileSync(path.join(dir,'replay',f),'utf8')]);
  assert.deepEqual([result.winner.name,result.winner.length,result.versions[0].length],['correct','BETTER instructions'.length,'ORIGINAL instructions for the agent'.length]);
  assert.ok(sent.every(([,t])=>!t.includes('UNRELATED')));
  assert.ok(sent.find(([f])=>f==='prepare.txt')[1].includes('"other_files":["logo.png","notes.txt"]'));
  const judged=sent.find(([f])=>f==='judge-original.txt')[1];
  assert.equal(judged.split('ORIGINAL instructions for the agent').length,2);
  assert.ok(judged.includes('"same_as":"original_flow"')&&judged.includes('"final_files":[{"path":"out.txt"'));
  assert.deepEqual(fs.readdirSync(path.join(dir,'winner')),['AGENTS.md']);
  assert.ok(fs.readFileSync(report,'utf8').includes('The project has 2 more files outside the flow'));
}));

test('a proposal is filed for the person to answer',()=>folder(async base=>{
  const {report}=await optimize({name:'N',mode:'create',idea:'THE IDEA',hosts,registry},path.join(base,'r'));
  assert.equal(path.basename(report),'proposal.md');
  assert.ok(fs.readFileSync(report,'utf8').includes('THE QUESTION')&&fs.existsSync(path.join(base,'r','proposal.json')));
}));


test('commits remain visible and a fresh state is copied before a partial retry',()=>folder(async dir=>{
  let copy;const live={slot:f=>f(),calls:[],launch:async(id,host,text,cwd)=>{copy=cwd;return {session:'S',text:'ok'}}};
  const open=projects(dir,{hosts:{medium:{}}},live),files=[{path:'AGENTS.md',content:'old'}];
  const first=await open('first',files);await first.say('answer-first-1','go');
  fs.writeFileSync(path.join(copy,'work.txt'),'committed');
  const {spawnSync}=await import('node:child_process');
  for(const args of [['add','work.txt'],['-c','user.name=Test','-c','user.email=t@example.invalid','commit','-qm','work']])assert.equal(spawnSync('git',args,{cwd:copy}).status,0);
  fs.writeFileSync(path.join(copy,'staged.txt'),'staged');spawnSync('git',['add','staged.txt'],{cwd:copy});
  const before=fs.readFileSync(path.join(copy,'.git','index'));const left=await first.fresh();assert.match(left.changes,/committed/);assert.deepEqual(fs.readFileSync(path.join(copy,'.git','index')),before);
  const state=path.join(dir,'states','first-2');const restored=await open('retry',[{path:'AGENTS.md',content:'new'}],{version:'first',conversation:2,files});await restored.say('answer-retry-1','go');
  assert.equal(fs.readFileSync(path.join(state,'AGENTS.md'),'utf8'),'old');assert.equal(fs.readFileSync(path.join(copy,'AGENTS.md'),'utf8'),'new');
}));


test('hooks supply session context before each message',()=>folder(async dir=>{
  const script=path.join(dir,'hook.cjs');fs.writeFileSync(script,"let s='';process.stdin.on('data',x=>s+=x).on('end',()=>{let x=JSON.parse(s);process.stdout.write(JSON.stringify({hookSpecificOutput:{additionalContext:x.hook_event_name}}))})");
  const config=JSON.stringify({hooks:{SessionStart:[{hooks:[{command:'"'+process.execPath+'" "'+script+'"'}]}],UserPromptSubmit:[{hooks:[{command:'"'+process.execPath+'" "'+script+'"'}]}]}});
  const received=[];const open=projects(dir,{hosts:{medium:{}},hooks:true},{slot:f=>f(),calls:[],launch:async(id,host,text)=>{received.push(text);return {session:'S',text:'ok'}}});
  const place=await open('hooks',[{path:'AGENTS.md',content:'a'},{path:'.codex/hooks.json',content:config}]);
  await place.say('answer-hooks-1','first');await place.say('answer-hooks-2','next');await place.fresh();await place.say('answer-hooks-3','later');
  assert.match(received[0],/SessionStart[\s\S]*UserPromptSubmit[\s\S]*first/);assert.doesNotMatch(received[1],/SessionStart/);assert.match(received[2],/SessionStart[\s\S]*later/);
}));

test('a hook that names its installed folder runs in the copy',()=>folder(async dir=>{
  const from=path.join(dir,'installed'),received=[];fs.mkdirSync(from);
  const command='"'+process.execPath+'" "'+from.replaceAll('\\','/')+'/hook.cjs"',script="process.stdout.write(JSON.stringify({hookSpecificOutput:{additionalContext:'ran in '+__dirname}}))";
  const files=[{path:'hook.cjs',content:script},{path:'.codex/hooks.json',content:JSON.stringify({hooks:{UserPromptSubmit:[{hooks:[{command}]}]}})}];
  let cwd;const open=projects(dir,{hosts:{medium:{}},hooks:true},{slot:f=>f(),calls:[],launch:async(id,host,text,at)=>{cwd=at;received.push(text);return {session:'S',text:'ok'}}},from);
  await (await open('own',files)).say('answer-own-1','first');assert.ok(received[0].includes('ran in '+cwd));
}));
