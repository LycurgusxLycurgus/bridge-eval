import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {environmentStep,needsOf} from './environment.mjs';
const [kitArg, workspace, source, retry]=process.argv.slice(2);
if(!source) throw Error('folders.mjs KIT WORKSPACE CANDIDATE [retry-N]');
const abs=x=>path.resolve(x).replaceAll('\\','/');
const kit=abs(kitArg), base=abs(workspace), candidate=abs(source), evaluator=abs(path.dirname(fileURLToPath(import.meta.url)));
const read=f=>JSON.parse(fs.readFileSync(kit+'/'+f+'.json','utf8'));
const plan=read('plan'), manifest=read('manifest');
if(manifest.hold)throw Error('Held kit. Fix the target and refresh it.');
if(manifest.requires.length)execFileSync(process.execPath,[evaluator+'/verify.mjs',kit+'/manifest.json'],{stdio:'inherit'});
if(retry&&!/^retry-[1-9]\d*$/.test(retry))throw Error('Invalid retry label');
const active=fs.readdirSync(kit+'/active').sort();
const cases=plan.cases.filter(c=>active.includes(c.id));
if(plan.final)cases.push({...plan.final,id:'final-consolidation'});
const role=plan.automation?.trial;
for(const c of cases){
 if(!/^[a-z0-9-]+$/.test(c.id))throw Error('Invalid case ID');
 const folder=base+'/'+c.id+(retry?'-'+retry:'');
 const file=folder+'/START.md';
 const root=abs(kit+'/../../..'),named=Object.fromEntries(Object.entries(manifest.vars||{}).map(([k,v])=>[k,v.replaceAll('{{root}}',root)]));
 const vars={root,kit,...named,candidate,cheapgpt:candidate,evaluator,scratch:folder+'/installer-scratch'};
 const fill=s=>s.replace(/{{(\w+)}}/g,(_,k)=>vars[k]??(()=>{throw Error('Missing '+k)})());
 const setup=fill(c.setup);
 const prompt=`# Bridge-eval · ${c.id}

Run this single case in ${folder} using ${role?.host||'the selected host'} ${role?.model||''} ${role?.effort||''}. Keep the evaluator kit at ${kit} read-only. The evaluator is ${manifest.evaluator?.version||'local'}. This file is trial infrastructure. Leave it unchanged. If AUDIT.md already exists, stop and report its location.

Check the initial project root matches this folder and no unrelated agent policy or hook governs the session. Verify the first numbered folder under the kit's active/ is ${c.id === 'final-consolidation'?'absent (all cases archived)':c.id}. Otherwise stop before setup. Resume an existing attempt here without repeating completed steps. A fresh project contains only START.md. On permission or trust pauses request the exact operation through the host and resume after approval. Never change trust settings, switch project or simulate a user turn.

${manifest.requires.length?`Before installation run:
node "${evaluator}/verify.mjs" "${kit}/manifest.json"

`:''}${fill(plan.preflight||'')}
${plan.gitBaseline?'This folder already is an independent Git repository with an empty baseline commit. Reuse it. Git ignores START.md, ENVIRONMENT.json and the audits.':''}
${setup}
${c.files?'After install copy the contents (including hidden files) of '+kit+'/active/'+c.id+'/files/ into this project preserving paths and bytes. Merge directories without replacing existing files.':''}

${environmentStep({needs:needsOf(plan),activation:plan.activation,evaluator,kit})}

## Task
${c.task}

## Execution
Use only the Task section as the original request. Compare the recorded request with that section and report any difference separately from the activation receipt. Follow the installed workflow, including real owner acceptance. Never publish or submit externally. Where reporting is requested, use only the offline mock and ask for a real decision after showing the exact preview. Do not infer consent from task acceptance.

## Evidence
${c.observe}

After completion including any reporting decision, or a terminal stop, follow ${kit}/audit-prompt.md in this session. Read the evidence without modifying it. Write the complete audit as UTF-8 to AUDIT.md in this project as the sole audit write. Include case ID, candidate version, evaluator revision ${manifest.evaluator?.revision}, source paths and unresolved gaps. Exclude secrets and private reasoning. Verify the file exists and is nonempty. Tell me the audit is ready. A temporary permission or activation pause is not a terminal stop.
`;
 if(fs.existsSync(folder)){
 if(fs.lstatSync(folder).isSymbolicLink()||!fs.existsSync(file)||fs.readFileSync(file,'utf8')!==prompt)throw Error('Preserve existing folder: '+folder);
 }else{
   fs.mkdirSync(base,{recursive:true});fs.mkdirSync(folder);
   if(plan.gitBaseline){
     const git=(...args)=>execFileSync('git',args,{cwd:folder,encoding:'utf8'}).trim();
     git('init','--quiet');
     if(fs.realpathSync(git('rev-parse','--show-toplevel'))!==fs.realpathSync(folder))throw Error('Expected an independent trial repository');
     fs.mkdirSync(folder+'/.git/info',{recursive:true});
     fs.appendFileSync(folder+'/.git/info/exclude','\n/START.md\n/ENVIRONMENT.json\n/AUDIT.md\n/AUDIT-*.md\n');
     for(const name of ['START.md','ENVIRONMENT.json','AUDIT.md','AUDIT-setup.md'])git('check-ignore','-q','--',name);
     git('-c','user.name=Bridge-eval','-c','user.email=bridge-eval@localhost','commit','--quiet','--allow-empty','--no-gpg-sign','-m','Empty trial baseline');
   }
   fs.writeFileSync(file,prompt,{flag:'wx'})
 }
 console.log(file);
 if(retry)break;
}
