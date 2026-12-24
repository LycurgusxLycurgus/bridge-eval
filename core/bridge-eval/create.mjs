import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {checkHost,tiers,SCOPES} from './hosts.mjs';
import {environmentStep,needsOf} from './environment.mjs';
const here=fileURLToPath(new URL('.',import.meta.url));
const root=path.resolve(here,'../..').replaceAll('\\','/');
const version=JSON.parse(fs.readFileSync(path.join(here,'package.json'),'utf8')).version;
const args=process.argv.slice(2),planFile=args.find((a,i)=>!a.startsWith('--')&&!['--kind','--var'].includes(args[i-1]));
const refresh=args.includes('--refresh-starter'),hold=args.includes('--hold');
const kindArg=args.includes('--kind')?args[args.indexOf('--kind')+1]:null;
const KINDS={
  backend:'Pure backend. Judge the result programmatically, without a browser or computer use.',
  fullstack:'Fullstack. Judge the result through the working interface and the behavior behind it. Confirm a browser or computer-use instrument before the task; a missing instrument is a setup gap, never a product failure.',
  custom:'Custom. The plan states why neither standard kind fits. Judge by the observation the plan names.'};
if(kindArg!==null&&!KINDS[kindArg])throw Error('--kind must be backend, fullstack or custom');
const planText=fs.readFileSync(planFile,'utf8').replace(/^\uFEFF/,'');
const p=JSON.parse(planText);
const filled=x=>typeof x==='string'&&x.trim();
const slug=x=>filled(x)&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(x);
const sha=s=>crypto.createHash('sha256').update(s).digest('hex').slice(0,16);
const json=s=>JSON.parse(s.replace(/^\uFEFF/,''));
const get=(o,k)=>k.split('.').reduce((v,x)=>v?.[x],o);
if(!slug(p.suite)||![p.system,p.audit].every(filled)||!Array.isArray(p.cases)||!p.cases.length)
  throw Error('Supply suite, system, audit and cases');
const needs=needsOf(p);
const kit=root+'/temporary/bridge-eval/'+p.suite;
// Plan variables name paths outside this checkout, e.g. {{systems}}. --var name=value overrides the
// plan's default; a refresh reuses the values recorded in the kit manifest.
const priorVars=(()=>{try{return json(fs.readFileSync(kit+'/manifest.json','utf8')).vars||{};}catch{return {};}})();
const cliVars=Object.fromEntries(args.flatMap((a,i)=>a==='--var'?[args[i+1].split(/=(.*)/s).slice(0,2)]:[]));
const vars={...(p.vars||{}),...(refresh?priorVars:{}),...cliVars};
for(const [k,v] of Object.entries(vars))if(!/^[a-z][a-z0-9]*$/.test(k)||['root','kit','candidate','case','taskfile','project','observe','evaluator','evidence','scratch','scope'].includes(k)||!filled(v))throw Error('Invalid plan variable: '+k);
const base=s=>{let t=(s||'').replaceAll('{{root}}',root).replaceAll('{{kit}}',kit).replaceAll('{{evaluator}}',here.replaceAll('\\','/').replace(/\/$/,''));
  for(const [k,v] of Object.entries(vars))t=t.replaceAll('{{'+k+'}}',v.replaceAll('{{root}}',root));return t;};
const auto=p.automation||null;
const repairSource=auto?.repair?.source?path.resolve(root,base(auto.repair.source)).replaceAll('\\','/'):null;
// {{root}} and {{kit}} expand now. {{candidate}} is the system copy under test: the repair source
// for a manual starter, the current candidate folder for an automated attempt.
const fill=(s,keep)=>{
  let t=base(s);
  if(!keep&&t.includes('{{candidate}}')){
    if(!repairSource)throw Error('{{candidate}} needs automation.repair.source');
    t=t.replaceAll('{{candidate}}',repairSource);
  }
  if(!keep)t=t.replaceAll('{{scratch}}','a separate empty scratch folder beside this project');
  return t;
};
const ids=new Set();
const body=v=>fill(typeof v==='string'?v:JSON.stringify(v,null,2)+'\n',true);
for(const c of p.cases){
  if(!slug(c.id)||!/^\d{2}-/.test(c.id)||ids.has(c.id)||![c.setup,c.task,c.observe].every(filled))
    throw Error('Each case needs a unique numbered slug, setup, task and observation');
  if(c.kind!==undefined&&!KINDS[c.kind])throw Error('Case kind must be backend, fullstack or custom: '+c.id);
  if(c.kind==='custom'&&!filled(c.rationale))throw Error('A custom case states why neither standard kind fits: '+c.id);
  if(c.scope!==undefined&&!SCOPES.includes(c.scope))throw Error('Case scope must be '+SCOPES.join(' or ')+': '+c.id);
  if(c.scratch!==undefined&&typeof c.scratch!=='boolean')throw Error('Case scratch is true or false: '+c.id);
  for(const f of Object.keys(c.files||{}))
    if(path.isAbsolute(f)||f.split(/[\\/]/).includes('..'))throw Error('Case files need project-relative paths: '+f);
  ids.add(c.id);
}
// The owner chooses the kind of trial. Cases without a kind serve every kind.
const inKit=c=>['active','archive'].some(d=>fs.existsSync(kit+'/'+d+'/'+c.id));
const cases=refresh?p.cases.filter(inKit):kindArg?p.cases.filter(c=>!c.kind||c.kind===kindArg):p.cases;
if(!cases.length)throw Error('No case matches --kind '+kindArg);
if(auto){
  checkHost(auto.trial,'automation.trial');
  checkHost(auto.assessor,'automation.assessor');
  if(auto.permissions?.bypass)throw Error('automation.permissions.bypass is not supported');
  const acc=auto.acceptance||{mode:'automatic'};
  if(!['automatic','owner','standing'].includes(acc.mode)||(acc.mode==='standing'&&!filled(acc.grant)))
    throw Error('automation.acceptance is {mode:"automatic"} (the default), {mode:"owner"} or {mode:"standing",grant:"<the owner\'s own words>"}');
  for(const k of ['maxAttempts','maxLaunches','maxResumes'])
    if(auto[k]!==undefined&&!(Number.isInteger(auto[k])&&auto[k]>0&&auto[k]<=100))throw Error('automation.'+k+' must be a positive integer');
  if(auto.repair){
    checkHost(auto.repair,'automation.repair');
    if(!repairSource||!fs.existsSync(repairSource)||!fs.statSync(repairSource).isDirectory())throw Error('automation.repair.source must be an existing folder');
    if(!cases.every(c=>c.setup.includes('{{candidate}}')))throw Error('With repair, every setup installs from {{candidate}}; otherwise a repair never reaches the retrial');
  }
  if(p.final&&!(filled(p.final.task)&&filled(p.final.observe)&&filled(p.final.setup)))throw Error('final needs setup, task and observe');
  if(p.final?.scope!==undefined&&!SCOPES.includes(p.final.scope))throw Error('final.scope must be '+SCOPES.join(' or '));
  if(p.final&&auto.repair&&!p.final.setup.includes('{{candidate}}'))throw Error('With repair, final.setup installs from {{candidate}}');
}
// Provenance: each requirement names a JSON field that must equal a value; commit optionally proves where it came from.
// With repo and ref the file is read from that Git ref (a release tag) instead of the working tree.
// With repo and clean:true it requires a Git working tree with no uncommitted changes, so a target still being edited stays held.
const check=r=>{
  const repo=r.repo?path.resolve(root,fill(r.repo,true)).replaceAll('\\','/'):null;
  if(r.clean){
    let st;try{st=execFileSync('git',['-C',repo,'status','--porcelain'],{encoding:'utf8',stdio:['ignore','pipe','ignore']});}catch{st=null;}
    const got=st===null?'unreadable':st.trim()?st.trim().split('\n').length+' uncommitted changes':'clean';
    return {label:r.label,repo,clean:true,field:'working tree',expected:'clean',got,ok:got==='clean'};
  }
  const out={label:r.label,file:r.file,field:r.json,expected:r.equals,...(r.ref?{repo,ref:r.ref}:{})};
  let doc;
  try{
    const bytes=r.ref?execFileSync('git',['-C',repo,'show',r.ref+':'+r.file],{stdio:['ignore','pipe','ignore']})
      :fs.readFileSync(out.path=path.resolve(root,fill(r.file,true)));
    out.sha256=crypto.createHash('sha256').update(bytes).digest('hex');
    doc=json(bytes.toString('utf8'));
  }catch{return {...out,got:'unreadable',ok:false};}
  out.got=get(doc,r.json);out.ok=out.got===r.equals;
  if(out.ok&&r.commit){
    const c=get(doc,r.commit.json);out.commit=c;
    try{
      if(!/^[0-9a-f]{7,40}$/.test(c||''))throw 0;
      const shown=execFileSync('git',['-C',path.resolve(root,fill(r.commit.repo,true)),'show',c+':'+r.commit.file],{encoding:'utf8',stdio:['ignore','pipe','ignore']});
      out.provenance=get(json(shown),r.commit.key);
    }catch{out.provenance='commit not found';}
    out.ok=out.provenance===r.equals;
  }
  return out;
};
const requires=(p.requires||[]).map(check),failed=requires.filter(r=>!r.ok);
const describe=r=>r.clean?`${r.label}: ${r.repo} has ${r.got}, expected a clean working tree`:`${r.label}: ${r.ref?r.repo+' at '+r.ref+':':''}${r.file} ${r.field} = ${JSON.stringify(r.got)}${r.commit?` (commit ${r.commit} → ${JSON.stringify(r.provenance)})`:''}, expected ${JSON.stringify(r.expected)}`;
if(failed.length&&!hold)throw Error('Target refused, version or provenance mismatch:\n'+failed.map(describe).join('\n')+'\nFix the target, or pass --hold to prepare a held kit.');
const caseFiles=c=>Object.entries(c.files||{}).map(([f,v])=>['active/'+c.id+'/files/'+f.replaceAll('\\','/'),body(v)]);
const generated=['start-trial.md','audit-prompt.md','manifest.json','plan.json','start-auto.md','assess-prompt.md','repair-prompt.md'];
if(refresh){
  for(const id of fs.readdirSync(kit+'/active')){
    const c=p.cases.find(x=>x.id===id);
    if(!c||fs.readFileSync(kit+'/active/'+id+'/task.md','utf8')!==c.task||caseFiles(c).some(([f,v])=>!fs.existsSync(kit+'/'+f)||fs.readFileSync(kit+'/'+f,'utf8')!==v))
      throw Error('Active task or files differ from plan: '+id);
  }
}
const write=(f,s)=>{
  if(refresh&&!generated.includes(f))return;
  fs.mkdirSync(path.dirname(kit+'/'+f),{recursive:true});
  fs.writeFileSync(kit+'/'+f,s,{flag:refresh?'w':'wx'});
};
if(!refresh){
  fs.mkdirSync(path.dirname(kit),{recursive:true});
  fs.mkdirSync(kit);
  for(const d of ['active','archive','reports'])fs.mkdirSync(kit+'/'+d);
  fs.copyFileSync(path.join(here,'record.mjs'),kit+'/record.mjs');
  for(const c of cases){
    fs.mkdirSync(kit+'/active/'+c.id);
    write('active/'+c.id+'/task.md',c.task);
    for(const [f,v] of caseFiles(c))write(f,v);
  }
}
let head='unknown';
try{head=execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();}catch{}
const revision=sha(['create.mjs','record.mjs','order.mjs','verify.mjs','run.mjs','hosts.mjs','folders.mjs','environment.mjs','fresh.mjs'].map(f=>{try{return fs.readFileSync(path.join(here,f),'utf8');}catch{return '';}}).join('\0'));
const roleOf=r=>Object.fromEntries(tiers(r).map(([s,t])=>[s||'all',{host:t.host,model:t.model,effort:t.effort??null}]));
const manifest={suite:p.suite,generated:new Date().toISOString(),evaluator:{version,revision,repositoryHead:head},plan:sha(planText),
  kind:kindArg||'all',vars,hold:failed.length?failed.map(describe):null,requires,
  automation:auto?{trial:roleOf(auto.trial),assessor:roleOf(auto.assessor),
    repair:auto.repair?{...roleOf(auto.repair),source:repairSource}:null,
    acceptance:auto.acceptance?.mode==='standing'?{mode:'standing',grant:sha(auto.acceptance.grant)}:{mode:auto.acceptance?.mode||'automatic'}}:null,
  cases:cases.map(c=>({id:c.id,kind:c.kind||'any',scope:c.scope||'medium-high',scratch:!!c.scratch,task:sha(c.task),files:Object.fromEntries(caseFiles(c).map(([f,v])=>[f,sha(v)]))}))};
const verifyText=requires.length?`Before setup run this read-only check once from the current project:
node "${path.join(here,'verify.mjs').replaceAll('\\','/')}" "${kit}/manifest.json"
The maintainer already verified source commits. This command compares the approved files without Git. On success proceed directly to project setup. Never request access to source repositories' Git metadata. On failure stop and report the exact diagnostic for maintainer refresh. Do not change trust settings.`:'';
const holdText=failed.length?`## HOLD · live execution is not authorized

This kit was prepared against a target that does not yet match its required versions: ${failed.map(describe).join('; ')}. Do not set up, install or run anything. Reply that the trial is on hold and stop. The maintainer will refresh this starter when the target matches.

`:'';
const filesText=c=>Object.keys(c.files||{}).length?` After installation and before doctor, copy ${Object.keys(c.files).map(f=>kit+'/active/'+c.id+'/files/'+f.replaceAll('\\','/')+' to '+f.replaceAll('\\','/')).join(' and ')} in the project. These local trial overrides leave public defaults unchanged. Doctor only reports that an override exists. Once the task starts and before any dispatch, confirm the effective roles the engine reports.`:'';
const kindText=c=>c.kind?`\n\nTask kind: ${KINDS[c.kind]}${c.kind==='custom'?' Reason: '+c.rationale:''}`:'';
const gitText=p.gitBaseline?`For cases requiring Git, use the selected project itself. On Windows compare whoami with the project owner and, if present, the .git directory owner before Git operations. If the sandbox account differs and owner execution is available, use the verified project owner for Git initialization and the baseline commit to prevent mixed ownership. For all other commands, including routine engine activity, use ordinary workspace permissions first. Request elevation only for a specific protected operation when required, explaining the reason. Do not repeat an already successful command. Never add global trust exceptions. If this is a new empty disposable folder, initialize Git here only. Compare git rev-parse --show-toplevel with the actual project path. Confirm HEAD or create the initial empty baseline commit before installation. If Git writes are blocked and the host exposes a native session permission tool, request only this project's .git write access once for the session. Verify the grant with the actual operation. Otherwise request host permission for that exact operation in this root. Never request blanket approval for the engine or shell. On resume reuse the existing baseline. Do not stage installation files. If a real operation is denied, preserve its diagnostic. Finish installation and doctor if safe. Never ask the user to execute shell commands, redirect storage or launch another client.`:'';
const scratchText=c=>c.scratch?' Run every installer-only check named for the scratch folder in {{scratch}}, a separate folder Bridge-eval created beside this project. Never launch a host, a hook or the task there; the task always runs here.':'';
const environmentText=keep=>environmentStep({needs,activation:fill(p.activation,keep),evaluator:here.replaceAll('\\','/').replace(/\/$/,''),kit});
const setupText=keep=>cases.map(c=>'### '+c.id+'\n\n'+fill(c.setup,keep)+(keep?scratchText(c):'')+filesText(c)+kindText(c)).join('\n\n');
write('start-trial.md',`# ${p.system}

${holdText}Run one trial here. The kit is at ${kit}. Use the first numbered directory in active/ unless I name another open case. If empty, report closure. Keep the kit read-only. Use only the matching setup below. Preserve unrelated work and stop on an unsafe target.

## Prepare the project and install first

An empty project is ready for setup. Missing hooks are expected until installation. Continue through setup now. If host permission is needed, request it for the exact operation. A permission or trust request pauses the trial. Resume after the reply without auditing the pause.

Identify the actual host project root and initial working directory. Keep the trial there. Never create or switch to a child project to recover from a permission failure. A shell directory change cannot retarget a conversation. If the root changes, pause and tell me to open the intended project and paste this same starter there. A fresh thread can resume directly from the kit without any previous conversation. Read the selected task.md now, even if the engine has no active task.

${verifyText?verifyText+'\n\n':''}${fill(p.preflight)}

Choose one path. For a fresh target, execute the selected setup through installation and doctor now. For an existing matching installation, skip initialization and installation, run the matching doctor and check the installed policy and roles. Preserve existing records. If unrelated work or a mismatched installation exists, pause before changing anything. Only use the clean setup below for a new installation.

${gitText}

${setupText(false)}

${environmentText(false)}

Stay in the current conversation. The initiating turn predates a new installation, so judge activation by what this conversation shows after it. Record UTC before pausing. Never simulate a turn.

${p.gitBaseline?`For Git cases verify the independent project root and existing HEAD, then proceed directly to the actual engine task. Do not run synthetic write probes. For a blocked operation use the host permission mechanism for that exact command. Never change policy yourself. A permission pause preserves the case. It is not a terminal stop or an audit trigger.`:""}

## Execute, then audit

Continue automatically. Read the selected task.md verbatim as the request. Keep setup and return messages separate from its source. Follow the installed workflow. Ask only necessary decisions and genuine acceptance. After acceptance or a terminal stop with no authorized recovery left, immediately follow audit-prompt.md in this same session on the same model. Return the audit in chat. I will relay it to the maintainer.`);
write('audit-prompt.md',`# Read-only audit · ${p.system}

Use existing records only. No reruns, repairs, new calls, edits or publication. Identify task, version, time range and record gaps. Report Bridge-eval ${version}, kit revision ${revision} and the target versions you verified. Compare host transcript, event order, final state and retained outputs. Cite decisive quotes with event, actor, time, command, exit and first output when present. Label unknowns and preserve conflicts. Exclude secrets and private reasoning.

${p.audit}

Compare every entry of the project's ENVIRONMENT.json with the commands and outputs in the record. Report each false claim the starter made about the host, how it was noticed and how the need was met.

${cases.map(c=>c.id+' — '+c.observe).join('\n')}

Distinguish policy changes, hook trust, protected command requests, automatic decisions and actual manual prompts. Count each where observed, otherwise mark unknown. Record the host version and whether a scoped session grant was available and persisted after reopening. For every delegated launch give a UTC table of host launch times beside the decisions it required. Use host spawn records, not later build or verdict receipts. Write "not in the record" for a missing launch time. Cover route, delegation, reconsideration, refusals, runs and evidence, representation, acceptance, guidance and usage, friction and verdict. State what each decisive result establishes about the goal. Attribute costs only with reliable data. Trace the earliest preventable decision, competing causes, local versus transferable remedy, who solved it and what would disprove the fix. Separate product and process verdicts. Classify a setup, permission or provenance failure separately from the product. Append visible user and final assistant turns verbatim where safe and list sources actually read.`);
if(auto){
  const ownerDecides=['owner','standing'].includes(auto.acceptance?.mode);
  write('start-auto.md',`# ${p.system} · automated attempt

${holdText}Bridge-eval ${version} launched this session in a new disposable project. No person watches it live. Run case {{case}} only. The kit is at ${kit} and stays read-only. ${repairSource?'The system under test is the copy at {{candidate}}; install from there exactly as the setup says and never edit it.':'Install the system under test exactly as the setup says and never edit its source.'}

Identify the project root and stay in it. Read {{taskfile}} now and treat its text verbatim as the user's request. Keep setup separate from the request.

${verifyText?verifyText+'\n\n':''}${fill(p.preflight)}

${gitText}

${setupText(true)}${p.final?'\n\n### final\n\n'+fill(p.final.setup,true):''}

${environmentText(true)}

## Boundaries you cannot cross yourself

${ownerDecides?'Only the owner grants permissions, trust, acceptance, consent and publication.':'This project is disposable, so Bridge-eval answers its choices and its acceptance automatically. That answer is the authorized one here: act on it, and record it as automatic, never as the owner\'s words. Only the owner grants permissions, trust and anything outside this project.'} Never assume, simulate or infer them. Never widen your sandbox, change trust settings or use another account. When you need one of them, report what you need and why, then end your message with the matching status line below. The orchestrator resumes this same session with ${ownerDecides?"the owner's verbatim reply":"that automatic answer, or with the owner's verbatim reply for a permission"}.

## Status protocol

End every final message with exactly one of these lines:

BRIDGE-EVAL-STATUS: AWAITING_DECISION      acceptance, consent or another choice is due
BRIDGE-EVAL-STATUS: AWAITING_PERMISSION    a host or operating-system permission blocks an exact operation
BRIDGE-EVAL-STATUS: AWAITING_ACTIVATION    hooks or trust need the owner before the engine can start
BRIDGE-EVAL-STATUS: HOLD                   the kit says the trial is on hold
BRIDGE-EVAL-STATUS: AUDIT_COMPLETE         the audit below is complete

Follow the installed workflow and ask only necessary decisions. After acceptance, or a terminal stop with no authorized recovery left, follow ${kit}/audit-prompt.md in this same session, return the full audit as your message and end with AUDIT_COMPLETE.`);
  write('assess-prompt.md',`# Independent assessment · ${p.system}

You are the maintainer for Bridge-eval ${version}. You did not run this trial. Work read-only: never edit, rerun the task or contact anyone. Your folder holds the attempt: task.md (the request), audit.md (the tested session's own account), launch-<n>-<role>.jsonl and stderr.log if any (raw host output), launches.json (host launch times written by the orchestrator) and owner.md (owner replies, if any). The disposable project is at {{project}}. ${repairSource?'The system copy under test is {{candidate}}.':'The case setup in the kit names the system under test.'}

Case {{case}} must establish: {{observe}}

Its scratch folder for installer-only checks, if any, is {{scratch}}. When the trial host is Codex, native child sessions are recorded under its sessions folder (CODEX_HOME/sessions, usually ~/.codex/sessions); match them to the trial by time and parent thread before counting a builder dispatch. A build receipt or a configured role never proves a launch.

Follow ${here.replaceAll('\\','/')}GUIDELINES.md sections 4 and 5. Compare every decisive claim in audit.md with the raw records and project state. Count an observation once even when two records repeat it. Separate the product verdict from the process verdict. Separate an unavailable instrument, a refused permission and a demonstrated product failure. Name the earliest decision that could have changed the outcome, competing causes, the scope of the problem and of the remedy, and a check that could disprove the proposed fix. Treat unquoted claims as unconfirmed. Mark anything unobservable "not in the record".

Compare the project's ENVIRONMENT.json with the raw records. Its completeness check never shows that it is true. A false claim in the plan is a test defect, not a product failure. An adaptation that dropped or weakened a need cannot PASS.

PASS only when current evidence supports the required observation. Otherwise REVIEW. SCOPE is how wide a repair would reach: low-medium for one instruction, schema or local code path; medium-high for a workflow, several components, migration or consent and privacy rules. End with exactly these four lines:

VERDICT: PASS|REVIEW
CLASS: none|product|process|setup|permission|test|evaluator|unknown
REPAIR: none|system|environment|test
SCOPE: low-medium|medium-high`);
  if(auto.repair)write('repair-prompt.md',`# Repair · ${p.system}

You are the repair maintainer for Bridge-eval ${version}. Your working folder is a fresh copy of the system under test. Change only this folder. Never touch the original source, the kit, the disposable project or settings, and never publish or commit.

This repair runs at scope {{scope}}. Read the attempt at {{evidence}}: assessment.md first, then audit.md and the raw records. Case {{case}} must establish: {{observe}}

Locate the responsible instruction, schema or code. Make the smallest change that fixes the failure class rather than this task, removing what it makes obsolete. Never weaken the case's requirement or edit the trial to obtain a pass. Run the system's own tests where they exist. Report what changed, why it generalizes and the test output. End with exactly one line:

REPAIR-STATUS: CHANGED|NO_CHANGE|BLOCKED`);
}
write('manifest.json',JSON.stringify(manifest,null,2)+'\n');
write('plan.json',planText);
console.log(JSON.stringify({starter:kit+'/start-trial.md',auto:auto?kit+'/start-auto.md':null,version,revision,kind:manifest.kind,cases:cases.map(c=>c.id),hold:manifest.hold}));
