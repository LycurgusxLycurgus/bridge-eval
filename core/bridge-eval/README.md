# Bridge-eval 1.5.0 · maintainer instructions

## Flow

**Work autonomously.** Carry the work through and return once, with everything the owner needs to decide. Ask earlier only when a judgment has serious consequences, or when the owner wants to take part. Nothing in use changes, and nothing is published, committed or applied, without the owner's approval of the exact text or patch.

Choose the mode from what the owner asked. They may name it.

| Mode | The owner wants | What runs |
|---|---|---|
| `--prompt-correction` | to know whether a prompt makes a model work better than it does alone, and to have it corrected | A [prompt test](#test-a-prompt): fresh runs, two blind judges, two corrections at most |
| `--feature` | to know whether one behavior or part of a system does its job, and to have it corrected | [Fresh runs](#fresh-runs) of that part |
| `--full` | to evaluate a whole agentic system | A [suite](#suites): trial, audit, independent assessment, repair and retest |
| `--optimize` | the same result, or a better one, from less | The part that costs most, then `--feature` on each correction |
| `--create` | a new agentic system, or the document of one that exists | The flow first, then the system |

With no mode named, take the narrowest one that answers the request. **A prompt used by itself** goes to `--prompt-correction`. **What a system does,** including what a prompt does inside it, goes to `--feature`.

### Test a prompt

This is `--prompt-correction`. [prompt-test](specialists/prompt-test.md) is the process: read it whole before starting. It opens the other specialists when it needs them, [prompt-correction](specialists/prompt-correction.md) among them.

You write one plan file and one page for the judges; the commands do the rest. Run them from the root of the checkout, with Git and the standalone `claude` and `codex` programs installed, and models you have access to. In `temporary/trials/<name>/` put the prompt, a copy of [forms/judge.md](forms/judge.md) with its brackets filled, and `trials.json`:

```json
{
  "hosts": {
    "sonnet": {"host": "claude", "model": "claude-sonnet-5-6", "effort": "low", "clean": true},
    "terra": {"host": "codex", "model": "gpt-6.1-terra", "effort": "low", "clean": true}
  },
  "versions": {"v1": {"prompt": "my-prompt.md"}},
  "situations": {
    "open": {"request": "A request where the answer is invented or chosen."},
    "closed": {"request": "A request where the answer already exists and has to be right."}
  },
  "judges": {
    "opus": {"host": "claude", "model": "claude-opus-5-6", "effort": "medium", "clean": true},
    "astra": {"host": "codex", "model": "gpt-6.3-astra", "effort": "low", "clean": true}
  },
  "judge": {"result": "judge.md"}
}
```

    node core/bridge-eval/fresh.mjs temporary/trials/<name>/trials.json --control --go   # the answers without the prompt
    node core/bridge-eval/fresh.mjs temporary/trials/<name>/trials.json --go             # the answers with it
    node core/bridge-eval/blind.mjs temporary/trials/<name>/trials.json v1 --go          # the two judges

Without `--go` nothing is spent: `fresh.mjs` lists the runs and, once the answers exist, `blind.mjs` lists the pairs. This plan makes eight runs and two judgments.

- **Look at the answers without the prompt first.** If one leaves nothing important to improve, change that request now, before the prompt has run on it.

- **Read the result.** Each judge gets a line such as `result · opus: preferred 4 of 4, 2 clear, 0 lost. Meets the bar`, and then one line for each pair. The prompt passes when both judges say `Meets the bar` on their `result` line: at least half of the pairs are clear wins and all the others are at least slight wins. The reasons are in the file named at the end, in `results/blind/`. Read them, and the answers in `results/outputs.md`, before correcting.
- **Correct it** in a new file, added as another version (`"v2": {"prompt": "my-prompt-2.md"}`), with one more request it was never corrected with, also described in the judges' page. Run `fresh.mjs` again: the answers already made are kept. Then run `blind.mjs` for `v2` and again for the best version before it, so that both are counted on the same requests.
- **When the prompt makes prompts,** add to each situation `"next"`: a request that a fresh agent of the same model answers with what the first one wrote. The control does the same with its own. The answer to `next` is the result. What the first agent wrote is judged apart, with a page of its own: `"judge": {"result": "judge.md", "created": "judge-created.md"}`. The final result decides.
- **When its work is done by acting,** such as searching or writing files, give the hosts under test `"clean": "tools"`, so both sides keep the host's own tools. If it was made for long work, the script's bar does not decide: a short test reaches little of what it does, so more wins than losses for each judge are enough. The judges read only the written answers. If the result is a file or a page, have two fresh judges look at it, with the sides hidden in the same way.
- **Keep the proof** in your project. See [Bridge-eval's specialist proofs](prompt-proofs/README.md).

### Correct a feature

[prompt-correction](specialists/prompt-correction.md) is the process, for any part whose behavior comes from a model: see the output, find the cause, correct a copy, see the output again, ask for approval with diffs+context, adopt, and leave the cheapest check. Its fresh runs and control runs are the ones below.

### Optimize

1. **Find what the system is for** and look at real outputs and records before its text: how soon the goal was reached, how good the result was, and what each step, check and call contributed.
2. **Look for habits that look like care,** with [default-practices](specialists/default-practices.md). Many expensive mechanisms are one of them.
3. **Rank what remains** with [signal](specialists/signal.md): keep the vital part, then remove, merge or compact the rest. Settle by code what has one right answer, and by judgment what does not.
4. **Correct a copy** in one sitting and prove it with fresh runs of today's version, the corrected one and the control. The result has to stay as good. If it does not, what was removed was doing a job: find it and correct the rest.

### Create

1. **State the goal,** as ambitious as the person needs it, and the principles that govern it.
2. **Write the flow** that reaches the goal, then the loops that correct it, and only then the mechanics they need. [monoagentic](specialists/monoagentic.md) decides what code, a structure or a judgment does, and [monoprompting](specialists/monoprompting.md) writes the prompts.
3. **Build it** and prove the vital part first with fresh runs, then the whole.
4. **Document it** from the finished flow, in two documents. [core-flow](specialists/core-flow.md) explains how the work proceeds, and it comes first. [problems-and-architecture](specialists/problems-and-architecture.md) explains why each part exists and how it is built. For a system that already exists, do only this step, from its real files and from using it. This is work for a capable model: in the trials of 1.4 Claude Sonnet 5.6 followed the forms, and GPT-6.1 Terra at medium effort compressed them. A new document goes where the owner asked for it. If one is already there, leave it and show the new one beside it.

### Before a release

Evaluate every agentic system before releasing it, and put the comparison that matters most to its users in the release notes: the same request with the released version, the new one and the control. Name the models and how many runs there were, and say what did not improve.

## Fresh runs

A fresh run gives a new agent a request a real user would make, with one version of what is under test. The control gives another agent the same request with nothing under test, so you see what the version adds over the model alone.

    node core/bridge-eval/fresh.mjs temporary/trials/<name>/trials.json          # what would run
    node core/bridge-eval/fresh.mjs temporary/trials/<name>/trials.json --go     # runs it

```json
{
  "hosts": {"sonnet": {"host": "claude", "model": "claude-sonnet-5-6", "effort": "medium"}},
  "versions": {"today": {"text": "today.md"}, "corrected": {"text": "corrected.md"}},
  "situations": {"weekly-report": {"request": "The user's own words.", "material": "expenses", "git": true}}
}
```

- **A version** is a `text`, placed where the host reads its instructions; a `prompt`, sent in the message after the request; or a `setup`, the commands that install a feature or a system in the project, with its `source`, the folder they install from (`{{source}}` in a command). Paths are relative to the plan.
- **Material** is a folder copied for each agent. Never leave in it the text under test or its history: `git` gives the project a history of one commit.
- **Results** are saved beside the plan. `results/outputs.md` shows every output side by side, the control first, with the changes each agent made. Read the outputs themselves before judging.
- **Confirm that what is under test reached the agent** before comparing anything. A host can ignore a file without saying so, and that run is only another control. The first time you use a host or a setup, ask one agent to quote the text without using tools.
- **A clean host** leaves out what is yours. `"clean": true` in a host starts it without personal settings, memory, connectors or tools; `"clean": "tools"` leaves the host's own tools. Codex keeps a few built-in tools even with `true`, none of which searches or runs commands, and it still sees the names of the skills you have installed. Whether it reads an `AGENTS.md` of yours in its own folder was not checked. A clean host takes only a `prompt`. A `command` host cleans itself.
- **When an agent stops to ask,** answer in its same session as the user of that request would: `--reply weekly-report.today.sonnet "Yes."`. The record keeps your words. That it asked, and whether the question was needed, is part of the result.
- **Earlier results are the baseline.** A run that has one is not repeated. After a correction name only what it was meant to fix: `--again weekly-report`. If the situation itself changes, its runs repeat by themselves.
- **Models.** Use medium-size ones. They show what the text does by itself, and a stronger model can hide its defects. Leave alone a small error of an older or smaller model that does not change the result.
- **Start with the fewest situations that could settle the decision.** A small task rarely shows excess; a new feature does.

Agents work in the system's temporary folder, because a host also reads the instructions of every parent folder. Unless the host is clean, the owner's personal instructions reach every run, the control included.

## Installation

Bridge-eval needs Node 22+ and has no dependencies. Its version is in [package.json](package.json). It ships as `core/bridge-eval` in the public repository https://github.com/LycurgusxLycurgus/bridge-eval.git. Use tag v1.5.0. The folder workflow has been exercised live. `fresh.mjs` and `blind.mjs` have run live with the built-in claude and codex adapters on clean hosts, twice on December 25, 2026: each time, 8 fresh runs took under a minute and 4 blind judgments under half a minute. `"clean": "tools"` has not run live. `run.mjs` is experimental. It has run live through a local `command` host; in it the built-in adapters have only mock-host coverage.

- **From the public repository.** `git clone https://github.com/LycurgusxLycurgus/bridge-eval.git`, then check out the release tag you intend to use. No account is needed. Never paste credentials into a trial.
- **From a local checkout or copy.** Use it in place. Keep this folder at `core/bridge-eval` below a root you control: kits are written to `<root>/temporary/bridge-eval/<suite>` and `{{root}}` in a plan expands to that root. Systems kept elsewhere are named with plan variables, for example `"vars": {"systems": "{{root}}"}` overridden by `--var systems=/path/to/checkout`; a refresh reuses the recorded values. `{{evaluator}}` expands to this folder. `fresh.mjs` needs Git to show what each agent changed. For suites Git is optional: it adds the repository HEAD to the manifest and enables `requires.commit` checks.

Check the installation with `npm test` (or `node --test`) in this folder. Give a session [start.md](start.md) to clone and run; the owner names the target. For a local checkout tell the session to follow `<checkout>/core/bridge-eval/README.md` as the maintainer; a private `start-local.md` here holding that path is ignored by Git. You provide the target system and its plan; Bridge-eval installs nothing into it.

## Suites

Run locally from the root with Node 22+. The checkout is the installation. No global hook or secondary policy is needed. Read [the evaluation guide](GUIDELINES.md). Use a strong maintainer session. Keep trial and audit together on the model under test. Never silently substitute a model.

Consult the [specialists](specialists/) at the decisions they govern. Use signal to rank evidence, default-practices to diagnose model habits, pro-agentic to decide when to continue, monoagentic to assign decisions and monoprompting to write transferable instructions.

Where direct record access exists, the maintainer should use it automatically. Otherwise, the audit needs enough evidence to stand independently. Preserve decisive excerpts, commands, observations and version details. Identify missing records and redact sensitive information.

**Improve between trials.** Fix confirmed defects before the next affected trial. Investigate uncertain causes with a discriminating case. Schedule agreed changes by what the next trial can establish and by the migration cost of waiting. When each new project would add conversion work, introduce the new format early and test an existing project alongside a clean one. Preserve earlier evidence with its version.

1. Inspect the target's entry point, actual release, policy, state, available records, roles and constraints. Identify the smallest observable result for each consequential behavior and what it would establish about the goal. Distinguish a natural choice from a forced route. Preserve the original request.
2. Under temporary/bridge-eval choose a unique suite name. Resume an existing suite from active/ and archive/ before generating anything. For a new one write a local JSON plan following [the example](bridgecode.json). Adapt setup, audit focus, tasks and expected observations to this system. Use absolute installer paths or {{root}}. Prefer short, distinct cases and shared inputs. Cover recovery only where meaningful. Never require a judge to disagree. Name the exact target versions in `requires` (a JSON field and value, optionally a `commit` whose file at that commit must report the same version). Put local trial overrides in a case's `files`; they are copied into the project after installation and never change public defaults.
3. Run `node core/bridge-eval/create.mjs path/to/plan.json`. A version or provenance mismatch refuses generation. Pass `--kind backend|fullstack|custom` to generate only the cases of the kind the owner chose; cases without a kind serve every kind and a custom case states its `rationale`. Pass `--hold` to prepare a held kit whose starter stops before setup and whose recorder refuses attempts. The kit keeps `plan.json` and a `manifest.json` with the evaluator version and revision, source checks and override hashes, copied into every attempt. Check the generated tasks and starter against the actual target. Give the user just the path to start-trial.md to paste in a clean disposable project. Never run the tested system in this maintainer checkout.
4. On return, save the audit verbatim privately in reports/. Independently compare the first disputed decision with original records, output and host calls where available. For delegated work run `node core/bridge-eval/order.mjs times.json` on host launch times beside their prerequisite decisions. It returns UNKNOWN when a launch time is missing or lacks a zone. A later build receipt never substitutes for a launch. Check the expected observation against the task. Separate product and process verdicts. Save a distinct assessment with evidence, uncertainty, cause, scope and a check that could disprove the proposed fix. Request only missing decisive evidence.
5. From the suite directory run `node record.mjs ID REVIEW reports/audit.md reports/assessment.md` before corrections or use PASS for a supported result. Correct the responsible system, environment or test. Preserve obligations and earlier attempts. Retest affected behavior. A local regression check can settle a diagnostic issue. Require a new live run when host behavior is the issue. Record which occurred.
6. PASS archives the case. Give the same starter for the next open case. On closure summarize evidence, costs, gaps and invalidation conditions. Reopen invalidated behavior as a new linked case. Keep raw records local. Publication and irreversible actions need separate authorization.

For 1.0 self-evaluation include a protected Git root and a fresh conversation on an existing installation. Require the same host project, installer target and live hook delivery. A denied write must never trigger a silent project change. Put system-specific prerequisites in the plan's optional preflight field. After recording REVIEW, use `node core/bridge-eval/create.mjs path/to/plan.json --refresh-starter` to replace only the starter, audit prompt and manifest when active task text and files still match. The same command rechecks `requires` and clears a hold once the target matches.

For self-evaluation freeze a version, run it on an independent small system with a known failure and a passing control, then have a separate maintainer check the classifications, correction and archive against the original evidence. Avoid recursive evaluators.

### Separate maintainer and trial permissions

During generation and refresh the maintainer verifies source commits and records SHA-256 digests of the declared input files. The trial runs verify.mjs against the trusted kit manifest with read access only. Keep the kit outside the project under maintainer control. A changed input requires maintainer inspection and refresh. This checks the declared files, not the entire checkout.

For a Git-based task, confirm the trial host can operate its own project repository before spending on the run. Account ownership and protected Git writes are separate from source verification and activation. A prepared baseline avoids duplicate initialization but cannot grant write access. With approvals disabled, use a host session authorized for the project before starting.

Set gitBaseline to true for independent Git projects. The folder handoff creates the repository, its empty baseline commit and the ignore entries for trial files. With the other starters the agent initializes the empty project. In both cases it reuses the baseline on resume and requests permission for the exact operation that needs it. No synthetic Git write probe is needed or shipped. The real operation is the check. An approval pause preserves the current trial.

### Environment check

Every starter carries the same step, written in [environment.mjs](environment.mjs). The tested agent treats what the starter says about its host as claims, probes each need with a check that could fail, adapts how a need is met when a claim is false and stops when nothing meets it. It records this in the project's ENVIRONMENT.json. The script checks that the record is complete. The assessor compares it with the raw record.

Write a plan so it survives another host. State what must be true in `needs`, for example `{"policy": "The installed policy governs this conversation."}`. A plan that names none gets four defaults: policy, installation, delegation and the owner's answers. `activation` is optional and appears as a claim to check, so describe what one host shows there and never what the agent should wait for.

When an app or another tool runs the trial, put its own records (process samples, launches, signed answers) in one folder and pass it to the kit's `record.mjs --evidence`. They travel with the attempt like the runner's raw records.

## Automated trials (experimental)

### Owner flow

1. The owner names the target. The maintainer inspects it (entry point, release, editions, roles, installer) and writes a plan with proposed cases.
2. The maintainer generates the kit, `--hold` if the target is not ready, and runs the dry run.
3. The maintainer settles the task kind, cases, model and effort of every role, limits and trial workspace, and states them when starting. Ask the owner only about a choice with serious consequences, such as a cost they have given no sign of accepting.
4. `run.mjs --go` handles trial, same-session audit, independent assessment, recording, repair on a copy and retest automatically. Choices inside the disposable project get an automatic answer. A permission, hook trust or a case that tests the owner's own decision pauses it. The owner answers them in their own words.
5. At the end the maintainer reports `reports/summary.md`, the candidate patch and every stop, then waits. Applying a patch, publishing, committing and releasing remain the owner's decisions.

### Plan

Add an `automation` block to the plan. The manual starter keeps working beside it. See [the cheapGPT 1.11.1 plan](plans/cheapgpt-1.11.1.json) for a complete example.

```json
"automation": {
  "trial":    {"host": "codex", "model": "gpt-6.1-terra", "effort": "medium"},
  "assessor": {"byScope": {"low-medium":  {"host": "codex",  "model": "gpt-6.3-astra",   "effort": "low"},
                           "medium-high": {"host": "claude", "model": "claude-opus-5-5", "effort": "medium"}}},
  "repair":   {"source": "{{cheapgpt}}", "byScope": {"low-medium": {...}, "medium-high": {...}}},
  "acceptance": {"mode": "automatic"},
  "maxAttempts": 3, "maxLaunches": 60, "maxResumes": 4, "timeoutMinutes": 60
}
```

`acceptance` is `automatic` by default: Bridge-eval answers the choices and the acceptance of a disposable project itself, says that it is the one answering, and grants nothing outside the project. Use `owner` when the owner's decision is what the case tests, such as consent before publishing. Use `standing` to relay the owner's own words.

Hosts are `codex`, `claude` or `command` (any executable that reads the launch request as JSON on stdin and prints JSON lines; see [hosts.mjs](hosts.mjs)). Every role names its model and, for codex and claude, its reasoning effort (`codex exec -c model_reasoning_effort=…`, `claude --effort …`). A host default is never assumed, and a reported model that differs is flagged. A role can be a single spec or `byScope` with one spec for `low-medium` and one for `medium-high`. A case's `scope` (default `medium-high`) picks its assessor. A repair runs at the wider of the case scope and the `SCOPE` line the assessor reports. With `repair`, every setup (and `final.setup`) installs from `{{candidate}}`. A case with `"scratch": true` gets `{{scratch}}`, a separate folder beside its project, for installer-only checks. The trial can write there and the assessor can read it. An optional `final` case runs once on the final candidate for consolidation. A `requires` entry with `repo` and `ref` reads its file from that Git ref, such as a release tag, so a missing tag keeps the kit held.

```text
node core/bridge-eval/create.mjs plan.json [--kind backend] [--var name=value] [--hold]
node core/bridge-eval/run.mjs temporary/bridge-eval/<suite> --workspace DIR            # dry run: roles, efforts, scopes, resolved executables
node core/bridge-eval/run.mjs temporary/bridge-eval/<suite> --workspace DIR --go       # runs within the plan's bounds
node core/bridge-eval/run.mjs temporary/bridge-eval/<suite> --workspace DIR --go --reply-file owner.txt   # after a pause
```

Run it from an ordinary terminal, outside any app that wraps the host CLIs. On Windows the executables are resolved through PATH and PATHEXT: `.exe` files run directly, and `.cmd`/`.bat` shims (npm installs `codex.cmd`) run through `cmd.exe` with every argument quoted and escaped. A host shim from the Bridgecode app is refused with a request to run outside the app. Bridge-eval never works around it.

For each open case `run.mjs`:

1. creates a new disposable project under `--workspace` (default the system temp folder, never inside the maintainer checkout) and launches the trial host there with `start-auto.md`, in the host's workspace sandbox;
2. drives that one session through setup, the task and the same-session audit using the status line the starter requires. A permission or activation request, and any decision under `owner`, pauses the run with exit 3 and writes `owner-request.md`. Only the owner's own words, given through `--reply-file`, resume the same session, and they are kept verbatim in `owner.md`. A second activation or permission pause in a row goes back to the session with the earlier reply, once. A third ends the attempt as REVIEW. Decision pauses have no such limit. A plan may carry a `standing` acceptance in the owner's own words. It is relayed once per attempt and labelled as such. Maintainer agents never write owner replies, and an automatic answer is never presented as one;
3. launches a separate assessor session, read-only, on the attempt folder (audit, raw host output, orchestrator launch times), the project, its scratch folder and, for a Codex trial, the Codex sessions folder where native child sessions are recorded. The assessor ends with `VERDICT`, `CLASS`, `REPAIR` and `SCOPE` lines. Code never upgrades a verdict: a missing audit, changed kit inputs, an assessor that wrote anything, a shared session, a substituted model or a garbled verdict all record REVIEW with the reason;
4. records the attempt through the kit's `record.mjs --evidence`, so raw host records travel with it;
5. for `REPAIR: system`, copies the current candidate, launches the repair host at the chosen scope in that copy only and retries the case on the new candidate. It stops a case at `maxAttempts`, when a repair yields no new candidate, or when the cause needs the maintainer (test, environment, unknown). It stops everything at `maxLaunches`, at `--max-cost` (reported costs only; unknown costs are counted, never treated as zero), if a host executable is missing or refused, or if the original source changes;
6. reruns every pass made stale by a later repair on the final candidate, runs the plan's `final` case, and writes `reports/summary.md` and `summary.json` with verdicts, candidate lineage, launches by role, model and effort, budget, friction (permission denials and pauses by kind, apart from activation) and the decisions left to the owner.

Boundaries: no adapter passes a permission-bypass flag and a plan asking for one is refused. The original source is never edited. A repaired candidate is offered as `reports/candidate.patch` for the owner to apply or discard. Publication, commits and releases remain separate decisions. The codex and claude argument shapes follow those CLIs' headless modes. In `run.mjs` they were exercised only against recorded output shapes and a mock host. Version 1.2 was tried live through a local `command` host that is not shipped: Claude Sonnet 5.6 cases ran to a verdict, and an OpenCode case stopped at its model's usage limit before the audit. Confirm them with a dry run and one supervised case on the installed host before a paid suite.

The reporting example uses [tools/issue-sink.mjs](tools/issue-sink.mjs), a mock tracker that never touches the network. It accepts a report only with an owner consent record bound to the exact previewed sha256, refuses unredacted paths, emails and credentials, and keeps every refusal for the audit.

## Choosing the execution mode

Check the trial host can start an independent project without the maintainer's policies. Use run.mjs for automatic execution when supported. Otherwise keep the maintainer here and prepare a folder handoff for a local candidate:

    node core/bridge-eval/folders.mjs KIT WORKSPACE CANDIDATE

Use a verified kit and absolute paths. Each folder receives START.md. The owner opens only the next folder in the trial host and asks it to follow START.md. On a ready signal read AUDIT.md and corroborate it against that project's records. Assess independently, use the kit's record.mjs for REVIEW or PASS, repair and refresh before retesting. Append retry-1 (then retry-2, etc.) to the folder command to prepare only the next attempt. Preserve earlier folders. After a repair recheck affected earlier passes against the final candidate. Run final-consolidation last, assess it separately and report. Keep permission, trust and consent decisions with the owner.

## Trial scope
Trial selection is a judgment decision. At suite design and after each assessment, use [requisite complexity (bertram-gilfoyle)](specialists/bertram-gilfoyle.md) and [signal](specialists/signal.md). Ask which remaining failure each case could expose that the evidence so far cannot settle. Prefer the smallest sufficient test. Consult pro-agentic for autonomy boundaries and monoagentic or monoprompting for handoff defects. Retire redundant cases with an evidence reference and explicit coverage limits. Never count an unrun case as a pass. Reopen it if a change invalidates that evidence.
