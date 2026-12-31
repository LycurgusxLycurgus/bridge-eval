// The staged flow that Bridge-eval still runs. It goes when Bridge-eval adopts fast.mjs.
import {optimizeLite,promptOperations} from './optimize.mjs';
export {writer} from './optimize.mjs';

// target answers against bare. large, when given, answers for the comparisons between versions.
// unseen: optional requests that no writer receives, opened in order while the best version keeps winning.
export function litePlan({original,request,unseen=[],goal,rules,writerHost,target,large,call,judge}){
  unseen=[unseen].flat();
  if(![original,request,goal,...unseen].every(s=>typeof s==='string'&&s.trim())||
     !Array.isArray(rules)||!rules.length||rules.some(r=>typeof r!=='string'||!r.trim()))
    throw Error('Supply a prompt, case, goal and rules');
  const contract={request,goal,rules:rules.map((r,i)=>/^(Law|Veto)\b/i.test(r)?r:
    (/^never\b/i.test(r)?'Veto ':'Law ')+(i+1)+'. '+r)};
  return {original,contract,unseen,two:!!large,...promptOperations({source:original,writerHost,judgeHost:judge,call}),
    // The case is never edited. The bare run receives it alone.
    execute:(id,change,other)=>call(id,large&&/^(large|unseen)-/.test(id)?large:target,(other??request)+(id.endsWith('bare')?'':'\n\nUse the prompt below to answer:\n\n'+(change??original)))};
}

export const lite=plan=>optimizeLite(litePlan(plan));
