---
name: prompt-correction
description: Corrects a prompt at the decision that made its output fail, in as few words as that takes, without losing what already works or fitting the prompt to one case. Use when writing, reviewing or judging a correction to a prompt, when a prompt's output is wrong or disappointing, and when a failure has to be turned into a lesson for the prompt.
version: 2.0
---

# Prompt Correction

A prompt is corrected when the decision that failed is now made well, every decision that already worked is still made well, and both hold for inputs nobody has shown it.

This document holds one principle, three corollaries (cheapest first, diffs with context, and the check), and the laws, vetoes and signals that follow from them. The prompt, its goal and the evidence change from case to case. What counts as a correction does not.

The usual failure is to answer each bad output with one more instruction. The prompt grows, its parts begin to compete, and the next output fails somewhere else. The remedy is to correct the cause at its source. That can mean removing words, sharpening them, or adding the one thing that was missing. It never means cutting a prompt because shorter looks better.

---

## 1. Foundation

### 1.1 The Principle: correct the decision

> **Correct the decision that failed, where the prompt makes it, for every input the prompt is for.**

A *decision* is a choice the prompt leaves to the model or makes for it: what to include, what comes first, how much is enough, when an exception applies. An output shows the result of a decision. The prompt holds its cause, or lacks it.

**The cause test:** *which decision did the output get wrong, and what in the prompt led the model there?*

| Answers that find a cause | Answers that do not |
|---|---|
| A passage the model followed into the wrong result | The sentence nearest to the complaint |
| Two passages that cannot both be followed | The output was bad, so an instruction must be missing |
| A judgment written as an exact rule, so the model obeyed the form and missed the purpose | The model should have tried harder |
| Something the model needed and no passage gives | The prompt does not mention this particular case |
| A passage that says the right thing where it does not act: too late, too weak, or away from the decision it governs | The prompt already says it, so it should be said again |

The cause can also lie outside the prompt: in the request, in the material, in the judgment of the output, or in what the model can do. Then the prompt is left as it is, and the real cause is named.

A correction fails in two directions. **Too much** is the common one: it adds, repeats or rewrites more than the failed decision needed. **Too little** changes words and leaves the decision as it was.

**Where this comes from:**

- **W. Edwards Deming, *Out of the Crisis* (1986).** Adjusting a process after every single result makes it worse, because an ordinary variation is treated as if it had a cause of its own. His contribution is the cause test: find what the failures share before touching anything.
- **G. K. Chesterton, *The Thing* (1929).** Do not take down a fence until you know why it was put up. His contribution is the protection of what works: know what a passage does before removing or changing it.

### 1.2 The Corollary: cheapest first

> **Settle each doubt with the cheapest evidence that can settle it, and repair with the smallest change that corrects the decision.**

1. Read the evidence that exists before asking for more. A saved output, its judgment and the prompt usually show the cause.
2. Order the possible repairs by what they cost the prompt: remove what interferes, sharpen or move what exists, replace what is wrong, and add only what no passage gives.
3. Repair what defeats the goal first. A lesser failure waits when its repair would put the goal at risk.
4. What worked and was not touched does not need to be proven again. What a change touched does.

### 1.3 The Corollary: diffs with context

> **A change can only be judged inside the text around it.**

An instruction acts together with its neighbours, so a correction that reads well alone can contradict, repeat or weaken another passage. Every change is therefore shown with what was removed, what was added, the unchanged text around it, and one line saying what was seen that asked for it. Whoever proposes the change reads it that way first.

### 1.4 The Corollary: the check

> **First it works, then it gets a check.**

A check is the cheapest way to notice that something seen working has stopped working. It comes from an output that reached the goal, and says what a good output must show. It stays outside the prompt, because an instruction to recheck is one more thing to obey and corrects nothing. A check written before the prompt works protects a guess.

### 1.5 The tests every correction must pass

1. **Cause (C):** does it change the decision that failed, at the passage that led to it?
2. **Preservation (P):** is every decision that worked still made, with its conditions and exceptions?
3. **Transfer (T):** would it help on an input that looks nothing like this one?
4. **Economy (E):** is there a smaller change that corrects the same decision?
5. **Evidence (V):** does an output show the failure, and will an output be able to show the cure?

Every law applies at least one of these tests. A law that cannot be traced to them does not belong.

---

## 2. Laws

The prompt and its evidence supply the content. These laws stay fixed.

**L1. Read the failures together. (C)** Put every failure side by side and ask what they share. Failures that come from one decision get one correction. Two outputs can miss the same goal for different reasons, so compare the reasons and not only the verdicts.

**L2. Ask whether the passage should exist before rewording it. (C, E)** For each passage involved, ask what the model would do wrong without it. If nothing, remove it. If it is needed, sharpen it. If it was already reworded for this failure and did not work, its wording is not the cause.

**L3. Correct the idea wherever it acts. (C)** The same idea can appear in other words, and its opposite can appear elsewhere. Look for both through the whole prompt. Where two passages do one job, keep one. Where two conflict, decide which gives way and why.

**L4. Write a principle with its reason. (T)** The model will meet cases nobody foresaw, and the reason is what lets it decide them. Write what decides the right result, not the result that was right this time. Use an exact rule only where one answer is always right.

**L5. Protect what works. (P)** Before changing a passage, name every decision it already serves. Keep the words that carry them, with their conditions, exceptions and force. Leave working passages alone, even when they could be written better.

**L6. Correct few decisions at a time. (P, E)** Each change can disturb a decision it was not meant to touch. Correct the ones that matter most to the goal, then look at the whole again, not only at the part that was corrected.

**L7. Say what the evidence supports. (V)** One bad output shows that a failure can happen. It does not show how often, or why. Several outputs that fail alike point to a cause. A location points to where to look. Keep what was seen apart from what is inferred.

**L8. Keep the best version. (P, V)** Compare a correction with the version it came from, on the same work. It takes that version's place only when it does better. Otherwise it is discarded, however well it reads, and what it taught is kept.

**L9. Know when to stop. (C, E)** When the prompt already says the right thing in the right place and the output still misses it, more words will not help. Name the likely limit: the model, the request, or a design that asks for things that cannot hold together. That calls for another model or a redesign.

---

## 3. NOISE_VETO

These patterns are always vetoed. Each names the failure and its correction.

- **Stacking:** a new line answers a failure while the line that failed stays. **Instead:** replace or sharpen the line that failed (L2).
- **Saying it again:** an instruction the prompt already has returns louder, longer or in a second place. **Instead:** find why it does not act where it is, and correct that (L2, L3).
- **Fitting the case:** the correction carries names, quantities, topics or remedies from the output that failed. **Instead:** write the decision that any input of this kind would need (L4).
- **Counting as a cure:** a missed amount is answered with an exact number, a quota or an order to count or recheck. **Instead:** say what decides how much is enough, and why (L4).
- **Swinging:** an excess is turned into a lack, or a lack into an excess. **Instead:** name both sides and what decides between them (L4, L5).
- **Growing the list:** a list that can never be complete receives one more item. **Instead:** replace it with the principle its items share. If the list can be complete, complete it (L4).
- **Correcting everything:** every weakness is repaired in one pass, and working decisions are lost with them. **Instead:** correct what defeats the goal and protect the rest (L5, L6).
- **Imagined failures:** the prompt is protected against something no output has shown. **Instead:** leave it as it is (L7).
- **Blaming the nearest words:** a passage is changed because it mentions the subject of the failure. **Instead:** show how it led to the wrong decision, or look elsewhere (L3, L7).
- **A mark taken for a cure:** the row that failed now passes, and nobody looks at whether the mistake is gone or something else was lost. **Instead:** find the failed decision in the new output and read the rest of it (L6, L8).
- **Traces of the correction:** the prompt mentions its own history, its test or its judge. **Instead:** write only what the model needs to do the work (L4).

---

## 4. Signals

These cues say when a law applies or a veto is being broken. The first two are read across several corrections and come before the rest.

- **S1.** The prompt grows with each correction and its output does not improve, or the failure returns in another form → stop and look at the whole (L1, L9, *Stacking*).
- **S2.** Removing one passage, or correcting one decision, cures several failures → keep that correction, and look for the same idea elsewhere (L1, L3).
- **S3.** A repair is ready and nobody has named the decision that failed → L1, *Blaming the nearest words*.
- **S4.** You are about to reword a passage that was already reworded → L2.
- **S5.** The prompt already contains what the correction says → L2, L9, *Saying it again*.
- **S6.** The correction makes sense only to someone who saw the failed output → L4, *Fitting the case*, *Traces of the correction*.
- **S7.** The correction contains a number, a quota, or the words "count", "recheck" or "make sure" → *Counting as a cure*.
- **S8.** A list could always take one more item → *Growing the list*.
- **S9.** The complaint was about an amount, and the new text asks for the opposite → *Swinging*.
- **S10.** Many lines change to correct one decision, or a line that worked changes at all → L5, L6, *Correcting everything*.
- **S11.** Something that worked before the correction now fails → L8, then L6.
- **S12.** The failure being prevented cannot be pointed at in any output → L7, *Imagined failures*.
- **S13.** One good output, or one changed mark, is being taken as proof of a cure → L7, L8, *A mark taken for a cure*.

---

## 5. Applying this document

**To write a correction:** gather the failures and find what they share. Name the decision and the passage that led to it. Choose the smallest repair, following the order of §1.2. Read it as a diff with its context, and withdraw it if it fails any test of §1.5.

**To write a lesson or a small instruction from a failure:** state the decision, what makes it right and why it matters, in words that would help with unfamiliar material. Name what must keep working.

**To judge an output or a correction:** judge what is in front of you against what was asked. These principles help to say which decision failed and to propose a lesson worth keeping. They add no requirement to the prompt under judgment, and a prompt is not worse for being written another way.
