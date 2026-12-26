# Bridge-eval

When an agent finishes a task, what tells you the system worked? A passing result can hide a missing review, an unnecessary retry or a check that would pass the wrong answer.

Bridge-eval helps you find those gaps, correct them and prove the correction. New agents get the same request a real user would make: one with today's version, one with the corrected version and one with nothing, so you can see what your system adds over the model alone.

## Start

Give [the starter](core/bridge-eval/start.md) to a strong agent and tell it what you want. Use Node 22 or newer and Git. No dependencies are required.

| Say | To |
|---|---|
| `--prompt-correction` | find out if a prompt makes the model work better than it does alone, and correct it |
| `--feature` | test one behavior or part of a system, and correct it |
| `--full` | evaluate a whole agentic system |
| `--optimize` | get the same result, or a better one, from less |
| `--create` | design a new agentic system, or document one that exists |

The agent works by itself on copies and comes back once, with the outputs, the changes and its recommendation. Nothing you use changes, and nothing is published, without your approval. Permissions always wait for you. Keep generated trial records private.

[Maintainer instructions](core/bridge-eval/README.md) · [Evaluation guide](core/bridge-eval/GUIDELINES.md) · [Example plan](core/bridge-eval/bridgecode.json)

The example assumes a separate Bridgecode checkout. Adapt its paths before use. To verify the evaluator, run `node --test` inside `core/bridge-eval`.
