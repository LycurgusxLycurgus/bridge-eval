import {createRequire} from 'node:module';
// Host adapters for automated trials. Each adapter turns one launch request into a real host
// process and reads back what the host itself reported. Nothing here grants permissions: the
// sandbox follows the role (trial and repair write only in their own folder plus named write
// folders, assessment is read-only) and no adapter ever passes a permission-bypass flag.
//   request: {role:'trial'|'assessor'|'repair', prompt, cwd, session?, addDirs?, writeDirs?}
//   spec:    {host, model, effort, allowedTools?, command?, clean?}
//            clean: true starts the host without personal settings, memory, connectors or tools;
//            clean: 'tools' leaves it the host's own tools. A command host cleans itself.
//   result:  {session, text, modelReported, usage, cost, denials, childCalls, commands, raw}
// The codex and claude argument shapes follow the CLIs' headless modes (codex exec --json,
// claude -p --output-format stream-json). Check them with a dry run and one supervised case.
import fs from 'node:fs';
import path from 'node:path';
import {spawn, spawnSync} from 'node:child_process';

const lines = out => out.split(/\r?\n/).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);

export const adapters = {
  codex: {
    args({role, cwd, session, model, effort, writeDirs = [], clean, helpers}) {
      const sandbox = role === 'assessor' || clean === true ? 'read-only' : 'workspace-write';
      // Codex reads outside its workspace; --add-dir only widens where it may write.
      const base = ['exec', '--json', '--skip-git-repo-check', '-m', model, '-c', 'model_reasoning_effort=' + effort, '-s', sandbox, '-C', cwd];
      if (role !== 'assessor') for (const d of writeDirs) base.push('--add-dir', d);
      if (clean === 'project') {
        base.push('--ignore-user-config','--disable','apps','--disable','plugins');
        if(!helpers)base.push('--disable','multi_agent');
        // Keep the native Windows sandbox when ignoring personal configuration.
        if (process.platform === 'win32') base.push('-c','windows.sandbox="elevated"');
      }
      else if (clean) base.push('--ignore-user-config', '--ignore-rules', '--disable', 'apps', '--disable', 'plugins');
      if (clean === true) base.push('--disable', 'shell_tool', '-c', 'web_search="disabled"');
      return {cmd: 'codex', args: session ? [...base, 'resume', session, '-'] : [...base, '-']};
    },
    parse(stdout) {
      const r = {session: null, text: '', modelReported: null, usage: null, cost: null, denials: 0, denied: [], hooks: 0, childCalls: 0, commands: []};
      for (const e of lines(stdout)) {
        if (e.type === 'thread.started') r.session = e.thread_id;
        if (e.type === 'session_configured' || e.msg?.type === 'session_configured') {
          const m = e.msg || e; r.session ||= m.session_id; r.modelReported = m.model || r.modelReported;
        }
        if (e.type === 'item.completed' && e.item?.type === 'agent_message') r.text = e.item.text;
        if (e.type === 'item.completed' && e.item?.type === 'collab_tool_call') r.childCalls++;
        if (e.type === 'turn.completed' && e.usage) r.usage = e.usage;
        // The host says why a turn failed. A turn that completes had recovered from its errors.
        if (e.type === 'turn.completed') r.failure = null;
        if (e.type === 'turn.failed' || e.type === 'error') r.failure = e.error?.message || e.message || r.failure;
        if (e.type === 'item.completed' && e.item?.type === 'command_execution') r.commands.push({command: e.item.command, exit: e.item.exit_code ?? null, output: e.item.aggregated_output ?? ''});
        if (e.type === 'item.completed' && e.item?.type === 'command_execution' && /declined|denied|rejected/i.test(e.item.status || '')) r.denials++;
      }
      return r;
    }
  },
  claude: {
    args({role, session, model, effort, addDirs = [], writeDirs = [], allowedTools = [], clean}) {
      const mode = role === 'assessor' ? 'plan' : 'acceptEdits';
      const args = ['-p', '--output-format', 'stream-json', '--verbose', '--model', model, '--effort', effort, '--permission-mode', mode];
      for (const d of [...addDirs, ...writeDirs]) args.push('--add-dir', d);
      if (allowedTools.length && role !== 'assessor') args.push('--allowedTools', allowedTools.join(','));
      if (clean) args.push('--setting-sources', clean==='project'?'project':'', '--strict-mcp-config', '--disable-slash-commands');
      if (clean === true) args.push('--tools', '');
      if (session) args.push('--resume', session);
      return {cmd: 'claude', args};
    },
    parse(stdout) {
      const r = {session: null, text: '', modelReported: null, usage: null, cost: null, denials: 0, denied: [], hooks: 0, childCalls: 0, commands: []};
      for (const e of lines(stdout)) {
        if (e.type === 'system' && e.subtype === 'init') { r.session = e.session_id; r.modelReported = e.model || null; }
        if (e.type === 'system' && e.subtype === 'hook_response' && e.outcome === 'success') r.hooks++;
        if (e.type === 'assistant') for (const c of e.message?.content || []) if (c.type === 'tool_use') {
          if (/^(Task|Agent)$/.test(c.name)) r.childCalls++;
          // Claude reports no exit code, only whether the tool failed.
          else if (/^(Bash|PowerShell)$/.test(c.name)) r.commands.push({id: c.id, command: c.input?.command, exit: null, output: ''});
        }
        if (e.type === 'user' && Array.isArray(e.message?.content)) for (const c of e.message.content) {
          const ran = c.type === 'tool_result' && r.commands.find(x => x.id === c.tool_use_id);
          if (ran) { ran.exit = c.is_error ? 'failed' : 'ok'; ran.output = typeof c.content === 'string' ? c.content : (c.content || []).map(x => x.text || '').join('\n'); delete ran.id; }
        }
        if (e.type === 'result') {
          r.session ||= e.session_id; r.text = e.result ?? r.text; r.usage = e.usage || null;
          r.cost = typeof e.total_cost_usd === 'number' ? e.total_cost_usd : null;
          const denied = Array.isArray(e.permission_denials) ? e.permission_denials : [];
          r.denials += denied.length; r.denied.push(...denied.map(d => (d.tool_name || 'unknown') + ' ' + JSON.stringify(d.tool_input ?? null).slice(0, 300)));
        }
      }
      return r;
    }
  },
  // Any other host: spec.command is [executable, ...args]. It receives the request as JSON on
  // stdin and prints JSON lines: {type:'session',id,model} {type:'message',text}
  // {type:'usage',cost,tokens} {type:'denied',what} {type:'child'} {type:'command',command,exit,output}.
  command: {
    args(req, spec) { return {cmd: spec.command[0], args: spec.command.slice(1), json: true}; },
    parse(stdout) {
      const r = {session: null, text: '', modelReported: null, usage: null, cost: null, denials: 0, denied: [], hooks: 0, childCalls: 0, commands: []};
      for (const e of lines(stdout)) {
        if (e.type === 'session') { r.session = e.id; r.modelReported = e.model || null; }
        if (e.type === 'message') r.text = e.text;
        if (e.type === 'usage') { r.usage = e.tokens ?? null; r.cost = typeof e.cost === 'number' ? (r.cost || 0) + e.cost : r.cost; }
        if (e.type === 'denied') r.denials++;
        if (e.type === 'child') r.childCalls++;
        if (e.type === 'command') r.commands.push({command: e.command, exit: e.exit ?? null, output: e.output ?? ''});
      }
      return r;
    }
  }
};

export const SCOPES = ['low-medium', 'medium-high'];
// A role is one host spec, or {byScope: {'low-medium': spec, 'medium-high': spec}} plus shared
// fields (source, allowedTools). pick() returns the spec for one scope.
export function pick(role, scope) {
  if (!role?.byScope) return role;
  const {byScope, ...shared} = role;
  return {...shared, ...byScope[scope]};
}
export const tiers = role => role?.byScope ? SCOPES.filter(s => role.byScope[s]).map(s => [s, pick(role, s)]) : [[null, role]];
// The higher of two scopes; an unknown one counts as the higher.
export const wider = (a, b) => a === 'low-medium' && b === 'low-medium' ? 'low-medium' : 'medium-high';

export function checkHost(spec, label) {
  if (spec?.byScope) {
    for (const s of Object.keys(spec.byScope)) if (!SCOPES.includes(s)) throw Error(`${label}: byScope keys are ${SCOPES.join(' and ')}`);
    for (const s of SCOPES) if (!spec.byScope[s]) throw Error(`${label}: byScope needs both ${SCOPES.join(' and ')}`);
    for (const [s, t] of tiers(spec)) checkHost(t, `${label}.byScope.${s}`);
    return;
  }
  for (const k of ['bypass', 'dangerouslySkipPermissions', 'yolo']) if (spec?.[k]) throw Error(`${label}: permission bypass is not supported`);
  if (!spec || !adapters[spec.host]) throw Error(`${label}: host must be one of ${Object.keys(adapters).join(', ')}`);
  if (![undefined, true, 'tools', 'project'].includes(spec.clean)) throw Error(`${label}: clean is true or "tools"`);
  if (typeof spec.model !== 'string' || !spec.model.trim()) throw Error(`${label}: name the model explicitly; a host default is never assumed`);
  if (spec.host !== 'command' && !/^[a-z]+$/.test(spec.effort || '')) throw Error(`${label}: name the reasoning effort explicitly; a host default is never assumed`);
  if (spec.host === 'command' && (!Array.isArray(spec.command) || !spec.command.length)) throw Error(`${label}: command host needs a command array`);
}

// A reported model that shares no name with the requested one is a substitution.
export const substituted = (asked, got) => !!got && !got.includes(asked) && !asked.includes(got);

// ---- Windows command resolution ----
// Node cannot spawn a .cmd or .bat shim (npm installs codex as codex.cmd) without a shell, and
// cmd.exe reparses its line. Resolve the executable on PATH with PATHEXT, run .exe files directly
// and run shims through cmd.exe with every argument quoted and its metacharacters escaped twice
// (once for this line, once for the shim's own %*). A Bridgecode app shim is refused: trials run
// from a terminal outside the app, never around its restrictions.
const META = /([()\][%!^"`<>&|;, *?])/g;
const winArg = a => ('"' + String(a).replace(/(\\*)"/g, '$1$1\\"').replace(/(\\*)$/, '$1$1') + '"').replace(META, '^$1').replace(META, '^$1');
export function resolveCommand(cmd, env = process.env, platform = process.platform) {
  if (platform !== 'win32') return {file: cmd, shim: false};
  const exts = path.extname(cmd) ? [''] : (env.PATHEXT || '.COM;.EXE;.BAT;.CMD').split(';').filter(Boolean).map(e => e.toLowerCase());
  const dirs = path.isAbsolute(cmd) || cmd.includes('/') || cmd.includes('\\') ? [''] : (env.PATH || env.Path || '').split(';').filter(Boolean);
  for (const d of dirs) for (const e of exts) {
    const f = d ? path.join(d, cmd + e) : cmd + e;
    try { if (fs.statSync(f).isFile()) {
      if (/[\\/]\.bridgecode-app[\\/]/i.test(f)) throw Object.assign(Error(`${cmd} resolves to the Bridgecode app shim ${f}. Run Bridge-eval from an ordinary terminal outside the app, where ${cmd} is the standalone CLI.`), {appShim: true});
      return {file: f, shim: /\.(cmd|bat)$/i.test(f)};
    } } catch (err) { if (err.appShim) throw err; }
  }
  return {file: null, shim: false};
}
export function commandLine(file, args) {
  return {cmd: process.env.ComSpec || 'cmd.exe', args: ['/d', '/s', '/c', '"' + [file.replace(META, '^$1'), ...args.map(winArg)].join(' ') + '"']};
}

function prepare(spec, req, env) {
  const a = adapters[spec.host], call = a.args({...req, model: spec.model, effort: spec.effort, allowedTools: spec.allowedTools, clean: spec.clean, helpers: spec.helpers}, spec);
  if(spec.engineTrial&&spec.host==='claude'){
    if(spec.clean!=='project'||req.session)throw Error('Expected clean Claude trial');
    createRequire(import.meta.url)('./engine-trial.mjs').verifyClaude(req.cwd,env);
  }else if(spec.engineTrial){
    if(spec.host!=='codex'||spec.clean!=='project'||req.session)throw Error('Expected clean Codex trial');
    const {vettedHookArgs}=createRequire(import.meta.url)('./engine-trial.mjs');
    call.args.splice(call.args.indexOf('--ignore-user-config'),1);
    call.args.push(...vettedHookArgs(req.cwd,env));
  }
  const input = call.json ? JSON.stringify({...req, model: spec.model, effort: spec.effort ?? null}) : req.prompt;
  let res;
  try { res = resolveCommand(call.cmd, env); } catch (e) { res = {error: e.message}; }
  const error = res.error || !res.file ? res.error || `${call.cmd} was not found on PATH` : null;
  const run = !error && res.shim ? {...commandLine(res.file, call.args), verbatim: true} : {cmd: res.file, args: call.args, verbatim: false};
  return {error, input, ...run, argv: [res.file || call.cmd, ...call.args]};
}
// A clean host also forgets the session that launched it. Credentials and the host's own folders stay.
const cleanEnv = env => ({...Object.fromEntries(Object.entries(env).filter(([k]) => !/^(CLAUDE|CODEX|MCP|AI_AGENT)/i.test(k) || /KEY|TOKEN|HOME|CONFIG_DIR|_USE_/i.test(k))), CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1'});
const outcome = (spec, launchedAt, argv, p, parsed = adapters[spec.host].parse(p.stdout || '')) => ({...parsed, launchedAt, endedAt: new Date().toISOString(), exit: p.status, signal: p.signal || null,
  error: p.error ? String(p.error.message) : parsed.failure || null, stdout: p.stdout || '', stderr: p.stderr || '', host: spec.host, model: spec.model, effort: spec.effort ?? null, argv});

export function launch(spec, req, {timeoutMs = 3600000, env = process.env} = {}) {
  if (spec.clean) env = cleanEnv(env);
  const launchedAt = new Date().toISOString(), c = prepare(spec, req, env);
  const p = c.error ? {status: null, error: Error(c.error)}
    : spawnSync(c.cmd, c.args, {cwd: req.cwd, input: c.input, encoding: 'utf8', timeout: timeoutMs, env, maxBuffer: 1 << 28, windowsVerbatimArguments: c.verbatim});
  return outcome(spec, launchedAt, c.argv, p);
}
// The same launch without blocking, so independent runs can go side by side.
// onStart receives the process, for a trial that cuts a conversation off on purpose.
export function launchAsync(spec, req, {timeoutMs = 3600000, env = process.env, onStart} = {}) {
  if (spec.clean) env = cleanEnv(env);
  const launchedAt = new Date().toISOString(), c = prepare(spec, req, env);
  if (c.error) return Promise.resolve(outcome(spec, launchedAt, c.argv, {status: null, error: Error(c.error)}));
  return new Promise(ok => {
    const p = spawn(c.cmd, c.args, {cwd: req.cwd, env, timeout: timeoutMs, windowsHide: true, windowsVerbatimArguments: c.verbatim}), out = [], err = [];
    let error = null;
    onStart?.(p);
    p.stdout.on('data', d => out.push(d)); p.stderr.on('data', d => err.push(d)); p.on('error', e => { error = e; }); p.stdin.on('error', () => {});
    p.on('close', (status, signal) => ok(outcome(spec, launchedAt, c.argv, {status, signal, error: error || (signal ? Error('ended by ' + signal + ', possibly the time limit') : null), stdout: Buffer.concat(out).toString('utf8'), stderr: Buffer.concat(err).toString('utf8')})));
    p.stdin.end(c.input);
  });
}
