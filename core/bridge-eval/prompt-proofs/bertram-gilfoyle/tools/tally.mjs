import fs from 'node:fs';
const V={'b1-v25':{a:['TWO C','ONE S','ONE C','ONE C'],b:['ONE C','TWO S','TWO S','TWO C']},'b2-v26':{a:['ONE C','ONE C','TWO C','TWO C','ONE S','ONE S'],b:['TWO C','TWO C','ONE C','ONE C','TWO S','TWO S']},'b3-v27':{a:['TWO S','TWO C','TWO S','ONE C','TWO S','ONE S','TWO C','ONE S'],b:['ONE C','ONE C','TWO S','TWO C','ONE S','TWO S','ONE C','TWO S']},'b4':{a:['ONE C','ONE C','ONE C','TWO S','TWO C','TWO S'],b:['TWO C','TWO C','TWO C','ONE S','ONE C','ONE S']},'b5-v26b':{a:['TWO C','ONE C','TWO S','ONE S','ONE C','ONE C','TWO S','TWO C'],b:['ONE C','TWO C','ONE C','TWO S','TWO C','TWO C','ONE S','ONE C']}};
const T={};
for(const [s,v] of Object.entries(V)){const m=JSON.parse(fs.readFileSync(`sealed/${s}.json`));console.log('\n'+s);for(const k in m){const r=j=>{const [w,g]=v[j][k-1].split(' ');return ((w==='ONE')===(m[k][j+'_one']==='w')?'prompt':'OTHER')+' '+g};console.log(m[k].id.padEnd(22),'opus',r('a').padEnd(10),'astra',r('b'));const v2=m[k].id.split('.')[1];for(const j of 'ab')((T[v2]??={})[j]??={})[r(j)]=(T[v2][j][r(j)]??0)+1}}

console.log(JSON.stringify(T,null,0))
