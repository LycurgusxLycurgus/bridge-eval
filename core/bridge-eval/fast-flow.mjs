import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {fastFlow} from '../overkill/fast-flow.mjs';
import {session,filed,command,cell,sign,status,agreement,found,spent,contractLines,doubts,FLOW_HELP} from './fast.mjs';

// Bridge-eval Lite for flows: Overkill Fast for flows, with one line tried first, whole specialists on the calls that decide, projects run in fresh copies and a full report.

// Every file of a folder by its path from there. git's own folder and links stay out.
const names=(dir,base=dir)=>fs.readdirSync(dir,{withFileTypes:true}).filter(e=>e.name!=='.git').flatMap(e=>{
  const at=path.join(dir,e.name);
  return e.isDirectory()?names(at,base):e.isFile()?[path.relative(base,at).replaceAll('\\','/')]:[];
});
function read(dir,name){
  const bytes=fs.readFileSync(path.join(dir,name));
  try{const content=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes).replaceAll('\r\n','\n');if(!content.includes('\0'))return {path:name,content}}catch{}
  return {path:name,content:`(not text, ${bytes.length} bytes)`,text:false};
}
const LOADED=/^(AGENTS|CLAUDE)(\.override)?\.md$/i, under=(name,at)=>at===''||name===at||name.startsWith(at+'/');
// The flow is every file of the project, or only the files and folders in chosen. around names the rest.
export function filesOf(dir,chosen){
  const all=names(dir), at=chosen?.map(c=>path.posix.normalize(c.replaceAll('\\','/')).replace(/\/$/,'').replace(/^\.$/,''));
  const missing=at?.findIndex(c=>!all.some(n=>under(n,c)))??-1;
  if(missing>=0)throw Error('No such file in the project: '+chosen[missing]);
  const mine=n=>!at||at.some(c=>under(n,c)), around=all.filter(n=>!mine(n)), loaded=around.find(n=>LOADED.test(n));
  if(loaded)throw Error('The agent loads '+loaded+' by itself. Add it to flow');
  const files=all.filter(mine).map(n=>read(dir,n)), odd=files.find(f=>f.text===false);
  if(odd)throw Error('Not a text file: '+odd.path+'. '+(at?'Leave it out of flow':'Name in flow the files the flow is made of, and the rest is copied as it is'));
  return {files,around};
}

// A fresh copy outside every repository, with the rest of the project byte for byte. Its first commit is where the changes are counted from.
function copied(files,from,around){
  const dir=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'flow-')),'project'), taken=new Set(around.map(n=>n.toLowerCase()));
  fs.mkdirSync(dir);
  const place=name=>{
    const to=path.resolve(dir,name);
    if(!to.startsWith(dir+path.sep)||path.relative(dir,to).split(path.sep).some(p=>p.toLowerCase()==='.git'))throw Error('Outside the project: '+name);
    fs.mkdirSync(path.dirname(to),{recursive:true});return to;
  };
  for(const f of files){
    if(taken.has(path.posix.normalize(f.path.replaceAll('\\','/')).toLowerCase()))throw Error('This version would replace a file outside the flow: '+f.path+'. Add it to flow and run in a new folder');
    fs.writeFileSync(place(f.path),f.content);
  }
  for(const n of around)fs.copyFileSync(path.join(from,n),place(n));
  git(dir,'init','-q');git(dir,'config','user.name','Project');git(dir,'config','user.email','project@example.invalid');git(dir,'add','-A','-f');git(dir,'commit','-q','--allow-empty','-m','Start');
  return dir;
}
function git(cwd,...args){
  const p=spawnSync('git',['-c','user.name=Project','-c','user.email=project@example.invalid','-c','core.autocrlf=false','-c','core.quotePath=false','-c','commit.gpgsign=false',...args],{cwd,encoding:'utf8',maxBuffer:1<<28,env:{...process.env,...git.env}});
  if(p.status!==0)throw Error('git '+args[0]+': '+(p.error?.message??p.stderr));
  return p.stdout;
}

// Runs each version of a project in its own copy, in one continuing session of the host. A finished version answers again for free.
// An interrupted one starts over in a new copy, because its files stopped half way. Its old replies are set aside.
// from and around: the project brought and its files outside the flow.
export function projects(dir,{hosts,hooks},{launch,slot,calls},from,around=[]){
  const host={...hosts.medium,clean:'project',refusals:'report'};
  const digest=x=>createHash('sha256').update(x).digest('hex'), rest=around.length?[around.map(n=>[n,digest(fs.readFileSync(path.join(from,n)))])]:[];
  const open=async(name,files,fromState)=>{
    const kept=path.join(dir,name+'.project.json'),fingerprint=digest(JSON.stringify([host,files,...(fromState?[fromState]:[]),...rest]));
    const saved=fs.existsSync(kept)?JSON.parse(fs.readFileSync(kept,'utf8')):null;
    if(saved&&saved.fingerprint!==fingerprint)throw Error('The project of a saved run changed: '+name);
    if(!saved)for(const f of fs.readdirSync(dir).filter(f=>new RegExp(`^(answer|person)-${name}-\\d+\\.json$`).test(f))){
      fs.mkdirSync(path.join(dir,'interrupted'),{recursive:true});
      fs.renameSync(path.join(dir,f),path.join(dir,'interrupted',Date.now()+'-'+f));
    }
    let place,base;
    if(!saved&&fromState){
      const state=path.join(dir,'states',fromState.version+'-'+fromState.conversation), meta=JSON.parse(fs.readFileSync(state+'.json','utf8'));
      if(!fs.lstatSync(path.join(state,'.git')).isDirectory())throw Error('Saved state has no real .git folder');
      place=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'flow-')),'project');fs.cpSync(state,place,{recursive:true});base=meta.base;
      const taken=new Set(around.map(n=>n.toLowerCase()));
      for(const f of [...fromState.files,...files]){const at=path.resolve(place,f.path);if(!at.startsWith(place+path.sep)||path.relative(place,at).split(path.sep).some(x=>x.toLowerCase()==='.git')||taken.has(f.path.toLowerCase()))throw Error('Outside the project: '+f.path)}
      for(const f of fromState.files)if(!files.some(x=>x.path===f.path))fs.rmSync(path.join(place,f.path),{force:true});
      for(const f of files)if(fromState.files.find(x=>x.path===f.path)?.content!==f.content){const at=path.join(place,f.path);fs.mkdirSync(path.dirname(at),{recursive:true});fs.writeFileSync(at,f.content)}
    }else if(!saved){place=copied(files,from,around);base=git(place,'rev-parse','HEAD').trim()}
    const starting=saved?.starting??files.map(f=>read(place,f.path)),left=[];let held,conversation=fromState?.conversation??1,hookSession=randomUUID();
    const changes=()=>{const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'flow-index-'));try{git.env={GIT_INDEX_FILE:path.join(tmp,'index')};git(place,'add','-A','-f');return {diff:git(place,'diff','--cached','--no-renames',base),touched:git(place,'diff','--cached','--no-renames','--name-only','-z',base).split('\0').filter(Boolean)}}finally{git.env=undefined;fs.rmSync(tmp,{recursive:true,force:true})}};
    return {
      async say(id,text){
        let prompt=text;
        const replay=path.join(dir,'replay',id+'.txt');if(saved&&hooks&&fs.existsSync(replay))prompt=fs.readFileSync(replay,'utf8');
        if(hooks&&place){
          const file=path.join(place,'.codex','hooks.json');
          if(fs.existsSync(file)){
            const config=JSON.parse(fs.readFileSync(file,'utf8')),context=[];
            for(const event of [...(!held?['SessionStart']:[]),'UserPromptSubmit'])for(const group of config.hooks?.[event]??[])for(const hook of group.hooks??[]){
              const input={cwd:place,session_id:hookSession,hook_event_name:event,...(event==='SessionStart'?{source:'startup'}:{prompt:text})};
              // An installed hook names the folder it was installed in. In the trial that folder is this copy.
              const command=from?[path.resolve(from),path.resolve(from).replaceAll('\\','/')].reduce((c,at)=>c.replaceAll(at+'/',place.replaceAll('\\','/')+'/').replaceAll(at+path.sep,place+path.sep),hook.command):hook.command;
              const result=spawnSync(command,{cwd:place,shell:true,input:JSON.stringify(input),encoding:'utf8',timeout:30000,windowsHide:true});
              if(result.error||result.status!==0)throw Error('Hook failed: '+hook.command+' '+(result.error?.message??result.stderr));
              if(result.stdout.trim()){const said=JSON.parse(result.stdout),extra=said.hookSpecificOutput?.additionalContext;if(extra)context.push(extra);if(said.systemMessage)console.error(`A hook of ${name} says: ${said.systemMessage}`)}
            }
            if(context.length)prompt='<hook_context>\n'+context.join('\n\n')+'\n</hook_context>\n\n'+text;
          }
        }
        const r=await slot(()=>launch(id,host,prompt,place??dir,fingerprint,undefined,held,place?[path.join(place,'.git')]:undefined));
        if(!r.session)throw Error('The host returned no session to continue: '+id);
        held=r.session;
        calls.push({id,model:[host.model,host.effort].filter(Boolean).join(' '),tokens:r.tokens??null,seconds:r.seconds??null,denied:r.denials});
        return {text:r.text,commands:r.commands??[]};
      },
      async fresh(){
        held=undefined;conversation++;hookSession=randomUUID();
        if(saved){const change=saved.left?.[left.length];left.push(change);return {changes:change}}
        const change=changes().diff,state=path.join(dir,'states',name+'-'+conversation);fs.mkdirSync(path.dirname(state),{recursive:true});fs.cpSync(place,state,{recursive:true});fs.writeFileSync(state+'.json',JSON.stringify({base}));left.push(change);return {changes:change};
      },
      async end(){
        if(saved)return {starting,diff:saved.diff,files:saved.files};
        // Ignored files count too, and outside the flow only what changed is kept.
        const {diff,touched}=changes();
        const ended={starting,diff,files:[...new Set([...files.map(f=>f.path),...touched])].filter(n=>fs.statSync(path.join(place,n),{throwIfNoEntry:false})?.isFile()).map(n=>read(place,n))};
        fs.writeFileSync(kept,JSON.stringify({fingerprint,place,left,...ended},null,1));
        return ended;
      },
    };
  };
  open.resumes=true;return open;
}

const fenced=(text,kind='text')=>{const bar='`'.repeat(Math.max(3,...[...String(text).matchAll(/`+/g)].map(m=>m[0].length))+1);return [bar+kind,String(text).trimEnd(),bar]};
// A project is shown by the files that differ from the one the person brought.
export function flowLines(flow,original){
  if(typeof flow==='string')return fenced(flow);
  const before=Array.isArray(original)?original:[],changed=flow.filter(f=>before.find(b=>b.path===f.path)?.content!==f.content),gone=before.filter(b=>!flow.some(f=>f.path===b.path));
  return [...changed.flatMap(f=>['`'+f.path+'`','',...fenced(f.content),'']),...gone.map(f=>`Delete \`${f.path}\`: this version works without it.`),...(changed.length||gone.length?[]:['The project as it was brought.'])];
}
export const runLines=v=>[...v.run.turns.flatMap(t=>[...(t.fresh?['### A new conversation','']:[]),`**${t.who}**`,'',...(t.commands??[]).flatMap(c=>[...fenced(`$ ${c.command}\n${c.output??''}\n(exit ${c.exit??'unknown'})`),'']),...String(t.text).split('\n').map(l=>'> '+l),'']),
  `Ended: ${v.run.state}.`,...('diff' in v.run?['','Changes to the project:','',...(v.run.diff.trim()?fenced(v.run.diff,'diff'):['none'])]:[])];

// A version tried only from where its change could begin to matter.
export const inPart=v=>v.tried?['',`### Tried in part: ${v.name}`,'',`From conversation ${v.tried.from}, over what ${v.tried.source} left. ${v.tried.why}`,'',`- Tried now: ${v.tried.selected.join(', ')||'none'}.`,`- Carried over from ${v.tried.source}: ${v.tried.carried.join(', ')||'none'}.`]:[];

export const closing=calls=>{const refused=calls.filter(c=>c.denied);return [...(refused.length?['','Commands the host refused: '+refused.map(c=>`${c.denied} in ${c.id}`).join(', ')+'.']:[]),...spent(calls)]};
export const outside=r=>r.around?['',`The project has ${r.around} more files outside the flow. Each run had them unchanged in its copy. They do not count in the size, and no model received them unless a run changed or read them.`]:[];

export function render(name,r,calls){
  const w=r.winner,out=['# '+name,'',(r.type==='project'?'A project. ':'A conversation. ')+r.why,...(r.steps.length?['',`Path: ${r.steps.join(' → ')}.`]:[])];
  out.push(...outside(r));
  const agent=v=>calls.filter(c=>new RegExp(`^answer-${v.name}-\\d+$`).test(c.id)),spentBy=v=>agent(v).some(c=>c.tokens==null)?'unknown':agent(v).reduce((n,c)=>n+c.tokens,0);
  if(w){
    out.push('',`Winner: ${w.name}, ${w.length} characters. The goal is ${w.goal?'met':'missed'}. It was run once with one person, so this shows what the flow did here, not how often it will.`,
      ...(w.failed.length?['','Still failing:','',...w.failed.map(f=>`- ${f.id}: ${cell(f.evidence)}`)]:[]));
    if(w.shown)out.push('',`Compared with the ${w.under==='agreed'?'agreed result':'original'}, the line ${w.differences.length?'does not say this:':'leaves nothing out.'}`,'',...w.differences.map(d=>`- ${cell(d.source)||'(new)'}: ${cell(d.consequence)}`));
    out.push('','## The flow to use','',...flowLines(w.flow,r.original));
  }
  if(r.design)out.push('',...agreement(r));
  if(r.versions.length)out.push('','## Versions','',"Marks: goal parts, then rules. An agreed result has its own contract, so its marks cannot be compared with the original's. Size decides only between versions of equal quality. Tokens and commands are what the agent used in this one run, and decide nothing.",'',
    '| Version | Judged by | Size | Goal | Failed | Marks | Agent tokens | Commands |','|---|---|---:|---|---|---|---:|---:|',
    ...r.versions.map(v=>`| ${v.name} | `+(v.own?`${v.under==='agreed'?'agreed result':'original promise'} | ${v.length} | ${v.goal?'met':'missed'} | ${v.failed.map(f=>f.id).join(', ')||'nothing'} | ${v.own.parts.map(sign).join('')} ${v.own.rules.map(sign).join('')} | ${spentBy(v)} | ${v.run.turns.reduce((n,t)=>n+(t.commands?.length??0),0)} |`:
      `on paper | ${v.length} | not run | its meaning changed | | | |`)));
  out.push(...r.versions.flatMap(doubts),...found(r.diagnosis));
  if(r.contract){
    const under=r.versions.findLast(v=>v.own)?.under;
    out.push('','## What was judged',...status('The flow',{...r.contract,defects:r.contract.defects??[],proofs:r.versions.filter(v=>v.own&&v.under===under).map(v=>({version:v.name,parts:v.own.parts,rules:v.own.rules}))}));
  }
  if(r.design&&r.before)out.push('','## How the original was read','',r.before.goal,'',...contractLines(r.before),...(r.before.defects?.length?['','Conflicts and gaps:','',...r.before.defects.map(d=>'- '+d)]:[]));
  if(r.case)out.push('','## The person','',...fenced(r.case.person),...(r.case.limits?['',`What this case cannot show: ${r.case.limits}`]:[]));
  if(r.type==='project'&&!r.case?.later?.length)out.push('','No fresh conversation was tried.');
  for(const v of r.versions){
    out.push(...inPart(v));
    if(v!==w)out.push('',`## Flow: ${v.name}`,'',...flowLines(v.flow,r.original));
    if(v.run)out.push('',`## Run: ${v.name}`,'',...runLines(v));
  }
  return [...out,...closing(calls)].join('\n')+'\n';
}

// plan: {name, mode?, original or project or idea, flow?, person?, decisions?, previous?, design?, case?, line?, hosts:{medium,large}, registry?, limit?, atOnce?}.
// project: the folder of an installed flow, read from the folder of the plan. flow: the files and folders in it that are the flow, when the project
// holds more than that. The rest is copied unchanged and only what a run changes there is shown. To create inside a project, bring idea and project; an empty folder starts from nothing.
export const optimize=(plan,dir,env,base)=>launched(fastFlow,render,200,plan,dir,env,base);
// The same launch for Fast and Max: the project and its copies, the saved calls, the winner's files and the report.
export async function launched(work,render,limit,plan,dir,env,base=path.dirname(path.resolve(dir))){
  const {mode,idea,person,decisions,previous,design,case:scene,cases}=plan,from=plan.project&&path.resolve(base,plan.project),{files,around}=from?filesOf(from,plan.flow):{};
  if(plan.flow&&!from)throw Error('flow names files of a project. Bring the project too');
  const live=session(plan,dir,env,limit,FLOW_HELP),{calls,call,shortcut}=live;
  const result=await work({mode,idea,person,decisions,previous,design,case:scene,...(cases?{cases}:{}),around,shortcut,call,open:projects(dir,plan,live,from,around),...(mode==='create'?{files}:{original:files??plan.original})});
  if(Array.isArray(result.winner?.flow)){
    // The files of the winning flow, ready to compare with the ones in use. The rest of the project is never copied here.
    const to=path.join(dir,'winner');fs.rmSync(to,{recursive:true,force:true});
    for(const f of result.winner.flow){const at=path.join(to,f.path);fs.mkdirSync(path.dirname(at),{recursive:true});fs.writeFileSync(at,f.content)}
  }
  return filed(plan,dir,{...result,around:around?.length?around.length:undefined},calls,render);
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  await command(optimize,plan=>'Overkill fast for flows with specialists and one line tried first. An agent uses each version with one person, and the whole run is judged. It diagnoses, then corrects, redesigns or optimizes, and creates from an idea. It launches at most '+(plan.limit??200)+' calls and usually stops much earlier. It comes back with a proposal only when it has something to ask.');
