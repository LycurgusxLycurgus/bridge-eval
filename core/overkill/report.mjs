// One report for every comparison: quality, what supports it, fulfillment with its evidence, then efficiency.
const cell=s=>String(s).replaceAll('|','\\|').replace(/\s+/g,' ');
const mark=value=>value==null?'Untested':value?'✅':'❌';
const table=(head,rows)=>['| '+head.join(' | ')+' |','|'+head.map((_,i)=>i?'---:':'---').join('|')+'|',...rows.map(r=>'| '+r.join(' | ')+' |')].join('\n');

export function wins(proof){
  const n={evidence:{candidate:0,control:0},efficiency:{candidate:0,control:0},judge:{candidate:0,control:0},unsettled:0,untested:0};
  for(const c of proof.cases)for(const {support,settled} of c.rows){
    if(support)n[support][settled]++;
    else n[settled==='untested'?'untested':'unsettled']++;
  }
  return n;
}
const saving=(a,b)=>a>0&&b>0?((b-a)*100/b).toFixed(1)+'%':'unknown';
const basis=(support,oneTurn)=>({evidence:'observable evidence',efficiency:oneTurn?'a shorter prompt':'the lower measured cost',judge:"the judge's choice"})[support]||'the comparison';

function decisions(comparisons,oneTurn=false){
  const lines=[];
  for(const {proof,labels} of comparisons){
    const verdict=proof.verdict;
    if(!verdict)continue;
    const winner=labels[verdict.winner]||verdict.winner;
    const blocked=verdict.blocked||[];
    const misses=blocked.map(({label,evidence,origin})=>{
      const version=labels.candidate;
      const source=origin==='introduced'?'introduced':'has';
      const uncertainty=origin==='unclear'?' (origin unclear)':'';
      return `${version} ${source} a blocking miss on ${cell(label)}${uncertainty}${evidence?': '+cell(evidence):''}`;
    });
    lines.push(misses.length
      ? `${winner} won because ${misses.join('; ')}.`
      : `${winner} won by ${basis(verdict.support,proof.oneTurn??oneTurn)}.`);
  }
  return lines;
}

// Return the first rewritten version that lost an evidence-settled row to the original.
export function regressions(result){
  const versions=['pre-revision','revision','repair'].filter(v=>result.texts?.[v]!==undefined), first=new Map(), byVersion=new Map();
  for(const version of versions){
    const proof=result.comparisons?.[version+'-original']||result.comparisons?.['original-'+version];
    if(!proof)continue;
    const candidate=proof.labels?.candidate===version?'candidate':proof.labels?.control===version?'control':null;
    if(!candidate)continue;
    const original=candidate==='candidate'?'control':'candidate';
    for(const [rowIndex,row] of (proof.cases?.[0]?.rows||[]).entries())if(row.support==='evidence'&&row.settled===original){
      if(!first.has(rowIndex))first.set(rowIndex,version);
      const losses=byVersion.get(version)||[];
      losses.push({rowIndex,row});
      byVersion.set(version,losses);
    }
  }
  const losses=[];
  for(const [version,items] of byVersion)for(const {rowIndex,row} of items){
      const firstVersion=first.get(rowIndex),owned=result.owners?.[firstVersion], lines=(owned?.text||'').split('\n');
      const serving=(owned?.owners||[]).filter(o=>o.rows?.includes(rowIndex)).map(o=>({line:o.line,text:lines[o.line-1]??''}));
      const edits=(version==='repair'?result.repair?.edits?.applied||[]:result.edits?.applied||[]).filter(e=>e.rows?.includes(rowIndex)).map(e=>({
        lines:e.lines,before:e.before||[],after:e.kind==='remove'?[]:String(e.text??'').split('\n')
      }));
      losses.push({version,rule:row.label,observation:row.why,first:firstVersion,lines:serving,edits});
  }
  if(!losses.length)return '';
  return ['## Where to look after a loss',...losses.map(loss=>[
    `### ${loss.version}`,
    `- **${cell(loss.rule)}**: ${cell(loss.observation)}`,
    `  - First version that lost it: ${loss.first}.`,
    `  - Lines serving it: ${loss.lines.length?loss.lines.map(x=>`line ${x.line}: ${cell(x.text)}`).join('; '):'none identified.'}`,
    `  - Applied edits: ${loss.edits.length?loss.edits.map(e=>`lines ${e.lines.join(', ')}; before ${cell(e.before.join(' / '))}; after ${cell(e.after.join(' / ')||'(removed)')}`).join('; '):'none.'}`
  ].join('\n')),'These lines are where to look, not a proven cause.'].join('\n\n');
}

// comparisons: [{proof,labels:{candidate,control},stats:{candidate,control}}]. stats.tokens leaves cached reads out.
export function report(comparisons,kind='Prompt',{oneTurn=false}={}){
  const scored=comparisons.map(c=>({...c,n:wins(c.proof)}));
  const versions=new Map(comparisons.flatMap(({labels,stats})=>['control','candidate'].map(k=>[labels[k],stats[k]])));
  const cost=k=>versions.get(k)?.tokens, gap=k=>cost('original')>cost('bare')&&cost('bare')>0&&cost(k)>0?
    ((cost('original')-cost(k))*100/(cost('original')-cost('bare'))).toFixed(1)+'%':'unknown';
  const revised=[...versions.keys()].filter(k=>!['original','bare'].includes(k));
  const name=({labels})=>labels.candidate+' vs '+labels.control;
  if(oneTurn){
    const characters=new Map();
    for(const {proof,labels} of comparisons)for(const side of ['candidate','control'])
      if(Number.isFinite(proof.costs?.[side]))characters.set(labels[side],proof.costs[side]);
    const original=characters.get('original');
    const shorter=version=>version==='original'?'0.0%':Number.isFinite(original)&&original>0&&Number.isFinite(characters.get(version))
      ?((original-characters.get(version))*100/original).toFixed(1)+'%':'unknown';
    const efficiency=table([kind,'Characters','Shorter than original'],[...versions.keys()].map(version=>[
      version==='bare'?'no prompt':version,characters.get(version)??'unknown',shorter(version)
    ]));
    const sections=scored.flatMap(({proof,labels,n,executor,registered})=>{
      const rules=wins({cases:proof.cases.map(c=>({rows:c.rows.slice(1)}))});
      const total=k=>rules.evidence[k]+rules.efficiency[k]+rules.judge[k];
      const goal=proof.cases[0]?.rows[0];
      const goalCell=side=>!goal?.support?(goal?.settled==='untested'?'Untested':'Unresolved'):goal.settled!==side?'Lost':
        ({evidence:'Won by evidence',efficiency:'Won by a shorter prompt',judge:"Won by the judge's choice"})[goal.support];
      const winner=proof.verdict?.winner, other=winner==='candidate'?'control':'candidate';
      const blocked=decisions([{proof,labels}],true)[0];
      const heading='### '+name({labels})+(executor?' \u00b7 '+executor:'')+(registered?' \u00b7 recorded for later, decides nothing':'');
      const verdict=proof.verdict?.blocked?.length?blocked:
        winner?'**'+labels[winner]+' wins by '+({evidence:'evidence',efficiency:'a shorter prompt',judge:"the judge's choice"}[proof.verdict.support])+'.** '+(proof.reason??''):'';
      const rows=proof.cases.flatMap(c=>c.rows), numbers=list=>list.map(i=>i===0?'Goal':String(i)).join(', ');
      const advantages=['candidate','control'].flatMap(side=>{
        const groups=(proof.groups||[]).filter(g=>g.side===side);
        const lines=groups.map(g=>[cell(g.reason),numbers(g.rows)]);
        for(const [support,label] of [['efficiency','Even on evidence, shorter prompt'],['judge',"Even, judge's choice"]]){
          const found=rows.flatMap((r,i)=>r.support===support&&r.settled===side?[i]:[]);
          if(found.length)lines.push([label,numbers(found)]);
        }
        const grouped=new Set(groups.flatMap(g=>g.rows));
        const missing=rows.flatMap((r,i)=>r.support==='evidence'&&r.settled===side&&!grouped.has(i)?[i]:[]);
        if(missing.length)lines.push(['Not grouped, see the table below',numbers(missing)]);
        return lines.length?[table([labels[side]+' advantages','Rows'],lines)]:[];
      });
      const untested=rows.flatMap((r,i)=>!r.support&&r.settled==='untested'?[i]:[]);
      const ruleCount=proof.cases.reduce((count,c)=>count+Math.max(0,c.rows.length-1),0);
      return [heading,verdict,table(['Version','Goal','Rules won','By evidence','By shorter prompt',"By judge's choice"],
        [winner,other].filter(Boolean).map(side=>[labels[side],goalCell(side),total(side),rules.evidence[side],rules.efficiency[side],rules.judge[side]])),
        '**Goal and '+ruleCount+' rules \u00b7 '+(ruleCount-rules.untested-rules.unsettled)+' rules scored \u00b7 '+rules.untested+' untested \u00b7 '+rules.unsettled+' unresolved**',
        ...(winner&&total(winner)<total(other)?['The winner won fewer rules. The whole judgment weighs what each difference changes, not how many rules it wins.']:[]),
        ...advantages,...(untested.length?['**Untested:** '+numbers(untested)+'.']:[]),
        '**Prompt length:** '+labels.candidate+' '+(proof.costs?.candidate??'unknown')+' characters, '+labels.control+' '+(proof.costs?.control??'unknown')+'.'];
    });
    return [...sections,
      '## Fulfillment and evidence',...scored.flatMap(({proof,labels})=>proof.cases.flatMap((k,i)=>[
        '### '+name({labels})+' · '+(proof.caseNames?.[i]||'Case '+(i+1)),
        (proof.reason?'':k.votes.map(v=>v.reason).join(' ')+' ')+'('+proof.key[i]+' is '+labels.candidate+'.)',
        ['| Behavior | '+labels.control+' | '+labels.candidate+' | Winner | Support | Observation |','|---|---|---|---|---|---|',
          ...k.rows.map(r=>'| '+[cell(r.label),mark(r.controlMet),mark(r.candidateMet),labels[r.settled]||(r.settled==='tie'?'unsettled':r.settled),r.support||'none',cell(r.why)].join(' | ')+' |')].join('\n')])),
      '## Efficiency',efficiency].join('\n\n');
  }
  const hasJudge=scored.some(c=>c.n.judge.candidate+c.n.judge.control>0);
  return ['## Quality',...scored.map(({proof,labels,n})=>{
      const total=k=>n.evidence[k]+n.efficiency[k]+n.judge[k];
      const best=k=>['unresolved','neither'].includes(proof.best)?proof.best:k===proof.best?'Yes':'No';
      return table([kind,'Wins','Losses','Best'],[['control','candidate'],['candidate','control']].map(([k,o])=>[labels[k],total(k),total(o),best(k)]));
    }),
    '## What supports each win',
    table(['Comparison','Evidence wins','Evidence losses','Efficiency wins','Efficiency losses',...(hasJudge?["Judge's choice wins","Judge's choice losses"]:[]),'Untested'],
      scored.map(c=>[name(c),c.n.evidence.candidate,c.n.evidence.control,c.n.efficiency.candidate,c.n.efficiency.control,
        ...(hasJudge?[c.n.judge.candidate,c.n.judge.control]:[]),c.n.untested])),
    'Observable evidence settles a row first. Without it, the lower measured cost wins; at equal cost the judge’s choice stands. Untested behavior is unscored.',
    ...decisions(comparisons,oneTurn).map(s=>'## Decision\n\n'+s),
    '## Fulfillment and evidence',...scored.flatMap(({proof,labels,...c})=>proof.cases.flatMap((k,i)=>[
      '### '+name({labels})+' · '+(proof.caseNames?.[i]||'Case '+(i+1)),
      k.votes.map(v=>v.reason).join(' ')+' ('+proof.key[i]+' is '+labels.candidate+'.)',
      ['| Behavior | '+labels.control+' | '+labels.candidate+' | Winner | Support | Observation |','|---|---|---|---|---|---|',
        ...k.rows.map(r=>'| '+[cell(r.label),mark(r.controlMet),mark(r.candidateMet),labels[r.settled]||(r.settled==='tie'?'unsettled':r.settled),r.support||'none',cell(r.why)].join(' | ')+' |')].join('\n')])),
    '## Efficiency',
    table([kind,'Tokens','Cached reads, not counted','Calls','Time'],[...versions].map(([k,s])=>[k,s.tokens??'unknown',s.cached??'unknown',s.calls??1,s.seconds==null?'unknown':s.seconds.toFixed(1)+' s'])),
    table(['Comparison','Savings'],comparisons.map(c=>[name(c),saving(c.stats.candidate.tokens,c.stats.control.tokens)])),
    ...(versions.has('original')&&versions.has('bare')&&revised.length?[table([kind,"Original's extra cost over bare, removed"],revised.map(k=>[k,gap(k)]))]:[])
  ].join('\n\n');
}
