import {loaded,parsed,unfenced,bare,rows,reading,measure,missing,choose,lessonsOf,agreed,proposed,lookedAgain,optimized} from './fast.mjs';

const fill=loaded('./fast-flow.txt');
const REPLIES=8, REPAIRS=2;
const asText=flow=>typeof flow==='string'?flow:JSON.stringify(flow);
export const sizeOf=flow=>typeof flow==='string'?[...flow].length:flow.reduce((n,f)=>n+[...f.content].length,0);
// A file that another list of the same message already holds is named there, never repeated.
const same=(flow,base,where)=>Array.isArray(flow)&&Array.isArray(base)?flow.map(f=>base.some(b=>b.path===f.path&&b.content===f.content)?{path:f.path,same_as:where}:f):flow;
const said=turns=>turns.map(t=>(t.fresh?'--- A new conversation begins ---\n\n':'')+`${t.who}: ${t.text}`).join('\n\n');
const acting=(flow,turns)=>`${flow}\n\n--- The conversation so far ---\n\n${said(turns)}\n\n--- End of the conversation so far ---\n\nWrite only your next message to the person.`;

// A writer returns only the files it touched. They are laid over the version it started from, and null content removes a file.
// The result is null when nothing changed.
function laid(source,reply){
  const text=unfenced(reply);
  if(typeof source==='string')return text===source?null:text;
  const {files}=JSON.parse(text);
  if(!Array.isArray(files)||files.some(f=>typeof f?.path!=='string'||f.content!==null&&typeof f.content!=='string'))throw Error('Unreadable files');
  const touched=files.filter(f=>source.find(s=>s.path===f.path)?.content!==(f.content??undefined));
  return touched.length?[...source.filter(s=>!touched.some(f=>f.path===s.path)),...touched.filter(f=>f.content!==null)]:null;
}
// In a project the line takes the place of the instructions an agent loads by itself. Everything else stays.
const LOADED=/(^|\/)(AGENTS|CLAUDE)(\.override)?\.md$/i;
function lined(flow,line){
  if(typeof flow==='string')return line;
  const top=flow.filter(f=>LOADED.test(f.path)&&!f.path.includes('/')).map(f=>f.path);
  return [...flow.filter(f=>!LOADED.test(f.path)),...(top.length?top:['AGENTS.md']).map(path=>({path,content:line}))];
}

const filled=s=>typeof s==='string'&&!!s.trim();
// Checks what the person brought and records its form.
export function brought({mode,original,idea,files,call,open}){
  if(!['improve','optimize','redesign','create'].includes(mode))throw Error('Unknown mode: '+mode);
  const creating=mode==='create', start=creating?files??null:original, project=Array.isArray(start);
  if(typeof call!=='function'||(creating?!filled(idea):!project&&!filled(original)))throw Error('Supply '+(creating?'an idea':'a flow')+' and a way to call models');
  if(project&&(typeof open!=='function'||start.some(f=>!filled(f?.path)||typeof f.content!=='string')||!creating&&!start.length))throw Error('Supply the files of the project and a way to run it');
  return {creating,start,project,form:project?'files':'text',source:asText(start??'')};
}
export const isCase=c=>filled(c?.input)&&filled(c?.person)&&(c.later===undefined||Array.isArray(c.later)&&c.later.every(filled));

// The steps Fast and Max share for a flow. now() gives the contract in force: {contract, authority, under}.
export function using({call,open,original,start,project,form,source},now){
  // One run: the agent answers, and the person answers it from their private account. The agent always receives the last reply.
  const type=()=>['conversation','project'].includes(now().contract?.type)?now().contract.type:project?'project':'conversation';
  const talk=async(name,flow,scene,resume)=>{
    const needs=project||type()==='project', files=typeof flow==='string'?[{path:'AGENTS.md',content:flow}]:flow;
    if(needs&&typeof open!=='function')throw Error('A file flow or project needs open to run');
    const place=needs?await open(name,files,resume&&{version:resume.version,conversation:resume.from,files:resume.files}):null, turns=resume?resume.source.run.turns.slice(0,resume.turn):[], left=resume?resume.source.run.left.slice(0,resume.from-1):[], people=resume?resume.source.run.people.slice(0,resume.from-1):[];let state='out of turns', n=turns.filter(t=>t.who==='Assistant').length, person=resume?.people??0;
    const answer=async()=>{const id=`answer-${name}-${++n}`;if(place){const {text,commands}=await place.say(id,turns.at(-1).text);turns.push({who:'Assistant',commands,text})}else turns.push({who:'Assistant',text:unfenced(await call(id,'medium',acting(flow,turns)))})};
    const conversations=[scene.input,...(type()==='project'?scene.later??[]:[])];
    for(let c=(resume?.from??1)-1;c<conversations.length;c++){
      if(c>(resume?.from??1)-1){people.push(person);left.push((await place.fresh()).changes)}
      turns.push({who:'Person',...(c?{fresh:true}:{}),text:conversations[c]});await answer();state='out of turns';
      for(let i=1;i<=REPLIES;i++){
        const r=parsed(await call(`person-${name}-${++person}`,'medium',fill('PERSON',{person:scene.person,conversation:said(turns)})));
        if(!['continue','done','blocked'].includes(r.state)||r.state==='continue'&&!filled(r.reply))throw Error('Unreadable reply of the person');
        if(filled(r.reply)){turns.push({who:'Person',text:r.reply});await answer()}
        if(r.state!=='continue'){state=r.state;break}
      }
      if(state==='blocked')break;
    }
    return {state,turns,left,people,...(place?await place.end():{})};
  };
  const shown=(r,base,where)=>({conversation:r.turns,...('starting' in r?{starting_files:same(r.starting,base,where),changes:r.diff,final_files:r.files.filter(f=>!r.starting.some(s=>s.path===f.path&&s.content===f.content)),...(r.left?.length?{left_by_earlier:r.left}:{})}:{}),ended:r.state});
  const brief=(flow,base)=>asText(same(flow,base,'the working flow'));
  return {
    shown,brief,
    contract:async person=>parsed(await call('contract','large',fill('CONTRACT-FLOW',{material:JSON.stringify({form,flow:source,...(person?{person}:{})})}))),
    // Uses a version with one person and judges the whole run.
    async read(name,flow,scene,sourceVersion,versions=[]){
      const {contract,authority,under}=now();let resume,selected,carried,tried;
      if(sourceVersion&&type()==='project'&&open?.resumes===true&&scene.later?.length){
        const before=sourceVersion.flow, focus=parsed(await call('focus-'+name,'large',fill('FOCUS-FLOW',{material:JSON.stringify({type:type(),before,after:same(flow,before,'before'),parts:contract.parts.map((text,i)=>({part:i+1,text})),rules:contract.rules.map((r,i)=>({rule:i+1,...r})),conversations:[scene.input,...scene.later]})})));
        if(Number.isInteger(focus.from)&&focus.from>=2&&focus.from<=scene.later.length+1&&sourceVersion.run.turns.filter(t=>t.fresh).length>=focus.from-1){
          selected=[...new Set([...(focus.parts??[]).map(n=>'own part '+n),...(focus.rules??[]).map(n=>'own rule '+n),...sourceVersion.failed.map(x=>x.id)])];carried=sourceVersion.passed.filter(id=>!selected.includes(id));
          let stateSource=sourceVersion;while(stateSource.tried&&stateSource.tried.from>=focus.from)stateSource=versions.find(v=>v.name===stateSource.tried.source);
          let count=0;const turn=sourceVersion.run.turns.findIndex(t=>t.fresh&&++count===focus.from-1);
          const people=sourceVersion.run.people[focus.from-2];
          resume={from:focus.from,source:sourceVersion,turn,people,version:stateSource.name,files:typeof stateSource.flow==='string'?[{path:'AGENTS.md',content:stateSource.flow}]:stateSource.flow};
          tried={from:focus.from,source:sourceVersion.name,why:focus.why,selected,carried};
        }
      }
      const run=await talk(name,flow,scene,resume);
      const judged=await call('judge-'+name,'large',fill('JUDGE-FLOW',{material:JSON.stringify({type:type(),original_flow:authority,goal:contract.goal,parts:contract.parts.map((text,i)=>({part:i+1,text})).filter(x=>!carried?.includes('own part '+x.part)),
        rules:contract.rules.map((r,i)=>({rule:i+1,...r})).filter(x=>!carried?.includes('own rule '+x.rule)),private_account:scene.person,...shown(run,under==='original'?original:null,'original_flow')})}));
      const marks=parsed(judged);if(carried)for(const [list,key] of [['parts','part'],['rules','rule']])marks[list].push(...sourceVersion.own[list].filter(x=>carried.includes(`own ${key} ${x[key]}`)).map(x=>({...x,carried:true})));
      const own=reading(JSON.stringify(marks),contract);return {run,own,...(tried?{tried}:{})};
    },
    // Without a source it compares with what the flow has to deliver.
    async compare(name,source,candidate){
      const {contract,authority,under}=now(), from=source??(under==='original'?original:authority);
      return parsed(await call('preserve-'+name,'large',fill('PRESERVATION-FLOW',{contract:JSON.stringify(rows(contract)),source:asText(from),candidate:brief(candidate,from)}))).differences;
    },
    write:async(name,message,flow,context,values={})=>laid(flow,await call(name,'large',fill(message,{type:type(),form:form==='text'?'one text':'files',contract:JSON.stringify(rows(now().contract)),source:asText(flow),decisions:JSON.stringify(context),...values}))),
    distill:async(name,mode,flow,history)=>laid(flow,await call('distill-'+name,'large',fill('DISTILL-FLOW',{type:type(),form:form==='text'?'one text':'files',mode,contract:JSON.stringify(rows(now().contract)),source:asText(flow),history}))),
    look:(name,scene,source,v,lost)=>lookedAgain(call,name,{contracts:{own:{contract:now().contract}},message:failures=>fill('SECOND-LOOK-FLOW',{material:JSON.stringify({private_account:scene.person,failures,a:shown(v.run,source.run.starting,'b.starting_files'),b:shown(source.run)})})},source,v,lost),
    lined:line=>lined(start??'',line),
    design:{message:material=>fill('DESIGN-FLOW',{material})},
  };
}
// What the writer of a new or redesigned flow receives. line: a single line that already gets most of the result.
export const briefing=({creating,idea,person,design,diagnosis,line,still_missing})=>({...(creating?{words:idea}:person?{words:person}:{}),result:design.result,...(creating?{}:{changes:design.changes}),
  ...(diagnosis?.decisions?{decisions:diagnosis.decisions}:{}),protect:diagnosis?.protect??[],...(line?{line,still_missing}:{})});

// original: one text or files as [{path,content}]. The contract decides its type.
// To create, idea takes its place, and files brings the starting project when the flow lives in one. An empty list starts from nothing.
// person: what they want, in their words. case: {input, person, later?}; later contains openings of fresh project conversations.
// mode: 'improve' runs the flow once and lets the diagnosis choose. 'optimize' and 'redesign' go straight there. 'create' takes an idea.
// A redesign or a creation comes back as a proposal, with no winner, only when it has something to ask or left something unaccounted for.
// It goes on when it returns as design, agreed by the person. decisions: what the person settled. previous: a proposal to revise.
// call(id,size,text) returns the reply of a fresh model. Saving replies by id lets an interrupted run resume.
// open(name,files,from?), for file flows and projects: puts a version in a copy and returns {say(id,text), fresh(), end()}. say gives the agent the newest reply in one
// continuing session and returns {text,commands:[{command,exit,output}]}. end returns {starting,diff,files}: the flow as the agent found it, every
// change to the project, and the files as they ended. fresh starts a new session and returns {changes}; open.resumes enables partial retries.
// around: the names of the project's other files, when the flow is only part of it. They help prepare a case. No version may replace one.
// shortcut({id,kind,contract}): optional. It returns one line to give the agent before anything longer is tried.
export async function fastFlow({mode='improve',original,idea,files,person,decisions,previous,design,case:given,around=[],call,open,shortcut}){
  const flow={original,...brought({mode,original,idea,files,call,open})}, {creating,start,project,form,source}=flow;
  const from=design?.from??previous?.from??{};
  let scene=given??from.case??null;
  if(scene&&!isCase(scene))throw Error('A case needs its first message and the private account of the person');

  const versions=[], steps=[];
  let contract=null, before=from.before??null, diagnosis=from.diagnosis??null, under='original', authority=source;
  const use=using({...flow,call,open},()=>({contract,authority,under}));
  const type=()=>['conversation','project'].includes(contract?.type)?contract.type:project?'project':'conversation';
  const done=(why,winner=null,proposal=false)=>({mode,type:type(),form,proposal,original:original??null,idea:idea??null,why,steps,before,contract:contract&&bare(contract),diagnosis,design:design??null,case:scene,versions,winner});
  const propose=async()=>{
    const made=await proposed(call,{before,person,decisions,diagnosis,previous,...use.design,
      source:creating?{form,idea,...(project?{files}:{})}: {type:type(),flow:source,contract:bare(before)}});
    design={...made.design,from:{case:scene,diagnosis,before}};
    return !made.asks;
  };
  const agree=()=>{contract=design.contract;authority=agreed(design);under='agreed'};
  const PROPOSAL='A proposal to agree on.';

  if(creating&&!design&&!await propose())return done(PROPOSAL,null,true);
  if(!creating&&!design)contract=before=await use.contract(person);
  if(mode==='redesign'&&!design&&!await propose())return done(PROPOSAL,null,true);
  if(design)agree();
  if(!scene){
    scene=parsed(await call('prepare','medium',fill('PREPARE-FLOW',{material:JSON.stringify({type:type(),flow:authority,contract:bare(contract),...(project&&design?{project:start}:{}),...(around.length?{other_files:around}:{})})})));
    if(!isCase(scene))throw Error('The preparation returned no case');
  }

  const record=(name,flow)=>({name,under,flow,length:sizeOf(flow)});
  const test=async(name,flow,source)=>{const v=measure({...record(name,flow),...await use.read(name,flow,scene,source,versions)});versions.push(v);return v};

  const quick=async()=>{
    if(!shortcut)return null;
    const id=under==='agreed'?'line-agreed':'line', line=unfenced(await shortcut({id,kind:type(),contract:bare(contract)})??'');
    return line&&!line.includes('\n')?{...await test(id,use.lined(line)),line}:null;
  };
  // One line can do as well on this case and still say less. The person sees what it leaves out.
  const settled=async line=>{const v=versions.find(v=>v.name===line.name);return Object.assign(v,{line:line.line,shown:true,differences:await use.compare(line.name,null,line.flow)})};

  // The whole draft, then targeted repairs of the best one while each repair passes more. A repair starts from the judge's lessons, never from a new diagnosis.
  const drafted=async(name,context,protect)=>{
    const flow=await use.write('draft-'+name,'CHANGE-FLOW',start??'',context,{mode:name});
    if(!flow)return [];
    const made=[await test(name,flow)];
    let best=made[0];
    for(let i=1;i<=REPAIRS&&!best.perfect;i++){
      const id=`${name}-final-${i}`, fixed=await use.write('final-'+id,'FINAL-DRAFT-FLOW',best.flow,{remaining:lessonsOf(best,contract),protect});
      if(!fixed)break;
      const v=await test(id,fixed,best);made.push(v);
      if(best.goal===v.goal?v.passed.length<=best.passed.length:best.goal)break;
      best=v;
    }
    return made;
  };

  // A line that keeps everything the working flow got right takes its place.
  const enough=(line,best)=>line&&line.length<best.length&&(line.goal||!best.goal)&&!missing(best,line).length;
  const shorten=async(best,line)=>{
    if(enough(line,best))return done('One line does as well as the flow.',await settled(line));
    steps.push('optimization');
    const winner=await optimized(best,{versions,contract,record,test,look:(name,...rest)=>use.look(name,scene,...rest),text:v=>use.brief(v.flow,best.flow),compare:(name,source,flow)=>use.compare(name,source.flow,flow),
      rewrite:(name,mode,source,history)=>use.distill(name,mode,source.flow,history)});
    return done((winner.name===best.name?'No shorter version keeps everything the flow does.':'Shortened, and it keeps everything the flow did.')+(winner.goal?'':' It still misses the goal.'),winner);
  };
  const finish=async(best,made,line)=>enough(line,best)?done('One line does as well as what was written.',await settled(line)):
    done(made+(best.perfect?'':best.goal?' The goal is met, and something still fails.':' The best version still misses the goal.'),best);

  const line=await quick();
  if(design)return create(line);
  // A perfect line ends the work, unless the promise itself is in question.
  if(line?.perfect&&line.length<sizeOf(original)&&!contract.defects?.length&&!contract.differences?.length)return done('One line is enough.',await settled(line));
  const first=await test('original',original);
  if(mode==='optimize'||first.perfect)diagnosis={route:'optimize',finding:first.perfect?'Nothing fails.':'Optimization was asked for.'};
  else diagnosis=parsed(await call('diagnose','large',fill('DIAGNOSE-FLOW',{material:JSON.stringify({type:type(),flow:source,contract:bare(contract),private_account:scene.person,...use.shown(first.run,original,'flow'),judgment:first.own,failed:first.failed,
    ...(person?{person}:{}),...(decisions?{decisions}:{})})})));
  if(!['optimize','correct','redesign','hold'].includes(diagnosis.route))throw Error('Unknown route: '+diagnosis.route);
  steps.push('diagnosis: '+diagnosis.route);
  if(diagnosis.route==='hold')return done('Repair this first. '+diagnosis.next);
  if(diagnosis.route==='optimize')return shorten(first,line);
  // A choice only the person can make is theirs before anything is written.
  if(diagnosis.route==='correct'&&(!diagnosis.goal_question||decisions)){
    const {decisions:change,protect}=diagnosis;
    const best=choose('design',[first,...await drafted('correct',{decisions:change,protect},protect)]);
    if(best.goal)return finish(best,best===first?'No correction did better than the original.':'Corrected.',line);
    steps.push('correction missed the goal: redesign');
    diagnosis={...diagnosis,still_missing:lessonsOf(best,contract)};
  }
  if(!await propose())return done(PROPOSAL,null,true);
  agree();
  return create(await quick());

  // The original does not compete with its redesign. It can work well once and still contradict itself.
  async function create(line){
    const name=creating?'create':'redesign';
    steps.push(creating?'creation':'redesign');
    if(line?.perfect)return done('One line is enough.',await settled(line));
    const most=line&&line.passed.length>line.failed.length;
    if(most)steps.push('built from the line');
    const context=briefing({creating,idea,person,design,diagnosis,...(most?{line:line.line,still_missing:lessonsOf(line,contract)}:{})});
    const best=choose('design',[...(line?[line]:[]),...await drafted(name,context,context.protect)]);
    if(!best)throw Error('Nothing was written');
    return best===line?done(line.goal?'One line does better than what was written.':'One line does better than what was written, and still misses the goal.',await settled(line)):finish(best,creating?'Created.':'Redesigned.',line);
  }
}
