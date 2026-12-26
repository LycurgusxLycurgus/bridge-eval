# Changelog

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
