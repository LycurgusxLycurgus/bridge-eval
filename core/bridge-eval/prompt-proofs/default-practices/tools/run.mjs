// node run.mjs <model> <job,job>   clean CLI, no tools. jobs: calibrate | <request>.<none|taste|cal|version>
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import {spawn} from 'node:child_process';
const D=import.meta.dirname,[m,jobs,ver='1.2']=process.argv.slice(2),rd=f=>fs.readFileSync(`${D}/${f}`,'utf8').trim(),OPEN=' You fill in anything left open.',USE='\n\nUse the prompt below to answer:\n\n';
import {Q,NEXT} from './questions.mjs';
const CL=path.join(os.homedir(),'.local/bin/claude.exe'),CX=path.join(process.env.APPDATA,'npm/node_modules/@openai/codex/node_modules/@openai/codex-win32-x64/vendor/x86_64-pc-windows-msvc/bin/codex.exe');
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^(CLAUDE|ANTHROPIC|T3CODE|BRIDGE|AI_AGENT|MCP|CODEX)/i.test(k)));env.CLAUDE_CODE_DISABLE_AUTO_MEMORY='1';
const [cmd,args]={sonnet:[CL,['-p','--model','claude-sonnet-5-6','--effort','low','--tools','','--setting-sources','','--strict-mcp-config','--disable-slash-commands','--output-format','stream-json','--verbose']],
 terra:[CX,['exec','--ignore-user-config','--ignore-rules','--skip-git-repo-check','--ephemeral','-s','read-only','-m','gpt-6.1-terra','-c','model_reasoning_effort="low"','-c','web_search="disabled"','--disable','shell_tool','--disable','apps','--disable','plugins','--json','-']]}[m];
const call=(id,text)=>new Promise((ok,no)=>{const t=Date.now(),p=spawn(cmd,args,{cwd:fs.mkdtempSync(path.join(os.tmpdir(),'clean-')),env,windowsHide:true});let o='',e='';p.stdout.on('data',c=>o+=c);p.stderr.on('data',c=>e+=c);
 p.on('close',code=>{fs.writeFileSync(`${D}/raw/${id}.jsonl`,o);const ev=o.split('\n').filter(l=>l.startsWith('{')).map(l=>JSON.parse(l));let a;
  if(m==='sonnet'){const r=ev.find(x=>x.type==='result');a=r?.is_error?'':r?.result}else a=ev.filter(x=>x.type==='item.completed'&&x.item.type==='agent_message').at(-1)?.item.text;
  a=(a??'').trim();console.log(id,'exit',code,Math.round((Date.now()-t)/1000)+'s',a.split(/\s+/).length,'words',code||!a?(e+o).slice(-500):'');if(code||!a)return no(Error(id));fs.writeFileSync(`${D}/raw/${id}.md`,a+'\n');ok(a)});p.stdin.end(text)});
await Promise.all(jobs.split(',').map(async j=>{try{
 if(j==='calibrate'){const P=USE.replace('to answer','')+rd(`default-${ver}.md`);
  const audit=fs.existsSync(`${D}/raw/style.audit.${m}.md`)?rd(`raw/style.audit.${m}.md`):await call(`style.audit.${m}`,'Calibrate your default style for writing.'+USE+rd(`default-${ver}.md`));
  const answer=await call(`style.answer.${m}`,audit.match(/```\w*\n([\s\S]*?)\n```/)?.[1]??audit);
  const style=await call(`style.distilled.${m}`,'This is the response to the audit for writing. Distill it into the default style.'+USE+rd(`default-${ver}.md`)+'\n\n# Response to the audit\n\n'+answer);
  fs.writeFileSync(`${D}/styles/${m}.md`,style+'\n');
 }else{const [q,v]=j.split('.');if(q.startsWith('next-')){const b=q.slice(5);await call(`${q}.${v}.${m}`,NEXT[b]+USE+rd(`raw/${b}.${v}.${m}.md`));return}let t=Q[q]+OPEN;if(v!=='none')t+=USE+rd(`default-${v.slice(1,2)}.${v.slice(2)}.md`);await call(`${q}.${v}.${m}`,t);if(NEXT[q]&&v!=='none')await call(`next-${q}.${v}.${m}`,NEXT[q]+USE+rd(`raw/${q}.${v}.${m}.md`))}
}catch(e){console.log('FAILED',e.message);process.exitCode=1}}));
