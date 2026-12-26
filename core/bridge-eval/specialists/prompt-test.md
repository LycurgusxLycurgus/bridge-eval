---
name: prompt-test
description: Finds out whether a prompt makes a model do its work better than the same model does alone, corrects it at most twice, and keeps the proof. Use when a prompt is new, when it is about to be released, or when someone doubts that it helps.
version: 1.0.0
---

# Prompt Test

Find out whether a prompt makes a model do its work better than the same model does alone, correct it until it does, and keep the proof. This says which specialist to open and when; each specialist works on its own.

## FLOW

**Before starting on each prompt, read in full, from the files and not from memory:** this process, the prompt under test, and the specialists its steps need: signal, to find what most of the result depends on (steps 1 and 2), and prompt-correction, to correct (step 6). Read them again for the next prompt.

1. **Promise.** Say what a result made with the prompt has that the model does not give by itself, and the few qualities that carry most of it: four at most, written as principles a judge can apply to any answer.
2. **Two extremes.** Write two requests at the two ends of what the prompt allows: one open-ended, where the answer is invented or chosen, and one closed-ended, where the answer already exists and has to be right. What holds at both ends informs the middle. For each, say in two sentences what a good answer does.
3. **Room.** Run both without the prompt, on one model, and read the answers. A request stays when you can say what someone excellent would do better. Otherwise change it now, before the prompt has run on it. These answers are kept for the comparison: they are the control, and `fresh.mjs --control` makes them.
4. **Run.** Run both requests with the prompt, and complete the runs without it, on two medium models at low effort. The README shows the plan. **When the prompt makes prompts,** each run has two links: one agent creates a prompt, and a fresh one of the same model uses it on a request that the first never saw (`next` in the plan). The other side is the plain prompt an ordinary model gives to the same request, used by the same models and kept unchanged from round to round. **When the prompt is agentic,** that is, its work is done by acting and not only by answering, both sides get the same basic tools: those an ordinary agent needs for that work, such as searching the web, writing files or seeing the result.
5. **Judge.** Two fresh judges from different model families, neither of them the author, read each pair blind and in opposite orders: which would you use, by how much (clear, slight, tie), which quality decided it, and what a slight win needed to be a clear one. [blind.mjs](../blind.mjs) hides the sides, launches the judges and counts; what they read starts from [forms/judge.md](../forms/judge.md), with the qualities of step 1 and the good answers of step 2. A mistake that both sides make belongs to the model; one that only one side makes is looked at in the prompt. A created prompt is also judged, by other judges and apart; its verdict goes in the proof and helps to find causes, but does not replace the final result.
6. **Decide.** It passes when, for each judge, at least half of the pairs are clear wins and all the others are at least slight wins.
   - **An agentic prompt made for long work:** a short test does not reach most of what it does, so an improvement over the side without it is enough: for each judge, more wins than losses. Then recommend putting it in its agentic flow and testing it there, with Bridge-eval `--feature` for that part or `--full` for the whole system.
   - **The best version stays.** Corrections work as a ratchet: each one starts from the best version so far and is compared with it on the same requests, new ones included. It takes its place only when it does better. Otherwise it is discarded, however reasonable it reads, and what its failure showed goes to **still weak**.
   - **Before asking for approval,** show the changes as L7 says.
   - **Not passed:** find the cause, which can be the request, the run, the judging or the prompt, and correct that one. A corrected prompt runs again on the same requests and on one it was never corrected with; the answers without the prompt are kept. The correction is accepted when it passes with more clear wins than before; then there is no second one.
   - **Not accepted:** make a second and last correction from the best version, decided in the same way.
   - **Not accepted after two corrections:** stop correcting; the best version stays. Recommend it anyway when it does better than the one in use and nothing important was seen to get worse: say plainly that it did not pass, where it still loses and why you recommend it, and let the user decide. Ask them to use it in their own work, and tell them what to look for. If it goes well there, the problem can be in this process (L5). If it does not, go back to planning.
   - **Passed:** consolidate (shorten without losing what it does), then condense: save the prompt-proof in your project (see [specialist proofs](../prompt-proofs/README.md)), with the promise, the qualities, the two requests and their good answers, when it passes, the answers that passed, and what is **still weak**. Any later change to the prompt is tested against it, except a rewording that leaves every decision the same.
   - **Still weak.** Written for every prompt, also for one that has not passed. It says what the results still lack, and why the promise is not wholly fulfilled, by relating three things:
     - **Promise:** what it commits to. It can be the weak part, when the prompt passes because the promise asks for little, or when the test does not reach part of it.
     - **Principles:** the concepts, explanations, laws, vetoes and signals. One can be missing, vague, opposed by another, or lost among many of the same weight.
     - **Mechanics:** the steps, tools and checks. They can be too few to reach the promise, or leave a principle without a moment in which it acts. A principle that is there and was not followed usually points here, and saying it again does not correct it.
     - **Seen in use:** the problems the person finds when they use the prompt in their own work or inside an agentic system, in their words. The next version of the prompt starts from them.
     Each cause names the passage and what was seen, and says whether it is seen or only probable. It ends with the correction to try first. When it is seen that the prompt could be much leaner, such as a mechanism that several prompts repeat, add **For Overkill**: what could become one or go away in the later review that makes the prompt as short as it can be without losing what it does.

END_FLOW

## LAWS

- **L1. Leave the decisions open.** A prompt can only show itself in what the request does not settle. Ask in one plain line, as anybody would, and never ask for the quality under test. The request is all there is: every prompt is tested in this same format, with no existing project behind it. What only long or real work can show is left for the person's own use, and said in **still weak**.
- **L2. Run it as a person would.** A fresh conversation, plain words, and the whole output passed on as it came. If it has blanks, the agent that uses it fills them.
- **L3. Only the prompt changes.** Same model, effort, request and permissions on both sides, each run on a clean host (`"clean": true` in the plan): the command-line program of the model, started in an empty folder, without personal settings, memory or connectors, and without tools unless the prompt is agentic (`"clean": "tools"`). The README says what each host still keeps. Look at `sent` in the record to confirm what the model received.
- **L4. Judge what the person receives.** The final result decides. A created prompt, its form and its analysis only explain it.
- **L5. The test can be wrong too.** When someone's own use of the prompt goes well and the test says it fails, or the reverse, look for the difference before correcting the prompt: repeat their use exactly, then change one thing at a time.
- **L6. Correct the idea, not the case.** The judges' words are evidence of the cause, not the text of the correction. Remove or sharpen before adding, with the concepts that the prompt or the request already has, never invented ones, as a principle that helps in any task the prompt is for.
- **L7. Every change is shown as a diff with its context,** to whoever reviews it, person or agent, each time a text is proposed. A summary of the changes, or a list of quotes, does not replace it. For each change, in the order of the prompt:

  1. **Where:** the section it is in.
  2. **The diff,** in a `diff` block: the whole passage as it was, with `-`; the whole passage as it is now, with `+`; and around it, without a mark, the lines before and after that are needed to judge it without opening the file. In a long paragraph, what comes before and after inside the paragraph is also context: cut it only with `[...]`.
  3. **Why:** one line, with what was seen that asked for it.

  An agent that reviews receives the same diff and also the whole prompt with the changes in place, because it has to see whether they contradict or repeat another passage.

END_LAWS

## NOISE_VETO

- **V1.** DON'T add details to make a request realistic → INSTEAD keep only what defines the work.
- **V2.** DON'T change or drop a request because the prompt lost on it → INSTEAD choose requests before the prompt runs, and count every run.
- **V3.** DON'T write a correction that only makes sense to someone who saw the test, or a rule for a slip seen once → INSTEAD leave it out.
- **V4.** DON'T take one win as proof → INSTEAD see it hold on another model and at the other extreme.
- **V5.** DON'T add a generic opening, a step back or a "give your best answer" line to win → INSTEAD correct the prompt's own rules where the judges' reasons point.

END_NOISE_VETO

## SIGNALS

- Both answers make the same main decisions → **L1**.
- An answer asks questions or returns a form instead of the result → **L2**.
- The judges disagree on who won → **L1, L4**: the request may leave no visible difference, or a quality is unclear.
- A correction improves the created prompt but not the final result → **L4, L6**.
- It wins on the known requests and not on the new one → **V3**: the correction is over-fitted.
- The person's own use says one thing and the test another → **L5**.

END_SIGNALS
