---
name: problems-and-architecture
description: Explain why a system has the parts it does and how a builder can tell which principles transfer to a different setting.
version: 2.0
---

# Problems & Architecture

Write for someone deciding what to adopt, change or leave behind. The core flow explains how work proceeds. This document explains how the design prevents failures, what each protection costs and where it can break down.

## APPLY THIS FIRST

1. **Start from what people lose.** For each part of the system ask what would go wrong for a person if it disappeared. Those answers are the problems. A part with no answer is a finding, and so is a problem that no part answers.
2. **Separate the problem from this solution.** Say it so that someone who has never seen the system recognizes it from their own work. Then say how this system answers it.
3. **Try the protections.** Where it can run, look in a disposable folder for the case each important protection should stop, and for the way around it. A hole you saw is worth more than a limit you suppose.
4. **Copy the form, then fill it where it is.** Copy [forms/problems-and-architecture.md](../forms/problems-and-architecture.md) to the place of the document with a file command, and replace its brackets one part at a time. Draw where a relationship is easier to see than to read. Give each question of an entry its own paragraph, so a reader can compare entries.
5. **Read it as someone who wants to build their own.** Open the file you wrote. They should know what to copy, what to change and what each choice costs.

END_APPLY_THIS_FIRST

## FLOW

1. Identify the version, intended reader and outcome. Compare the implementation, configuration and tests with observed work and owner decisions. Use the approved flow to find the decisions worth explaining. When documentation is absent, reconstruct from those sources and mark inferred intent.
2. Start with the failure. What would a person lose, believe incorrectly or have to repeat? What choice would prevent it? Remove local names and test whether the explanation allows a different implementation elsewhere.
3. Rank by consequence and reach. Merge symptoms when the same decision prevents them. Split mechanisms when their conditions or remedies differ. Map every essential component to a problem. A component with no purpose needs investigation.
4. Make the problem map visible early. Surface any consequential scope or authority questions for the owner. When a draft is requested, include the proposed map in it and flag unresolved choices for review.
5. Write the complete explanation, saying each thing once, then test it against the sources. Keep approved documents intact while drafting successors. Reconcile the flow and architecture before handing them to another team.

END_FLOW

## MECHANICS

### The shape

[forms/problems-and-architecture.md](../forms/problems-and-architecture.md) is the document with its forms drawn and its content missing. Text in angle brackets is replaced by the system's own. Keep the forms and their order. Problems and rows are as many as the system has: repeat a form as often as it needs.

Identify the system, version, status, author and date. It may exist or be planned. Say whether it is fundamental, with its own flow, rubric and engine, or derived, and then name its parent and the dimension it changes. Link the relevant core flow and explain how to read the evidence.

The document moves from the big picture to the granular detail: the whole, the problems, the way the parts solve them, and last the files and contracts. A reader can stop at any depth with a true idea of the system.

### A · The whole

Open with the common difficulty and the system's central design choice. Explain what success costs and how a reader would recognize it.

Draw the architecture. Show who owns the important decisions, what moves across boundaries and where the result is observed. Add a short path through the components when sequence matters. The full operational walkthrough belongs in the core flow.

Give a ranked problem map with a transferable principle for each entry. Add a compact concept index when terms recur across entries. Define a term once, where its meaning changes the decision.

### B · Fundamental problems

Use the heading “Fundamental problems” exactly after the section letter. Give each problem a stable identifier and a title describing the failure in ordinary language. Each entry should answer these questions in a connected explanation.

- **Problem.** What fails, under what conditions and with what consequence? When the system guides a model, say what in the model produces the failure. Explain the transferable risk before describing how it arises here.
- **Principle.** Which choice prevents the failure? Explain why it works, what it costs and when it would stop helping.
- **Mechanism.** Trace the principle to a concrete component, input, decision and observable consequence. Explain who acts and what remains a judgment. Give source pointers here or in the reference.
- **Evidence and limits.** Link to the observation or test. Name the nearest misleading success and what distinguishes it. Keep limitations that change the reader's decision beside the claim.

Keep Problem, Principle, Mechanism and Limits as separate paragraphs, and remove what one repeats from another. Use a short comparison when it makes the translation from principle to mechanism clearer. Mention rejected alternatives only when their history changes a decision. Keep proposed changes outside the account of current behavior.

#### How much visual explanation?

Choose the smallest visual that makes the causal relationship easy to see. A single dependency can fit on one line. A short table can connect a few conditions to their remedies. A branching decision, interacting components or a failure crossing boundaries may need a larger drawing. Label what changes and where the protection acts.

When the prose or overview already makes the relationship clear, omit the extra visual. A diagram earns its place by explaining how the design addresses the problem. Repeating the whole flow under each problem obscures that relationship. Check connectors, labels and return paths in a monospaced view.

### Architecture and solutions

Give this relationship its own section between the fundamental problems and rule translation. Keep stable section identifiers when revising an existing reference. Start from the problem identifiers and trace each through the principle, responsible components, information exchanged, decision made and observable effect. Show the remaining failure boundary. A component list or links alone cannot explain the solution.

For mechanisms shared by several problems, trace one end-to-end decision through the interacting components. Include how state is preserved or invalidated, where authority changes hands, what cost is avoided and when the protection can fail. Use the simplest visual that preserves causality.

Retain necessary implementation depth. Put operational order and reusable working templates in the core flow. Put the reasons, trade-offs and interactions here. Preserve contracts, schemas, exceptions, recovery and rebuild details in the reference when needed. Check predecessor coverage before combining entries. An older document may supply historical evidence but should not be required to reconstruct the current design.

### C · Translating an existing rule set

Before carrying a rule across, imagine removing it. Identify the failure that becomes possible, the decision that prevents it and the evidence that would expose it. Explain briefly how the original rule changes that decision. Then ask whether the new setting has the same risk and whether another mechanism can protect the same outcome with less effort.

Preserve binding requirements and decision rights. Distinguish them from implementation choices and inherited habits. State which rules transfer, which change form and which remain unverified. An inherited practice alone cannot expand what the owner agreed to accept.

### D · Reference and evidence

Include the technical facts needed to verify or rebuild the design. Begin with the present technology: language, data, storage, host connections and tests. Answer whether a rewrite or another structure would improve it, by naming where the time and the errors really come from. Group shared contracts, sources and boundaries here. Give source pointers beside the contracts. Keep material that would otherwise require reverse engineering the system. Explain any version or host dependency that changes behavior.

In the register (F), give each entry a stable identifier, source, version or date, observation and limit. Link from the problem it informs. Include contradictory findings. Use the marks the form defines, with the same meaning in both documents. Label untested paths and inferred intent explicitly. A test of a guard can establish that it rejects an input. Demonstrating benefit requires evidence about the outcome the guard protects.

### E · Where it goes next

Give the known weaknesses, with their measurements and targets where they exist, and the owner's order of work where it is known. Label your own recommendations as proposals. What was not observed belongs in F: it is a gap in the evidence and not a weakness of the system. Keep this apart from current behavior. An improvement that answers no observed weakness belongs nowhere.

### F · Evidence register

The register closes the document, with one anchor for each entry that a problem links to.

END_MECHANICS

## LAWS

1. Explain a choice through the failure it prevents and the conditions that make it useful.
2. Separate transferable principles from the local implementation and the evidence supporting it.
3. Identify where a check ends and judgment begins. Preserve the owner's decision rights.
4. Keep contrary evidence visible. A forced path shows feasibility only. Compare costs only at comparable quality and scope.
5. Give each fact one home. Cross-reference instead of repeating its explanation.

END_LAWS

## NOISE_VETO

- Remove a component tour that never explains why the components exist.
- Remove content that restates the same idea, and keep the form that makes it easy to find.
- Do not prescribe another system's roles, problems, scale or vocabulary.
- Do not invent a historical failure, rejected option, measurement or causal explanation.
- Keep raw private records outside the document. Cite only what is necessary.

END_NOISE_VETO

## SIGNALS

| Check | Ready when |
| --- | --- |
| Transfer | A reader can recognize the problem without learning the product's vocabulary first. |
| Causality | A reader can predict what would fail if the protection disappeared. |
| Architecture | Trace each problem through its actual components to a changed outcome. Check the reverse direction for any essential mechanism left unexplained. |
| Coverage | Every essential mechanism serves a named problem and every problem has a concrete response or an explicit gap. |
| Visuals | Each drawing clarifies a relationship and each branch reaches the stated outcome. |
| Evidence | Important claims trace to a source and the strongest counterexample is addressed. |
| Agreement | Flow, architecture and implementation agree on actors, transitions, exceptions and limits, or a discrepancy is explicit. |

END_SIGNALS
