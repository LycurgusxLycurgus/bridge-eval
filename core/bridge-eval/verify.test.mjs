import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const {version: VERSION} = JSON.parse(fs.readFileSync(new URL('package.json', import.meta.url), 'utf8'));

test('trial verifies approved bytes without Git and rejects changed or held inputs', t => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(),'bridge eval '));
  t.after(()=>fs.rmSync(cwd,{recursive:true,force:true}));
  const input = path.join(cwd,'profile.json'), manifest = path.join(cwd,'manifest.json');
  const bytes = '{"version":"1","role":"A"}';
  const entry = {ok:true,path:input,sha256:createHash('sha256').update(bytes).digest('hex')};
  const run = hold => {
    fs.writeFileSync(manifest, JSON.stringify({hold,requires:[entry]}));
    return spawnSync(process.execPath,[fileURLToPath(new URL('./verify.mjs',import.meta.url)),manifest],{cwd,env:{PATH:''},encoding:'utf8'});
  };
  fs.writeFileSync(input,bytes);
  assert.equal(run(null).status,0);
  assert.match(run(['held']).stderr,/Held or incomplete/);
  fs.writeFileSync(input,bytes.replace('A','B'));
  assert.match(run(null).stderr,/Target changed/);
});
const fresh = t => { const cwd = fs.mkdtempSync(path.join(os.tmpdir(),'bridge eval ')); t.after(()=>fs.rmSync(cwd,{recursive:true,force:true})); return cwd; };
const CORE = ['package.json','create.mjs','record.mjs','order.mjs','verify.mjs','run.mjs','hosts.mjs','folders.mjs','environment.mjs'];
const extract = root => { const dir = path.join(root,'core','bridge-eval'); fs.mkdirSync(dir,{recursive:true});
  for (const name of CORE) fs.copyFileSync(fileURLToPath(new URL(name,import.meta.url)),path.join(dir,name)); return dir; };

test('generated starter keeps approval requests with the agent', t => {
  const root = fresh(t);
  const dir = extract(root);
  const plan = {suite:'probe',system:'probe',audit:'audit',gitBaseline:true,cases:[{id:'01-test',setup:'install',task:'test',observe:'observe'}]};
  fs.writeFileSync(path.join(root,'plan.json'),JSON.stringify(plan));
  const result=spawnSync(process.execPath,[path.join(dir,'create.mjs'),'plan.json'],{cwd:root,encoding:'utf8'});
  assert.equal(result.status,0,result.stderr);
  const starter=fs.readFileSync(path.join(root,'temporary','bridge-eval','probe','start-trial.md'),'utf8');
  assert.doesNotMatch(starter,/codex resume|--ask-for-approval|run the command below/i);
  assert.match(starter,/request host permission for that exact operation in this root/);
  assert.doesNotMatch(starter,/prepare-git\.mjs|HEAD\.lock|HOST-DENIED/);
  assert.match(starter,/On resume reuse the existing baseline/);
});

test('extracted core without Git: source check, hold, refresh, REVIEW, repair, PASS archive and closure', t => {
  const root = fresh(t), dir = extract(root);
  const node = (args, cwd = root) => spawnSync(process.execPath,args,{cwd,encoding:'utf8'});
  const target = path.join(root,'target','version.json');
  fs.mkdirSync(path.dirname(target));
  fs.writeFileSync(target,'{"version":"0.9.0"}');
  const plan = {suite:'smoke',system:'Tiny 1.0',audit:'audit',
    requires:[{label:'tiny',file:target,json:'version',equals:'1.0.0'}],
    cases:[{id:'01-defect',setup:'install from {{root}}/target',task:'fix it',observe:'fails then passes',files:{'cfg/roles.json':{seat:'A'}}},
           {id:'02-control',setup:'install',task:'keep it',observe:'passes'}]};
  fs.writeFileSync(path.join(root,'plan.json'),JSON.stringify(plan));
  const kit = path.join(root,'temporary','bridge-eval','smoke'), manifest = path.join(kit,'manifest.json');
  assert.match(node([path.join(dir,'create.mjs'),'plan.json']).stderr,/Target refused/);
  assert.equal(fs.existsSync(kit),false);
  const held = node([path.join(dir,'create.mjs'),'plan.json','--hold']);
  assert.equal(held.status,0,held.stderr);
  assert.match(fs.readFileSync(path.join(kit,'start-trial.md'),'utf8'),/HOLD · live execution is not authorized/);
  assert.match(node([path.join(dir,'verify.mjs'),manifest]).stderr,/Held or incomplete/);
  fs.writeFileSync(path.join(kit,'a.md'),'audit'); fs.writeFileSync(path.join(kit,'b.md'),'assessment');
  const record = (...a) => node([path.join(kit,'record.mjs'),...a],kit);
  assert.match(record('01-defect','REVIEW','a.md','b.md').stderr,/on hold/);
  fs.writeFileSync(target,'{"version":"1.0.0"}');
  const refreshed = node([path.join(dir,'create.mjs'),'plan.json','--refresh-starter']);
  assert.equal(refreshed.status,0,refreshed.stderr);
  const m = JSON.parse(fs.readFileSync(manifest,'utf8'));
  assert.equal(m.hold,null);
  assert.equal(m.evaluator.version,VERSION);
  assert.equal(m.evaluator.repositoryHead,'unknown');
  const starter = fs.readFileSync(path.join(kit,'start-trial.md'),'utf8');
  assert.ok(starter.includes(`node "${path.join(dir,'verify.mjs').replaceAll('\\','/')}" "${kit.replaceAll('\\','/')}/manifest.json"`));
  assert.ok(starter.includes(root.replaceAll('\\','/')+'/target'));
  assert.match(starter,/cfg\/roles\.json to cfg\/roles\.json/);
  assert.ok(fs.readFileSync(path.join(kit,'audit-prompt.md'),'utf8').includes(`Bridge-eval ${VERSION}, kit revision`));
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(kit,'active','01-defect','files','cfg','roles.json'),'utf8')),{seat:'A'});
  assert.equal(node([path.join(dir,'verify.mjs'),manifest]).status,0);
  assert.match(node([path.join(dir,'create.mjs'),'plan.json']).stderr,/EEXIST/);
  assert.match(record('01-defect','PASS','a.md','a.md').stderr,/distinct nonempty/);
  assert.deepEqual(JSON.parse(record('01-defect','REVIEW','a.md','b.md').stdout).remaining,['01-defect','02-control']);
  assert.equal(JSON.parse(record('01-defect','PASS','a.md','b.md').stdout).closed,false);
  assert.match(record('01-defect','PASS','a.md','b.md').stderr,/Archive already exists|ENOENT/);
  const attempts = fs.readdirSync(path.join(kit,'archive','01-defect')).filter(n=>n!=='task.md'&&n!=='files');
  assert.deepEqual(attempts.map(n=>n.split('-').pop()).sort(),['PASS','REVIEW']);
  assert.ok(fs.existsSync(path.join(kit,'archive','01-defect',attempts[0],'manifest.json')));
  assert.equal(JSON.parse(record('02-control','PASS','a.md','b.md').stdout).closed,true);
  fs.writeFileSync(target,'{"version":"1.0.0" }');
  assert.match(node([path.join(dir,'verify.mjs'),manifest]).stderr,/Target changed/);
});

test('launch order: PASS, REVIEW for an early launch, UNKNOWN without a zoned time', t => {
  const root = fresh(t), dir = extract(root);
  const order = events => { const f = path.join(root,'t.json'); fs.writeFileSync(f,JSON.stringify({events,before:[['decide','launch']]}));
    return JSON.parse(spawnSync(process.execPath,[path.join(dir,'order.mjs'),f],{encoding:'utf8'}).stdout).verdict; };
  assert.equal(order({decide:'2026-01-01T00:00:00Z',launch:'2026-01-01T00:00:05Z'}),'PASS');
  assert.equal(order({decide:'2026-01-01T00:00:05Z',launch:'2026-01-01T00:00:00Z'}),'REVIEW');
  assert.equal(order({decide:'2026-01-01T00:00:00',launch:'2026-01-01T00:00:05Z'}),'UNKNOWN');
  assert.equal(order({decide:'2026-01-01T00:00:00Z',launch:null}),'UNKNOWN');
});
