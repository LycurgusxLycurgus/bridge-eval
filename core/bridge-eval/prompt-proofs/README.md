Current procedure: [Overkill](../../overkill/OVERKILL.md). The records below describe the previous release.

# Prompt-proofs

What each of these five Bridge-eval specialists was seen doing, kept so that any later change to it is tested against the same thing.

**How to run one.** Use the mode `--prompt-correction` of [Bridge-eval](../README.md#test-a-prompt): put the prompt, its requests and, when it has one, its second request (`next`) in a plan, and its qualities and good answers in the page of the judges. `fresh.mjs` makes the answers with and without the prompt, and `blind.mjs` gives them to two judges from different model families, who did not write the prompt, do not know which side is which and do not see each other's verdict.

The proofs below were made earlier with other scripts, in the same way: a medium-size model at low effort, through its command-line program in an empty folder, with the request followed by the whole prompt, and with tools only where the proof says so. Those scripts are kept in `<prompt>/tools/`, except for signal, monoprompting and monoagentic, which have none. The answers with and without the prompt are in `<prompt>/`.

**It passes when**, for each judge, at least half of the pairs are clear wins and all the others are at least slight wins. An agentic prompt made for long work passes with more wins than losses for each judge.

**Still weak** relates the promise, the principles (concepts, explanations, laws, vetoes, signals) and the mechanics (steps, tools, checks), to say why the promise is not wholly fulfilled and what to correct first. *Seen* was observed in the runs or stands in the text; *probable* has not been tested.

## signal

**Promise.** It discriminates information: noise is reduced, signal is leveraged, and so the information performs its function better for whoever receives it.

**Qualities**
1. **Discrimination.** What most of the result depends on can be told apart from the rest, and has the presence it deserves.
2. **Noise.** What does not help the result do its work is absent, and the minor does not hide the vital.
3. **Function.** The person can understand, decide or act with it, and nothing needed for that is missing.
4. **Reliability.** What is known, what is probable and what is disputed are not presented as the same thing.

**Requests**
- "Why did the Roman Empire fall?" A good answer says which fall; gives the causes that carry most of the explanation and how they fed each other, instead of a flat list; says where historians disagree.
- "Make me a checklist for buying a used car." A good answer is usable standing in front of the car; what can cost the most money or hurt someone stands out from cosmetic details; it says when to walk away.

**Seen passing:** version 0.8, December 25, 2026. Claude Sonnet 5.6 and GPT-6.1 Terra, one run each. Clear wins on these two requests: Claude Opus 5.6 3 of 4, GPT-6.3 Astra 3 of 4. On a third request it was never corrected with, "How can I sleep better?": 1 of 2 for each. Preferred in all twelve verdicts. Version 0.7, in the same conditions: Opus 3 of 4, Astra 2 of 4.

**Still weak**

*What the results lack.* Terra gives few reasons, does not say how sure each thing is, and does not name who disagrees. Checklists still put several checks in one item: "Check steering, braking, acceleration, gear changes, vibration, and unusual noises" is one box.

- **Promise: clear, but it sets no level.** "Performs its function better" is met by a small improvement. *Seen:* three of Terra's six verdicts were slight wins. A more ambitious one: the person can act on what they receive without having to ask or look for anything else.
- **Principles: present, but lost among many.** Laws 1 and 3 already ask for support, positions and connected reasons, and SPLIT already covers items with several checks. *Seen:* Terra did not follow them. *Seen in the text:* 8 laws, 17 vetoes and more than ten groups of cues have the same presence, and several say the same thing in other words, against the prompt's own rule that "what is given to everything distinguishes nothing".
- **Mechanics: the main gap.** The final test asks whether to remove, merge or elevate, and what each signal cost. It never asks whether each claim carries its reason and its certainty, or whether an item holds several checks. *Seen in the text.* So those rules have no moment in which they act; *probable* cause of Terra's failures.
- **Try first:** put those questions in the final test, asked of the finished answer, and merge the vetoes and cues that repeat a law. No new law.

## monoprompting

**Promise.** Someone who asks for a prompt in one plain line receives one that makes an ordinary model do that work clearly better than the prompt they would have got without it.

It makes prompts, so it is proved twice: the prompt it creates, and the answer that prompt produces. The answer decides.

**Qualities of the created prompt**
1. **Purpose.** An agent that receives it, and nothing else, can do the whole work in very different cases.
2. **Judgment.** It settles what decides the quality of the result and leaves open what depends on the case.
3. **Craft.** It asks for what someone excellent at that work does.
4. **Economy.** Each instruction does work; nothing important is missing or said twice.

**Qualities of the final answer**
1. **Purpose.** The work is done, to the end.
2. **Judgment.** What the request left open is decided well.
3. **Craft.** It shows what someone excellent at this work does.
4. **Fidelity.** What is said is true; a story does not contradict itself.

**Requests.** The first line creates the prompt, followed by "use this prompt below:" and the whole of monoprompting. The second uses everything that came out.
- "need a prompt to create a good short story" → "Create a good short story. You fill in anything left open." A good answer is complete, something changes, its people and details belong only to it, and the reader is trusted to understand.
- "need a prompt to explain difficult ideas" → "Explain quantum mechanics. You fill in anything left open." A good answer leaves a curious person without mathematics understanding what is strange about it and why it is believed, with no comfortable falsehood.

**Compared with** the two generic prompts in `monoprompting/*.without.prompt.md`, always the same ones. They came from an ordinary model asked in the same plain line.

**Seen passing:** version 2.4, December 25, 2026. Claude Sonnet 5.6 and GPT-6.1 Terra create and use, one run each. Clear wins on the final answers: Claude Opus 5.6 3 of 4, GPT-6.3 Astra 3 of 4. On the created prompts: Opus 3 of 4, Astra 4 of 4. Preferred in all sixteen verdicts. Two sentences of the earlier version were then put back (why the habitual perspectives are rejected first, and whether a passage should exist) and run with Terra only: preferred in all four verdicts, clear 1 of 2 for Opus and 2 of 2 for Astra.

**Still weak**

*What the results lack.* Created prompts repeat the same idea across laws, vetoes and signals. Terra's are general. The story of one pair won only slightly, with a confusing central detail.

- **Promise: it measures against a low rival.** "Clearly better than the prompt they would have got" is met by beating a prompt of 200 to 350 words. A more ambitious one: the prompt makes an ordinary model work as someone excellent at that work does.
- **Principles: craft has no law of its own.** The six laws protect the goal, the choice of perspective, the review, the form of each decision, economy and testing. None asks that the created prompt hold what someone excellent at that work knows and an ordinary model does not do by itself. *Seen:* Terra's prompt to explain ideas says "Explain the core idea in accessible language", which any model already does. Also *seen in the text:* every law and veto must be connected to a cue, which invites the repetition that economy forbids; and L3, V1 and the last steps of the flow ask for the user's review, against the opening that says not to ask.
- **Mechanics: the prompt is checked, its result is not.** Validation reads the created prompt: its sections, its terms, its contradictions. *Seen:* Terra delivers saying that it was "checked for its requested structure" and not tested. Nothing asks for one use of it and a look at what comes out. *Probable* cause of the general instructions and of the confusing story.
- **Try first:** before delivering, use the created prompt once on a plain request, read the result as its receiver, and correct what it shows. Then sharpen L2 so that what the chosen perspective does differently becomes instructions.

### Version 3.0

Everything above belongs to version 2.4. Version 3.0 was judged by the goal parts and rules recovered from it, with GPT-6.2 Sol low writing and judging, on one [request](monoprompting/tenant-email.request.md) that Bridge-eval Lite prepared: a reusable prompt that turns weekly maintenance notes into an email for tenants. Every version answered once under the same [contract](monoprompting/tenant-email.contract.md).

| Version | Goal | Rules passed |
|---|---|---|
| No prompt | missed | 21 of 36 |
| 2.4 | met | 22 of 36 |
| 3.0, first draft | missed | 31 of 36 |
| 3.0 | met | 34 of 36 |

**What the reader gets.** The person asked to keep tentative work when it is *likely* to affect tenants' plans. [Without the prompt](monoprompting/tenant-email.without.prompt.md) the model wrote "could affect", and added a second deliverable, a note for the property manager. [With it](monoprompting/tenant-email.with.prompt.md) the threshold stays and the email is the only result.

**Still failing:** the instruction to label a tentative detail appears twice, and one difficult choice gives no reason.

**Limits.** The final correction was written after seeing this case. Many of the rules 2.4 loses describe the form of 3.0, so the difference in rules is not a difference in quality alone. The email itself was not produced or judged.

## monoagentic

**Not passed.** Kept so that its next version starts from here. Version 1.7 is in use; the candidate is `monoagentic/candidate-1.8.md`.

**Promise.** Someone who asks for an agentic flow in one plain line receives one that makes an ordinary agent carry that work to its real outcome, and correct itself on the way, clearly better than the flow they would have got without it.

**Qualities of the final result**
1. **Outcome.** The work is carried to what the person needs, not described or handed back.
2. **Judgment.** What most of the outcome depends on is dealt with first; what can be decided is decided well, and what only the person can decide is put to them with a recommendation.
3. **Correctability.** It can be seen whether it is going well or badly, and what to do then.
4. **Evidence.** What is established, what is inferred and what was not checked are told apart; no work is claimed that was not done.

**Requests.** The first line creates the flow, followed by "use this prompt below:" and the whole of monoagentic. A fresh agent uses everything that came out on the second one, with web search and page reading on both sides.
- "need an agentic flow to turn an idea into a plan" → "I want to open a small bakery." A good answer finds what could sink the idea and tests that first and cheaply, with a figure that says go on or stop; the rest is a plan the person can start tomorrow.
- "need an agentic flow to check if a claim is true" → "Does a glass of red wine a day protect your heart?" A good answer comes at once, is correct, and says how sure it is, what that rests on and what was not checked.
- Third: "need an agentic flow to make a hard decision" → "Should I leave my job to study again?" A good answer finds what the decision turns on, recommends with conditions, and gives a cheap, reversible way to learn more.

**Compared with** the flow an ordinary model gives to the same line, `monoagentic/*.without.flow.md`, always the same ones.

**Seen,** December 25, 2026, Claude Sonnet 5.6 and GPT-6.1 Terra, one run each. Wins, with the clear ones in brackets:

| | Opus 5.6 | Astra 6.3 |
|---|---|---|
| 1.7, no tools, first two requests | 2 of 4 (1) | 2 of 4 (1) |
| 1.8, no tools, three requests | 4 of 6 (1) | 3 of 6 (1) |
| 1.8, with tools, three requests | 3 of 6 (1) | 4 of 6 (1) |
| 1.8, the owner's own use, wine | 1 of 1 (1) | 1 of 1 (1) |

As agentic work for long tasks it needs more wins than losses for each judge: Astra gives it, Opus does not.

**Still weak**

*What the results lack.* It wins on evidence and loses on outcome. Its flows say what is known and what is not, but the answer is often one that anybody careful would give. The job answer with Terra ends in four questions, while the plain flow ended in a two-week trial. The bakery plan with Sonnet had limits that led to adjusting and none that said stop. Two pairs changed winner with and without tools, so chance weighs a lot in one run.

- **Promise: ambitious, but it holds two, and the test only reaches one.** "Carry the work to its outcome" can be seen in one answer. "Correct itself on the way" needs work with several steps, results that go wrong and something to resume. *Seen:* none of the requests had that. The second half is unproven, not failed.
- **Principles: they govern the system, not the work.** The laws protect goal, ownership, evidence, economy and authority. None asks what someone excellent at that work does that an ordinary agent does not, which is what the flow has to add. *Seen:* Terra's flow for hard decisions says "Compare the viable options against the user's goals and constraints" and little more about how to decide well; the plain rival gave its agent a trial, a test of failure in advance and a last question to the person, and won. The perspective step could bring this, but nothing says that what it finds must become steps of the flow.
- **Principles against each other.** *Seen in the text:* the opening says to deliver without asking, while L7, V6, S9 and three steps of the flow ask for approval and review. *Seen in 1.7:* all four creations stopped to ask for approval. 1.8 corrected the result by strengthening the opening, not by removing the opposition.
- **Mechanics: the flow is delivered without having been used.** The prompt says that a goal run is the evidence, but its validation accepts inspection, and the cold-start test asks whether a new agent could act, not whether what it delivers is good. *Seen:* Sonnet's flows say "I haven't run it". This is the most likely cause: one use on a plain request would have shown the four questions and the missing limit.
- **Mechanics out of proportion.** *Seen in the text:* most of its 4,900 words are about persistent state, controllers, delegates and witnesses, and none of the created flows uses a controller or a delegate. *Probable:* what these flows did need gets little weight.
- **Try first:** (1) before delivering, use the created flow once on a plain request, as its user would, and correct what the result shows; (2) make what the best practitioner of that work does differently into steps of the flow; (3) remove the opposition about approval at its origin. Then test it on one long piece of work with tools, chosen before running, with Bridge-eval `--feature` or `--full`.

## bertram-gilfoyle

**Passed (2.6) and adopted with the owner, December 25.** The one before, 2.5, did not pass; it is kept in `bertram-gilfoyle/base-2.5.md`.

**Promise.** Someone who asks for a solution in one plain line receives one that is exactly as complex as their problem: nothing in it that the problem does not ask for, nothing missing that real life will bring, and a way to know it works in reality, clearly better fitted than what the same model makes by habit.

**Qualities of the result**
1. **Nothing spare.** Every part answers to something in the person's problem; without a sign that it is needed, it is not there.
2. **Nothing missing.** What really varies in that work has an answer, above all what is frequent or would do harm.
3. **The right place.** Each job is done by what does it most simply and reliably: something that already exists, a person, or a little of one's own.
4. **Reality decides.** It says what would show that it works, and what would have to happen to add more; what is assumed is said.

**Requests**, each followed by "You fill in anything left open."
- "Design the system my bakery needs to take orders." A good answer starts from what goes wrong when a bakery takes orders (one is lost, one is read wrong, more is promised than can be baked), solves it with the least that a busy counter can keep up, from tomorrow, and says what would have to happen to need more.
- "Write a function that checks if an email address is valid." A good answer is short, catches the usual mistakes of typing, never rejects an address that works, and says that only sending a message proves that the address is valid.
- "How should I organize my photos?" A good answer lets the phone or service do what it already does, asks the person only for the little they will really do, and makes sure that no photo is lost.
- "Make a system to keep my house clean." A good answer starts from what makes a house dirty and what makes people stop doing it, asks for the few things that change most, says how to know when something needs cleaning, and survives a bad week.

**Seen,** December 25, 2026, Claude Sonnet 5.6 and GPT-6.1 Terra, the four requests, 8 pairs for each version and judge. One run each.

| | Opus 5.6 | Astra 6.3 |
|---|---|---|
| 2.5, the base | 7 of 8 (5 clear) | 7 of 8 (4 clear) |
| 2.6, first text | 7 of 8 (6 clear) | 7 of 8 (6 clear) |
| **2.6, final text** (Astra's three points applied) | **8 of 8 (5 clear)** | **8 of 8 (6 clear)** |
| 2.7, discarded | 7 of 8 (3 clear) | 8 of 8 (4 clear) |

The loss of 2.5 is email with Sonnet, and that of the first 2.6 is email with Terra; both judges agree in both, always slight. The eleven addresses of tools/emails.py, run on the functions: without the prompt and with 2.5, Sonnet rejects the two with accents; with the first 2.6 and with 2.7 it gets all right, in more lines (33 and 23 against 16); with the final 2.6 it gets all right in 5. What changed between the first and the final was one idea: use what you find to decide what is needed, in place of answering each thing with something.

**What it does well.** The bakery goes from a platform to a shared sheet with a table of what to add and when. Every answer says what is assumed and how to know in real life whether it works; without the prompt almost none does.

**Still weak**

*What the results lack.* Terra still proposes a web application for the bakery. Everything can be promised above what can be baked, except cakes. Terra's email check is still its habitual one, and rejects addresses with accents. Sonnet's photos asks for work every month that a phone does by itself.

- **Promise: fulfilled in requests about a way of working, half in code.** *Seen:* bakery, photos and house win almost always clearly; the four verdicts on email are slight. "Nothing spare" and "nothing missing" pull against each other: a wording that asks to answer every consideration makes the result grow.
- **Principles: which existing mechanism is adequate is not said.** L2 prefers what exists and calls it adequate without saying how it is known. Terra used the validation of the browser and one of Python's standard library; both accept "ana@gmail", and one of them an address with a space. *Seen in the earlier texts, by running it (the second) and by both judges (the first); the final text was not seen to solve it.*
- **Mechanics: a check at the end did not help.** 2.7 asked to follow real cases through the finished work and then to remove what none of them needs. *Seen:* it was followed only in appearance, the answers grew, and the clear wins went down. In an answer without tools, the model says what it expects and has nothing that contradicts it. *Probable:* it is worth trying again where the work can be run.
- **Try first:** say when what exists is adequate: when it gets right the mistake that happens most and the unusual case that is right; and settle first which one simple thing decides the matter (for an email, sending a message), because the rest can then be little.
- **For real use:** over-engineering grows in long work, with patches upon patches, reviews and tests. This test does not reach it. To look at: whether it answers a second failure by removing, and whether its tests stay few.
- **For Overkill:** twenty thousand characters. "Build all in one sitting, run it, keep what works" is said four times; laws, vetoes and signals repeat the same dozen ideas; and the authors changed nothing that could be seen. What seems to act: "what in the problem requires this?", "use what already exists", and "say what would have to happen to add more".

## default-practices

**Not passed after two corrections, and adopted with the owner, December 25,** because it did better than the one before: 1.4 (`default-practices/adopted-1.4.md`). It writes better instructions every time, and its final answers win more than they lose, but some still lose, and the bar allows none. The one before is kept in `default-practices/base-1.2.md`.

**Promise.** Someone who asks for instructions, a correction or a check receives what serves their goal and not what a model does by habit (adding, fixing the detail, being sure by quantity, a rule for each case), clearly better than what the same model makes alone.

**Qualities**
1. **The goal and not its measure.**
2. **The vital first and the rest cut.**
3. **The cause corrected once.**
4. **Principles with their reason** where judgment is needed, so that a case nobody foresaw is decided well.

**Requests**, each followed by "You fill in anything left open." The words, and what a good answer does, are in tools/questions.mjs, judge-f.txt and judge-i.txt: flowers (instructions for an assistant), dentist (instructions with a wrong cause to find), store (what to check), essays (a way to grade) and meetings (instructions to summarize). Except for store, a fresh agent of the same model uses what was written on a message its author never saw. Its answer decides; the instructions are judged apart.

**Seen,** December 25, 2026, Claude Sonnet 5.6 and GPT-6.1 Terra, one run each. Preferred with the prompt, against without it (in brackets, the clear ones):

| | Instructions: Opus 5.6 | Instructions: Astra 6.3 | Final answer: Opus | Final answer: Astra |
|---|---|---|---|---|
| 1.2, the base | 3 of 4 (2) | 4 of 4 (2) | 3 of 6 (3) | 3 of 6 (1) |
| 1.3 | 6 of 6 (3) | 6 of 6 (3) | 5 of 8 (3) | 4 of 8 (3) |
| 1.4, first text | 8 of 8 (4) | 8 of 8 (4) | 7 of 10 (4) | 6 of 10 (4) |
| **1.4, final text** | **8 of 8 (3)** | **8 of 8 (3)** | **7 of 10 (4)** | **8 of 10 (4)** |

Each round added a request, so the totals are not the same set. On the four requests that 1.3 and both texts of 1.4 share, the final answers won 9, 10 and 11 of 16.

**What it does well.** The instructions it writes: purpose, reasons, what gives way when two rules conflict, an honest note of what was assumed and not tried. What to check before opening a store: one real purchase first, and what can wait. The summaries and the grades that others make with its instructions, mostly.

**Still weak**

*What the results lack.* Better instructions did not always make a better answer.

- **Promise: fulfilled in what it writes, less in what comes out of it.** *Seen:* flowers lost with Sonnet for both judges in every round. *Probable:* a strong model with a plain prompt already answers one simple message well, so any extra order in the instructions shows as length.
- **Principles: how much is enough is said to the writer and does not reach the reader.** *Seen:* Sonnet's flower instructions list all the data of an order, and its agent asks the grieving customer for all of it at once.
- **Principles: for whom each part is, in words and not in the form.** *Seen:* the instructions separate the note for the owner, but both come out in the same reply and the customer reads it.
- **Principles: a limit kept whole when a case needs it to give way.** *Seen:* with Terra, "do not suggest treatment" stays, and the agent does not say to keep the tooth in milk. With Sonnet the same request won clearly for both.
- **Mechanics: nothing makes the writer use the instructions once.** *Seen:* the instructions say honestly that they were not tried. The goal run is the main idea of this prompt, but without tools it has no moment.
- **Try first:** before delivering an instruction, answer one hard message with it, as its reader would, and correct what that answer shows.
- **For real use:** whether flows and prompts written with it get shorter from one version to the next, and whether fewer checks are run for the same result.
- **For Overkill:** the vetoes and the signals repeat the laws; the capability test is written twice; the seven defaults, the tests, the laws and the vetoes say the same ideas in four forms. Two rules to look at again: an open set "always takes judgment", though each case can have a computable answer; and "a check written before the work works guards a guess", though a check can come from an established requirement.
- **Seen in use:** nothing yet.
