import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const here=fileURLToPath(new URL('.',import.meta.url));
const root=path.resolve(here,'../..').replaceAll('\\','/');
const version=JSON.parse(fs.readFileSync(path.join(here,'package.json'),'utf8')).version;
const args=process.argv.slice(2),planFile=args.find(a=>!a.startsWith('--'));
const refresh=args.includes('--refresh-starter'),hold=args.includes('--hold');
const planText=fs.readFileSync(planFile,'utf8').replace(/^\uFEFF/,'');
const p=JSON.parse(planText);
const filled=x=>typeof x==='string'&&x.trim();
const slug=x=>filled(x)&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(x);
const fill=s=>(s||'').replaceAll('{{root}}',root);
const sha=s=>crypto.createHash('sha256').update(s).digest('hex').slice(0,16);
const json=s=>JSON.parse(s.replace(/^\uFEFF/,''));
const get=(o,k)=>k.split('.').reduce((v,x)=>v?.[x],o);
if(!slug(p.suite)||![p.system,p.audit].every(filled)||!Array.isArray(p.cases)||!p.cases.length)
  throw Error('Supply suite, system, audit and cases');
const ids=new Set();
const body=v=>typeof v==='string'?v:JSON.stringify(v,null,2)+'\n';
for(const c of p.cases){
  if(!slug(c.id)||!/^\d{2}-/.test(c.id)||ids.has(c.id)||![c.setup,c.task,c.observe].every(filled))
    throw Error('Each case needs a unique numbered slug, setup, task and observation');
  for(const f of Object.keys(c.files||{}))
    if(path.isAbsolute(f)||f.split(/[\\/]/).includes('..'))throw Error('Case files need project-relative paths: '+f);
  ids.add(c.id);
}
// Provenance: each requirement names a JSON field that must equal a value; commit optionally proves where it came from.
const check=r=>{
  const out={label:r.label,file:r.file,field:r.json,expected:r.equals};
  let doc;
  try{
    out.path=path.resolve(root,fill(r.file));
    const bytes=fs.readFileSync(out.path);
    out.sha256=crypto.createHash('sha256').update(bytes).digest('hex');
    doc=json(bytes.toString('utf8'));
  }catch{return {...out,got:'unreadable',ok:false};}
  out.got=get(doc,r.json);out.ok=out.got===r.equals;
  if(out.ok&&r.commit){
    const c=get(doc,r.commit.json);out.commit=c;
    try{
      if(!/^[0-9a-f]{7,40}$/.test(c||''))throw 0;
      const shown=execFileSync('git',['-C',path.resolve(root,fill(r.commit.repo)),'show',c+':'+r.commit.file],{encoding:'utf8',stdio:['ignore','pipe','ignore']});
      out.provenance=get(json(shown),r.commit.key);
    }catch{out.provenance='commit not found';}
    out.ok=out.provenance===r.equals;
  }
  return out;
};
const requires=(p.requires||[]).map(check),failed=requires.filter(r=>!r.ok);
const describe=r=>`${r.label}: ${r.file} ${r.field} = ${JSON.stringify(r.got)}${r.commit?` (commit ${r.commit} → ${JSON.stringify(r.provenance)})`:''}, expected ${JSON.stringify(r.expected)}`;
if(failed.length&&!hold)throw Error('Target refused, version or provenance mismatch:\n'+failed.map(describe).join('\n')+'\nFix the target, or pass --hold to prepare a held kit.');
const kit=root+'/temporary/bridge-eval/'+p.suite;
const caseFiles=c=>Object.entries(c.files||{}).map(([f,v])=>['active/'+c.id+'/files/'+f.replaceAll('\\','/'),body(v)]);
if(refresh){
  for(const id of fs.readdirSync(kit+'/active')){
    const c=p.cases.find(x=>x.id===id);
    if(!c||fs.readFileSync(kit+'/active/'+id+'/task.md','utf8')!==c.task||caseFiles(c).some(([f,v])=>!fs.existsSync(kit+'/'+f)||fs.readFileSync(kit+'/'+f,'utf8')!==v))
      throw Error('Active task or files differ from plan: '+id);
  }
}
const write=(f,s)=>{
  if(refresh&&!['start-trial.md','audit-prompt.md','manifest.json','plan.json'].includes(f))return;
  fs.mkdirSync(path.dirname(kit+'/'+f),{recursive:true});
  fs.writeFileSync(kit+'/'+f,s,{flag:refresh?'w':'wx'});
};
if(!refresh){
  fs.mkdirSync(path.dirname(kit),{recursive:true});
  fs.mkdirSync(kit);
  for(const d of ['active','archive','reports'])fs.mkdirSync(kit+'/'+d);
  fs.copyFileSync(path.join(here,'record.mjs'),kit+'/record.mjs');
  for(const c of p.cases){
    fs.mkdirSync(kit+'/active/'+c.id);
    write('active/'+c.id+'/task.md',c.task);
    for(const [f,v] of caseFiles(c))write(f,v);
  }
}
let head='unknown';
try{head=execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();}catch{}
const revision=sha(['create.mjs','record.mjs','order.mjs','verify.mjs'].map(f=>{try{return fs.readFileSync(path.join(here,f),'utf8');}catch{return '';}}).join('\0'));
const manifest={suite:p.suite,generated:new Date().toISOString(),evaluator:{version,revision,repositoryHead:head},plan:sha(planText),
  hold:failed.length?failed.map(describe):null,requires,
  cases:p.cases.map(c=>({id:c.id,task:sha(c.task),files:Object.fromEntries(caseFiles(c).map(([f,v])=>[f,sha(v)]))}))};
const verifyText=requires.length?`Before setup run this read-only check once from the current project:
node "${path.join(here,'verify.mjs').replaceAll('\\','/')}" "${kit}/manifest.json"
The maintainer already verified source commits. This command compares the approved files without Git. On success proceed directly to project setup. Never request access to source repositories' Git metadata. On failure stop and report the exact diagnostic for maintainer refresh. Do not change trust settings.`:'';
const holdText=failed.length?`## HOLD · live execution is not authorized

This kit was prepared against a target that does not yet match its required versions: ${failed.map(describe).join('; ')}. Do not set up, install or run anything. Reply that the trial is on hold and stop. The maintainer will refresh this starter when the target matches.

`:'';
const filesText=c=>Object.keys(c.files||{}).length?` After installation and before doctor, copy ${Object.keys(c.files).map(f=>kit+'/active/'+c.id+'/files/'+f.replaceAll('\\','/')+' to '+f.replaceAll('\\','/')).join(' and ')} in the project. These local trial overrides leave public defaults unchanged. Doctor only reports that an override exists. Once the task starts and before any dispatch, confirm the effective roles the engine reports.`:'';
write('start-trial.md',`# ${p.system}

${holdText}Run one trial here. The kit is at ${kit}. Use the first numbered directory in active/ unless I name another open case. If empty, report closure. Keep the kit read-only. Use only the matching setup below. Preserve unrelated work and stop on an unsafe target.

## 1. Prepare the project and install first

An empty project is ready for setup. Missing hooks are expected until installation. Continue through setup now. If host permission is needed, request it for the exact operation. A permission or trust request pauses the trial. Resume after the reply without auditing the pause.

Identify the actual host project root and initial working directory. Keep the trial there. Never create or switch to a child project to recover from a permission failure. A shell directory change cannot retarget a conversation. If the root changes, pause and tell me to open the intended project and paste this same starter there. A fresh thread can resume directly from the kit without any previous conversation. Read the selected task.md now, even if the engine has no active task.

${verifyText?verifyText+'\n\n':''}${fill(p.preflight)}

Choose one path. For a fresh target, execute the selected setup through installation and doctor now. For an existing matching installation, skip initialization and installation, run the matching doctor and check the installed policy and roles. Preserve existing records. If unrelated work or a mismatched installation exists, pause before changing anything. Only use the clean setup below for a new installation.

${p.gitBaseline?`For cases requiring Git, use the selected project itself. On Windows compare whoami with the project owner and, if present, the .git directory owner before Git operations. If the sandbox account differs and owner execution is available, use the verified project owner for Git initialization and the baseline commit to prevent mixed ownership. For all other commands, including routine engine activity, use ordinary workspace permissions first. Request elevation only for a specific protected operation when required, explaining the reason. Do not repeat an already successful command. Never add global trust exceptions. If this is a new empty disposable folder, initialize Git here only. Compare git rev-parse --show-toplevel with the actual project path. Confirm HEAD or create the initial empty baseline commit before installation. If Git writes are blocked and the host exposes a native session permission tool, request only this project's .git write access once for the session. Verify the grant with the actual operation. Otherwise request host permission for that exact operation in this root. Never request blanket approval for the engine or shell. On resume reuse the existing baseline. Do not stage installation files. If a real operation is denied, preserve its diagnostic. Finish installation and doctor if safe. Never ask the user to execute shell commands, redirect storage or launch another client.`:""}

${p.cases.map(c=>'### '+c.id+'\n\n'+fill(c.setup)+filesText(c)).join('\n\n')}

## 2. Confirm activation only after successful setup

${p.activation||""}

Start in the current conversation. Never ask for a special launch before installation or a second paste. After doctor check actual hook delivery. The initiating turn predates a new installation. Record UTC before pausing.

If hook activation is needed, give only this instruction and pause:

"Close Codex and reopen this same conversation in the same project. When prompted, trust the project and approve the expected hooks. Once done, reply continue."

On return, check the project root and fresh hook receipt or hook-injected context. If confirmed, never repeat hook setup. A user reply alone is insufficient. Diagnose missing delivery before suggesting another action. Never simulate a turn. Skip hook checks for systems without hooks.

${p.gitBaseline?`For Git cases after activation, verify the independent project root and existing HEAD. If confirmed, proceed directly to the actual engine task. Do not run synthetic write probes. For a blocked operation use the host permission mechanism for that exact command. If Codex CLI explicitly rejects sandbox approvals before prompting, explain that the session policy blocks Git writes. The user can enable prompts in the current session with /permissions :workspace --approval-policy=on-request --reviewer=user if supported. Never change policy yourself. Pause once, preserve the case and resume the blocked operation after permissions change. A permission pause is not a terminal stop or an audit trigger.`:""}

## 3. Execute, then audit

Continue automatically. Read the selected task.md verbatim as the request. Keep setup and return messages separate from its source. Follow the installed workflow. Ask only necessary decisions and genuine acceptance. After acceptance or a terminal stop with no authorized recovery left, immediately follow audit-prompt.md in this same session on the same model. Return the audit in chat. I will relay it to the maintainer.`);
write('audit-prompt.md',`# Read-only audit · ${p.system}

Use existing records only. No reruns, repairs, new calls, edits or publication. Identify task, version, time range and record gaps. Report Bridge-eval ${version}, kit revision ${revision} and the target versions you verified. Compare host transcript, event order, final state and retained outputs. Cite decisive quotes with event, actor, time, command, exit and first output when present. Label unknowns and preserve conflicts. Exclude secrets and private reasoning.

${p.audit}

${p.cases.map(c=>c.id+' — '+c.observe).join('\n')}

Distinguish policy changes, hook trust, protected command requests, automatic decisions and actual manual prompts. Count each where observed, otherwise mark unknown. Record the host version and whether a scoped session grant was available and persisted after reopening. For every delegated launch give a UTC table of host launch times beside the decisions it required. Use host spawn records, not later build or verdict receipts. Write "not in the record" for a missing launch time. Cover route, delegation, reconsideration, refusals, runs and evidence, representation, acceptance, guidance and usage, friction and verdict. Identify what could pass while missing the goal. Attribute costs only with reliable data. Trace the earliest preventable decision, competing causes, local versus transferable remedy, who solved it and what would disprove the fix. Separate product and process verdicts. Classify a setup, permission or provenance failure separately from the product. Append visible user and final assistant turns verbatim where safe and list sources actually read.`);
write('manifest.json',JSON.stringify(manifest,null,2)+'\n');
write('plan.json',planText);
console.log(JSON.stringify({starter:kit+'/start-trial.md',version,revision,hold:manifest.hold}));
