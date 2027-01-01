import {requireLarge,requireExecutor,capability} from './policy.mjs';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createHash} from 'node:crypto';
import {launchAsync,checkHost,substituted} from './hosts.mjs';
import {prepare,message,read,decide} from '../overkill/council.mjs';
import {report as shared} from '../overkill/report.mjs';
import {registerProof,updateBook} from '../overkill/proof.mjs';

export function registerWorkflow(root, name, version, proof, scope){
  return updateBook(path.join(root,'eval','workflow-proofs'),name,{...proof,name,version,scope});
}

// What a run newly spent: uncached input, cache writes and output. Cached reads are reported and never counted.
// Claude reports them outside input_tokens, and Codex inside.
export function tokens(r){
  const u=r.usage;
  if(!Number.isFinite(u?.input_tokens)||!Number.isFinite(u.output_tokens)||r.childCalls) return null;
  return u.input_tokens-(u.cached_input_tokens||0)+(u.cache_creation_input_tokens||0)+u.output_tokens;
}
export function cached(r){
  return r.usage?.cache_read_input_tokens??r.usage?.cached_input_tokens??null;
}

export function runner(dir,limit,env=process.env,record=false){
  fs.mkdirSync(dir,{recursive:true});
  if(!Number.isSafeInteger(limit)||limit<1) throw Error('Invalid launch limit');
  return async function call(id,host,prompt,cwd,context='',verifyAccess,session,writeDirs){
    checkHost(host,id);
    if(!/^[\w-]+$/.test(id))throw Error('Invalid call name');
    const fingerprint=createHash('sha256').update(JSON.stringify([host,prompt,context])).digest('hex');
    const file=path.join(dir,id+'.json');
    const replay=path.join(dir,'replay');
    const saveReplay=(response)=>{
      if(!record)return;
      fs.mkdirSync(replay,{recursive:true});
      // The latest attempt replaces an earlier failed one, so the files always match the saved call.
      fs.writeFileSync(path.join(replay,id+'.txt'),prompt,'utf8');
      if(response!==undefined)fs.writeFileSync(path.join(replay,id+'.response.txt'),response,'utf8');
    };
    if(fs.existsSync(file)){
      const saved=JSON.parse(fs.readFileSync(file,'utf8'));
      if(saved.fingerprint!==fingerprint||!saved.ok||(saved.denials&&host.refusals!=='report')||(verifyAccess&&!verifyAccess()))throw Error('Stale, blocked or failed call '+id);
      saveReplay(saved.text);
      return saved;
    }
    // Reserve this exact operation before taking a budget slot.
    const lock=file+'.pending';
    try{fs.writeFileSync(lock,fingerprint,{flag:'wx'})}catch(e){if(e.code==='EEXIST')throw Error('Already launched: '+id);throw e}
    try{
    if(fs.existsSync(file))throw Error('Completed concurrently: '+id);
    let slot=0;
    for(;slot<limit;slot++){
      try{fs.writeFileSync(path.join(dir,slot+'.launch'),id,{flag:'wx'});break}
      catch(e){if(e.code!=='EEXIST')throw e}
    }
    if(slot===limit)throw Error('Launch limit reached');
    saveReplay();
    const r=await launchAsync(host,{role:'trial',prompt,session,writeDirs,cwd:cwd||fs.mkdtempSync(path.join(os.tmpdir(),'comparison-'))},{env});
    saveReplay(r.text??'');
    // A refused command voids a run. With refusals 'report' it is recorded instead, and the caller must
    // verify the result, because an agent can finish another way.
    const blocked=(r.denials>0 && host.refusals!=='report') || (verifyAccess && !verifyAccess());
    // An installed Claude edition must report its own hook, or the run is only another control.
    const inactive=host.engineTrial&&host.host==='claude'&&!r.hooks;
    const ok=!blocked&&!inactive&&!r.error&&r.exit===0&&!!r.text.trim()&&(!r.childCalls||host.helpers)&&!substituted(host.model,r.modelReported);
    const record={fingerprint,ok,model:host.model,reported:r.modelReported,usage:r.usage,tokens:tokens(r),cached:cached(r),
      seconds:(Date.parse(r.endedAt)-Date.parse(r.launchedAt))/1000,text:r.text,session:r.session,commands:r.commands,children:r.childCalls,
      denials:r.denials,denied:r.denied,hooks:r.hooks,blocked:!!blocked,
      error:ok?null:blocked?'Access denied or unverified; comparison incomplete':inactive?'Installed hooks did not run':r.error||r.stderr?.slice(-400)||'Missing result, substitution or unexpected delegate'};
    fs.writeFileSync(file,JSON.stringify(record,null,2));
    if(!ok)throw Error(id+': '+record.error);
    return record;
    }finally{fs.unlinkSync(lock)}
  }
}

export async function compare({cases,judges,mode,call,dir,costs,prompt,caseNames,extraCasesReason,registry}){
  for(const j of judges)requireLarge(j,'Judge',registry);
  // An empty prompt costs nothing, so a cost of zero marks the bare side. Any other pair compares versions.
  if(prompt)requireExecutor(prompt.executor,[costs?.candidate,costs?.control].includes(0)?'bare':'version',registry);
  const lite=mode==='lite';
  if(!['lite','full'].includes(mode)||(lite?cases.length!==1:cases.length<2||(cases.length>2&&!extraCasesReason?.trim()))||!judges.length||
    (lite?judges.length!==1:new Set(judges.map(j=>capability(j,registry).family).filter(Boolean)).size<2))
    throw Error('Check case count and judge families');
  const keyfile=path.join(dir,'order.json');
  const {key,inputs}=fs.existsSync(keyfile)?JSON.parse(fs.readFileSync(keyfile,'utf8')):prepare(cases);
  if(!fs.existsSync(keyfile))fs.writeFileSync(keyfile,JSON.stringify({key,inputs}));
  let index=0;
  if(JSON.stringify(inputs)!==JSON.stringify(prepare(cases,()=>key[index++]==='A'?0:1).inputs))throw Error('Evidence changed');
  const readings=[];
  for(const [i,j] of judges.entries()){
    const r=await call('judge-'+i,j,message(inputs));
    readings.push(read(r.text,{inputs,key}));
  }
  const proof={...decide({inputs,key},readings,costs),inputs,key,costs,mode,caseNames,judges:judges.map(j=>j.model)};
  if(prompt){
    const {root,slug,name,version,labels,scope,metrics}=prompt;
    Object.assign(proof,{name,version,labels,scope,metrics});
    registerProof(root,slug,proof);
  }
  fs.writeFileSync(path.join(dir,'proof.json'),JSON.stringify(proof,null,2));
  return proof;
}

export function report(proof,labels,stats,kind='Prompt'){
  if(stats.control.blocked || stats.candidate.blocked)
    return '# Incomplete workflow comparison\n\nWorkspace access blocked. No winner or savings measured.\n';
  return shared([{proof,labels,stats}],kind);
}
