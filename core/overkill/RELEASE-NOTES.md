# Overkill 0.2.1 beta: See if your agent remembers tomorrow

### Find out what it forgets before you do

Your agent does good work today. Tomorrow you open a new conversation, and it asks again what you already settled, or leaves out what you had put off.

Now [Fast for flows](https://github.com/LycurgusxLycurgus/overkill/blob/v0.2.1-beta/fast-flow.txt) closes the conversation and comes back in a new one. The agent knows only what its own instructions made it keep. You see what it recovered, what it forgot and which instruction to change.

**[Try it](https://github.com/LycurgusxLycurgus/overkill/blob/v0.2.1-beta/fast-flow.txt) by pasting it into your agent followed by your instructions.**

### Know why it worked

A flow can give you the right result by luck. Each rule is now judged by what it protects:

| | Asks |
|---|---|
| **Direction** | Did it find what matters to this person? |
| **Continuity** | Could a new conversation go on from there? |
| **Correction** | Could what you said, or what the work showed, change it? |

So you can see when you got what you wanted only because you repeated yourself. A single line that does all three counts as much as a long manual.

### Pay only for what changed

A small correction no longer repeats the whole trial. Fast starts where the change could first matter and keeps the rest. It tells you what it tried now and what it carried over.

### Before you start

- Flows are experimental. Trying a project takes at least two conversations of your agent for each version.
- If you call `fast-flow.mjs` from your own code, a project now needs `fresh()` in what `open` returns. [See how](https://github.com/LycurgusxLycurgus/overkill/blob/v0.2.1-beta/OVERKILL.md#fast-for-agentic-flows).
- Prompts work as before.

### Changelog

- A flow is a conversation or a project by what it promises, whether it is one text or several files.
- Max for flows does all this with two different people.
- A difference the person would never meet no longer counts as a failure.
- Work your agent commits by itself is judged too.
