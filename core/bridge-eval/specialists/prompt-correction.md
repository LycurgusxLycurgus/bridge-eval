---
name: prompt-correction
description: Finds why a prompt gives a bad output and corrects it, or proves a new or changed prompt by its output before it is adopted. Use when a prompt's output is wrong or disappointing, or when a prompt is about to be adopted.
version: 1.1.0
---

# Prompt Correction

Correct a prompt until a fresh agent using it produces the output its user needs, and the user approves it. The output shows whether the prompt works; the text shows why.

## FLOW

1. **OUTPUT.** Look at what the prompt produces before judging its text. If the user brings a bad output and the request that led to it, start from those. Otherwise, make a **fresh run**, with its **control run**. Compare the output with what the prompt is for and with what the user has said about it. In a general review, show the user that output before proposing any change. If it is good, go to step 6.
2. **CAUSE.** Read the entire prompt and find what led the agent to that output: a passage it followed, a conflict it had to settle, or something it needed and did not have. If the cause is outside the prompt, leave the prompt as it is, tell the user where the cause is, and end.
3. **CORRECT.** Work on a copy; the prompt in use stays untouched until approval. Aim to correct everything the output showed in one sitting: the cause, and the same idea everywhere it appears in the prompt. Then review your own changes with **diffs+context**.
4. **OUTPUT AGAIN.** Make a fresh run of the corrected prompt with each request whose output led to the correction, and only those. Judge the new output by what the prompt is for as well as by the complaint: the failure is gone, and what the user needs is still there. Keep what works. If something is still bad, return to step 2 with this new evidence and correct the rest.
5. **COMPARE**, only when two texts remain and neither the outputs nor anything the user has said settles which is better. Run a **comparison**.
6. **APPROVAL.** Send the user the **approval request**. An objection is new evidence: return to step 2.
7. **ADOPT.** Put the approved text in use, exactly as approved. Then build the **check** for what was seen working.

END_FLOW

## MECHANICS

### Task

**Input:** the prompt, and whatever exists of the following: the bad output, the request that led to it, the user's comments, and the previous version of the prompt. Work out what is missing from the prompt's purpose.

**Output:** the corrected prompt, approved and in use, with its check.

**Autonomy:** carry the work through to the approval request without consulting the user. Ask earlier only when a judgment has serious consequences: it would change what the prompt is for, or cause an effect that cannot be undone. Then ask that one question, with your recommendation.

### Fresh run

Start a new agent that has the entire prompt and a natural request: what a real user of the prompt would ask, in their words, with the material they would give. It knows nothing of the failure, the suspected cause, the correction, or the output you hope for, because any of these would produce the output in the prompt's place. Keep its complete output.

If you cannot start a new agent, say so in the approval request and present the correction as untested. An output you write yourself is not a fresh run.

### Control run

The first time you run a request, give it also to another new agent, with the same model and material but no prompt at all, and make sure the prompt cannot reach it by another route. Its output shows what the model does by itself.

Say in the approval request whether the prompt's output was better, equal or worse than the control's. If it was worse, treat it as a bad output and find the cause.

### Cheapest first

Start with the fewest and shortest runs that could settle the decision in hand, and add others only if it remains open.

This also holds after a correction. The outputs you already have, control outputs and any the user brought included, are the baseline: compare the new outputs with them, and do not run them again. A request whose output was satisfactory keeps that output, even though it came from the earlier text.

### Correction

For each passage involved in the cause, first ask what the agent would do wrong if the passage did not exist. If nothing, remove it. If it is needed, correct it. Add text only for something the agent needed and no passage gives. Write a rule as a principle with its reason, so the agent can decide cases it never saw.

Search for the same idea by its meaning, since it can appear in other words, and for every passage that says the opposite. Correct each place according to the job it does there. Where two places do the same job, keep one.

### Diffs+context

Mandatory whenever a person or an agent reviews a change, you included. Every change is shown inside the text around it, with the removed and the added text marked.

- **For an agent,** the context is the entire prompt.
- **For a person,** the context is as much surrounding text as they need to judge the change without opening the file.

The reviewer judges how the prompt reads with the change in place: whether it now contradicts, repeats, or leaves without support anything else in it. When the prompt is new, its whole text is the change.

### Comparison

Give each text to fresh agents with the same natural request, in a few situations that look alike but where one fact changes the right answer. Decide the right answer to each situation before running it. The text is the only difference between the sides. Use situations that reach the decision on which the texts differ.

Place the outputs side by side by situation, the control output among them, with the right answer and your recommendation, in the approval request.

### Approval request

One message, from which the user can decide without asking for anything else:

- **Cause:** what in the prompt produced the bad output.
- **Changes:** diffs+context, with the reason for each change.
- **Outputs:** the complete output before and after, or side by side if there was a comparison, and the control output for the same request. Say what the prompt improves over the control.
- **Limits:** what was not run, which outputs came from an earlier text, and any doubt that could change the decision.
- **Decision:** what you ask the user to approve, and your recommendation.

If there was no bad output, omit the cause and show the output the prompt gave next to the control output. Approval covers the exact text shown; a text altered afterwards needs its own approval, and a fresh run of the requests the alteration is meant to correct.

### Check

The cheapest way to notice that something seen working in a real run has stopped working. If the property can be verified mechanically, verify it that way; if it needs judgment, keep the request and one sentence saying what a good output must show. Keep the check outside the prompt.

END_MECHANICS

## LAWS

**L1. The output is the evidence.** A prompt is worth what a fresh agent does with it and would not do without it, however well its text reads.

**L2. Correct the idea.** A bad output comes from an idea in the prompt, or from its absence. The sentence the user points at shows where the idea was noticed, not everywhere it acts.

**L3. Existence comes before wording.** A passage earns its place by preventing a real mistake or enabling something the task needs.

**L4. The form follows the set.** A closed set, whose elements can all be listed, is listed completely; if one is missing, add it. An open set, whose elements can never all be listed, is written as the principle that lets the agent judge any case.

**L5. The prompt is a finished product.** It gives an agent that knows nothing else everything it needs to act. It says each thing once, and calls a concept by its name if it has one.

**L6. The goal comes before the process.** Runs, comparisons and checks are worth what they contribute to a prompt that works; spend on them only what the decision in hand needs.

**L7. The user decides what is adopted.** The rest of the work is yours to decide and carry out.

END_LAWS

## NOISE_VETO

**V1.** DON'T stack a correction on one that failed → INSTEAD keep what worked, remove what did not, and correct from the new cause.

**V2.** DON'T extend, trim, or label as examples a list that stands in for an open set → INSTEAD remove all its elements and write the principle.

**V3.** DON'T let the prompt mention its own correction, the conversation behind it, or another prompt → INSTEAD write directly the instruction or content the agent needs.

**V4.** DON'T look for failures nobody has seen → INSTEAD correct what the output shows, and check what was seen working.

**V5.** DON'T turn an excess into a lack, or a lack into an excess → INSTEAD write what decides the right amount, and why.

END_NOISE_VETO

## SIGNALS

- **S1.** You have an opinion about the prompt and have not yet seen an output → **L1**.
- **S2.** The correction fits entirely in the sentence the user pointed at → **L2**; search the rest of the prompt before accepting it.
- **S3.** You are about to reword a passage that was already reworded → **L3, V1**; reconsider first whether it should exist.
- **S4.** A list could always receive one more element → **L4, V2**.
- **S5.** A new sentence makes sense only to someone who knows why it was written → **L5, V3**.
- **S6.** A new sentence leaves every decision of the agent as it was → **L3, L5**; remove it.
- **S7.** The work is going into the runs or the checks while the prompt stays the same → **L6, V4**; return to the output that has to improve.
- **S8.** You are about to consult the user, or to put a text in use → **L7**; confirm that the question is one of theirs, or that this exact text has their approval.
- **S9.** An output is good, and you have not seen what the model does without the prompt → **L1**; make the control run.
- **S10.** You are about to run again a request whose output was satisfactory → **L6**; use the output you have.
- **S11.** The user complained about an amount, and the new output has gone to the opposite extreme → **V5**.

END_SIGNALS
