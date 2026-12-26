import {readFileSync} from 'fs';
const V={
'r1-f':{a:'O S,T S,O C,O C,T C,O S',b:'T C,O S,T S,T C,O S,T S'},
'r1-i':{a:'T S,O C,T C,T S',b:'T S,T C,O C,O S'},
'r2-f':{a:'T S,O C,T S,T C,O S,O S,T S,T C',b:'O S,T C,O S,O C,O S,T C,O S,O C'},
'r2-i':{a:'O S,O C,O C,T C,T S,T S',b:'T C,T S,T C,O C,O S,O S'},
'r3-f':{a:'O S,O S,T C,T C,T S,O C,O S,O S,T C,O S',b:'T S,O S,O C,O C,T S,T C,T C,T S,O C,O S'},
'r3-i':{a:'O S,O C,O S,T C,T S,O S,T C,T C',b:'T S,T C,T S,O C,O S,T S,O C,O C'},
'r4-f':{a:'T S,O C,O S,T C,T S,O C,T C,T C,O S,T C',b:'T S,T C,T S,O C,O S,T C,O C,O C,T S,O C'},
'r4-i':{a:'O C,T S,T S,O S,T C,O C,T S,O S',b:'T C,O C,O S,T S,O C,T S,O S,T S'}};
for(const s in V){const l=Object.values(JSON.parse(readFileSync(`sealed/${s}.json`)));for(const j of ['a','b'])console.log(s,j,V[s][j].split(',').map((v,i)=>{const [w,c]=v.split(' '),win=w==='E'?'tie':(w==='O')===(l[i][j+'_one']==='w')?'WITH':'without';return `${l[i].id}:${win} ${c}`}).join(' | '))}
