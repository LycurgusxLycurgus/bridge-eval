---
name: core-flow
description: Explain how an agentic system turns a request into a result, who decides what happens next, and how work recovers when evidence changes.
version: 2.0
---

# Core Flow

A reader should be able to operate the system on an unfamiliar task, recognize a wrong result and choose the next action. Write the transferable method in the main text. Give readers a separate evidence appendix where they can check how you know.

## APPLY THIS FIRST

1. **Read all of the system, then use it.** Its instructions, its program, its tests and its records. Where it can run, take it through a real task in a disposable folder, with a success, a failure and a refusal. What it does wins over what its own documents say, and each difference you find is worth telling its owner.
2. **Write for someone who has only this document.** They should be able to do every step without opening the source: which command or form, what comes back, what to do when it goes wrong. A sentence that names a step without saying how it is done leaves them outside.
3. **Copy the form, then fill it where it is.** Copy [forms/core-flow.txt](../forms/core-flow.txt) to the place of the document with a file command, and replace its brackets one part at a time, from part 0 to part 6. Each part has a form that carries its meaning: a panel, a list, a table, a map, a box of steps. A paragraph that packs five steps or six definitions together holds the same facts and nobody can find them. The document is as long as the system needs.
4. **Read it as that person.** Open the file you wrote. Follow one success and one failure from the first line to the end, using only the page. Correct where you had to guess, then look at the drawings in a monospaced view.

END_APPLY_THIS_FIRST

## FLOW

1. Establish the outcome, constraints, decision rights and cost that matter to the owner. Read the governing sources, actual instructions, implementation and available records. Keep exact wording where paraphrase would change an obligation.
2. Identify the recurring problem behind each observed incident. Remove the names, tools, dates and domain. Ask what choice produced the risk, what would expose it and when the remedy would cease to work. Retain a condition specific to the system when it changes the answer.
3. Rank ideas by the consequence of getting them wrong. Remove proxies, merge symptoms of one cause and keep the least costly observation that settles each question. Preserve an important exception even when rare.
Before shortening an existing flow, inventory its decisions, definitions, checks, exceptions, working templates, recovery paths, cost thresholds and interventions. For each one identify the retained section, a more suitable destination or the source showing it is obsolete. Remove duplication only after the reader can still perform the action. Preserve a proven visual when it carries more information than a summary.

4. Derive the principles and draw the whole flow and one attempt separately. Follow a successful path, a failure and a change of direction where supported. Resolve gaps at the decision that created them.
5. Write the operating document using the sections below. Check its claims against the source, then test whether a reader could apply them in a different domain without copying the original solution.
6. Keep owner review separate from technical verification. Preserve an approved version. Give its successor a new filename and carry only current behavior into the operating text.

END_FLOW

## MECHANICS

### The shape

[forms/core-flow.txt](../forms/core-flow.txt) is the document with its forms drawn and its content missing. Text in angle brackets is replaced by the system's own. Keep the forms and their order. Rows, steps and sub-sections are as many as the system has: repeat a form as often as it needs.

A system without a program still has a part 4: it says who holds each limit. A part with nothing true to say is kept with one line that says so, because a missing number makes the reader look for it.

### Document and opening

Identify system, version, author, date and status. The system may exist or be planned. Say whether it is fundamental, with its own flow, rubric and engine, or derived, and then name the system it comes from and the one dimension it changes. For a derived system show the whole route, explain what changes and where the parent resumes, and link the version of the parent for the detail that stays the same. A design draft describes intended behavior. A draft of an existing system describes the named implementation while awaiting editorial approval. Label unbuilt choices separately.

Open with the outcome people need, the recurring obstacle and what the system does differently. Explain the cost of the wrong choice. Express a remaining problem as a general limit and the evidence needed to resolve it. Put incidents, trial results, local measurements, source locations and unresolved case details in the appendix. Keep an operational warning beside the decision it affects.

### 0. The principles

Start with a visually distinct, aligned panel. Give each principle a row with three levels of information.

- **Name.** A short, prominent action or concept in a consistent left column. A reader scanning only names should see the system's priorities.
- **Decision and reason.** In the adjoining column, say when the principle matters, what to choose and why. Use as few lines as the distinction allows.
- **Conceptual reference.** End the row with a short parenthetical naming the underlying idea in plain language. Align these references to the right where space permits. Use a concept the sources support. Explain the principle fully without requiring the reader to open a prompt.

Choose the rows from the system. Test for unnecessary additions, local fixes to general causes, measures that can pass while the goal fails, decisions forced into the wrong form, and information lost in retelling. Consider what a capable worker can finish in one coherent attempt. These are ways to discover principles. Include only those that change an actual choice. Let the task determine their vocabulary, number and order.

#### 0.1 Definitions

Before the first map, give a compact glossary of the terms that change how a reader interprets it. Define the unit of work, what counts as progress, the evidence required, the baseline, decision owners and distinctions between easily confused results where applicable. Use the system's own terms. Group them: people and parts, the goal, the work, the phases. Define by consequence so a new reader knows what changes in the next action.

#### 0.2 Costs

Show which actions can settle a question cheaply and which warrant more effort. For each rung give the action, relative cost and the condition or frequency that justifies it. Distinguish observation, local execution, human time and additional model calls where relevant. State what the scale measures. Label estimates and keep actual measurements in the appendix. A ladder explains the order of spending. It does not require every task to visit every rung. Define the expensive loops here too: what each one is, and what has to be true for its price to be worth it. Say which observation to make first when one cheap answer can make an expensive one unnecessary.

#### 0.3 Decisions

Show the kinds of decision the system takes and who settles each. A closed set of cases goes to code. A partly open one gets its facts from code, a decision from a model and a recorded reason. An open one goes to judgment with a principle. Then draw the decision the system repeats most, from its question to its possible answers.

### 1. The fundamental flow

Draw a whole-task map from entry to the possible endings. Show who selects a route, where paths join, the conditions for moving forward and where corrections return. Place rare paths in a keyed note if crossing lines obscure the main path. Explain how the user retains control and what completion authorizes. Use the system's actual state names when they help a reader act.

Then open every step of the map in its own sub-section: a small box with its numbered sub-steps, what each sub-step does, how the step is left and what is recorded. A step whose sub-steps cannot be named is not defined yet.

### 2. The fundamental loop

Draw a separate close-up of one attempt **before** the detailed prose. Begin at the first useful action. Show the observation, the decision it supports, the exit and the return paths. Label each branch with the condition that selects it. Draw a return arrow to the precise step that resumes, or use matching numbered destinations when long lines would cross. Show what evidence survives and what needs checking again.

State how to distinguish a failed result, an inadequate check and an unavailable observation when relevant. Identify what must change to justify another attempt and when someone must stop or seek a decision. If the work is genuinely single-pass, draw the decision and exits without inventing a retry.

Preserve each real nested loop, and define its steps with the same detail as the main ones. Show its entry condition on the main map and give a separate close-up when diagnosis branches. Trace a reported failure through reproduction, classification, remedy, retained evidence and the exact return point. Distinguish defects in work from defects in its measurement.

Retain the actual working template when a recurring decision depends on one. Show what fills its fields and who evaluates them. For costly interventions show the trigger, who chooses or requires the action, how alternatives are compared and where work resumes. Keep operating steps here. Explain the design that supports them in Problems & Architecture.

For both maps use a legible text drawing in plain-text documents. Keep labels short, connectors aligned and arrow directions unambiguous. Check the rendered width in a monospaced view. Use the same terms in the drawing, prose and enforcement section. A reader should be able to trace a path visually without searching paragraphs for the missing link.

### 3. The fundamental mechanics

Explain how decisions are made. Group related decisions in a compact table or aligned list. Identify the owner, decisive input, kind of judgment, relative cost and reason to incur it. Prefer measured amounts only when comparable and attributable. State when a cheaper observation suffices and what triggers more work.

List every mechanism the system uses in one table, with its kind, cost and purpose. Then give a sub-section to each one a reader must understand to operate it. Include whatever is necessary to recover context, retain decisions or hand work to another actor. Leave out stages and roles inherited solely from another design.

### 4. What the engine enforces

Distinguish what code can establish, what a structured record can preserve and what a person or model must interpret. For each important guard identify the rejected action, the evidence that permits it and any authorized exception. For open decisions state the governing principle, the evidence and the decision owner. Describe the limits of identity, attribution and proof where they affect trust.

### 5. New project and adoption

Cover both cases, a new project and one that already has work and rules. Say how the model learns that the system exists and what it offers, because it cannot use what it has not been told about. Give the shortest safe path to start, recognize readiness, try representative work and decide whether the system helps. Say how to resume and where to find the record. Keep installation specifics in their authoritative guide when available.

### 6. Appendix: evidence and limits

The appendix is one more numbered part, in the same style. Every mark such as [real run] lives here and none in the main text. Say what was run, what supports each part, and what has not been seen. Group evidence by the claim it supports. For each material observation identify its source, version, relevant conditions, what happened and the limit on inference. Separate observed behavior, implementation checks, owner requirements and hypotheses. Record counterexamples and uncertainties. Quote a local case only when it helps establish or challenge a principle. Keep sensitive source material local.

For an as-built document compare the intended route, the implementation and the observed result. A tested refusal supports a guard. A run under a forced choice establishes execution only. Mark unexercised paths clearly. Preserve enough provenance to revisit a claim without embedding a worked solution in the instructions.

END_MECHANICS

## LAWS

1. Give each consequential decision one owner and an observable basis.
2. State a rule at the widest scope the evidence supports. Preserve its conditions and exceptions.
3. Keep the main text usable without the appendix. Keep factual claims traceable through it.
4. Give a deterministic check an exact contract. Give a judgment its governing principle and evidence. For a mixed decision show where the check ends.
5. Change the source of a misunderstanding first, then reconcile every dependent visual and instruction.

END_LAWS

## NOISE_VETO

- Remove examples that implicitly prescribe a domain, tool, worker count or solution.
- Remove any principle that merely renames a step without explaining a choice.
- Remove duplicate walkthroughs. The flow shows where work goes, the loop shows how it improves, the mechanics explain who decides, and enforcement states what can be guaranteed.
- Never convert a successful case into a universal guarantee or a missing observation into a failure.
- Never add a stage just to fill a heading.
- Never shorten by removing how a step is done. Shorten what is said twice.

END_NOISE_VETO

## SIGNALS

| Check | Ready when |
| --- | --- |
| Operational coverage | Compare the predecessor and implementation against the new flow. A reader can find definitions, costs, real templates, nested loops, exceptions and escalation conditions without opening the predecessor. |
| Transfer | A different task can use the rule while legitimately choosing a different implementation. |
| Scan | Names alone convey priorities. Each parenthetical adds a meaningful conceptual link. |
| Trace | Follow every branch to an exit or an explicit return point. No arrow implies a forbidden transition. |
| Recovery | Missing evidence, a defect and a failed assumption lead to the appropriate next action. |
| Authority | The reader can distinguish an instruction from an enforced refusal and identify who may intervene. |
| Evidence | Removing the appendix leaves the method complete. Restoring it makes the important claims checkable. |
| Handoff | Compare the final map with actual records. Preserve unresolved differences for owner review before using the flow to write Problems & Architecture. |

END_SIGNALS
