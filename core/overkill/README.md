<p align="center"><img src="docs/icon.svg" width="112" alt="Overkill"></p>

**Overkill is a prompting language as close as possible to the latent space of language models, as Rust is close to the metal.**

The **latent space** is how a model represents what it learned and how things relate. Your prompt explains a method the model already knows. Each mistake adds another warning. Soon you have a page of instructions and no idea which lines help.

Overkill kills the overkill in prompts. Name what you need the model to do, say it in as few words as you can and check what changes in the answers. If the prompt cannot beat asking directly, leave it out.

## The whole map

```text
YOUR GOAL AND PROMPT
  ? recover the goal and rules
  ? prepare two contrasting cases
  ? run and judge each case
  ? repair the best version while useful
  ? shorten it without losing what works
  ? return the prompt and its evidence
```

That is **Max**, the full route. **Fast** works on one real input. Both diagnose the result, write corrections in Cant and shorten the working prompt in Plain. Max compares each case separately and can make further distinct repairs from the best version.

For Fast and Max, use a medium model such as GPT-6.1 Terra or Claude Sonnet to sort the prompt and prepare cases, and a large one such as GPT-6.2 Sol or Claude Opus for the rest. Overkill accepts any model and provider.

The **Crucible** turns what you want into instructions for a model and tests them against the goal.

## The one rule: model XOR prompt

XOR means one or the other, never both. Overkill's bet is that **each behavior should have one owner**, either the model or one line of the prompt.

Ask a model to summarize a group chat. It may already recognize a promise but put a task you finished back on your list. Which part needs a line? The answer tells you what to write, what to leave out and where to look when something goes wrong.

Rust asks who owns each piece of memory. In a prompt, ask who makes each part of the answer happen.

| In Rust | In a prompt |
|---|---|
| **Aliasing**. Who else points to this data? | Does the model already do this? Does another line ask for it? |
| **Mutability**. Who can change it? | Which line do I change if it fails? What else will change with it? |
| **Lifetime**. How long must it live? | When does this line stop earning its place? |

**Overkill is a behavior with two owners.** That can be the model and a line, or two lines doing the same job. The rest of the language follows from that bet.

- Ask directly first. That shows what the model already does and sets the mark the prompt has to beat.
- Borrow the method from the model's latent space. A line can call it by name or by a familiar form. Leave the steps to the model.
- Give each line one job. If a rule fails, give just that rule more room. The rest stays short without anyone chasing a word count.
- When two demands pull against each other, give one paragraph the job of settling the conflict. For example, explain how to finish a broken thought without inventing a fact.

Rust's compiler can prove ownership rules hold before the program runs. The Crucible has to run the prompt. Read lists the behaviors, Ask finds what the model can lend you, and Run supplies answers to judge against the goal. Try a shorter version and keep it only when it preserves the source and its observed results. That's evidence for this model and these requests. The next model may do the same job on its own.

## 1. Read the job

You want to paste a group chat and see what was decided, what you owe and what is still open. Someone asked everyone whether either of two dates works. You have yet to answer. A summary that lists every task you accepted can still leave the group waiting.

Start with your description and any existing prompt. Identify the model that will use it. Resolve purpose before creation or redesign. Prepare two contrasting requests for Max.

Each behavior has one owner: the model or one line of the prompt, never both.
If the model already does it, no line. If it does not, one line.
Overkill is a behavior with two owners.
Treat ownership as a hypothesis about who supplies a behavior. Attribution is a separate claim and needs its own evidence. A win belongs to everything that changed between the two sides. When both sides show a behavior, the line's added contribution stays open. Isolate one line only when the answer decides what to keep.

Preserve working wording almost verbatim. Look for a familiar concept or form only for an idea without working wording or a demonstrated failure.

Recover the whole goal and individually numbered laws and vetoes from the source before shortening anything. Copy its decisive phrases, conditions and exceptions, and keep each veto with its remedy. Split independent decisions, merge duplicates and remove a rule that only repeats the goal. Use as many rules as change a decision. If wording must change to make an obligation observable, check its meaning against the source. Without a source, derive them from the intended use. Keep them fixed across both sides and all cases.

Prepare each case in three steps without extra calls.

1. Choose the consequential decision to exercise from the existing goal, laws and vetoes.
2. Write one realistic request containing the circumstances needed to observe that decision. Keep the expected behavior out of the request and away from the writer.
3. Check which rules the request can expose and whether the facts are sufficient. Refine it if the main behavior cannot be observed. Let peripheral gaps remain visible.

Read produces a **goal** and **rules**. The goal is one paragraph describing the whole result and the behaviors that produce it. Give it to a stranger. Could they choose the better of two answers?

Break it into rules, one for each obligation that changes a decision. With an existing prompt, recover them in its own words. Each **rule** is something you can check against any relevant answer.

- A **law** says what every good answer does. Include every unanswered request for my response, even when someone asked the whole group whether a date works.
- A **veto** names a tempting mistake. Never assign me a task somebody else accepted or a responsibility that nobody has claimed. If the source says what to do instead, keep that with the veto.

Number the rules. Mark which can be checked by code and which need judgment. These are the start of the **prompt-proof**, a record of the goal, rules and evidence from answers. Keep it outside the prompt so the model has to work from the instructions alone.

## 2. Ask the model what it knows

A compiler can recognize a function by name and turn it straight into a machine instruction. You don't have to write the function or install a library. It's built in. That's an **intrinsic**.

In Overkill, an intrinsic is something a model learned during training that you can call up when you need it. There are two kinds.

A **rune** calls up a meaning. Think of *triage*. One word brings a whole way of deciding what needs attention first. In the [concept file](examples/concept-file.txt), a familiar kind of writer does some of the work.

```text
voice: write like a careful essayist, with sentences specific to this concept
```

A **glyph** calls up a form. The model has seen `key: value` so often that you can use it to say when something should happen and what to do then.

```text
if_no_source_example: explain the idea in general terms
```

To find an intrinsic, describe the behavior to the model that will read your prompt. Ask it, “What is the most familiar, reliable and easiest way for you to do this, answering strictly from memory?” Then press it to choose. “Incline just for one.”

Use its choice to write the line. In `order: inverted pyramid`, the rune tells the model to put the most important information first, then supporting details, then background. The glyph is the shape of the line.

### Write the conjuration

A **spell** is one line for one behavior. An **incantation** gives a harder judgment up to 150 words under one key, as in the `source_fidelity` paragraph in the [concept file](examples/concept-file.txt).

The **conjuration** is the whole prompt. Open with a spell that sets the job or role, then add the spells and incantations it needs. Keep a separate map of which lines serve which numbered rules.

A **register** is how you write a spell. Write the working prompt in expanded Cant, with enough explanation for each consequential decision. Once it works, shorten it in Plain while preserving its meaning and observed behavior.

### Choose a starting prompt

With an existing prompt, start from it. For creation or redesign, agree on the result and any consequential changes with the person when the goal needs their choice.

## 3. Run the same requests

Run each version once on each of two contrasting cases of the same goal. Keep supplied requests unchanged. For an amplifier, also run the specific prompt alone on each case and judge the combined answer against both prompts.

## 4. Judge the answers

Judge every goal part and rule separately for each case. A goal part lost in either case blocks replacement. Otherwise a gained goal part can outweigh a lost rule; a gained rule counts when nothing is lost. When a reported loss blocks a gain, look again at both answers to the same case.

## Correction

Repair the best version while a distinct repair is supported. Preserve what works. Then compare every shorter rewrite with the complete working source and check both cases. Stop when no distinct repair or safe saving remains, and report anything still missing. The person decides only when the goal needs a choice.

## Get started

Add this to `AGENTS.md` or `CLAUDE.md`.

```text
When writing or correcting a prompt:
- read https://raw.githubusercontent.com/LycurgusxLycurgus/overkill/main/OVERKILL.md and follow it
- use Fast to improve or create one prompt or agentic flow on one real case, Max for two contrasting cases
- show me the results, and never replace a prompt in use without my yes
```

You can also paste [OVERKILL.md](OVERKILL.md) into your agent. Nothing needs installing.

**For Max**, include any existing prompt and your requests, or start with an idea.

> Use Overkill Max. I want to paste an angry voice note and get back a message I can send. Keep me firm without making promises I haven't decided to make.

Max takes many model calls. Save it for prompts you reuse. If the agent cannot start other models, it gives you filled messages for fresh chats. Bring the answers back after each stage.

**For Fast**, paste [fast.txt](fast.txt), your prompt and one real input. Pick an input where losing one important decision would matter. A prompt that already works ends in about ten calls. Correction or redesign adds about ten more, and an amplifying prompt takes more because each answer is read twice. With code, call `fast` from [fast.mjs](fast.mjs). Supply your own way to call models.

**For an agentic flow**, bring the text that guides a conversation or the files of a project where an agent works. A simulated person uses it from start to end. If it has to remember, they come back in a new conversation. Overkill judges the whole run, then corrects, redesigns or shortens the flow. Start with [fast-flow.txt](fast-flow.txt). Use [max-flow.txt](max-flow.txt) when two very different people have to be served by the same flow.

## Examples

- [Voice note](examples/voice-note.txt) turns venting into a message you can send.
- [Group chat](examples/group-chat.txt) separates decisions, your responsibilities and open questions.
- [Concept file](examples/concept-file.txt) turns rough notes into a Markdown file.

## What beat asking directly in the earlier release?

Each row counts 24 readings from twelve new requests held back from drafting. A blind judge read each pair of answers in both orders.

| Job | Model | Against | Wins | Ties | Failures |
|---|---|---|---:|---:|---:|
| Voice note | Sonnet 5.6 | No prompt | 18 | 0 | 6 |
| Group chat | Terra 6.1 | No prompt | 17 | 1 | 6 |
| Concept file | Sonnet 5.6 | No prompt | 24 | 0 | 0 |
| Concept file | Sonnet 5.6 | Original prompt | 11 | 2 | 11 |

The concept prompt broke even with its original at 249 words instead of 581. It used 574 tokens (the chunks of text a model reads) instead of 1,616.

In the earlier release, Lite cut about 11% of the words with roughly equal results. The larger cuts came from the earlier release of Max.

## Limitations

- Agentic flows are experimental. Fast has been run live on a few. Max for flows has only been tested with simulated models.
- Cant alone cannot guarantee an improvement.
- The runs show what happened on their cases, not how often a prompt will succeed elsewhere. Finding the cause of a failure still takes judgment.

## License

[MIT](LICENSE) | [Font licenses](docs/FONTS-LICENSE.txt)

[Release notes](RELEASE-NOTES.md) | [Changelog](CHANGELOG.md)

## Reading a prompt-proof

Update one Markdown book at overkill/prompt-proofs/proofs.md. Give each prompt version a section with Goal, Rules (Laws and Vetoes) and Proofs. Open each observation with one line naming the case, the rule and the verdict: the winner by name, no advantage, untested or unresolved. Preserve compact observations, their limits, gaps and counterexamples. Keep previous evidence under the version tested. Never transfer a verdict to a changed criterion. Keep requests, answers, blind keys, votes and case checks temporary. Report wins, ties, losses, BEST, token savings, calls and time separately. Show the cost of using a version apart from the cost of drafting, judging and retries. Prefer lower measured cost only on a quality tie with required behavior intact, and call that an efficiency win.
