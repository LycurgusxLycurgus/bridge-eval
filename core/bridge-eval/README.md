# Bridge-eval 1.0.0 · maintainer instructions

## Installation

Bridge-eval needs Node 22+ and has no dependencies. Its version is in [package.json](package.json). It ships as `core/bridge-eval` in LycurgusxLycurgus/bridge-eval, tag `v1.0.0`.

- **From GitHub.** Run `git clone --branch v1.0.0 https://github.com/LycurgusxLycurgus/bridge-eval.git`.
- **From a local checkout or copy.** Use it in place. Keep this folder at `core/bridge-eval` below a root you control: kits are written to `<root>/temporary/bridge-eval/<suite>` and `{{root}}` in a plan expands to that root. Git is optional. It only adds the repository HEAD to the manifest and enables `requires.commit` checks.

Check the installation with `npm test` (or `node --test`) in this folder. Give a session [start.md](start.md) to clone and run. For a local checkout tell the session to follow `<checkout>/core/bridge-eval/README.md` as the maintainer; a private `start-local.md` here holding that path is ignored by Git. You provide the target system and its plan; Bridge-eval installs nothing into it.

## Workflow

Run locally from the root with Node 22+. The checkout is the installation. No global hook or secondary policy is needed. Read [the evaluation guide](GUIDELINES.md). Use a strong maintainer session. Keep trial and audit together on the model under test. Never silently substitute a model.

Consult the [specialists](specialists/) at the decisions they govern. Use signal to rank evidence, default-practices to diagnose model habits, pro-agentic to decide when to continue, monoagentic to assign decisions and monoprompting to write transferable instructions.

Where direct record access exists, the maintainer should use it automatically. Otherwise, the audit needs enough evidence to stand independently. Preserve decisive excerpts, commands, observations and version details. Identify missing records and redact sensitive information.

**Improve between trials.** Fix confirmed defects before the next affected trial. Investigate uncertain causes with a discriminating case. Schedule agreed changes by what the next trial can establish and by the migration cost of waiting. When each new project would add conversion work, introduce the new format early and test an existing project alongside a clean one. Preserve earlier evidence with its version.

1. Inspect the target's entry point, actual release, policy, state, available records, roles and constraints. Identify the smallest observable result for each consequential behavior and what could imitate it. Distinguish a natural choice from a forced route. Preserve the original request.
2. Under temporary/bridge-eval choose a unique suite name. Resume an existing suite from active/ and archive/ before generating anything. For a new one write a local JSON plan following [the example](bridgecode.json). Adapt setup, audit focus, tasks and expected observations to this system. Use absolute installer paths or {{root}}. Prefer short, distinct cases and shared inputs. Cover recovery only where meaningful. Never require a judge to disagree. Name the exact target versions in `requires` (a JSON field and value, optionally a `commit` whose file at that commit must report the same version). Put local trial overrides in a case's `files`; they are copied into the project after installation and never change public defaults.
3. Run `node core/bridge-eval/create.mjs path/to/plan.json`. A version or provenance mismatch refuses generation. Pass `--hold` to prepare a held kit whose starter stops before setup and whose recorder refuses attempts. The kit keeps `plan.json` and a `manifest.json` with the evaluator version and revision, source checks and override hashes, copied into every attempt. Check the generated tasks and starter against the actual target. Give the user just the path to start-trial.md to paste in a clean disposable project. Never run the tested system in this maintainer checkout.
4. On return, save the audit verbatim privately in reports/. Independently compare the first disputed decision with original records, output and host calls where available. For delegated work run `node core/bridge-eval/order.mjs times.json` on host launch times beside their prerequisite decisions. It returns UNKNOWN when a launch time is missing or lacks a zone. A later build receipt never substitutes for a launch. Check the expected observation against the task. Separate product and process verdicts. Save a distinct assessment with evidence, uncertainty, cause, scope and a check that could disprove the proposed fix. Request only missing decisive evidence.
5. From the suite directory run `node record.mjs ID REVIEW reports/audit.md reports/assessment.md` before corrections or use PASS for a supported result. Correct the responsible system, environment or test. Preserve obligations and earlier attempts. Retest affected behavior. A local regression check can settle a diagnostic issue. Require a new live run when host behavior is the issue. Record which occurred.
6. PASS archives the case. Give the same starter for the next open case. On closure summarize evidence, costs, gaps and invalidation conditions. Reopen invalidated behavior as a new linked case. Keep raw records local. Publication and irreversible actions need separate authorization.

For 1.0 self-evaluation include a protected Git root and a fresh conversation on an existing installation. Require the same host project, installer target and live hook delivery. A denied write must never trigger a silent project change. Put system-specific prerequisites and activation signals in the plan's optional preflight field. After recording REVIEW, use `node core/bridge-eval/create.mjs path/to/plan.json --refresh-starter` to replace only the starter, audit prompt and manifest when active task text and files still match. The same command rechecks `requires` and clears a hold once the target matches.

For self-evaluation freeze a version, run it on an independent small system with a known failure and a passing control, then have a separate maintainer check the classifications, correction and archive against the original evidence. Avoid recursive evaluators.

### Separate maintainer and trial permissions

During generation and refresh the maintainer verifies source commits and records SHA-256 digests of the declared input files. The trial runs verify.mjs against the trusted kit manifest with read access only. Keep the kit outside the project under maintainer control. A changed input requires maintainer inspection and refresh. This checks the declared files, not the entire checkout.

For a Git-based task, confirm the trial host can operate its own project repository before spending on the run. Account ownership and protected Git writes are separate from source verification and hook activation. A prepared baseline avoids duplicate initialization but cannot grant write access. With approvals disabled, use a host session authorized for the project before starting.

Set gitBaseline to true for independent Git projects. The agent initializes the empty project, reuses its baseline on resume and requests permission for the exact operation that needs it. No synthetic Git write probe is needed or shipped. The real operation is the check. An approval pause preserves the current trial.
