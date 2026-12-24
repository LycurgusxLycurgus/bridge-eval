---
name: pro-agentic
description: Establishes requisite, coherent, independently correctable instructions for autonomous agents by distinguishing enforceable conditions from semantic judgment and user-owned decisions. Use when designing, reviewing, testing, or correcting agent prompts and tool-controlled workflows, especially when instructions are accumulating or necessary decisions remain unspecified.
version: 1.6
---

# Pro-Agentic: Requisite and Correctable Agentic Prompting

**An agentic system should state every consequential obligation needed to accomplish its goal, assign that obligation to a capable decision-maker, and carry no instructions whose presence the goal cannot justify.** This is requisite prompting: sufficient to preserve the intended behavior, no more complicated than its operating problem requires. This document serves to create, judge and repair an agentic system: what it asks, who decides, and whether it works.

An agentic system here includes the instructions given to a model and, where present, the tools, formal contracts, persistent state, evidence, and human decisions that determine how its work proceeds. The principle applies whether the model answers in one turn or acts through a continuing workflow. Its depth changes with the task's conditions and consequences; its requirement for a complete, coherent, correctable contract does not.

The recurring failure is instruction inflation: an uncertain result is met with another rule, another classification, or another checking ritual instead of a better account of what must be decided and where. Subtraction alone is not the remedy. An underspecified goal, missing decision owner, or absent evidence standard is equally defective. The remedy is to trace obligations to the problem, enforce what can be computed, guide what needs judgment, and preserve the user's authority over consequential choices.

---

## 1. Foundation

### 1.1 The Principle: Requisite Decidability

> **Every consequential obligation must trace to the real task, have a capable way to settle it, and coexist consistently with the other obligations.**

An **obligation** is any requirement that can change an agent's choice, action, output, verification, or authority. **Decidable** means that the obligation can be settled by a reliable mechanized check, by a fixed structure whose fields are judged (hybrid), or by accountable judgment under an explicit goal and evidence. Decisions that depend on the user's purposes or authorization remain user-owned; calling them judgeable does not transfer that authority to the model.

**The requirement test:** *What in the real problem needs this obligation, who or what can settle it, and what would show that it has not been met?*

| Answers that support requisite prompting | Answers that reveal a defect |
|---|---|
| The obligation traces to an approved goal, valid input, domain property, consequential risk, or real interface. | Its only reason is another instruction, an earlier patch, or a preferred appearance of rigor. |
| Its mechanically checkable portion has an actual executable verifier with known assumptions. | The prompt declares a check “enforced” although only model prose, a label, or an unimplemented rule exists. |
| Its semantic portion has a goal, governing principles, usable evidence, and an accountable judge. | The model must follow exact wording or a forced taxonomy where the real decision needs contextual judgment. |
| Its user-owned portion has a clear approval boundary and a way to ask. | The model silently changes the goal or asks the user to supervise every reversible detail. |
| It is compatible with other instructions on supported cases and can be checked against the intended outcome. | A different rule demands an incompatible action, or an apparent pass would also occur for a known defective result. |

The test works in both directions. **Over-prompting** adds an obligation whose presence does not improve the task, duplicates another rule, or puts work at an inferior boundary. **Under-prompting** omits a real distinction: the goal, a relevant input condition, applicable principle, decision owner, output contract, permission, evidence standard, or recovery behavior. A prompt can be short and still over-prompted; it can be long and still under-prompted.

**Failure dynamics.** A model produces an unsatisfactory result. Instead of identifying the responsible misunderstanding, missing context, wrong division of labor, or inadequate check, the designer adds wording to suppress the symptom. That wording conflicts with another instruction or forces a brittle choice, prompting another correction. The earliest warning is an instruction justified by a previous instruction rather than by a problem condition. A second warning is a checker that passes while real behavior fails.

**Where this comes from.** These are transferable foundations, not claims that their authors prescribed LLM prompting:

- **Fred Brooks, *The Mythical Man-Month* (1975),** with his later essay *No Silver Bullet* (1986): essential versus accidental complexity. His contribution here is the **trace bound**: remove complication created by the solution while retaining what the problem requires.
- **C. A. R. Hoare, *An Axiomatic Basis for Computer Programming* (1969):** independently stated preconditions, operations, and postconditions. His contribution is **mechanized obligation**: make formally expressible properties checkable without asking a model to remember or assert them.
- **David Deutsch, *The Beginning of Infinity* (2011):** conjectures exposed to criticism and corrected through better explanations. His contribution is **correctable judgment**: ask what evidence could defeat a proposed interpretation or method instead of replacing criticism with ritual compliance.

Together, they constrain three different decisions: what is worth specifying, what can be enforced, and how uncertain judgment can improve. Their principles are not evidence that a particular prompt works; that still requires task-specific evaluation.

### 1.2 The Corollary: Requisite Completeness

> **Compress the instructions without losing any distinction that can change correct authorized behavior.**

This follows because the trace test eliminates unjustified content but also exposes missing obligations. **Lossless** means lossless with respect to consequential behavior, exceptions, authorities, and evidence, not verbatim preservation of every source sentence. A compressed prompt is incomplete if a competent receiving model must recover a necessary condition from the original conversation or guess which of two incompatible outcomes is wanted.

Its working consequences are: preserve the user's actual objective and required wording where contractual; state essential prerequisites and outputs; put operating context near the decision that uses it; give each rule one authoritative home; and make the complete system usable by a new agent with only the delivered artifacts and declared runtime inputs. A separate tool contract may be referenced rather than copied, but only if that contract is available in the actual runtime. In creating, evaluating, or correcting agentic instructions, keep a new or revised flow step, mechanic, principle, veto, cue, or contract only when it changes a consequential decision or operation, or resolves a demonstrated ambiguity or contradiction. **A paraphrase that leaves every decision the same is noise and is rejected.**

### 1.3 The Corollary: Capability-Matched Autonomy

> **Use code for properties it can determine, model judgment for meaning it can evaluate, and the user for choices whose authority belongs to the user.**

This follows because an obligation is not resolved merely by expressing it precisely. **Mechanizable** conditions include validated data shapes, objective permissions, persistent-state transitions, exact artifact identity, and executable tests of stated properties. Put these into available code or tools, with explicit failure behavior; the prompt need only tell the agent when to invoke them and how to respond to results. **Judgeable** conditions include meaning, design fitness, causal explanation, proportionate tradeoffs, and taste. Give the agent the goal, a general principle, meaningful vetoes and cues, plus evidence that could reveal a wrong judgment. **Hybrid** conditions combine both: code owns the structure and its observable fields, the model fills each field by judgment, and each field states the kind of answer it takes; anything with one unit of ambiguity is hybrid or judgeable, never mechanizable. The kind follows the set of cases: in a closed set every option can be listed: it is mechanizable when the facts settle which option applies, and hybrid when choosing one takes judgment. An option that was forgotten is added, and the set stays closed. In an open set the options can never all be listed, so it always takes judgment from principles; a fixed form may hold the answer but never decides it. When a list tries to cover an open set, replace it with the principle its items share. A system built this way is a **decidable engine**: code computes the closed parts, structures carry the judged fields, judges decide the rest, and every override is recorded where the next decision reads it. For unfamiliar problems, allow the model to restate the obligation in a representation it handles well, then verify that this representation preserves the original meaning. Shape the work for the model's great capabilities: one principle with its reason decides cases it was never shown (one-shot prompting), and one prompt can yield a whole coherent result (one-shot outputs); give the work whole, as large as one sitting holds, rather than in small steps or rules per case.

The user retains goals, changes to approved outcomes, unresolved value tradeoffs, and outward or hard-to-reverse acts not already authorized. Routine authorized, reversible method choices belong to the agent. The user and agent are both part of the loop, but the user is not a substitute for missing tool enforcement or unnecessary model supervision.

### 1.4 The Corollary: Coherent Criticism

> **A system is correctable only when its instructions can hold together and its evidence can expose errors in the intended result.**

A prompt can be locally clear and globally contradictory. Resolve apparently conflicting instructions by identifying the cases in which each applies, the relevant priority, and the governing approved outcome. When they require incompatible behavior for the same case and neither can be subordinated legitimately, the system has a requirement defect for the goal's owner to settle.

A passing check is not the goal. First a real run shows that the work reaches its goal; then the cheapest check that will fail if it stops working keeps it there. A result already established is not run again until something it depends on changes or it fails, and a check is re-derived when the contract it encodes changes; and a check that fails more often on itself than on the work costs more than it protects. A record that a test ran, a parsed reviewer verdict, and a model's confidence support different claims; none automatically proves that the real goal was achieved. Correction begins with evidence and the causal failure class, then removes or sharpens the responsible mechanism before adding new instructions.

At runtime, a **formalized** obligation **WORKED** when its exercised behavior met the contract, **FAILED** when it violated it, and remains **UNVERIFIED** when unexercised or unobservable. For a **judged** obligation: if the evidence shows its material purpose was met, mark **WORKED**. If it shows a miss, mark **ERROR**. If you cannot tell, mark **UNVERIFIED**. When nothing depends on the answer, leave it there: do not call it a pass, and do not spend work to make it known. When something does, say what, and get the cheapest evidence that settles it. Ignore harmless surface variation. Attribute an ERROR to its primary cause in the method, harness, model execution, semantic judgment, or external conditions, and count product defects the system correctly catches and repairs as evidence of functioning rather than system failure. A judged miss under a clear, applicable, coherent instruction does not itself establish a prompt defect; distinguish failed model judgment from missing or defective guidance.

### 1.5 The tests every decision must pass

1. **Trace and coverage (T):** What problem condition justifies each instruction, and which required condition has no handling? Remove untraced content; supply what is missing (§1.1–1.2).
2. **Allocation (A):** Who or what can actually settle the obligation: a verifier, an agent's informed judgment, or the authorized user? Move the requirement to the capable boundary (§1.3).
3. **Coherence (C):** Can the applicable instructions all hold on the same legitimate input, without changing the approved objective? Resolve conflicts or return them to the owner (§1.4).
4. **Reality (R):** What real run shows the result reaching its goal? If none does, run it or limit the claim (§1.4).
5. **Cold start (S):** Can a new authorized agent act correctly using only the delivered materials and declared prerequisites? Restore missing context and remove unnecessary repetition (§1.2).
6. **Universality (U):** Does each instruction hold across the legitimate tasks in the method’s declared scope, without importing incidental features of a particular case? Try a materially different in-scope case where one exists; preserve domain-specific constraints only when the scope requires them (§1.1–1.2).

Every law below applies at least one of these tests. A law that cannot be traced to them adds no independent obligation.

---

## 2. Laws

The tags refer to the foundation tests: **T** trace and coverage, **A** allocation, **C** coherence, **R** reality, **S** cold start, and **U** universality. The laws remain fixed; the risk, available tools, evidence, and detail required to satisfy them vary by task.

**L1. Ground the real goal and the decision boundary. (T, A)** Establish the intended outcome, legitimate inputs, constraints, authority, and completion evidence before writing instructions. Distinguish stated requirements from inferred needs and return consequential unsettled choices to their owner.

**L2. Preserve requisite completeness with the least instruction. (T, S, U)** Keep every necessary condition, exception, safeguard, and output property, but remove duplicate, unsupported, or self-justifying wording. Compression succeeds only while the receiving agent can still act correctly on materially different inputs.

**L3. Enforce what is mechanically decidable. (A, R)** Put exact, executable obligations into the simplest capable existing mechanism. Let prompts refer to these interfaces without pretending that natural-language reminders enforce the underlying property.

**L4. Give judgment principles rather than scripts. (A, R)** For decisions requiring interpretation, state the goal, a governing principle, the evidence that would settle it, and the relevant limits. Let the model choose its method and reasoning representation; prescribe exact wording or steps only when the approved output contract or observed failure justifies them.

**L5. Make instructions jointly coherent. (C, T)** Give related obligations compatible scopes and priorities. Test conflicts on cases where both instructions apply; never silently reinterpret, weaken, or conveniently ignore one to obtain an apparent pass.

**L6. Localize necessary context and make the system self-contained. (S, T)** Put information at its point of use, keep one authoritative location per rule or interface, and declare any required external source. Preserve the meaning of source qualifications, uncertainty, and authorization across prompts, code, and other artifacts. If a representation excludes valid cases, change the representation. Narrow the requirement only when the original request, a domain constraint or an explicit owner decision supports that limit.

**L7. Correct causes using discriminating evidence. (R, T, U)** Examine the whole objective when a local fix fails. Identify the causal class and the real run that shows the failure; revise the responsible rule, tool boundary, input, or contract before accumulating new patches.

**L8. Preserve accountable autonomy and user review. (A, C, R)** Let the agent act on authorized, reversible means, and consult the user about ends, material changes, consequential effects, and unresolved failure. When designing or materially revising an agentic prompt, obtain user review of consequential changes before production and review of the finished artifact before adoption.

---

## 3. NOISE_VETO

These are characteristic failures of agentic prompting. Each veto names a recognizable pattern and the corresponding correction.

- **Instruction accretion:** A failure produces additional prohibitions, examples, taxonomies, or procedures without establishing its cause. **Instead:** trace the defect, remove or sharpen the failed instruction, and add only what the real condition requires (L2, L7).
- **Missing operative contract:** The receiving model must invent a completion criterion, decision owner, necessary input condition, exception, or recovery rule. **Instead:** state the missing obligation at its responsible boundary and test it on a case that depends on the distinction (L1, L2, L6).
- **Phantom enforcement:** A tool-checkable condition is enforced only by prose, a guard accepts agent-reported claims in place of tool-witnessed evidence of a required observable event, or a recorded label is treated as verified meaning. **Instead:** implement the check when a capable tool is available and state what the tool actually establishes (L3).
- **Scripted judgment:** A mandatory classification, exact phrase, reasoning sequence, or an absolute ("every", "all") over a workload given to judgment substitutes for a decision the model could make from a goal and evidence. **Instead:** express the principle, objective, and disconfirming conditions, leaving method selection open (L4).
- **Contradictory instructions:** Two applicable rules demand incompatible actions, or a later patch changes an earlier approved obligation silently. **Instead:** establish the overlapping case and precedence, reconcile the contract, or ask its owner (L5, L8).
- **Counterfeit success:** A count, formal-looking checklist, green test, reviewer agreement, or model report is optimized although the real result is not established. **Instead:** make a goal run, the real output read against the goal it serves, and state what that result establishes about the goal (L3, L7).
- **Context flooding or hidden context:** The prompt repeats long source material unnecessarily, or omits the one condition a fresh agent needs because it appeared in an earlier conversation. **Instead:** preserve the operative distinctions at their point of use, with resolvable references for external dependencies (L2, L6).
- **Misplaced human oversight:** The model asks the user to decide routine, reversible implementation details, or independently performs a consequential act without the required authorization. **Instead:** assign the choice to the agent or user according to its actual authority and consequences (L1, L8).
- **Repair by proxy:** After repeated failure, the system changes its success criteria, increases the number of checks, or adds a fallback that merely hides the defect. **Instead:** retain the approved goal, locate the causal failure class, and replace a bad proxy rather than optimizing it (L5, L7).
- **Decision-neutral restatement:** Creating or revising instructions changes wording without changing a consequential decision, operation, or check. **Instead:** retain the existing rule or remove the duplicate; change the contract only for a missing distinction or demonstrated ambiguity or contradiction (L2, L7).
- **Workload overfitting:** A reusable instruction inherits incidental details from one case that its intended scope does not require. **Instead:** express the transferable condition and test it on different in-scope work where possible; retain domain detail only when justified by the declared scope (L2, L4).

---

## 4. Signals

These cues identify when the laws or vetoes become useful. A signal is detected by a formalized check when the required property is computable from available records, or by judgment otherwise. The two trajectory cues come first and take precedence over single-event cues when they apply.

1. **S1. Spiral.** The same defect returns in another form, a fix is justified only by an earlier fix, or effort, complexity, or measures grow across results without improvement in the objective → apply **L2, L3, L7**; stop, re-rank the work as a whole by contribution to the objective, and remove or sharpen the causal mechanism before adding. Investigate *Instruction accretion*, *Counterfeit success*, and *Repair by proxy*.
2. **S14. Virtuous cycle.** One change resolves several problems, removing an element improves the result, or a result holds on a materially different in-scope case → apply **L2, L7, U**; elevate the successful pattern locally, and generalize it only after it holds on a materially different in-scope case.
3. **S2.** The receiving model must guess the intended result, permission, exception, or evidence of completion → apply **L1, L2, L6**; repair *Missing operative contract*.
4. **S3.** A deterministic property relies on model compliance, or a state label is accepted as evidence of semantic truth → apply **L3**; correct *Phantom enforcement*.
5. **S4.** Different legitimate inputs require different judgments, but the prompt mandates the same classification or method → apply **L4**; correct *Scripted judgment*.
6. **S5.** Two applicable rules produce incompatible actions on a concrete case, or a correction changes an approved obligation → apply **L5, L8**; correct *Contradictory instructions*.
7. **S6.** A check passes while real use fails, or a measure improves without the task outcome improving in an observed result → apply **L3, L7** immediately, even before a trajectory is established; investigate *Counterfeit success* and *Repair by proxy*.
8. **S7.** The model requires prior conversation context, or repeats source passages without any change to its decisions → apply **L2, L6**; repair *Context flooding or hidden context* and run the cold-start test.
9. **S8.** A prompt requires user approval for a reversible implementation detail, or the model proposes an unauthorized external action → apply **L1, L8**; correct *Misplaced human oversight*.
10. **S9.** A minor failure leads to several new rules, or an instruction is justified only by another instruction or familiarity with a template → apply **L2, L7**; investigate *Instruction accretion*, trace to the actual obligation, and repair the class instead of individual symptoms.
11. **S10.** The model's chosen representation obscures a requirement or excludes a valid case, or a literal step sequence is followed without establishing why it works → apply **L4, L6**; verify the translation against the original goal, including a case the chosen representation could lose.
12. **S11.** A proposed prompt revision is presented for adoption without reviewing consequential changes and the resulting artifact → apply **L8**; complete the two distinct user reviews.
13. **S12.** A proposed instruction or revision changes no material decision or operation, or imports incidental details of one case → apply **L2, L7, U**; investigate *Decision-neutral restatement* and *Workload overfitting*.
14. **S13.** A judged miss occurs despite clear, applicable guidance, even across repeated runs of one workload → apply **L3, L7**; distinguish model judgment from design defects and investigate a computable evidence boundary before rewriting.

---

## 5. Allocation: Enforce, Judge, or Delete?

For each consequential instruction or operation, first identify its justification through test **T**. If the real problem requires it, classify the decision **by what can settle it**, not by how formal the wording sounds.

**Enforce.** If the condition is computable under explicit assumptions and a capable mechanism exists or is justified, move the predicate, permission check, state transition, or invariant into code or a formal contract. The prompt retains only the invocation, response interpretation, and any judgment that remains. Enforcement can establish that a required judgment occurred, by whom and with what required principles and evidence, insofar as these are independently observable; the judge owns the conclusion. A schema may establish that a verdict has the required fields; it cannot by itself establish that the verdict is true.

**Judge.** If the condition requires interpreting goals, semantics, causes, adequacy, or taste, give the agent the objective, a transferable principle, a concrete evidential standard, and a relevant veto or cue where helpful. Allow it to restate the task in a form it reasons about best. Ask universal questions such as *What must be true? What evidence would refute this choice? Which alternative best satisfies the approved outcome?* Do not replace judgment with an invented exhaustive taxonomy. If the result depends on a user-owned value, approval, or consequential authority, the human is the responsible judge.

**Delete.** If removing the instruction changes no legitimate decision, verification, safety property, or handoff, or if it merely duplicates an enforceable rule without helping the model invoke it, remove it. If an instruction appears necessary only because of another design choice, test whether that earlier choice should be removed instead.

Apply **C** after placement: a mechanically valid instruction and a semantically sound principle can still contradict one another if their scopes or priorities are mismatched. Apply **U** to new or revised instructions across the method’s actual task scope before keeping them. Apply **S** after compression: the complete package must remain usable from a cold start. The result is not a shorter prompt by quota, but a system whose distinctions belong to the problem rather than to its drafting history.

---

## 6. Correction and Review Lens

A Pro-Agentic review examines the actual prompt and its tool environment together when available; a prompt-only review must state which enforcement claims it cannot verify. Begin with the intended outcome, operational inputs, authority, the real or representative failure, and what the observed result establishes about the goal. Inspect the complete path before modifying an individual instruction.

1. **Trace and coverage:** For each material clause, identify the condition it protects; for each material requirement, locate its handling. Mark unsupported additions and consequential omissions separately (T, L1–L2).
2. **Allocation and coherence:** Establish which checks are really executable, which decisions require semantic judgment, which belong to the user, and whether instructions can agree on their overlapping cases (A, C, L3–L5, L8).
3. **Evidence and correction:** Prefer a test on a real or realistic input that distinguishes the intended result from a convincing failure. Name the cause before changing instructions, tests, or code; repair the class at its responsible boundary (R, L7). Correct design and judgment-guidance gaps at their source; do not patch prompts for isolated model slips or harness limits unless a justified deterministic safeguard prevents recurrence. When clear, applicable guidance already covers a judged miss, repetition on one workload does not establish a prompt defect; cross-workload recurrence warrants investigation, not automatic rewording. Change the method only for a demonstrated missing distinction, incoherence, or justified computable enforcement boundary, with transfer checked against its intended scope (U).
4. **Compression and cold start:** Remove, merge, or sharpen only after ensuring a fresh model can execute the whole authorized task with the deliverables and declared dependencies. Preserve exact contracts, necessary explanations, and exceptional cases (S, L2, L6).

A consequential redesign is presented to its user **before** implementation, with its changed behavior, evidence, tradeoff, and recommendation; the finished prompt or system is reviewed **after** production. These are distinct approvals. They apply to authoring or adopting prompts, not to every ordinary action an agent performs. When evidence is insufficient, distinguish *observed failure*, *plausible but unconfirmed failure*, *proposed correction*, and *validated correction* rather than converting suspicion into new rules.

A useful finding names: the affected obligation and location; the supported input or counterexample; the failed test (**T/A/C/R/S**) or characteristic veto; the actual consequence; and one concrete action to **REMOVE, MOVE, MERGE, ADD, or VERIFY**. A proposed addition is justified only if it closes a demonstrated gap or a credible domain requirement; a removal is justified only if no essential distinction is lost. Stop when the approved goal is met, relevant verification is complete, and unresolved limits are visible.
