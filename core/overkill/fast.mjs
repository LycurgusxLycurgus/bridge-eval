import {readFileSync} from 'node:fs';
import {untag,restoreFront} from './ownership.mjs';

// Every message lives in a text file, so an agent without this file can follow the same steps.
export function loaded(file){
  const [,...parts]=readFileSync(new URL(file,import.meta.url),'utf8').replaceAll('\r\n','\n').split(/^--- (.+) ---\n/m);
  const messages=Object.fromEntries(parts.flatMap((name,i)=>i%2?[]:[[name,parts[i+1].trim()]]));
  return (name,values)=>messages[name].replace(/\{\{(\w+)\}\}/g,(_,key)=>{
    if(typeof values[key]!=='string')throw Error('Missing '+key+' for '+name);
    return values[key];
  });
}
const fill=loaded('./fast.txt');
// Suggestions. The caller chooses the models.
export const sizes={medium:'GPT-6.1 Terra or Claude Sonnet',large:'GPT-6.2 Sol or Claude Opus'};

export const unfenced=text=>text.trim().replace(/^\x60{3}\w*\n|\n\x60{3}$/g,'').trim();
export const parsed=text=>JSON.parse(unfenced(text));
export const answering=(input,prompt,amplifier)=>input+'\n\nUse this prompt to answer the input:\n\n'+prompt+(amplifier?'\n\nUse this amplifying prompt to improve the output of the prompt above:\n\n'+amplifier:'');
export const rows=c=>[c.goal,...c.parts,...c.rules.map(r=>r.text+' Applies when: '+r.when)].map((rule,row)=>({row,rule}));
const total=c=>c.parts.length+c.rules.length;
export const bare=({type,goal,parts,rules,defects})=>({...(type?{type}:{}),goal,parts,rules,defects}), marks=({parts,rules})=>({parts,rules});

const KINDS=[['parts','part'],['rules','rule']];
export function reading(text,contract){
  const r=parsed(text);
  for(const [list,key] of KINDS){
    r[list].sort((a,b)=>a[key]-b[key]);
    if(r[list].length!==contract[list].length||r[list].some((x,i)=>x[key]!==i+1||!['pass','fail'].includes(x.mark)||!x.evidence))throw Error('Unreadable judgment of the '+list);
  }
  return {parts:r.parts,rules:r.rules,lessons:r.lessons??[]};
}

// Every part and rule by name. An amplifier answers to its own contract and to the one of the prompt it improves.
const listed=({own,base})=>[['own',own],['base',base]].flatMap(([of,r])=>r?KINDS.flatMap(([list,key])=>r[list].map(x=>({id:`${of} ${key} ${x[key]}`,mark:x.mark,evidence:x.evidence}))):[]);
// What the prompt being improved already fails alone is not the amplifier's fault.
function settle(v,alone){
  const before=alone?listed(alone):[], failing=v.failed.map(f=>f.id), mine=failing.filter(id=>!(id.startsWith('base ')&&before.some(x=>x.id===id&&x.mark==='fail')));
  return {...v,goal:!mine.some(id=>/ part /.test(id)),perfect:!mine.length,
    gained:before.filter(x=>x.mark==='fail'&&v.passed.includes(x.id)).map(x=>x.id),lost:before.filter(x=>x.mark==='pass'&&failing.includes(x.id)).map(x=>x.id)};
}
export function measure(v,alone){
  const all=listed(v);
  return settle({...v,passed:all.filter(x=>x.mark==='pass').map(x=>x.id),failed:all.filter(x=>x.mark==='fail').map(({id,evidence})=>({id,evidence}))},alone);
}
// The same reading with one mark changed.
const remark=(v,id,mark,evidence)=>{
  const [of,kind,n]=id.split(' '), list=kind+'s';
  return {...v,[of]:{...v[of],[list]:v[of][list].map(x=>x[kind]===+n?{...x,mark,evidence}:x)}};
};
export const missing=(from,v)=>from.passed.filter(id=>!v.passed.includes(id));

// The first version is the one to beat, and it keeps an exact tie.
// Design: the goal, then the most passed, then the shorter prompt. Optimization: the meaning survives on paper, then the goal, then what the source passed, then the shorter prompt.
export function choose(mode,versions){
  const [source]=versions, worth=v=>v.passed.filter(id=>mode!=='optimization'||source.passed.includes(id)).length;
  return versions.slice(1).reduce((best,v)=>{
    if(mode==='optimization'&&v.differences?.length)return best;
    if(v.goal!==best.goal)return v.goal?v:best;
    if(worth(v)!==worth(best))return worth(v)>worth(best)?v:best;
    return v.length<best.length?v:best;
  },source);
}

// The judge's evidence quotes the case, so writers receive only the lessons. Rows of the own contract are numbered as in its table.
export const lessonsOf=(v,c)=>[['own',v.own],['base',v.base]].flatMap(([contract,r])=>(r?.lessons??[]).map(({parts=[],rules=[],behavior,impact,protect})=>({contract,
  ...(contract==='own'?{rows:[...parts,...rules.map(n=>n+c.parts.length)]}:{parts,rules}),behavior,impact,protect})));

// Prompts already tested. The good specific ones with a contract can be improved by an amplifier that comes alone.
export function tested(dir=new URL('./prompts/',import.meta.url)){
  return JSON.parse(readFileSync(new URL('index.json',dir),'utf8')).filter(p=>p.class==='specific'&&p.quality==='good'&&p.contract)
    .map(({id,use,contract})=>({id,use,contract,prompt:readFileSync(new URL(id+'.md',dir),'utf8').replaceAll('\r\n','\n')}));
}

// The agreed result as text. It takes the original's place wherever a message needs the source of the obligations.
export const agreed=({result,contract:c})=>[result,'','Goal: '+c.goal,'','Parts:',...c.parts.map(p=>'- '+p),'','Rules:',...c.rules.map(r=>`- ${r.kind??'law'}: ${r.text} When: ${r.when}`)].join('\n');
export const FULL='full: rewrite the complete fixed source in Overkill Plain';
export const PARTIAL='partial: retain the useful reductions in the supplied proposal. Restore the source instructions responsible for demonstrated losses where they govern the decision';
export const CORRECT='instruct a language model to make the supplied decision correctly while preserving what already works';
export const AGREED='instruct a language model so that this person gets the agreed result';

// The steps Fast and Max share. Each one makes its calls and returns what was read.
export const recovered=async(call,id,kind,prompt,person)=>parsed(await call(id,'large',fill('CONTRACT',{material:JSON.stringify({class:kind,prompt,...(person?{person}:{})})})));
export const classified=async(call,prompt)=>{
  const reply=await call('first-reply','medium',prompt);
  return parsed(await call('class','medium',fill('CLASSIFY',{replies:JSON.stringify([{id:'1',reply}])})))[0].label.toLowerCase();
};
// asks: the proposal needs the person. A choice only they can make is theirs until they decide, even when the proposal forgets to ask.
export async function proposed(call,{idea,original,kind,before,person,decisions,diagnosis,previous,source=idea?{idea}:{class:kind,prompt:original,contract:bare(before)},message=material=>fill('DESIGN',{material})}){
  const revision=(previous?.revision??0)+1, {from:_,...earlier}=previous??{};
  const made=parsed(await call(revision>1?'design-'+revision:'design','large',message(JSON.stringify({
    ...source,...(person?{person}:{}),decisions:decisions??null,
    ...(diagnosis?{diagnosis:(({finding,consequence,decisions,protect,goal_question,still_missing})=>({finding,consequence,decisions,protect,goal_question,still_missing}))(diagnosis)}:{}),...(previous?{previous_proposal:earlier}:{})}))));
  const accounted=[made.kept,...made.changes], lost=before?Object.fromEntries(['parts','rules'].map(k=>[k,before[k].map((_,i)=>i+1).filter(n=>!accounted.some(x=>x?.[k]?.includes(n)))])):{parts:[],rules:[]};
  return {design:{...made,revision,unaccounted:lost},asks:!!diagnosis?.goal_question&&!decisions||!!made.questions.length||!!lost.parts.length||!!lost.rules.length};
}
export const judged=async(call,id,{kind,input,request,prompt,contract:c},answer)=>reading(await call(id,'large',fill('JUDGE',{material:JSON.stringify({class:kind,input,...(request?{request}:{}),
  original_prompt:prompt,goal:c.goal,parts:c.parts.map((text,i)=>({part:i+1,text})),rules:c.rules.map((r,i)=>({rule:i+1,text:r.text,when:r.when})),answer})})),c);
export const compared=async(call,name,contract,source,candidate)=>parsed(await call('preserve-'+name,'large',fill('PRESERVATION',{contract:JSON.stringify(rows(contract)),source,candidate}))).differences;
// Explore, then write.
export async function written(call,name,message,task,{kind,contract,current='',context,values}){
  const exploration=unfenced(await call('explore-'+name,'large',fill('EXPLORE',{task,material:JSON.stringify({class:kind,obligations:rows(contract),current_prompt:current,decisions:context})})));
  const tagged=restoreFront(current,unfenced(await call((message==='FINAL DRAFT'?'final-':'draft-')+name,'large',fill(message,{...values,contract:JSON.stringify(rows(contract)),decisions:JSON.stringify(context),exploration}))));
  return untag(tagged,total(contract)).text;
}
export async function distilled(call,name,mode,{source,contract,history}){
  const tagged=restoreFront(source,unfenced(await call('distill-'+name,'large',fill('DISTILL',{mode,contract:JSON.stringify(rows(contract)),source,history}))));
  return untag(tagged,total(contract)).text;
}
// What a rewrite lost, for the next one. first: the rewrite read once, with the rows it lost in gone.
export function losses(first,contract,baseContract){
  const lost=first.gone.map(id=>{const [of,kind,n]=id.split(' ');return {of,kind,n:+n}});
  const obligations=lost.map(({of,kind,n})=>of==='own'?{contract:'own',...rows(contract)[kind==='part'?n:n+contract.parts.length]}:{contract:'base',kind,number:n,...(kind==='part'?{text:baseContract.parts[n-1]}:baseContract.rules[n-1])});
  const hit=l=>l.contract==='own'?l.rows.some(r=>obligations.some(o=>o.row===r)):lost.some(x=>x.of==='base'&&l[x.kind+'s'].includes(x.n));
  const lessons=first.own?lessonsOf(first,contract).filter(hit).map(({contract,behavior,impact,protect})=>({contract,behavior,impact,protect})):[];
  return {changes:first.differences.map(({source,proposal,consequence})=>({source,proposal,consequence})),obligations,lessons};
}
export const retry=(prompt,lost)=>`\nProposal to keep the useful reductions from:\n${prompt}\n\nDemonstrated losses:\n${JSON.stringify(lost)}\n`;
// Failures of one version that the other does not have. Those both answers share were not caused by the newer one, so both carry them.
export async function lookedAgain(call,id,{input,request,contracts,control,message=failures=>fill('SECOND LOOK',{material:JSON.stringify({input,request,
    contracts:Object.fromEntries(Object.entries(contracts).map(([n,c])=>[n,{original_prompt:c.authority,goal:c.contract.goal}])),failures,a:v.answer,b:source.answer})})},source,v,lost){
  const failures=lost.map(id=>{const [of,kind,n]=id.split(' '),c=contracts[of].contract,o=kind==='part'?c.parts[n-1]:c.rules[n-1];
    return {id,obligation:kind==='part'?o:o.text,...(kind==='part'?{}:{when:o.when}),report:v.failed.find(f=>f.id===id).evidence}});
  const seen=parsed(await call('look-'+id,'large',message(failures))).failures;
  if(seen.length!==lost.length||lost.some(id=>seen.filter(x=>x.id===id).length!==1)||seen.some(x=>typeof x.in_a!=='boolean'||typeof x.in_b!=='boolean'))throw Error('Unreadable second look: '+id);
  let from=source, to={...v,looked:seen};
  for(const x of seen){
    if(!x.in_a)to=remark(to,x.id,'pass','The second look did not find it: '+x.reason);
    else if(x.in_b)from=remark(from,x.id,'fail','Shared with '+id+': '+x.b);
  }
  return [measure(from,control),measure(to,control)];
}
// The full rewrite of a working version, then a partial one when something was really lost. Code picks.
// rewrite returns null when no saving is left. record describes a version that was not run. The source's own marks can change in a second look.
export async function optimized(source,{versions,contract,baseContract,rewrite,record,compare,test,look,text=v=>v.prompt}){
  const list=[];
  const attempt=async(name,mode,history='')=>{
    const made=await rewrite(name,mode,source,history);
    if(made===null)return null;
    const differences=await compare(name,source,made);
    // Meaning lost on paper cannot win, so it is not run.
    if(differences.length){const v={...record(name,made),differences};versions.push(v);return {...v,gone:[]}}
    let v=await test(name,made,name==='partial'?source:undefined);const at=versions.length-1;
    v.differences=differences;
    if(missing(source,v).length)[source,v]=await look(name,source,v,missing(source,v));
    versions[at]=v;list.push(v);
    return {...v,gone:missing(source,v)};
  };
  const first=await attempt('full',FULL);
  if(first&&(first.differences.length||first.gone.length))await attempt('partial',PARTIAL,retry(text(first),losses(first,contract,baseContract)));
  versions[versions.findIndex(v=>v.name===source.name)]=source;
  return choose('optimization',[source,...list]);
}

// original: the prompt to improve, the only thing needed. person: what they want, in their words.
// input: one real input. base: the specific prompt an amplifier improves, or the id of a tested one. What is missing is prepared.
// mode: 'improve' answers once and lets the diagnosis choose between correcting, redesigning and optimizing. 'optimize' and 'redesign' go straight there. 'create' takes an idea.
// A redesign or a creation comes back as a proposal, with no winner, only when it has something to ask or left something unaccounted for.
// It goes on when it returns as design, agreed by the person. decisions: what the person settled. previous: a proposal to revise.
// shortcut({id,kind,contract}): optional. It returns one line to try before anything longer is written.
// call(id,size,text) returns the reply. Saving replies by id lets an interrupted run resume.
export async function fast({mode='improve',original,idea,person,decisions,previous,design,input,base,kind,call,prompts,shortcut,length=text=>[...text].length}){
  if(!['improve','optimize','redesign','create'].includes(mode))throw Error('Unknown mode: '+mode);
  const creating=mode==='create', brief=creating?idea:original;
  if(typeof brief!=='string'||!brief.trim()||typeof call!=='function')throw Error('Supply '+(creating?'an idea':'a prompt')+' and a way to call models');
  if([input,base].some(s=>s!=null&&(typeof s!=='string'||!s.trim())))throw Error('Leave out an input or base that is empty');
  const from=design?.from??previous?.from??{};
  input??=from.input;base??=from.base;kind??=from.kind;

  const versions=[], steps=[];
  let contract=null, baseContract=null, chosen=null, limits=from.limits??null, diagnosis=from.diagnosis??null, before=from.before??null, alone=null, control=null, authority=original, under='original';
  const amplifying=()=>kind==='amplifying';
  const done=(why,winner=null,proposal=false)=>{
    const proof=(c,read)=>c&&{...bare(c),defects:c.defects??[],proofs:versions.filter(v=>v[read]&&(read==='base'||v.under===under)).map(v=>({version:v.name,...marks(v[read])}))};
    return {mode,proposal,original:original??null,idea:idea??null,kind:kind??null,why,steps,diagnosis,before,design:design??null,case:{input:input??null,base:base??null,chosen:chosen?.id??null,limits},
      proof:proof(contract,'own'),baseProof:proof(baseContract,'base'),versions,winner,gain:amplifying()&&winner?winner.gained.length>0:null};
  };
  const propose=async()=>{
    const made=await proposed(call,{idea:creating?idea:null,original,kind,before,person,decisions,diagnosis,previous});
    design={...made.design,from:{kind,input,base:chosen?.id??base,limits,diagnosis,before}};
    return !made.asks;
  };

  if(creating&&!design&&!await propose())return done('A proposal to agree on.',null,true);
  kind??=await classified(call,creating?design.line:original);
  if(!['specific','amplifying'].includes(kind))throw Error('Unknown kind of prompt: '+kind);
  if(!creating&&!design)contract=before=await recovered(call,'contract',kind,original,person);
  if(mode==='redesign'&&!design&&!await propose())return done('A proposal to agree on.',null,true);
  const agree=()=>{contract=design.contract;authority=agreed(design);under='agreed'};
  if(design)agree();

  if(amplifying()&&base)chosen=(prompts??tested()).find(p=>p.id===base)??null;
  if(!input||amplifying()&&!base){
    const available=amplifying()&&!base?prompts??tested():[];
    const made=parsed(await call('prepare','medium',fill('PREPARE',{material:JSON.stringify({class:kind,prompt:authority,contract:bare(contract),
      input:input??null,...(amplifying()?{specific_prompt:chosen?.prompt??base??null}:{}),...(available.length?{tested:available.map(({id,use,contract})=>({id,use,contract}))}:{})})})));
    limits=made.limits??null;input??=made.input;
    if(amplifying()&&!base&&!(chosen=available.find(p=>p.id===made.base)))return done('Bring a specific prompt. None of the tested ones fits this amplifier.');
    if(typeof input!=='string'||!input.trim())throw Error('The preparation returned no input');
  }
  if(chosen)({prompt:base,contract:baseContract}=chosen);
  else if(amplifying())baseContract=await recovered(call,'contract-base','specific',base);

  const judge=(id,own,answer)=>judged(call,id,own?{kind,input,request:amplifying()?base:null,prompt:authority,contract}:{kind:'specific',input,prompt:base,contract:baseContract},answer);
  const test=async(name,prompt)=>{
    const answer=await call('answer-'+name,'large',amplifying()?answering(input,base,prompt):answering(input,prompt));
    const [own,other]=await Promise.all([judge('judge-'+name,true,answer),amplifying()?judge('judge-'+name+'-base',false,answer):null]);
    const v=measure({name,under,prompt,length:length(prompt),answer,own,base:other},control);
    versions.push(v);return v;
  };
  // The same model without the amplifier. Its answer stays when the contract changes, and only its own marks are read again.
  const without=async()=>{
    if(!amplifying())return true;
    if(!alone){
      const answer=await call('answer-alone','large',answering(input,base));
      alone={answer,base:await judge('judge-alone-base',false,answer)};
    }
    control={...alone,own:await judge('judge-alone'+(under==='agreed'?'-agreed':''),true,alone.answer)};
    return control.own.parts.some(p=>p.mark==='fail');
  };
  const NO_ROOM='Choose another case. The answer already meets the amplifier\'s goal without it.';
  // One line, when the caller brings a way to write it.
  const quick=async()=>{
    if(!shortcut)return null;
    const id=under==='agreed'?'line-agreed':'line', line=unfenced(await shortcut({id,kind,contract:bare(contract)})??'');
    return line&&!line.includes('\n')?test(id,line):null;
  };
  const compare=(name,source,candidate)=>compared(call,name,contract,source,candidate);
  // One line can answer as well as a long prompt on this input and still say less. The person sees what it leaves out.
  const settled=async(line,source)=>{line.differences=await compare(line.name,source,line.prompt);line.shown=true;return line};

  const write=async(name,message,task,options)=>test(name,await written(call,name,message,task,{kind,contract,...options}));
  // A first draft, and one finishing round when something still fails.
  const draft=async(name,task,options,protect)=>{
    const first=await write(name,'FIRST DRAFT',task,options);
    if(first.perfect)return [first];
    return [first,await write(name+'-final','FINAL DRAFT',CORRECT,{current:first.prompt,context:{remaining:lessonsOf(first,contract),protect},values:{current:first.prompt,feedback:'none'}})];
  };

  const secondLook=(name,source,v,lost)=>lookedAgain(call,name,{input,request:amplifying()?base:null,control,contracts:{own:{authority,contract},...(amplifying()?{base:{authority:base,contract:baseContract}}:{})}},source,v,lost);
  const optimize=source=>{
    steps.push('optimization');
    return optimized(source,{versions,contract,baseContract,test,look:secondLook,record:(name,prompt)=>({name,under,prompt,length:length(prompt)}),
      compare:(name,source,prompt)=>compare(name,source.prompt,prompt),
      rewrite:async(name,mode,source,history)=>{const text=await distilled(call,name,mode,{source:source.prompt,contract,history});return text===source.prompt?null:text}});
  };
  const shorten=async(best,made,line)=>{
    // A line that keeps everything the working prompt got right is already its full rewrite.
    if(line&&line.length<best.length&&(line.goal||!best.goal)&&!missing(best,line).length)return done('One line does as well as the prompt.',await settled(line,authority));
    const winner=await optimize(best);
    return done(made+(winner.name===best.name?' No shorter version keeps everything it does.':' Then shortened.')+(winner.goal||!best.goal?'':' A second look found that it misses the goal too.'),winner);
  };
  const finish=async(best,made)=>best.goal?shorten(best,made):done('The best version still misses the goal, so it was not optimized.',best);

  if(!await without())return done(NO_ROOM);
  const line=await quick();

  if(!design){
    // A line that answers perfectly ends the work, unless the promise itself is in question.
    if(line?.perfect&&line.length<length(original)&&!contract.defects?.length&&!contract.differences?.length)return done('One line is enough.',await settled(line,original));
    const said=await test('original',original);
    if(mode==='optimize'||said.perfect)diagnosis={route:'optimize',finding:said.perfect?'Nothing fails.':'Optimization was asked for.'};
    else diagnosis=parsed(await call('diagnose','large',fill('DIAGNOSE',{material:JSON.stringify({class:kind,prompt:original,person:person??null,recovered_contract:bare(contract),input,case_limits:limits,
      ...(amplifying()?{base_prompt:base,base_contract:bare(baseContract)}:{}),answer:said.answer,judgment:said.own,...(amplifying()?{base_judgment:said.base,
        without_amplifier:{answer:control.answer,judgment:marks(control.own),base_judgment:marks(control.base)}}:{}),
      computed:{goal_met:said.goal,failed:said.failed.map(f=>f.id+': '+f.evidence),...(amplifying()?{gained:said.gained,lost:said.lost}:{})}})})));
    if(!['optimize','correct','redesign','hold'].includes(diagnosis.route))throw Error('Unknown route: '+diagnosis.route);
    steps.push('diagnosis: '+diagnosis.route);
    if(diagnosis.route==='hold')return done('Repair this first. '+diagnosis.next);
    if(diagnosis.route==='optimize')return shorten(said,'The prompt needs no correction.',line);
    if(diagnosis.route==='correct'){
      const {decisions,protect}=diagnosis;
      const drafts=await draft('correct',CORRECT,{current:original,context:{decisions,lessons:lessonsOf(said,contract),protect},values:{mode:'correction',source:original}},protect), best=choose('design',[said,...drafts]);
      if(best.goal)return shorten(best,'Corrected.',line);
      // Two rounds of correction did not reach the goal, so the promise itself has to be looked at.
      steps.push('correction missed the goal: redesign');
      diagnosis={...diagnosis,still_missing:lessonsOf(best,contract)};
    }
    if(!await propose())return done('A proposal to agree on.',null,true);
    agree();
    if(!await without())return done(NO_ROOM);
    return create(await quick());
  }
  return create(line);

  // The original does not compete with its redesign. It can answer well once and still contradict itself.
  async function create(line){
    steps.push(creating?'creation':'redesign');
    if(line?.perfect)return done('One line is enough.',await settled(line,authority));
    // A line that already gets most of the result is where the prompt starts.
    const most=line&&line.passed.length>line.failed.length, {decisions,protect}=diagnosis??{};
    const start=most?`\n\nA single line that already gets most of the agreed result. Keep what it does well and build the rest of the prompt from it:\n${line.prompt}`:'';
    if(most)steps.push('built from the line');
    const context={...(diagnosis?{decisions,protect}:{decisions:'none yet: nothing has been written'}),...(most?{still_missing:lessonsOf(line,contract)}:{})};
    const source=(creating?`The person's words: ${idea}\n\nAgreed result: ${design.result}`:
      `Original prompt:\n${original}\n\n${person?`The person's words:\n${person}\n\n`:''}Agreed result:\n${design.result}\n\nApproved changes:\n${JSON.stringify(design.changes)}`)+start;
    const drafts=await draft(creating?'create':'redesign',AGREED,{current:creating?'':original,context,values:{mode:creating?'creation':'redesign',source}},protect??[]);
    const best=choose('design',[...(line?[line]:[]),...drafts]);
    if(best===line&&line.goal)return done('One line does better than what was written.',await settled(line,authority));
    if(best===line)await settled(line,authority);
    return finish(best,creating?'Created.':'Redesigned.');
  }
}
