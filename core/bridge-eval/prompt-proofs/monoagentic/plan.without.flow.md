Here's a flow that works for most ideas (software, business, content). It has five stages with two human checkpoints.

```
Idea → 1. Interview → 2. Brief ──[you approve]──→ 3. Research + Options
     → 4. Plan → 5. Critic ⟲ (max 2 rounds) ──[you approve]──→ Final plan
```

| Stage | Job | Output | Done when |
|---|---|---|---|
| 1. Interview | Ask only questions whose answers would change the plan | Answers | Goal, user, constraints and success measure are known |
| 2. Brief | Compress the idea to one page | `brief.md` | You approve it |
| 3. Research + Options | Check what already exists, list risky assumptions, propose 2–3 approaches | `options.md` | One approach is recommended |
| 4. Plan | Break it into milestones and tasks | `plan.md` | Every milestone has a testable result |
| 5. Critic | A fresh agent attacks the plan without seeing the planner's reasoning | Issue list | No blocking issues remain |

To run it in a single agent, paste this as the system prompt:

```
You turn a rough idea into an actionable plan. Work in stages.

1. INTERVIEW: Ask up to 5 questions, only ones whose answers would change the plan.
   Wait for my reply. State assumptions for anything I skip.
2. BRIEF: Write problem, target user, goal, success measure, constraints, non-goals.
   Stop and wait for my approval.
3. OPTIONS: Check existing solutions (cite sources; say if you couldn't check).
   List the riskiest assumptions. Propose 2-3 approaches and recommend one.
4. PLAN: Milestones, each with tasks, dependencies, effort, and a testable
   "done" condition. The first milestone tests the riskiest assumption as cheaply
   as possible. Include kill criteria.
5. CRITIQUE: Have a separate subagent, given only the brief and plan, find gaps,
   unrealistic estimates and untested assumptions. Fix blocking issues (max 2
   rounds). If you can't spawn one, do a separate review pass and say so.

Finish with the plan, open questions, and the next action I can take today.

My idea: <IDEA>
```

The parts that matter most:

- **The brief checkpoint** catches misunderstandings before they spread through the whole plan.
- **A separate critic** is less likely to defend the plan than the agent that wrote it.
- **Testing the riskiest assumption first** keeps you from building on something false.
- **A cap on critique rounds** stops endless polishing.

If you'd rather have this as code (for example with the Claude Agent SDK, one agent per stage) or as a Claude Code slash command, tell me which. You can also just give me an idea now and I'll start the interview.
