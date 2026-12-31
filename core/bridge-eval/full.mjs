import {pathToFileURL} from 'node:url';
import {max} from '../overkill/max.mjs';
import {session,filed,command,cell,sign,status,agreement,found,spent,contractLines} from './fast.mjs';

// Bridge-eval Full for prompts: Overkill Max, with Lite's one line, specialists and saved calls, and a report of both cases.
export const n=i=>'Case '+(i+1);
const listed=ids=>ids.join(', ')||'nothing';
const marks=c=>[c.own,c.base].filter(Boolean).map(x=>x.parts.map(sign).join('')+' '+x.rules.map(sign).join('')).join(' / ');

// What was tried, what replaced what, the second looks and the rounds. The same for a prompt and a flow.
export function tried(r){
  const out=[];
  if(r.versions.length)out.push('','## Versions','',`Marks: goal parts, then rules${r.kind==='amplifying'?', then the same for the prompt it improves':''}. Versions judged by different agreements cannot be compared.`,'','| Version | Judged by | Length | Case 1 | Case 2 |','|---|---|---:|---|---|',
    ...r.versions.map(v=>`| ${v.name} | ${v.under==='agreed'?'agreed result':'original promise'} | ${v.length} | ${v.cases?v.cases.map(c=>`${c.goal?'goal met':'goal missed'}, ${marks(c)}`).join(' | '):'not run | its meaning changed'} |`));
  if(r.replacements.length)out.push('','## What replaced what','','| From | To | Case 1 | Case 2 | Decision |','|---|---|---|---|---|',
    ...r.replacements.map(x=>`| ${x.from} | ${x.to} | ${x.cases.map(c=>`gained ${listed(c.gained)}; lost ${listed(c.lost)}`).join(' | ')} | ${x.kept?'replaced it':'the earlier one stayed'} |`));
  for(const v of r.versions){
    if(v.differences?.length&&!v.shown)out.push('',`### Lost on paper: ${v.name}`,'',...v.differences.map(d=>`- ${cell(d.source)||'(new)'} → ${cell(d.proposal)||'(absent)'}: ${cell(d.consequence)}`));
    const looks=(v.cases??[]).flatMap((c,i)=>(c.looked??[]).map(x=>`| ${n(i)}, ${x.id}: ${cell(x.choice)} | ${cell(x.a)} | ${cell(x.b)} | ${!x.in_a?'cleared':x.in_b?'in both, so the new one did not cause it':'lost by the new one'} |`));
    if(looks.length)out.push('',`### Second look: ${v.name}`,'','| Failure | In the new one | In the earlier one | Decision |','|---|---|---|---|',...looks);
  }
  if(r.rounds.length)out.push('','## Rounds',...r.rounds.flatMap((x,i)=>['',`### ${i+1}. After ${x.version}`,...found(x.diagnosis).slice(3),
    ...(x.diagnosis.next_repair?['',`Repair: ${x.diagnosis.next_repair}`]:[]),...(x.made?['',`Written: ${x.made}. ${x.kept?'It is the new best.':'The earlier version stayed.'}`]:[])]));
  return out;
}

export function render(name,r,calls){
  const w=r.winner, out=['# '+name,'',(r.kind?`${r.kind[0].toUpperCase()+r.kind.slice(1)} prompt. `:'')+r.why,...(r.steps.length?['',`Path: ${r.steps.join(' → ')}.`]:[])];
  if(w){
    out.push('',`Winner: ${w.name}, ${w.length} characters. ${w.cases.map((c,i)=>`${n(i)}: the goal is ${c.goal?'met':'missed'}.`).join(' ')}`,
      ...(r.gain?['',r.gain.map((g,i)=>`${n(i)}: ${g?'it passes something the same model misses without the amplifier.':'no gain over the same model without the amplifier.'}`).join(' ')]:[]));
    const failed=w.cases.flatMap((c,i)=>c.failed.map(f=>`- ${n(i)}, ${f.id}: ${cell(f.evidence)}`));
    if(failed.length)out.push('','Still failing:','',...failed);
    if(w.shown)out.push('',`Compared with the ${w.under==='agreed'?'agreed result':'original'}, it ${w.differences.length?'does not say this:':'leaves nothing out.'}`,'',...w.differences.map(d=>`- ${cell(d.source)||'(new)'}: ${cell(d.consequence)}`));
    out.push('','````text',w.prompt,'````');
  }
  if(r.versions.some(v=>v.cases))out.push('','Each version answered once on each of these two inputs. The result shows what happened here. It does not establish how often the prompt succeeds or how it will perform on other inputs.');
  if(r.design)out.push('',...agreement(r));
  if(r.before)out.push('','## How the original was read','',r.before.goal,'',...contractLines(r.before),...(r.before.defects?.length?['','Conflicts and gaps:','',...r.before.defects.map(d=>'- '+d)]:[]));

  out.push(...tried(r));
  if(r.contract)for(const [i,c] of r.cases.entries()){
    if(!c.input)continue;
    const shown=[...(c.alone?[{name:'without the amplifier',under:r.versions.at(-1)?.under,cases:{[i]:c.alone}}]:[]),...r.versions];
    const proof=(contract,read)=>({...contract,defects:contract.defects??[],proofs:shown.filter(v=>v.cases?.[i][read]&&(read==='base'||v.under===r.versions.at(-1)?.under)).map(v=>({version:v.name,parts:v.cases[i][read].parts,rules:v.cases[i][read].rules}))});
    out.push('',`## ${n(i)}`,...(i===0&&r.contrast?['',`Decision both cases ask for: ${r.contrast.decision}`,'',`Why they differ: ${r.contrast.contrast}`]:[]),...(c.exposes?['',`What it shows: ${c.exposes}`]:[]),...(c.limits?['',`What it cannot show: ${c.limits}`]:[]),
      ...(c.room===false?['','The prompt alone already meets the goal here, so this case can show that nothing is damaged but not a gain.']:[]),...(c.chosen?['',`Improves the tested prompt: ${c.chosen}`]:[]),
      ...status('The prompt',proof(r.contract,'own')),...(c.baseContract?status('The prompt it improves',proof(c.baseContract,'base')):[]),'','```text',c.input,'```');
  }
  for(const v of r.versions)if(v!==w&&v.name!==w?.name)out.push('',`## Prompt: ${v.name}`,'','````text',v.prompt,'````');
  return [...out,...spent(calls)].join('\n')+'\n';
}

// plan: Lite's, with inputs and bases for the two cases. A single input or base fills the first case. The limit only interrupts: run it again with a higher one to go on from the saved calls.
export async function optimize(plan,dir,env){
  const {mode,original,idea,person,decisions,previous,design,input,inputs,base,bases,kind,prompts}=plan, {calls,call,shortcut}=session(plan,dir,env,150);
  return filed(plan,dir,await max({mode,original,idea,person,decisions,previous,design,input,inputs,base,bases,kind,prompts,shortcut,call}),calls,render);
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  await command(optimize,plan=>'Overkill Max with specialists and one line tried first. It tries every version on two contrasting cases and repairs the best one until no distinct repair is left. It stops at '+(plan.limit??150)+' calls if it has not finished, and saved calls resume.');
