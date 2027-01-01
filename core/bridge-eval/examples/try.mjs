import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {using,brought} from '../../overkill/fast-flow.mjs';
import {measure} from '../../overkill/fast.mjs';
import {session,contractLines,cell,sign,FLOW_HELP} from '../fast.mjs';
import {projects,runLines,closing} from '../fast-flow.mjs';

// Tries whole flows on one of the cases kept here and judges each alone against the contract of the case, written before any run.
// node try.mjs <case> <new folder> <hosts.json> <flow>... : a flow is an id of index.json, `line`, or the path of a text. hosts.json: {medium,large,registry?}.
const here=path.dirname(fileURLToPath(import.meta.url));
export const index=JSON.parse(fs.readFileSync(path.join(here,'index.json'),'utf8'));
const text=f=>fs.readFileSync(f,'utf8').replaceAll('\r\n','\n').trim();
const named=(name,type)=>name==='line'?index.lines[type]:index.flows.some(f=>f.id===name)?text(path.join(here,name+'.md')):text(name);
const inside=dir=>fs.readdirSync(dir,{recursive:true}).map(f=>f.replaceAll('\\','/')).filter(f=>fs.statSync(path.join(dir,f)).isFile()&&!f.startsWith('.git/'));

// flows: {name: text, or the folder of a project that already holds it in AGENTS.md}. hooks and hosts as in a plan.
export async function tryCase(id,flows,plan,dir,env=process.env){
  const scene=index.cases[id],live=session(plan,dir,env,plan.limit??200,FLOW_HELP),{calls,call}=live;
  const versions=await Promise.all(Object.entries(flows).map(async([name,flow])=>{
    const from=!scene.project?null:fs.statSync(flow,{throwIfNoEntry:false})?.isDirectory()?flow:path.join(here,scene.project),own=from===flow?text(path.join(flow,'AGENTS.md')):flow;
    const open=from?projects(dir,plan,live,from,inside(from).filter(f=>f!=='AGENTS.md')):undefined;
    const use=using({...brought({original:own,mode:'improve',call,open}),call,open,original:own},()=>({contract:scene.contract,authority:'',under:'agreed'}));
    return measure({name,...await use.read(name,own,{...scene,later:scene.later??[]})});
  }));
  const report=['# '+(plan.name??id),'',scene.contract.goal,'',...contractLines(scene.contract),'','| Flow | Goal | Marks | What failed |','|---|---|---|---|',
    ...versions.map(v=>`| ${v.name} | ${v.goal?'met':'missed'} | ${v.own.parts.map(sign).join('')} ${v.own.rules.map(sign).join('')} | ${v.failed.map(f=>f.id+': '+cell(f.evidence)).join('<br>')||'nothing'} |`),
    '','One run of each with one person. What this case cannot show: '+scene.limits,...versions.flatMap(v=>['',`## ${v.name}`,'',...runLines(v)]),...closing(calls)].join('\n')+'\n';
  fs.writeFileSync(path.join(dir,'result.json'),JSON.stringify({case:id,versions},null,1));fs.writeFileSync(path.join(dir,'report.md'),report);
  return {versions,calls};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [,,id,dir,hosts,...names]=process.argv,scene=index.cases[id];
  if(!scene||!hosts||!names.length)throw Error('node try.mjs <'+Object.keys(index.cases).join(' or ')+'> <new folder> <hosts.json> <flow>...');
  const {registry,...rest}=JSON.parse(fs.readFileSync(hosts,'utf8'));
  const r=await tryCase(id,Object.fromEntries(names.map(n=>[path.parse(n).name,named(n,scene.type)])),{hosts:rest,registry},dir);
  for(const v of r.versions)console.log(v.name,v.goal?'met':'missed',v.failed.map(f=>f.id).join(', '));
}
