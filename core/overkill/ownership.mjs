// A writer starts each instruction with the rules it serves, main rule first: "[11,12] key: value".
// Nested keys carry theirs after the indentation. The tags stay beside the proof. The prompt that runs never carries them.
const TAG=/^(\s*)\[(\d+(?:\s*,\s*\d+)*)\](?!\()\s?/;

// Where the instructions start, after any front matter.
export const front=lines=>lines[0]?.trim()==='---'?lines.findIndex((l,i)=>i&&l.trim()==='---')+1:0;

// {text, owners:[{line,rows}], untagged:[line], unowned:[row]}. Lines count from 1 in the clean text.
export function untag(tagged,rules) {
  const lines=tagged.split('\n'), start=front(lines), owners=[], untagged=[];
  let rows=[];
  const text=lines.map((line,i)=>{
    if(i<start||!line.trim()) return line;
    const tag=line.match(TAG);
    // An indented item belongs to the key above it.
    if(tag) rows=[...new Set(tag[2].split(',').map(Number))].filter(r=>r<=rules);
    else if(!/^\s/.test(line)) rows=[];
    if(rows.length) owners.push({line:i+1,rows}); else untagged.push(i+1);
    return tag?tag[1]+line.slice(tag[0].length):line;
  }).join('\n');
  const owned=new Set(owners.flatMap(o=>o.rows));
  return {text,owners,untagged,unowned:Array.from({length:rules+1},(_,r)=>r).filter(r=>!owned.has(r))};
}

// The rewrite may not touch the source's front matter, so code puts it back.
export function restoreFront(source,tagged) {
  const from=source.split('\n'), to=tagged.split('\n');
  return [...from.slice(0,front(from)),...to.slice(front(to))].join('\n');
}
