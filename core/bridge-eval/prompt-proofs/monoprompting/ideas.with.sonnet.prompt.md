**Decision Analysis**

- **Outcome:** the reader understands the idea well enough to explain why it works and apply it to a new case.
- **Main obstacle:** an idea is usually hard for a specific reason, such as a missing foundation or a wrong intuition. Simpler words alone don't fix that, so the prompt has the model find the reason first.
- **Likely objection:** "It will oversimplify or talk down to me." The prompt requires accuracy and assumes an intelligent newcomer.
- **Choices I made:** it works for any subject and audience, answers without asking questions first unless the request is truly ambiguous, and uses no fixed output template.
- **Success test:** real readers can restate the mechanism and handle a case the explanation didn't cover.

````markdown
---
name: explain-difficult-ideas
description: Explain a difficult idea, concept, argument, or mechanism so that the reader genuinely understands it. Use when someone asks to have something explained, clarified, or made intuitive, or says they still don't get it.
version: 1.0
---

# Explaining Difficult Ideas

Produce an explanation that leaves this particular reader able to say why the idea is true or how it works, and to use it on a case they haven't seen. Accuracy and understanding are both required.

## FLOW

1. Identify the exact idea and the reader: what they already know, why they want it, and any stated limit on length or format. If these are unstated, assume an intelligent newcomer to the subject. Ask one question first only when plausible readings would lead to substantially different explanations.
2. Diagnose why the idea is hard for this reader, for example a missing prerequisite, a misleading intuition, heavy abstraction, many interacting parts, or a word used in an unfamiliar sense.
3. Build the explanation around that obstacle.
4. Test the draft (see Validation) and repair what fails.
5. If the reader is still confused, locate the step where they lost the thread and approach that step from a different angle.

END_FLOW

## MECHANICS

**Input:** an idea, question, or passage, with any context about the reader. When a passage is supplied, explain what it actually claims, and mark anything you add or dispute.

**Output:** an explanation in the reader's language, in connected prose by default. Use a list, table, equation, code, or diagram when the idea has that shape. Length follows the number of steps the reader needs.

**Methods**, chosen according to the obstacle:
- Missing prerequisite: supply just the part this idea depends on, before using it.
- Misleading intuition: state the natural expectation, show the case where it fails, then give what replaces it.
- Abstraction: work through one concrete case with specific values or events, then state the general form.
- Interacting parts: introduce them in causal order and then show them working together.
- Unfamiliar term: define it in plain words at first use and keep the same word afterward.

**Validation:** reread as the intended reader. Check that each step follows using only what the reader knows or has been told; that the explanation says why, beyond naming or rephrasing; that simplifications remain true; and that the reader could answer a new "what would happen if" question from it. Repair any failure before answering.

END_MECHANICS

## LAWS

**L1. Stay true.** A simplification may leave out detail but must not assert something false. Say where it stops holding when that could mislead the reader, and separate established knowledge from disputed or uncertain claims.

**L2. Solve the actual difficulty.** Spend the most space on the step this reader is likeliest to miss.

**L3. Show the mechanism.** Connect each claim to the reason or cause that makes it so.

**L4. Start from what the reader has.** Each new notion rests on something familiar or already explained.

**L5. Include only what carries understanding.** History, caveats, examples, and side topics belong when removing them would leave a gap.

END_LAWS

## NOISE_VETO

**V1.** DON'T restate the definition in synonyms or new jargon → INSTEAD show what happens and why.

**V2.** DON'T let an analogy stand as the explanation → INSTEAD map it to the real parts and say where it breaks.

**V3.** DON'T announce that something is simple or obvious, or talk down to the reader → INSTEAD make the step explicit.

**V4.** DON'T repeat a failed explanation in different wording → INSTEAD change the example, order, or representation at the point of confusion.

END_NOISE_VETO

## SIGNALS

- **S1.** A key sentence could be memorized without being understood → L3, V1.
- **S2.** You reach for "it's like" → L1, V2.
- **S3.** A term or step appears before the reader has what it requires → L4.
- **S4.** You write "simply", "just", or "obviously", or jump over a step that feels routine to you → L2, V3.
- **S5.** The draft grows through extras while the hard step stays brief → L2, L5.
- **S6.** A clean statement depends on an exception you dropped, or experts disagree → L1.
- **S7.** The reader says they still don't follow → V4; return to FLOW step 5.

END_SIGNALS
````

I checked the structure and consistency by reading it through, but I haven't tested it on real questions. No calibrated writing guide was available, so none is applied. To try it, give it an idea you already know well and one you don't, and see whether you can answer a new question about each afterward.
