import {loaded,sizes,unfenced,parsed,answering,bare,missing,lessonsOf,rows,measure,tested,agreed,recovered,classified,proposed,judged,compared,written,distilled,losses,retry,lookedAgain,FULL,PARTIAL,CORRECT,AGREED} from './fast.mjs';

const fill=loaded('./max.txt');
export {sizes};
const PAIR=[0,1];
const both=f=>Promise.all(PAIR.map(f));
const isPart=id=>/ part /.test(id);

// What changes between two versions, case by case. Totals never mix the cases, so a gain in one cannot hide a loss in the other.
export const change=(best,next)=>PAIR.map(i=>({gained:missing(next.cases[i],best.cases[i]),lost:missing(best.cases[i],next.cases[i])}));
// A goal part is never traded away. Gaining one outweighs a lost rule, and gaining a rule counts when nothing was lost.
// A part the improved prompt already misses alone is not the goal of the amplifier.
export function replaces(best,next,alone=[]){
  const diff=change(best,next), goal=i=>id=>isPart(id)&&!(id.startsWith('base ')&&alone[i]?.failed.includes(id));
  if(diff.some((d,i)=>d.lost.some(goal(i))))return false;
  return diff.some((d,i)=>d.gained.some(goal(i)))||diff.every(d=>!d.lost.length)&&diff.some(d=>d.gained.length>0);
}
const holds=(source,next)=>change(source,next).every(d=>!d.lost.length);

// Max itself, for whatever can be used twice: a prompt or a flow. s holds what is known so far, and k how one kind of thing is run, written and compared.
// k.field names where a version keeps its body. k.text(body) is how the body reads in a message. A writer returns null when it changed nothing.
// Every repair starts from the best version. Nothing here counts rounds: work ends when no distinct repair or saving is left.
export function paired(s,k){
  const {call,mode,noun,original,person,decisions,cases,length,done,text=b=>b}=k, creating=mode==='create', body=v=>v[k.field];
  const PROPOSAL='A proposal to agree on.';
  const propose=async()=>{
    // The finding and its consequence can quote a case, so the proposal gets only what applies to any use.
    const d=s.diagnosis, handed=d&&{decisions:d.decisions,protect:d.protect,goal_question:d.goal_question,still_missing:d.still_missing};
    const ask=previous=>proposed(call,{before:s.before,person,decisions,diagnosis:handed,previous,...k.proposal()});
    let made=await ask(k.previous??s.design);
    // Something left unaccounted for is the proposal's omission, not a choice. It is completed once before the person has to see it.
    const {parts,rules}=made.design.unaccounted;
    if(parts.length+rules.length&&!made.design.questions.length&&(!d?.goal_question||decisions))made=await ask(made.design);
    s.design={...made.design,from:{...k.from(),contrast:s.contrast,diagnosis:s.diagnosis,before:s.before}};
    return !made.asks;
  };
  // Calls that can happen again under another agreement carry its name, so an agreed proposal goes on beside the saved calls it came from.
  const scope=()=>s.under==='agreed'?'-agreed'+(s.design.revision>1?'-'+s.design.revision:''):'';
  const agree=()=>{s.contract=s.design.contract;s.authority=agreed(s.design);s.under='agreed'};

  const joined=v=>({...v,goal:v.cases.every(c=>c.goal),perfect:v.cases.every(c=>c.perfect)});
  // from: the version this one changes a little, so only what the change can reach has to be used again.
  const test=async(name,made,more,from)=>{
    const read=await both(i=>k.read(name+'-'+(i+1),i,made,from));
    const v=joined({name,under:s.under,[k.field]:made,length:length(made),cases:read,...more});
    s.versions.push(v);return v;
  };
  const saved=v=>{s.versions[s.versions.findIndex(x=>x.name===v.name)]=v;return v};
  const quick=async()=>{
    if(!k.shortcut)return null;
    const id='line'+scope(), line=unfenced(await k.shortcut({id,kind:k.kind(),contract:bare(s.contract)})??'');
    return line&&!line.includes('\n')?test(id,...k.lined(line)):null;
  };
  const settled=async line=>saved(Object.assign(line,{differences:await k.compare(line.name,null,body(line)),shown:true}));

  // Losses that would block a version are read again beside the other use of the same case, never across cases.
  const looked=async(source,v)=>{
    const read=await both(i=>{
      const lost=missing(source.cases[i],v.cases[i]);
      return lost.length?k.look(v.name+'-'+(i+1),i,source.cases[i],v.cases[i],lost):[source.cases[i],v.cases[i]];
    });
    return [source,v].map((x,n)=>saved(joined({...x,cases:read.map(r=>r[n])})));
  };
  const contest=async(best,next)=>{
    const controls=cases.map(c=>c.control), blocked=()=>!replaces(best,next,controls);
    if(blocked()&&change(best,next).some(d=>d.gained.length))[best,next]=await looked(best,next);
    const kept=!blocked();
    s.replacements.push({from:best.name,to:next.name,cases:change(best,next),kept});
    return {best:kept?next:best,next,kept};
  };

  const diagnose=async(best,tried)=>{
    const n=s.rounds.length+1, d=parsed(await call('diagnose'+scope()+'-'+n,'large',k.diagnosing(best,tried)));
    if(!['optimize','correct','redesign','hold'].includes(d.route))throw Error('Unknown route: '+d.route);
    s.diagnosis=d;s.rounds.push({version:best.name,under:s.under,diagnosis:d,made:null,kept:null});s.steps.push('diagnosis: '+d.route);
    return d;
  };
  const lessons=v=>v.cases.flatMap(c=>lessonsOf(c,s.contract));
  const same=(a,b)=>a.trim().toLowerCase()===b.trim().toLowerCase();

  // Repair the best version until it needs nothing, no distinct repair is left, or the goal itself has to be looked at.
  const improve=async(best,made,line)=>{
    const tried=[];
    for(;;){
      if(best.perfect)return shorten(best,made,line);
      const d=await diagnose(best,tried);
      if(d.route==='hold'&&!tried.length&&!best.goal)return done('Repair this first. '+d.next,best);
      if(d.route==='optimize'&&best.goal)return shorten(best,made,line);
      const agreedAlready=s.under==='agreed';
      if(d.route==='redesign'&&(!agreedAlready||d.goal_question&&!decisions))return redesign(best,!agreedAlready);
      const repair=d.next_repair||(tried.length?'':d.decisions?.join(' ')??'');
      // The same repair again teaches nothing new. A different one does, even when the last ones failed in the same place.
      if(!['correct','redesign'].includes(d.route)||!repair||tried.some(t=>same(t.repair,repair))){
        if(best.goal)return shorten(best,made,line);
        if(!agreedAlready){s.steps.push('no distinct repair left: redesign');return redesign(best,true)}
        return done('No distinct repair is left. This is the best version, and it still misses the goal.',best.name.startsWith('line')?await settled(best):best);
      }
      const name=(agreedAlready?'repair'+scope():'correct')+'-'+s.rounds.length;
      const failedBefore=tried.filter(t=>!t.kept).map(({repair,taught})=>({repair,result:taught}));
      const context={decisions:d.decisions,next_repair:repair,remaining:lessons(best),protect:d.protect,...(failedBefore.length?{failed_repairs:failedBefore}:{})};
      const next=await k.repair(name,best.name==='original',body(best),context);
      if(next===null){tried.push({repair,kept:false,taught:'the writer changed nothing',still_failing:[]});continue}
      const r=await contest(best,await test(name,next,undefined,best));
      best=r.best;Object.assign(s.rounds.at(-1),{made:r.next.name,kept:r.kept});
      tried.push({repair,kept:r.kept,taught:lessons(r.next).map(({behavior,impact})=>({behavior,impact})),still_failing:r.next.cases.flatMap((c,i)=>c.failed.map(f=>`case ${i+1}: ${f.id}`))});
      if(r.kept&&!agreedAlready)made='Corrected.';
    }
  };

  // The complete working version stays the authority through every reduction.
  const optimize=async source=>{
    s.steps.push('optimization');
    const seen=[text(body(source))];
    let best=source, history='', before=null;
    for(let n=0;;n++){
      const name=(n?'partial'+(n>1?'-'+n:''):'full')+scope()+(s.reopened?'-again'+(s.reopened>1?'-'+s.reopened:''):'');
      const made=await k.distill(name,n?PARTIAL:FULL,body(source),history);
      if(made===null||seen.includes(text(made))||length(made)>=best.length)break;
      seen.push(text(made));
      const differences=await k.compare(name,body(source),made);
      let v, lost;
      // Meaning lost on paper cannot win, so it is not run.
      if(differences.length){v={name,under:s.under,[k.field]:made,length:length(made),differences};s.versions.push(v);lost=[losses({differences,gone:[]},s.contract)]}
      else{
        v=await test(name,made,{differences},n?source:undefined);
        if(!holds(source,v)){
          const goal=source.goal;[source,v]=await looked(source,v);
          if(best.name===source.name)best=source;
          if(goal&&!source.goal)return {best:source,missed:true};
        }
        const kept=holds(source,v);
        s.replacements.push({from:source.name,to:name,cases:change(source,v),kept});
        if(kept){best=v;break}
        lost=PAIR.map(i=>losses({...v.cases[i],differences:[],gone:missing(source.cases[i],v.cases[i])},s.contract,cases[i].baseContract)).filter(l=>l.obligations.length);
      }
      // Another try is worth it while the last one recovered something.
      const left=differences.length?[1,differences.length]:[0,lost.reduce((n,l)=>n+l.obligations.length,0)];
      if(before&&(left[0]>before[0]||left[0]===before[0]&&left[1]>=before[1]))break;
      before=left;
      history=retry((k.brief??text)(made,body(source)),lost.length===1?lost[0]:{changes:[],obligations:lost.flatMap(l=>l.obligations),lessons:lost.flatMap(l=>l.lessons)});
    }
    return {best,missed:false};
  };
  const shorten=async(best,made,line)=>{
    if(line&&line.under===s.under&&line.name!==best.name&&line.length<best.length&&holds(best,line)){
      s.replacements.push({from:best.name,to:line.name,cases:change(best,line),kept:true});
      return done(`One line does as well as the ${noun}.`,await settled(line));
    }
    if(best.name.startsWith('line'))return done('One line does better than what was written.',await settled(best));
    // What was just written for a flow ends here. Making it cheaper is a separate run.
    if(k.ends&&best.name!=='original')return done(made+(best.perfect?'':' The goal is met, and something still fails.'),best);
    const {best:winner,missed}=await optimize(best);
    if(missed){s.steps.push('a second look found that the goal is missed');s.reopened++;return improve(winner,made,line)}
    return done(made+(winner.name===best.name?' No shorter version keeps everything it does.':' Then shortened.'),winner);
  };
  const redesign=async(best,write)=>{
    s.diagnosis={...s.diagnosis,still_missing:lessons(best)};
    if(!await propose()||!write)return done(PROPOSAL,null,true);
    agree();
    if(k.ready&&!await k.ready())return done(k.noRoom);
    return create(await quick());
  };
  // The original does not compete with its redesign: it answers to another contract.
  const create=async line=>{
    const made=creating?'Created.':'Redesigned.';
    s.steps.push(creating?'creation':'redesign');
    if(line?.perfect)return done('One line is enough.',await settled(line));
    // A line that already gets most of the result is where the work starts.
    const passed=line?.cases.flatMap(c=>c.passed).length, most=!!line&&passed>line.cases.flatMap(c=>c.failed).length;
    if(most)s.steps.push('built from the line');
    const name=(creating?'create':'redesign')+(s.design.revision>1?'-'+s.design.revision:''), written=await k.begin(name,most?line:null,most?lessons(line):[]);
    if(written===null){if(line)return improve(line,made,line);throw Error('Nothing was written')}
    const first=await test(name,written);
    return improve(line?(await contest(line,first)).best:first,made,line);
  };
  // From the first use to the winner, once the contract and the two cases are there.
  const start=async()=>{
    if(k.ready&&!await k.ready())return done(k.noRoom);
    const line=await quick();
    if(s.design)return create(line);
    // A line that answers perfectly ends the work, unless the promise itself is in question.
    if(line?.perfect&&line.length<length(original)&&!s.contract.defects?.length&&!(k.ends&&s.contract.differences?.length))return done('One line is enough.',await settled(line));
    const said=await test('original',original);
    if(mode==='optimize')return shorten(said,'Optimized as asked.',line);
    return improve(said,`The ${noun} needs no correction.`,line);
  };
  return {propose,agree,scope,start,proposal:()=>done(PROPOSAL,null,true)};
}
// What a run starts from. from: what an earlier proposal of the same work already knew.
export const known=(from,original)=>({contract:null,before:from.before??null,authority:original,under:'original',diagnosis:from.diagnosis??null,contrast:from.contrast??null,design:null,reopened:0,versions:[],steps:[],rounds:[],replacements:[]});

// Fast, with two contrasting cases of the same goal and as many repairs as the evidence supports. The modes and options are Fast's.
// inputs, bases: up to two of each. A single input or base fills the first, and one base serves both cases. What is missing is prepared.
export async function max({mode='improve',original,idea,person,decisions,previous,design,input,inputs,base,bases,kind,call,prompts,shortcut,length=text=>[...text].length}){
  if(!['improve','optimize','redesign','create'].includes(mode))throw Error('Unknown mode: '+mode);
  const creating=mode==='create', brief=creating?idea:original;
  if(typeof brief!=='string'||!brief.trim()||typeof call!=='function')throw Error('Supply '+(creating?'an idea':'a prompt')+' and a way to call models');
  const from=design?.from??previous?.from??{};
  inputs??=input!=null?[input]:from.inputs??[];bases??=base!=null?[base,base]:from.bases??[];kind??=from.kind;
  if(inputs.length>2||bases.length>2||[...inputs,...bases].some(s=>s!=null&&(typeof s!=='string'||!s.trim())))throw Error('Bring at most two cases, and leave out an input or base that is empty');

  const cases=PAIR.map(i=>({input:inputs[i]??null,base:bases[i]??null,baseContract:null,chosen:null,exposes:null,limits:null,...from.cases?.[i],supplied:inputs[i]!=null&&!from.cases?.[i]?.prepared}));
  const s=known(from,original), amplifying=()=>kind==='amplifying';s.design=design??null;
  const done=(why,winner=null,proposal=false)=>({mode,proposal,original:original??null,idea:idea??null,kind:kind??null,why,steps:s.steps,diagnosis:s.diagnosis,rounds:s.rounds,replacements:s.replacements,before:s.before,design:s.design,contract:s.contract,contrast:s.contrast,
    cases:cases.map(({control,...c})=>({...c,alone:control??null})),versions:s.versions,winner,gain:amplifying()&&winner?winner.cases.map(c=>c.gained.length>0):null});

  const judge=(id,i,own,answer)=>{const c=cases[i];
    return judged(call,id,own?{kind,input:c.input,request:amplifying()?c.base:null,prompt:s.authority,contract:s.contract}:{kind:'specific',input:c.input,prompt:c.base,contract:c.baseContract},answer)};
  const write=(name,message,task,options)=>written(call,name,message,task,{kind,contract:s.contract,...options});
  const p=paired(s,{call,mode,previous,noun:'prompt',field:'prompt',original,person,decisions,cases,length,done,shortcut,kind:()=>kind,lined:line=>[line],
    proposal:()=>({idea:creating?idea:null,original,kind}),
    from:()=>({kind,inputs:cases.map(c=>c.input),bases:cases.map(c=>c.chosen??c.base),cases:cases.map(({exposes,limits,prepared})=>({exposes,limits,prepared}))}),
    read:async(n,i,prompt)=>{
      const c=cases[i], answer=await call('answer-'+n,'large',amplifying()?answering(c.input,c.base,prompt):answering(c.input,prompt));
      const [own,other]=await Promise.all([judge('judge-'+n,i,true,answer),amplifying()?judge('judge-'+n+'-base',i,false,answer):null]);
      return measure({answer,own,base:other},c.control);
    },
    compare:(name,source,prompt)=>compared(call,name,s.contract,source??s.authority,prompt),
    look:(id,i,source,v,lost)=>{const c=cases[i];return lookedAgain(call,id,{input:c.input,request:amplifying()?c.base:null,control:c.control,
      contracts:{own:{authority:s.authority,contract:s.contract},...(amplifying()?{base:{authority:c.base,contract:c.baseContract}}:{})}},source,v,lost)},
    diagnosing:(best,tried)=>fill('DIAGNOSE PAIR',{material:JSON.stringify({class:kind,prompt:best.prompt,person:person??null,decisions:decisions??null,recovered_contract:bare(s.contract),
      cases:PAIR.map(i=>{const c=cases[i],v=best.cases[i];return {input:c.input,exposes:c.exposes,limits:c.limits,...(amplifying()?{base_prompt:c.base,base_contract:bare(c.baseContract)}:{}),answer:v.answer,judgment:v.own,
        ...(amplifying()?{base_judgment:v.base,without_amplifier:{answer:c.control.answer,judgment:c.control.own,base_judgment:c.control.base}}:{}),
        computed:{goal_met:v.goal,failed:v.failed.map(f=>f.id+': '+f.evidence),...(amplifying()?{gained:v.gained,lost:v.lost}:{})}}}),history:tried})}),
    repair:(name,first,current,context)=>write(name,first?'FIRST DRAFT':'FINAL DRAFT',CORRECT,{current,context,values:first?{mode:'correction',source:current}:{current,feedback:'none'}}),
    distill:(name,step,source,history)=>distilled(call,name,step,{source,contract:s.contract,history}),
    begin:(name,line,still_missing)=>{
      const {decisions,protect}=s.diagnosis??{};
      const context={...(s.diagnosis?{decisions,protect}:{decisions:'none yet: nothing has been written'}),...(line?{still_missing}:{})};
      const source=(creating?`The person's words: ${idea}\n\nAgreed result: ${s.design.result}`:
        `Original prompt:\n${original}\n\n${person?`The person's words:\n${person}\n\n`:''}Agreed result:\n${s.design.result}\n\nApproved changes:\n${JSON.stringify(s.design.changes)}`)
        +(line?`\n\nA single line that already gets most of the agreed result. Keep what it does well and build the rest of the prompt from it:\n${line.prompt}`:'');
      return write(name,'FIRST DRAFT',AGREED,{current:creating?'':original,context,values:{mode:creating?'creation':'redesign',source}});
    },
    ready:()=>without(),noRoom:'Choose other cases. The answers already meet the amplifier\'s goal without it.'});

  if(creating&&!design&&!await p.propose())return p.proposal();
  kind??=await classified(call,creating?s.design.line:original);
  if(!['specific','amplifying'].includes(kind))throw Error('Unknown kind of prompt: '+kind);
  if(!creating&&!design)s.contract=s.before=await recovered(call,'contract',kind,original,person);
  if(mode==='redesign'&&!design&&!await p.propose())return p.proposal();
  if(s.design)p.agree();

  // The two cases, prepared together so that they ask for opposite decisions. What the person brought stays as it is.
  const available=amplifying()?prompts??tested():[];
  const take=c=>{const p=available.find(p=>p.id===c.base);if(p)Object.assign(c,{chosen:p.id,base:p.prompt,baseContract:p.contract})};
  cases.forEach(take);
  const prepare=async(id,asked,extra)=>{
    const made=parsed(await call(id,'medium',fill('PREPARE PAIR',{material:JSON.stringify({class:kind,prompt:s.authority,contract:bare(s.contract),
      cases:cases.map((c,i)=>({input:asked.includes(i)?null:c.input,...(amplifying()?{specific_prompt:c.base}:{})})),
      ...(cases.some(c=>amplifying()&&!c.base)?{tested:available.map(({id,use,contract})=>({id,use,contract}))}:{}),...extra})})));
    if(made.cases?.length!==2)throw Error('Unreadable preparation');
    s.contrast={decision:made.decision,contrast:made.contrast};
    cases.forEach((c,i)=>{
      const m=made.cases[i];Object.assign(c,{exposes:m.exposes??null,limits:m.limits??null});
      if(asked.includes(i))Object.assign(c,{input:m.input,prepared:true});
      if(amplifying()&&!c.base){c.base=m.base;take(c);if(!c.chosen)c.base=null}
    });
    if(cases.some(c=>typeof c.input!=='string'||!c.input.trim()))throw Error('The preparation returned no input');
  };
  const absent=PAIR.filter(i=>!cases[i].input);
  if(absent.length||amplifying()&&cases.some(c=>!c.base))await prepare('prepare',absent);
  if(amplifying()){
    if(cases.some(c=>!c.base))return done('Bring a specific prompt. None of the tested ones fits this amplifier.');
    for(const [i,c] of cases.entries())c.baseContract??=i&&c.base===cases[0].base?cases[0].baseContract:await recovered(call,i?'contract-base-2':'contract-base','specific',c.base);
  }

  // The same model without the amplifier, on each case. A prepared case that needs no help is prepared again once.
  const room=c=>c.control.own.parts.some(p=>p.mark==='fail');
  const alone=async(i,suffix='')=>{
    const c=cases[i], n=(i+1)+suffix;
    if(!c.unaided){const answer=await call('answer-alone-'+n,'large',answering(c.input,c.base));c.unaided={answer,base:await judge('judge-alone-'+n+'-base',i,false,answer)}}
    c.control={...c.unaided,own:await judge('judge-alone-'+n+p.scope(),i,true,c.unaided.answer)};
    c.control.failed=measure(c.control).failed.map(f=>f.id);
  };
  const without=async()=>{
    if(!amplifying())return true;
    await both(i=>alone(i));
    const full=PAIR.filter(i=>!room(cases[i])&&cases[i].prepared&&!s.versions.length);
    if(full.length){
      await prepare('prepare-2',full,{already_good_without_amplifier:full.map(i=>cases[i].input)});
      for(const i of full)delete cases[i].unaided;
      await Promise.all(full.map(i=>alone(i,'-again')));
    }
    for(const c of cases)c.room=room(c);
    return cases.some(c=>c.room);
  };
  return p.start();
}
