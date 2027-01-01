# Changelog

## 1.7.1

- Flows follow Overkill 0.2.1: a project is tried in at least two conversations, rules are labelled direction, continuity or correction, and a repair is tried only from where it could matter.
- The state before each later conversation is saved, private Git state included, so a partial retry can be repeated.
- `examples` keeps two cases with their contracts, a good and a bad flow for each and one strong line. `try.mjs` runs any flow on them.
- `hooks` runs the project's own Codex hooks in a clean trial, and `helpers` lets the agent start helpers.
- `line` also takes a line of yours in place of the one it writes.
- Changes the agent commits show in the report, and its own Git index is never touched.
- The prompt-writing specialist is Monoprompting 3.0.

## 1.7.0

- Lite for flows: `fast-flow.mjs` runs Overkill Fast on a conversation or a project, with one line tried first and Lite's specialists. Each version of a project runs in its own fresh copy, and the report shows whole conversations, commands and changes. When the flow lives inside a larger project, name its files in `flow`; the rest is copied as it is, images included. Experimental.
- Full for flows: `full-flow.mjs` runs Overkill Max on a conversation or a project, with two contrasting people, one line tried first and Lite's specialists. The report shows both people and every whole run. Experimental.
- Four modes, each in Lite or Full: `--prompt-optimization`, `--prompt-design`, `--flow-optimization` and `--flow-design`. They replace `--prompt-correction`, `--feature`, `--full`, `--optimize` and `--create`. Fresh runs and suites remain for systems that cannot be run as one flow.
- Full for prompts runs Max with Lite's specialists, one-line trial and saved calls. Its report covers both cases, versions, replacements, second looks and the stopping reason.
- A run that stops at its call limit saves the calls already running, so all of them resume.
- `prompt-correction` is rewritten as principles that any writing or judging call can carry. `prompt-test` is retired.
- Bridge-eval Lite for prompts: `fast.mjs` runs Overkill fast from the prompt alone, sends whole specialists to the calls that decide and reports the diagnosis, the prompt-proof, every message and the cost. Experimental.
- One line is tried before anything longer is written. If it does the whole job, the work ends. If it gets most of the result, the first draft is built from it. If it does as well as the prompt being optimized, it replaces it, and the report shows what it no longer says.
- The same command corrects, redesigns and creates prompts. It returns a proposal only when it has something to ask. Experimental.
- `default-practices` says when a judgment is good enough: the goal is met and no consequential error remains or is hidden.
- A failed Codex call now records Codex's own reason.
- Model eligibility is enforced here for any provider.
- `blind` uses Overkill's Council.
- Lite uses two executors. A medium model answers against the bare request, and a large one decides between versions. Bridge-eval refuses to compare versions on anything smaller.
- Lite rewrites the whole prompt, checks it, then makes one justified correction per failed decision and stops. A critical failure earns one rapid correction.
- Reports say which version won and why, who won the goal, and what supports each rule won: evidence, a shorter prompt or the judge's choice.
- Signal and Default Practices guide the preparation, the writing and the adoption, with no extra calls.
- Unseen requests are optional research.
- Replacement is a judgment. An outcome no rule describes stays unresolved with its reason.
- Costs leave cached reads out and show them beside the total.
- Matched workflow trials run on the claude host with verified hooks.

## 1.5.0

- `--prompt-correction` is a fifth mode. It finds out whether a prompt makes a model do its work better than the same model does alone, corrects it at most twice and keeps the proof. `prompt-test` is its process.
- `blind.mjs` gives each answer and the control's to two judges, without saying which is which and in opposite orders, counts their verdicts and says whether the prompt meets the bar.
- `fresh.mjs` can send a `prompt` in the message, as a person would. With `next`, a fresh agent uses what the first one wrote, so a prompt that makes prompts is judged by its final result.
- `"clean": true` starts a host without personal settings, memory, connectors or tools, except for the few that Codex always keeps. `"clean": "tools"` leaves the host's own tools.
- `fresh.mjs --control` runs only the control, to see what the model does by itself before testing anything. Each record keeps the exact message that was sent.
- `fresh.mjs` and `blind.mjs` have run live with the built-in claude and codex adapters.
- `signal`, `monoprompting`, `bertram-gilfoyle` and `default-practices` are corrected by their own tests. They and `monoagentic` no longer open with "Apply this first".
- `prompt-proofs/` keeps what Bridge-eval's tested specialists were seen doing, with the answers and what is still weak.

## 1.4.0

- `--create` documents a system, new or existing, in two documents: a core flow that someone can operate from, and an architecture organized by the problems it solves. Two new specialists say how to write them.
- Two forms hold their shape. The agent copies a form to its place and fills it in.
- The agent uses the system before describing it, so the document says what the system does.
- A new document goes where it was asked for. Existing files are still changed only on copies.
- A trial of a text is refused when its material already holds the host's instructions file. Before, the control read that file, and a useful text could look as if it added nothing.
- The patch of a repaired system applies with plain `git apply`.
- The folder handoff accepts plan variables and plans without `requires`.
- The summary counts repair launches under their role.

## 1.3.0

- Four modes: `--feature`, `--full`, `--optimize` and `--create`. The maintainer works autonomously and returns once.
- `fresh.mjs` gives a natural request to new agents, one per version of a prompt, feature or system, with a control that gets nothing. Results are kept as the baseline, and after a correction only what is named runs again. `--reply` answers an agent that stopped to ask.
- Release notes carry the comparison that matters most to users, with its models, its number of runs and what did not improve.
- `prompt-correction` is a new specialist: how to correct a prompt from its output until a fresh agent delivers what its user needs.
- Automated suites answer the choices of a disposable project by themselves, labelled as automatic. `"acceptance": {"mode": "owner"}` keeps the pause. Permissions still pause.
- The other specialists follow two reasons to run something: it is needed and nobody has seen it work yet, or it is failing. Once something works, the cheapest check keeps it.

## 1.2.0

- The three starters share one environment check. The tested agent treats statements about its host as claims, probes each need, adapts or stops, and records the result in ENVIRONMENT.json.
- `environment.mjs` checks that the record is complete.
- Plans can name `needs`. Existing plans still work, and their `activation` text appears as a claim to check.
- The orders to close and reopen Codex and to change its permissions are gone.
- A repeated activation or permission pause goes back to the session once, then ends the attempt as REVIEW.
- Assessments can classify a defect of the test itself as `test`.
- The folder handoff creates the Git baseline.
- The evaluator revision covers the folder handoff and the environment check.
