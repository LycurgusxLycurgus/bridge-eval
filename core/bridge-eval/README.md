# Bridge-eval 1.2.0 · maintainer instructions

## Installation

Bridge-eval needs Node 22+ and has no dependencies. Its version is in [package.json](package.json). It ships as `core/bridge-eval` in the public repository https://github.com/LycurgusxLycurgus/bridge-eval.git. Use tag v1.2.0. The folder workflow has been exercised live. `run.mjs` is experimental. It has run live through a local `command` host; the built-in codex and claude adapters have only mock-host coverage.

- **From the public repository.** `git clone https://github.com/LycurgusxLycurgus/bridge-eval.git`, then check out the release tag you intend to use. No account is needed. Never paste credentials into a trial.
- **From a local checkout or copy.** Use it in place. Keep this folder at `core/bridge-eval` below a root you control: kits are written to `<root>/temporary/bridge-eval/<suite>` and `{{root}}` in a plan expands to that root. Systems kept elsewhere are named with plan variables, for example `"vars": {"systems": "{{root}}"}` overridden by `--var systems=/path/to/checkout`; a refresh reuses the recorded values. `{{evaluator}}` expands to this folder. Git is optional. It only adds the repository HEAD to the manifest and enables `requires.commit` checks.

Check the installation with `npm test` (or `node --test`) in this folder. Give a session [start.md](start.md) to clone and run; the owner names the target and confirms once before launch. For a local checkout tell the session to follow `<checkout>/core/bridge-eval/README.md` as the maintainer; a private `start-local.md` here holding that path is ignored by Git. You provide the target system and its plan; Bridge-eval installs nothing into it.

## Workflow

Run locally from the root with Node 22+. The checkout is the installation. No global hook or secondary policy is needed. Read [the evaluation guide](GUIDELINES.md). Use a strong maintainer session. Keep trial and audit together on the model under test. Never silently substitute a model.

Consult the [specialists](specialists/) at the decisions they govern. Use signal to rank evidence, default-practices to diagnose model habits, pro-agentic to decide when to continue, monoagentic to assign decisions and monoprompting to write transferable instructions.

Where direct record access exists, the maintainer should use it automatically. Otherwise, the audit needs enough evidence to stand independently. Preserve decisive excerpts, commands, observations and version details. Identify missing records and redact sensitive information.

**Improve between trials.** Fix confirmed defects before the next affected trial. Investigate uncertain causes with a discriminating case. Schedule agreed changes by what the next trial can establish and by the migration cost of waiting. When each new project would add conversion work, introduce the new format early and test an existing project alongside a clean one. Preserve earlier evidence with its version.

1. Inspect the target's entry point, actual release, policy, state, available records, roles and constraints. Identify the smallest observable result for each consequential behavior and what could imitate it. Distinguish a natural choice from a forced route. Preserve the original request.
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
3. The maintainer asks the owner **once**, in one message, to confirm the task kind, cases, model and effort of every role, limits, trial workspace and an optional standing acceptance in the owner's own words. A kit that has not run yet may be regenerated with the confirmed choices.
4. After confirmation, `run.mjs --go` handles trial, same-session audit, independent assessment, recording, repair on a copy and retest automatically. Only decisions the plan cannot grant in advance (consent after a preview, a permission, hook trust) pause it. The owner answers them in their own words.
5. At the end the maintainer reports `reports/summary.md`, the candidate patch and every stop, then waits. Applying a patch, publishing, committing and releasing remain the owner's decisions.

### Plan

Add an `automation` block to the plan. The manual starter keeps working beside it. See [the cheapGPT 1.11.1 plan](plans/cheapgpt-1.11.1.json) for a complete example.

```json
"automation": {
  "trial":    {"host": "codex", "model": "gpt-6.1-terra", "effort": "medium"},
  "assessor": {"byScope": {"low-medium":  {"host": "codex",  "model": "gpt-6.3-astra",   "effort": "low"},
                           "medium-high": {"host": "claude", "model": "claude-opus-5-5", "effort": "medium"}}},
  "repair":   {"source": "{{cheapgpt}}", "byScope": {"low-medium": {...}, "medium-high": {...}}},
  "acceptance": {"mode": "owner"},
  "maxAttempts": 3, "maxLaunches": 60, "maxResumes": 4, "timeoutMinutes": 60
}
```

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
2. drives that one session through setup, the task and the same-session audit using the status line the starter requires. A decision (acceptance, consent), permission or activation request pauses the run with exit 3 and writes `owner-request.md`. Only the owner's own words, given through `--reply-file`, resume the same session, and they are kept verbatim in `owner.md`. A second activation or permission pause in a row goes back to the session with the earlier reply, once. A third ends the attempt as REVIEW. Decision pauses have no such limit. A plan may carry a `standing` acceptance in the owner's own words. It is relayed once per attempt and labelled as such. Maintainer agents never write owner replies;
3. launches a separate assessor session, read-only, on the attempt folder (audit, raw host output, orchestrator launch times), the project, its scratch folder and, for a Codex trial, the Codex sessions folder where native child sessions are recorded. The assessor ends with `VERDICT`, `CLASS`, `REPAIR` and `SCOPE` lines. Code never upgrades a verdict: a missing audit, changed kit inputs, an assessor that wrote anything, a shared session, a substituted model or a garbled verdict all record REVIEW with the reason;
4. records the attempt through the kit's `record.mjs --evidence`, so raw host records travel with it;
5. for `REPAIR: system`, copies the current candidate, launches the repair host at the chosen scope in that copy only and retries the case on the new candidate. It stops a case at `maxAttempts`, when a repair yields no new candidate, or when the cause needs the maintainer (test, environment, unknown). It stops everything at `maxLaunches`, at `--max-cost` (reported costs only; unknown costs are counted, never treated as zero), if a host executable is missing or refused, or if the original source changes;
6. reruns every pass made stale by a later repair on the final candidate, runs the plan's `final` case, and writes `reports/summary.md` and `summary.json` with verdicts, candidate lineage, launches by role, model and effort, budget, friction (permission denials and pauses by kind, apart from activation) and the decisions left to the owner.

Boundaries: no adapter passes a permission-bypass flag and a plan asking for one is refused. The original source is never edited. A repaired candidate is offered as `reports/candidate.patch` for the owner to apply or discard. Publication, commits and releases remain separate decisions. The codex and claude argument shapes follow those CLIs' headless modes and were exercised only against recorded output shapes and a mock host. Version 1.2 was tried live through a local `command` host that is not shipped: Claude Sonnet 5.6 cases ran to a verdict, and an OpenCode case stopped at its model's usage limit before the audit. Confirm them with a dry run and one supervised case on the installed host before a paid suite.

The reporting example uses [tools/issue-sink.mjs](tools/issue-sink.mjs), a mock tracker that never touches the network. It accepts a report only with an owner consent record bound to the exact previewed sha256, refuses unredacted paths, emails and credentials, and keeps every refusal for the audit.

## Choosing the execution mode

Check the trial host can start an independent project without the maintainer's policies. Use run.mjs for automatic execution when supported. Otherwise keep the maintainer here and prepare a folder handoff for a local candidate:

    node core/bridge-eval/folders.mjs KIT WORKSPACE CANDIDATE

Use a verified kit and absolute paths. Each folder receives START.md. The owner opens only the next folder in the trial host and asks it to follow START.md. On a ready signal read AUDIT.md and corroborate it against that project's records. Assess independently, use the kit's record.mjs for REVIEW or PASS, repair and refresh before retesting. Append retry-1 (then retry-2, etc.) to the folder command to prepare only the next attempt. Preserve earlier folders. After a repair recheck affected earlier passes against the final candidate. Run final-consolidation last, assess it separately and report. Keep permission, trust and consent decisions with the owner.

## Trial scope
Trial selection is a judgment decision. At suite design and after each assessment, use [requisite complexity (bertram-gilfoyle)](specialists/bertram-gilfoyle.md) and [signal](specialists/signal.md). Ask which remaining failure each case could expose that the evidence so far cannot settle. Prefer the smallest sufficient test. Consult pro-agentic for autonomy boundaries and monoagentic or monoprompting for handoff defects. Retire redundant cases with an evidence reference and explicit coverage limits. Never count an unrun case as a pass. Reopen it if a change invalidates that evidence.
