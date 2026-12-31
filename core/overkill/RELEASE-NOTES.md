# Overkill 0.2.0 beta: Fix a prompt, or a whole conversation, from the text alone

### Bring your prompt and get back one that works

You have a prompt that almost works. You know the result is off, but not which line to blame, so you add another warning and hope.

Now you paste the prompt and nothing else. Fast prepares a realistic case, uses your prompt on it and finds the decision that went wrong. Then it corrects that decision and leaves alone what already works. If your own rules get in each other's way, it rethinks the prompt and asks you only what it cannot decide for you.

**[Try Fast](https://github.com/LycurgusxLycurgus/overkill/blob/v0.2.0-beta/fast.txt) by pasting it into your agent followed by your prompt.**

### Fix the whole conversation, not only the first answer

Some work takes many turns: an assistant that asks before it writes, or an agent that follows your project's instructions and saves files. A good first answer tells you little about how it ends.

[Fast for flows](https://github.com/LycurgusxLycurgus/overkill/blob/v0.2.0-beta/fast-flow.txt) has a simulated person use your flow from start to end. It reads the conversation, the commands and the files that changed, and corrects the instructions or the code behind the problem.

### Start from an idea

You can describe what you want and get the prompt or the flow written for you. When a choice changes the result, you get the question with an example and a recommendation before anything is written.

### Pay for fewer words without losing what works

A prompt that already does its job is only shortened. The shorter version is compared with yours and used on the same case. If anything important is lost, you keep yours.

### Serve two very different people with the same text

Max prepares two contrasting cases and looks for one edit that works for both. A gain in one can never hide a loss in the other. Use it for prompts and flows you will reuse, because it takes many more model calls.

### Before you start

- Paste the text files into any capable agent, or call the `.mjs` files from your own code with Node 22 or newer and your own way to call models.
- Your original stays in place until you approve a replacement.
- Fast replaces Lite. The earlier Lite stays available in the 0.1.5 beta.
- Flows are experimental. Max for flows is new and has only been tested with simulated models.

### What can one correction do?

The instructions of one project where an agent works, before and after Fast:

| | Before | After one correction |
|---|---:|---:|
| Obligations kept | 12 of 19 | **19 of 19** |
| The person got the result | No | **Yes** |
| Tokens the agent used | 26,278 | 26,585 |

**Every obligation kept, for almost the same cost.**

Measured once, with one simulated person and GPT-6.1 Terra as the agent. It shows what a correction can do, not how often it will.

### Changelog

- Fast corrects, redesigns, shortens or creates a prompt on one realistic case, which it can prepare itself.
- Fast for flows does the same with a conversation or the files of a project.
- Max works on two contrasting cases and repairs the best version while there is a different repair to try.
- Max for flows does the same with two different people.
- Prompts that improve other prompts can be tested with the ones they improve.
- Every change is judged against the goal and the rules of the original, one by one.
- Seven tested prompts are included to try with prompts that improve others.
