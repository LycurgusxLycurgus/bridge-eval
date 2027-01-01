import {pathToFileURL} from 'node:url';
import {maxFlow} from '../overkill/max-flow.mjs';
import {command,cell,status,agreement,contractLines} from './fast.mjs';
import {launched,flowLines,runLines,inPart,outside,closing} from './fast-flow.mjs';
import {n,tried} from './full.mjs';

// Bridge-eval Full for flows: Overkill Max for flows, with Lite's one line, specialists, saved calls and project copies, and a report of both cases.
export function render(name,r,calls){
  const w=r.winner, out=['# '+name,'',(r.type==='project'?'A project. ':'A conversation. ')+r.why,...(r.steps.length?['',`Path: ${r.steps.join(' → ')}.`]:[]),...outside(r)];
  if(w){
    out.push('',`Winner: ${w.name}, ${w.length} characters. ${w.cases.map((c,i)=>`${n(i)}: the goal is ${c.goal?'met':'missed'}.`).join(' ')} Each version was used once by each of these two people, so this shows what the flow did here, not how often it will.`);
    const failed=w.cases.flatMap((c,i)=>c.failed.map(f=>`- ${n(i)}, ${f.id}: ${cell(f.evidence)}`));
    if(failed.length)out.push('','Still failing:','',...failed);
    if(w.shown)out.push('',`Compared with the ${w.under==='agreed'?'agreed result':'original'}, the line ${w.differences.length?'does not say this:':'leaves nothing out.'}`,'',...w.differences.map(d=>`- ${cell(d.source)||'(new)'}: ${cell(d.consequence)}`));
    out.push('','## The flow to use','',...flowLines(w.flow,r.original));
  }
  if(r.design)out.push('',...agreement(r));
  if(r.before)out.push('','## How the original was read','',r.before.goal,'',...contractLines(r.before),...(r.before.defects?.length?['','Conflicts and gaps:','',...r.before.defects.map(d=>'- '+d)]:[]));
  out.push(...tried(r));
  const under=r.versions.findLast(v=>v.cases)?.under;
  for(const [i,c] of r.cases.entries()){
    if(!c.input)continue;
    if(r.type==='project'&&!c.later?.length)out.push('','No fresh conversation was tried for '+n(i).toLowerCase()+'.');
    out.push('',`## ${n(i)}`,...(i===0&&r.contrast?['',`Decision both cases ask for: ${r.contrast.decision}`,'',`Why they differ: ${r.contrast.contrast}`]:[]),...(c.exposes?['',`What it shows: ${c.exposes}`]:[]),...(c.limits?['',`What it cannot show: ${c.limits}`]:[]),
      ...(r.contract?status('The flow',{...r.contract,defects:r.contract.defects??[],proofs:r.versions.filter(v=>v.cases&&v.under===under).map(v=>({version:v.name,parts:v.cases[i].own.parts,rules:v.cases[i].own.rules}))}):[]),
      '','The person:','',...String(c.person).split('\n').map(l=>'> '+l));
  }
  for(const v of r.versions){
    if(v.name!==w?.name)out.push('',`## Flow: ${v.name}`,'',...flowLines(v.flow,r.original));
    for(const [i,c] of (v.cases??[]).entries())out.push(...inPart(c),'',`## Run: ${v.name}, ${n(i).toLowerCase()}`,'',...runLines(c));
  }
  return [...out,...closing(calls)].join('\n')+'\n';
}

// plan: Lite's for flows, with cases for the two people. A single case fills the first. The limit only interrupts: run it again with a higher one to go on from the saved calls.
export const optimize=(plan,dir,env,base)=>launched(maxFlow,render,400,plan,dir,env,base);

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  await command(optimize,plan=>'Overkill Max for flows with specialists and one line tried first. It uses every version with two contrasting people and repairs the best one until no distinct repair is left. It stops at '+(plan.limit??400)+' calls if it has not finished, and saved calls resume.');
