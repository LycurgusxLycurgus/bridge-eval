# Overkill 0.2.1 beta

task: write or correct a prompt from the behavior the person wants  
original: preserve it  
replacement: require explicit approval before replacing anything in use

## Fast

Fast improves one prompt, or creates one from an idea. It finds what the prompt needs, makes it work, then makes it shorter without changing what it asks.

- **Diagnosis** runs the prompt once on a real input and reads the answer. It decides whether to correct, redesign or only optimize.
- **Design** corrects, redesigns or creates. It cares only about quality, so it writes in expanded Cant.
- **Optimization** rewrites a working prompt in Plain. It corrects nothing and adds nothing.

Send the prompt and, when the person says it, what they want from it in their own words. Use `redesign` when they ask to rethink it, remove requirements or change what it delivers. Use `optimize` when they only want it shorter. Use `create` for an idea.

The person sets the goal. Fast works alone inside it and comes back only when a redesign or a creation has a question about the goal, or leaves an original part or rule unaccounted for. Then show the person every change with its consequence, and go on once they agree.

The steps and every message to send are in [fast.txt](fast.txt). Follow them with separate fresh calls. When you can run code, `fast.mjs` does the same work. Supply `original` and `call(id, size, text)`. Add `person`, an `input` or, for an amplifying prompt, a `base` for it to improve when you have them. Fast prepares what is missing and takes the base from the [tested prompts](prompts/index.json). When it returns `proposal: true`, pass its `design` back once the person agrees. It returns every raw result.

| Step | What happens | Suggested model |
|---|---|---|
| Class | Read the prompt's first reply. A specific prompt delivers its own result. An amplifying prompt improves the result of another prompt. | Medium, such as GPT-6.1 Terra or Claude Sonnet |
| Case | Complete the input and the base that are missing. | Medium |
| Contract | Write the start of its prompt-proof: the goal, its parts, the laws and the vetoes. | Large, such as GPT-6.2 Sol or Claude Opus |
| Diagnosis | Run the prompt, judge the answer and find what the result needs next. | Large |
| First draft | Correct the failed decision, or write the agreed prompt, in Cant. | Large |
| Final draft | Finish what still fails. Correction that misses the goal here goes to redesign. | Large |
| Full rewrite | Rewrite the working prompt in Plain, compare its meaning on paper, then run it. | Large |
| Partial rewrite | Restore only what the full rewrite lost. | Large |

These sizes are suggestions. Overkill accepts any model and provider.

Each version answers once, so a result shows what the prompt did on that input, not how often it will. No model chooses the winner. In design the goal decides, then the most parts and rules passed, then the shorter prompt. In optimization the meaning must survive first. Then the goal decides, then what the source passed, then the shorter prompt.

A goal fails when any of its parts fails. A rule never changes the mark of a part. Judge an amplifier's answer against both prompts, and run the specific prompt alone on the same model. The amplifier does not pay for what already fails there. Claim a gain only over that answer, and choose another case when it already does what the amplifier asks.

When a rewrite keeps the meaning but loses a mark, look again at that failure in both answers. If both have it, the rewrite did not cause it.

Never count words or items for the judge. Writers see the contract, the lessons and the diagnosis, never the input, the answers or the judge's evidence. The writer of an amplifier never sees the prompt it is tested with.

### Prepare a case

1. Choose the consequential decision to exercise from the existing goal, laws and vetoes.
2. Write one realistic request containing the circumstances needed to observe that decision. Keep the expected behavior out of the request and away from the writer.
3. Check which rules the request can expose and whether the facts are sufficient. Refine it if the main behavior cannot be observed. Let peripheral gaps remain visible.

### Read a prompt back

When the person wants to read or edit a compact prompt, send this with the prompt after it. It changes nothing in the prompt itself.

```text
Transform this prompt to plain Markdown and output it as a normal response so it's easy for me to understand it and modify it.

And also give me an output example where I can see what the final output of the prompt looks like:
```

### Keep the proof

Update one Markdown book at overkill/prompt-proofs/proofs.md. Give each prompt version a section with Goal, Rules (Laws and Vetoes) and Proofs. Open each observation with one line naming the case, the rule and the verdict: the winner by name, no advantage, untested or unresolved. Preserve compact observations, their limits, gaps and counterexamples. Keep previous evidence under the version tested. Never transfer a verdict to a changed criterion. Keep requests, answers, blind keys, votes and case checks temporary. Report wins, ties, losses, BEST, token savings, calls and time separately. Show the cost of using a version apart from the cost of drafting, judging and retries. Prefer lower measured cost only on a quality tie with required behavior intact, and call that an efficiency win.

## Fast for agentic flows

A flow guides an agent through work that takes several decisions. What it promises decides its type:

- **A conversation** delivers its result within one exchange.
- **A project** promises that what was decided and done survives that exchange. Fast closes the conversation and opens a fresh one over the files the first one left, so you see what the flow really remembers.

Either can be one text or several files. Three things carry a flow, and each rule of its contract says which one it serves. **Direction** leads the work to what this person needs. **Correction** lets what they say, or what the work shows, change it. **Continuity**, in a project only, keeps what the next conversation has to find. Any way of getting there counts, even a single line. A heading that announces it earns nothing.

Fast runs each version with one person who answers from a private account. It judges the whole run alone against the contract, and code compares the marks. Then it corrects, redesigns or optimizes the flow, or creates one from an idea.

The four modes are `improve`, which diagnoses and chooses the next step; `redesign`, which rethinks the result; `optimize`, which preserves the meaning while reducing cost; and `create`, which starts from an idea. The steps and messages are in [fast-flow.txt](fast-flow.txt); `fast-flow.mjs` does the same work in code.

Supply `original` as text or as `[{path, content}]`, or supply `idea` with `files` for a project. Supply `call(id, size, text)` for fresh model calls. For a project, or a flow made of files, also supply `open(name, files)`, which puts the version in a fresh copy and returns `say(id, text)`, `fresh()` and `end()`. The agent continues in one session until `fresh()` starts the next conversation and returns the changes so far. A project given as one text is placed as `AGENTS.md`. When the flow is only part of the project, supply only its files and name the others in `around`. Every copy holds them unchanged, only what a run changes in them is shown, and they do not count in the size. Optionally supply `person`, `decisions` and `case: {input, person, later}`. The case holds the first message, the person's private account and, for a project, how each later conversation begins; Fast prepares what is missing.

A redesign or creation returns a proposal when it has a question or leaves an original part or rule unaccounted for. Once the person agrees, pass `design` back to continue. Use a medium model for the agent, the person and the missing case, and a large model for the rest. These sizes are suggestions.

In a design the goal decides, then what passed, then the smaller flow. In an optimization the meaning must survive first. A tie keeps the version in use. Fast makes at most two targeted repairs.

**Only what changed is tried again.** After a repair or a partial rewrite of a project, Fast follows the change to every decision it could reach and starts from the conversation where it first matters, over the files as they were. It judges again what the change could affect and what was failing, and carries over the rest. The result says what was tried now, what was carried over and why. When the change could reach the first conversation, everything runs again. Set `open.resumes = true` when `open` can start from saved files: it receives `{version, conversation, files}` as a third argument.

 A corrected, redesigned or created flow ends there; optimizing it is a separate run.

One run with one person shows what happened, not how often it will.

## Max

Max follows Fast's modes and messages in [fast.txt](fast.txt), with two contrasting cases of one goal. Use PREPARE PAIR and DIAGNOSE PAIR in [max.txt](max.txt) in place of PREPARE and DIAGNOSE. Send each message in a fresh call. Code can run the same process through `max.mjs`.

1. Recover the goal, its parts, laws and vetoes. Classify the prompt as specific or amplifying. For creation or redesign, propose the result and account for changes to the original. Return to the person only when the goal needs their choice; continue after agreement.
2. Prepare two realistic uses at opposite ends of a consequential decision within the same goal. Keep supplied inputs and specific prompts unchanged. State what each case exposes and cannot show. For an amplifier, choose suitable specific prompts and run each alone on the same model. If neither case has room for improvement, stop and ask for other cases.
3. Run each version once on each case. Judge each answer separately against the goal parts and rules. For an amplifier also judge against its specific prompt and compare with the answer without the amplifier. Do not count a goal part the specific prompt already misses alone against the amplifier.
4. Diagnose both cases together. Correct the best version in expanded Cant, preserving what works. Compare the new version with the best separately in each case. Never keep a version that loses a goal part passed by the best in either case. Otherwise a gained goal part in either case earns replacement even if a rule is lost. A gained rule earns replacement only when nothing is lost in either case. Otherwise keep the best. A gain in one case cannot hide a goal loss in the other.
5. When a reported loss blocks a gain, use SECOND LOOK on the two answers to the same case. Check whether both share the reported failure and revise the marks accordingly. Repair from the best version, using what failed attempts taught. Continue while a distinct repair is supported. If the goal itself needs a choice, propose it to the person.
6. Once the goal is met in both cases, use DISTILL to shorten the best working prompt. Compare every reduction against the complete working source with PRESERVATION, then run faithful reductions on both cases. Keep a shorter version only if it loses nothing the source passed in either case. Use SECOND LOOK for apparent losses. Restore lost obligations with a partial rewrite while it makes progress.

Stop honestly when no distinct repair or safe saving remains. Return the best version, what still fails, the evidence and the limits of both cases. Do not claim that two answers establish performance on other inputs. Require approval before replacing a prompt in use.

## Max for agentic flows

Max for flows follows [Fast for agentic flows](#fast-for-agentic-flows) with two contrasting people who bring the same goal. The steps and the two messages of its own are in [max-flow.txt](max-flow.txt); the rest are in [fast-flow.txt](fast-flow.txt). `max-flow.mjs` does the same work in code. It takes what `fast-flow.mjs` takes, and `cases` with up to two of `{input, person, later}`.

1. Prepare both cases together. Each has its own first message, its own person and, for a project, its own later conversations.
2. Use each version once with each person, in a fresh conversation or a fresh copy of the project, and judge each run separately.
3. Diagnose both runs together and write one edit that has to work for both. Compare and repair as Max does with prompts: a version that loses a part of the goal in either case never replaces the best one.
4. Repair from the best version while a distinct repair is left. For each person, only what the change could affect is tried again. If the goal is still missed, redesign.
5. A corrected, redesigned or created flow ends there. A flow that already worked is optimized, and a shorter version has to keep everything the original passed in both cases.

Two runs show what happened with these two people, not how often the flow will succeed.
