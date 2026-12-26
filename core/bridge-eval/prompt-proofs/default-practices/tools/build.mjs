// node build.mjs <set> <version> <q,q> : <set>-f final results, <set>-i the instructions
import fs from 'node:fs';import {pairs} from './pairs.mjs';import {Q,NEXT,OPEN} from './questions.mjs';const [set,v,qs]=process.argv.slice(2),F=[],I=[];
for(const q of qs.split(','))for(const m of ['sonnet','terra']){const p=(k,t)=>[`${k}.${m}`,t,`raw/${k}.${v}.${m}.md`,`raw/${k}.none.${m}.md`];if(NEXT[q]){F.push(p('next-'+q,NEXT[q]));I.push(p(q,Q[q]+OPEN))}else F.push(p(q,Q[q]+OPEN))}
pairs(set+'-f',F,fs.readFileSync('judge-f.txt','utf8'));if(I.length)pairs(set+'-i',I,fs.readFileSync('judge-i.txt','utf8'));
