import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('.',import.meta.url));
const [id,verdict,audit,assessment]=process.argv.slice(2);
if(!/^\d{2}-[a-z0-9-]+$/.test(id||'')||!['PASS','REVIEW'].includes(verdict)||!assessment)
  throw Error('Use record.mjs ID PASS|REVIEW audit.md assessment.md');
const active=path.join(root,'active'),from=path.join(active,id),to=path.join(root,'archive',id);
if(fs.existsSync(to))throw Error('Archive already exists. Preserve it.');
for(const dir of [active,from,path.dirname(to)]){
  const stat=fs.lstatSync(dir);
  if(!stat.isDirectory()||stat.isSymbolicLink()||path.relative(root,fs.realpathSync(dir)).startsWith('..'))throw Error('Invalid trial directory');
}
const read=p=>fs.readFileSync(p,'utf8');
const manifest=fs.existsSync(path.join(root,'manifest.json'))?read(path.join(root,'manifest.json')):null;
if(manifest&&JSON.parse(manifest.replace(/^﻿/,'')).hold)throw Error('This kit is on hold. Refresh it against a matching target before recording an attempt.');
const entries={'task.md':read(path.join(from,'task.md')),'audit.md':read(audit),'assessment.md':read(assessment),
  'start-trial.md':read(path.join(root,'start-trial.md')),'audit-prompt.md':read(path.join(root,'audit-prompt.md')),
  ...(manifest?{'manifest.json':manifest}:{})};
if(Object.values(entries).some(s=>!s.trim())||entries['audit.md'].trim()===entries['assessment.md'].trim())
  throw Error('Supply distinct nonempty audit and maintainer assessment');
const run=path.join(from,new Date().toISOString().replaceAll(':','-')+'-'+verdict);
fs.mkdirSync(run);
for(const [name,body] of Object.entries(entries))fs.writeFileSync(path.join(run,name),body,{flag:'wx'});
if(verdict==='PASS')fs.renameSync(from,to);
const remaining=fs.readdirSync(active).filter(n=>/^\d{2}-/.test(n)).sort();
console.log(JSON.stringify({id,verdict,remaining,closed:remaining.length===0}));
