# bridge-eval

bridge-eval will help maintainers of any agentic system decide what to
change after a task. The agent reconstructs the run. Maintainers use that
account to decide whether the system needs repair and what fix would hold
beyond the task that exposed the problem.

## 1. Prepare the system

Before the task, make sure the agent can retrieve enough of the record
afterward to answer these questions.

- What did the user ask for, change or accept? Preserve their words.
- What instructions and decisions governed the work? Keep the sequence
  and times of actions, who took them and any recorded reasons.
- Where did work stall or depart from the intended flow? Keep refusals,
  overrides, retries and changes of approach with their outcomes.
- What did tools and reviewers actually return? Keep the commands,
  outputs and results linked to the work they evaluated.
- What was delivered or left unfinished? Preserve the final state,
  any solution tried, who found it and the evidence that it worked.

Use existing records wherever they answer these questions. Make missing
evidence available during the task while the system can still capture it.

Once the task finishes or stops, the user can request an audit.
The agent can also start one itself when the system's established
reporting condition is met. Include what triggered it and how the
problem was resolved, if it was.

### Check the environment before the task

A trial is written before anyone sees the environment it runs in. When the
text describes one host as fact, an agent on another host waits for something
that never comes or accepts a check that proves nothing.

- What an instruction says about the environment is a claim to check.
- A check counts only if it could have failed.
- When a claim is false, find how this host meets the same need, record why
  and continue. Change how the need is met, never the need. Evidence the agent
  writes in place of the host's or the owner's does not meet it. If nothing
  here meets it, stop and say so.
- Ask the owner only for what only the owner can do. Never repeat a request
  that brought nothing new.

A failed installation is not a different environment. A check that ran and
failed means the need is unmet.

## 2. Choose the task

Use the user's task when there is one. Otherwise prepare test tasks of
the kinds below and run the one suited to the evaluation.

- **Pure backend.** Choose a result that can be judged programmatically
  without a browser or computer use.
- **Fullstack.** Choose a task whose result can be judged through the
  working interface and the behavior behind it.
- **Custom.** For a specialized system whose result fits neither, state
  why and name the observation that will judge it.

Let the user choose the kind. A missing browser or computer-use
instrument is a setup gap, never a product failure.

Give the agent only one plain line per task, as a user would ask it.
Name the concrete result. The only extra detail may specify the shape
of the output, such as a single file. Leave out the evaluation criteria,
the process to follow and any hint of what the audit will inspect.

## 3. Generate the audit prompt

Keep the evaluation questions universal and bind each prompt to the system's
actual interfaces. Identify the version, enabled mechanisms and missing
capabilities first. Distinguish a missing record from a missing action.
Separate observed facts, interpretations and unresolved alternatives. For
each gap trace back to the earliest decision that could have changed the
outcome. Separate an unavailable instrument, a rejected command and a
demonstrated product failure.

Assess the cost of coordination as well as execution. Count repeated
context, duplicate checks, retries and worker calls, identify what new
evidence each bought and where code could have settled the same decision.
Keep reported, measured and unknown costs distinct. Compare savings only
against comparable accepted results. Use lists or fenced blocks for raw
commands and logs to preserve punctuation, pipes and line breaks.


Write one prompt for the system under review. Name its actual records
and how to read them. Have the agent run the prompt after the task,
read-only, without changing the work, state or settings or rerunning checks.

Adapt the ten questions in the original Bridgecode audit, summarized below
to the decisions and evidence this system has.

1. **Route and flow.** What path did the agent take, when and why?
   Where did it skip or override a step?
2. **Delegation.** Who did the work and who judged it? Compare actual host launch times with prerequisite decisions. A completion record can conceal work begun too early.
3. **Step backs.** When the agent reconsidered, what changed or repeated?
4. **Refusals.** What was blocked and what happened next?
5. **Runs and evidence.** Which results establish each claimed outcome?
   What did a check actually test and what required interpretation?
6. **Representation.** How did the agent frame an unfamiliar problem?
7. **Acceptance.** What did the user decide and where did the task end?
8. **Specialists.** What guidance was available and what was consulted?
9. **Friction.** Where did the system impede work or allow a shortcut?
   For each finding, identify the likely cause, scope and any solution,
   including who found it and how far it applies.
10. **Verdict.** Did the system guide the task as intended?
    Which changes matter most and what evidence supports them?

Ask for one Markdown report with a one-line verdict per question followed
by quoted evidence. Quote each claim's source, including the event, time,
command and first output line where applicable. For anything unobservable,
say “not in the record” and label the agent's own account separately.
Treat unquoted claims as unconfirmed. Separate whether the product met
the goal from whether the process followed the intended flow.
End with the files read.

## 4. Triage the audit

For each finding, trace the consequence back to the decision that caused it.
Leave the cause open if the evidence cannot distinguish the explanations.

**Locate the failure.** Did a system instruction misguide judgment?
Did a schema prevent a proper hybrid decision by leaving no way to express
the judgment within the checked structure? Did code prevent a decision
that could have been made deterministically? A fault in any of these
three layers needs system repair, even if it surfaced only locally.

If all three layers worked and the cause lies with the user's setup or
request, close the report with advice specific to the cause.

- **Model capacity.** Recommend a larger model or, for an already large
  model, more thinking effort.
- **User instruction.** Quote the instruction, explain how it led to the
  failure and suggest a rule the user can adopt to prevent a repeat.

**Decide scope separately for the problem and the solution.** Would the
same defect cause failure in any task? If so, it is universal. Otherwise
name the local condition it depends on. Would the remedy still work on
a materially different task? A local success alone cannot establish that.

**Choose the repair.** If the user found a universal solution, implement it.
If the user found a local solution, identify why it worked and adapt it
to cover the failure class. If the model solved it, generalize what worked
into the system. If nobody solved it, design a fix at the responsible layer.

Apply the fix, removing or replacing what it makes obsolete.
Repeat the cycle and use the next audit to judge the result.

This same cycle inspires the internal debug loop for correcting errors during a task.
