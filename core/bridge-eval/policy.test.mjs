import test from 'node:test';
import assert from 'node:assert/strict';
import {requireLarge,requireExecutors,matchExecutor} from './policy.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {runner,compare} from './compare.mjs';
import {optimize} from './lite.mjs';
test('eligibility is independent of provider and effort; execution stays matched',()=>{
 for(const role of ['Writer','Judge']){
   for(const model of ['claude-sonnet-5-6','gpt-6.1-terra','unregistered'])assert.throws(()=>requireLarge({model},role));
   requireLarge({model:'local'},role,{local:{size:'extra-large'}});
 }
 const x={model:'claude-sonnet-5-6',effort:'low',host:'claude'};
 matchExecutor(x,x);assert.throws(()=>matchExecutor(x,{...x,model:'other'}));
});
test('a refused command voids a run unless the caller asked to have it reported',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'refusal-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const code="for(const e of [{type:'session',id:'1',model:'m'},{type:'denied',what:'x'},{type:'message',text:'done'}])console.log(JSON.stringify(e))";
 const host={host:'command',model:'m',command:[process.execPath,'-e',code]},call=runner(dir,3);
 await assert.rejects(call('strict',host,'go'),/Access denied/);
 const kept=await call('kept',{...host,refusals:'report'},'go');
 assert.equal(kept.ok,true);assert.equal(kept.denials,1);
 await assert.rejects(call('receipt',{...host,refusals:'report'},'go',undefined,'',()=>false),/Access denied/);
});
test('versions are compared on a large executor, and a refusal comes before any call',async()=>{
 const terra={model:'gpt-6.1-terra'},sol={model:'gpt-6.2-sol'},opus={model:'claude-opus-5-6'};
 requireExecutors({target:terra,large:sol});requireExecutors({target:sol});
 for(const plan of [{target:terra},{target:terra,large:terra},{target:{model:'unknown'},large:sol},{large:sol}])assert.throws(()=>requireExecutors(plan),/executor/);
 await assert.rejects(optimize({target:terra,writerHost:opus,judge:opus},'unused'),/between prompt versions/);
 const pair=(executor,control)=>compare({cases:[{}],judges:[opus],mode:'lite',costs:{candidate:9,control},prompt:{executor},call:()=>assert.fail('launched')});
 await assert.rejects(pair(terra,12),/between prompt versions/);
 await assert.rejects(pair({model:'unknown'},0),/bare request/);
});
