import {loaded,parsed,bare,measure} from './fast.mjs';
import {paired,known} from './max.mjs';
import {brought,using,briefing,isCase,sizeOf} from './fast-flow.mjs';

const fill=loaded('./max-flow.txt');

// Max for flows: Fast for flows, with two contrasting cases of the same goal, each with its own person, and as many repairs as the evidence supports.
// The options are those of fastFlow. cases takes up to two of {input, person, later?}, and a single case fills the first. What is missing is prepared.
// open receives the version and the number of the case in its name, so each use has its own copy of the project.
export async function maxFlow({mode='improve',original,idea,files,person,decisions,previous,design,case:one,cases:given,around=[],call,open,shortcut}){
  const flow={original,...brought({mode,original,idea,files,call,open})}, {creating,start,project,form,source}=flow;
  const from=design?.from??previous?.from??{};
  given??=one?[one]:[];
  if(given.length>2||given.some(c=>c&&!isCase(c)))throw Error('Bring at most two cases, each with its first message and the private account of the person');
  const cases=[0,1].map(i=>({input:null,person:null,exposes:null,limits:null,...from.cases?.[i],...given[i]}));

  const type=()=>['conversation','project'].includes(s.contract?.type)?s.contract.type:project?'project':'conversation';
  const s=known(from,source);s.design=design??null;
  const use=using({...flow,call,open},()=>s);
  const done=(why,winner=null,proposal=false)=>({mode,type:type(),form,proposal,original:original??null,idea:idea??null,why,steps:s.steps,diagnosis:s.diagnosis,rounds:s.rounds,replacements:s.replacements,before:s.before,design:s.design,
    contract:s.contract&&bare(s.contract),contrast:s.contrast,cases,versions:s.versions,winner});
  const p=paired(s,{call,mode,previous,noun:'flow',field:'flow',ends:true,original,person,decisions,cases,length:sizeOf,done,shortcut,kind:type,
    text:flow=>typeof flow==='string'?flow:JSON.stringify([...flow].sort((a,b)=>a.path<b.path?-1:1)), brief:use.brief,
    lined:line=>[use.lined(line),{line}],
    proposal:()=>({...use.design,source:creating?{form,idea,...(project?{files}:{})}: {type:type(),flow:source,contract:bare(s.before)}}),
    from:()=>({cases:cases.map(c=>({...c}))}),
    read:async(name,i,flow,from)=>{
      const alone=v=>({...v.cases[i],name:v.name+'-'+(i+1),flow:v.flow});
      return measure({name,...await use.read(name,flow,cases[i],from&&alone(from),s.versions.filter(v=>v.cases).map(alone))});
    },
    compare:use.compare,
    look:(id,i,source,v,lost)=>use.look(id,cases[i],source,v,lost),
    diagnosing:(best,tried)=>fill('DIAGNOSE-PAIR-FLOW',{material:JSON.stringify({type:type(),flow:typeof best.flow==='string'?best.flow:JSON.stringify(best.flow),...(person?{person}:{}),...(decisions?{decisions}:{}),contract:bare(s.contract),
      cases:cases.map((c,i)=>{const v=best.cases[i];return {private_account:c.person,exposes:c.exposes,limits:c.limits,...use.shown(v.run,best.flow,'flow'),judgment:v.own,goal_met:v.goal,failed:v.failed}}),history:tried})}),
    repair:(name,first,flow,context)=>first?use.write('draft-'+name,'CHANGE-FLOW',flow,context,{mode:'correct'}):use.write('final-'+name,'FINAL-DRAFT-FLOW',flow,context),
    distill:use.distill,
    begin:(name,line,still_missing)=>use.write('draft-'+name,'CHANGE-FLOW',start??'',briefing({creating,idea,person,design:s.design,diagnosis:s.diagnosis,...(line?{line:line.line,still_missing}:{})}),{mode:creating?'create':'redesign'})});

  if(creating&&!design&&!await p.propose())return p.proposal();
  if(!creating&&!design)s.contract=s.before=await use.contract(person);
  if(mode==='redesign'&&!design&&!await p.propose())return p.proposal();
  if(s.design)p.agree();
  if(!cases.every(isCase)){
    const made=parsed(await call('prepare','medium',fill('PREPARE-PAIR-FLOW',{material:JSON.stringify({type:type(),flow:s.authority,contract:bare(s.contract),cases:cases.map(c=>isCase(c)?{input:c.input,person:c.person,...(c.later!==undefined?{later:c.later}:{})}:null),
      ...(project&&s.design?{project:start}:{}),...(around.length?{other_files:around}:{})})})));
    if(made.cases?.length!==2)throw Error('Unreadable preparation');
    s.contrast={decision:made.decision,contrast:made.contrast};
    cases.forEach((c,i)=>{const m=made.cases[i];Object.assign(c,{exposes:m.exposes??null,limits:m.limits??null},isCase(c)?{}:{input:m.input,person:m.person,...(m.later!==undefined?{later:m.later}:{})})});
    if(!cases.every(isCase))throw Error('The preparation returned no case');
  }
  return p.start();
}
