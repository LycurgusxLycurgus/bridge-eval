import fs from 'node:fs';
import path from 'node:path';
import {optimizeLite} from '../overkill/optimize.mjs';
import {registerProof} from '../overkill/proof.mjs';
import {report,regressions} from '../overkill/report.mjs';
import {registerWorkflow} from './compare.mjs';

const ORDER=20;
export async function staged({dir,root,scope,name,version,caseName,original,contract,unseen,two,executors,execute,rewrite,revise,judge,observations}){
  if(!['prompt','flow'].includes(scope))throw Error('Expected prompt or flow');
  fs.mkdirSync(dir,{recursive:true});
  const file=path.join(dir,'blind-order.json');
  if(!fs.existsSync(file))fs.writeFileSync(file,JSON.stringify(Array.from({length:ORDER},()=>Math.random())),{flag:'wx'});
  const order=JSON.parse(fs.readFileSync(file,'utf8'));
  while(order.length<ORDER)order.push(Math.random());
  fs.writeFileSync(file,JSON.stringify(order));
  const result=await optimizeLite({original,contract,unseen,two,execute,rewrite,revise,judge,random:()=>order.shift()});
  const kind=scope==='flow'?'Flow':'Prompt';
  const section=({runs,large,comparisons,registered={}},caseName)=>{
    const limits=observations?.(runs), recorded=new Set(Object.values(registered));
    const compared=[...Object.values(comparisons),...recorded].map(proof=>{
      const labels=proof.labels, answers=proof.executor==='large'&&large||runs, only=recorded.has(proof);
      Object.assign(proof,{caseNames:[caseName],name,version,scope:(limits||caseName)+(only?' · recorded on the target':''),oneTurn:scope==='prompt'});
      if(scope==='flow')registerWorkflow(root,name,version,proof,proof.scope);
      else registerProof(root,name,proof);
      return {proof,labels,executor:executors?.[proof.executor],registered:only||undefined,stats:Object.fromEntries(Object.entries(labels).map(([side,k])=>[side,{...answers[k],calls:1}]))};
    });
    return ['# '+caseName,limits,report(compared,kind,{oneTurn:scope==='prompt'})].filter(Boolean).join('\n\n');
  };
  const {applied,skipped,unchanged,uncovered}=result.edits;
  const confirmed=result.decision.confirmed, kept=result.best;
  const text=['On the known case, '+result.decision.known+' won and '+(result.decision.beatsBare?'beat':'did not beat')+
      ' the bare request'+(result.unseen.length?'; '+confirmed+' unseen '+(confirmed===1?'case':'cases')+' confirmed it':'')+'. Kept '+kept+'.',
    'Granular correction: '+applied.filter(e=>e.kind==='cant').length+' Cant and '+applied.filter(e=>e.kind==='distill').length+' distilled edits, '+applied.filter(e=>e.kind==='remove').length+' removals, '+
      skipped.length+' skipped, '+unchanged.flatMap(u=>u.rows).length+' behaviors left with a reason, '+uncovered.length+' unanswered.',
    ...(result.repair?['Critical correction of the '+result.repair.parent+': '+result.repair.rows.join('; ')+'. '+
      (!result.repair.changed?'No supported repair was found.':result.decision.known==='repair'?'It won.':'It did not earn its place.')]:[]),
    ...(result.decision.risks.length?['Unresolved risks: '+result.decision.risks.join('; ')]:[]),
    ...result.conflicts.map(c=>'Conflicting evidence: '+c.answer+' '+c.label),
    regressions(result),section(result,caseName),...result.unseen.map((one,i)=>section(one,'Unseen case '+(i+1)))].filter(Boolean).join('\n\n');
  fs.writeFileSync(path.join(dir,'experiment.json'),JSON.stringify(result,null,2));
  return text;
}
