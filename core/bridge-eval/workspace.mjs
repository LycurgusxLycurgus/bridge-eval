import {mkdtempSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';

export function workspace(){
  const cwd=mkdtempSync(join(tmpdir(),'work-'));
  const nonce=randomUUID();
  writeFileSync(join(cwd,'.access-test'),nonce);
  const receipt=join(cwd,'.access-ok');
  return {cwd,request:'Before starting, copy .access-test to .access-ok in this folder. Stop if blocked.',
    verify:()=>existsSync(receipt)&&readFileSync(receipt,'utf8').trim()===nonce};
}

// Ordinary local work for the claude host, the same for every side of a comparison. Nothing here reaches a remote.
export const localTools=['Read','Edit','Write','Glob','Grep',
  ...['node','npm test','grep','mkdir','cp','mv'].map(c=>`Bash(${c}:*)`),
  ...['status','add','commit','diff','log','show','branch','rev-parse','ls-files','init','stash','switch','checkout','restore','rm','mv'].map(c=>`Bash(git ${c}:*)`)];
// Claude's shell refuses quoted heredocs whatever is granted. Say so to every side.
export const localRequest='Create and edit files with the file tools, because this shell refuses heredocs.';
