# Bridge-eval

When an agent finishes a task, what tells you the system worked? A passing result can hide a missing review, an unnecessary retry or a check that would pass the wrong answer.

Bridge-eval helps you find those gaps, correct them and prove the correction. New agents get the same request a real user would make: one with today's version, one with the corrected version and one with nothing, so you can see what your system adds over the model alone.

## Start

Give [the starter](core/bridge-eval/start.md) to a strong agent and tell it what you want. Use Node 22 or newer and Git. No dependencies are required.

| Say | To |
|---|---|
| `--prompt-optimization` | evaluate a prompt you have, correct it or make it shorter |
| `--prompt-design` | rethink a prompt, or create one from an idea |
| `--flow-optimization` | evaluate, correct or make cheaper a conversation or a project where an agent works |
| `--flow-design` | rethink one of those, or create it from an idea |

Each one runs on one realistic case. Add `--full` to look for a version that works for two very different ones. You can also ask to test one part of a system, audit a whole one or document it.

The agent works by itself on copies and comes back once, with the outputs, the changes and its recommendation. Nothing you use changes, and nothing is published, without your approval. Permissions always wait for you. Keep generated trial records private.

[Maintainer instructions](core/bridge-eval/README.md) · [Evaluation guide](core/bridge-eval/GUIDELINES.md) · [Example plan](core/bridge-eval/bridgecode.json)

The example assumes a separate Bridgecode checkout. Adapt its paths before use. To verify the evaluator, run `node --test` inside `core/bridge-eval`.

Bridge-eval includes [Overkill](https://github.com/LycurgusxLycurgus/overkill), under its own [license](core/overkill/LICENSE), in `core/overkill`.
