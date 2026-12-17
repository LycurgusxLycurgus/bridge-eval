// Compare host launch times with the decisions they required. Input JSON:
// {"events":{"decide":"<ISO UTC>","launch builder":"<ISO UTC>"|null},"before":[["decide","launch builder"]]}
// Use host spawn records for launches, never later build or verdict receipts.
import fs from 'node:fs';
const p=JSON.parse(fs.readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,''));
if(!p.events||!Array.isArray(p.before)||!p.before.length)throw Error('Supply events and before pairs');
const t=k=>{const v=p.events[k],n=Date.parse(v);return typeof v==='string'&&/Z$|[+-]\d\d:\d\d$/.test(v)&&!isNaN(n)?n:null;};
const rules=p.before.map(([a,b])=>{
  const x=t(a),y=t(b);
  return {first:a,then:b,result:x===null||y===null?'UNKNOWN':x<y?'PASS':'REVIEW',
    gapSeconds:x===null||y===null?null:(y-x)/1000};
});
const r=rules.map(x=>x.result);
const verdict=r.includes('REVIEW')?'REVIEW':r.includes('UNKNOWN')?'UNKNOWN':'PASS';
console.log(JSON.stringify({verdict,rules,next:verdict==='UNKNOWN'?'Seek the host launch record before classifying the process.':null},null,1));
