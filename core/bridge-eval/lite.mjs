import {requireLarge,requireExecutors} from './policy.mjs';
import {litePlan} from '../overkill/lite.mjs';
import {runner} from './compare.mjs';
import {staged} from './staged.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

// The writing calls carry the two specialists. The judge never sees them.
const GUIDANCE='Signal and Default Practices: preserve what works. Remove interference and duplication first. Find the decision behind related failures and correct it once at its source. Use an exact rule for a closed decision and a principle with its reason where judgment is required. Reject changes that improve a measure without improving the objective.';
const WRITING=['rewrite','details','repair-details'];
const named=spec=>[spec.model,spec.effort].filter(Boolean).join(' ');

export async function optimize(plan,dir,env){
  requireLarge(plan.writerHost,'Writer',plan.registry);
  requireLarge(plan.judge,'Judge',plan.registry);
  requireExecutors(plan,plan.registry);
  const unseenCount=Array.isArray(plan.unseen)?plan.unseen.length:plan.unseen?1:0;
  const launch=runner(dir,(plan.large?12+4:9+3)+5*unseenCount,env,true);
  const call=(id,host,prompt)=>launch(id,host,WRITING.includes(id)?GUIDANCE+'\n\n'+prompt:prompt);
  const name=plan.name||plan.slug||path.basename(dir);
  const summary=await staged({dir,root:plan.projectRoot||dir,scope:'prompt',name,
    version:plan.version||'experimental',caseName:plan.caseName||'Lite',executors:{target:named(plan.target),large:named(plan.large??plan.target)},
    ...litePlan({...plan,call})});
  const load=id=>JSON.parse(fs.readFileSync(path.join(dir,id+'.json'),'utf8'));
  const result=load('experiment');
  const calls=fs.readdirSync(dir).filter(f=>f.endsWith('.launch')).map(f=>fs.readFileSync(path.join(dir,f),'utf8'));
  const tokens=calls.map(id=>load(id).tokens);
  const report=summary+'\nTotal tokens across '+calls.length+' calls: '+(tokens.includes(null)?'unknown':tokens.reduce((a,b)=>a+b))+'\n';
  fs.writeFileSync(path.join(dir,'pre-revision.md'),result.texts['pre-revision']);
  for(const v of ['revision','repair'])if(Object.hasOwn(result.texts,v))fs.writeFileSync(path.join(dir,v+'.md'),result.texts[v]);
  fs.writeFileSync(path.join(dir,'best.md'),result.texts[result.best]);
  const last=result.decision.known==='original'?['repair','revision','pre-revision'].find(v=>Object.hasOwn(result.texts,v)):result.decision.known;
  fs.writeFileSync(path.join(dir,'proof.json'),JSON.stringify(result.comparisons[last+'-original'],null,2));
  const ownership={};
  for(const version of ['pre-revision','revision','repair'])if(Object.hasOwn(result.texts,version)){
    const owner=result.owners[version],lines=owner.text.split('\n');
    ownership[version]={lines:owner.owners.map(({line,rows})=>({line,rows,text:lines[line-1]})),untagged:owner.untagged,unowned:owner.unowned};
  }
  fs.writeFileSync(path.join(dir,'ownership.json'),JSON.stringify(ownership,null,2));
  const judged=[result.comparisons,result.registered,...result.unseen.map(u=>u.comparisons)].flatMap(Object.values);
  const replay=path.join(dir,'replay');
  fs.mkdirSync(replay,{recursive:true});
  const manifest=calls.map(id=>{
    const record=load(id),prompt=fs.readFileSync(path.join(replay,id+'.txt'),'utf8');
    const identities=judged.filter(c=>c.stage===id).map(comparison=>{
      const {candidate,control}=comparison.labels,key=comparison.key[0];
      return {candidate,control,executor:comparison.executor,key,A:key==='A'?candidate:control,B:key==='B'?candidate:control};
    });
    return {id,fingerprint:record.fingerprint,model:record.model,reported:record.reported,promptLength:[...prompt].length,identities};
  });
  fs.writeFileSync(path.join(replay,'manifest.json'),JSON.stringify(manifest,null,2));
  fs.writeFileSync(path.join(dir,'lite.md'),report);
  return report;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const file=path.resolve(process.argv[2]);
  const plan=JSON.parse(fs.readFileSync(file,'utf8'));
  plan.projectRoot=path.resolve(plan.projectRoot||process.cwd());
  if(process.argv.includes('--go'))console.log(await optimize(plan,file+'.results'));
  else console.log('Lite: the original against bare, one full Plain rewrite, a quick check, one granular correction and the final comparison. Twelve calls with a target and a large executor, nine with one. A critical failure can add up to four. Add --go to run.');
}
