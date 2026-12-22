# Bridge-eval

When an agent finishes a task, what tells you the system worked? A passing result can hide a missing review, an unnecessary retry or a check that would pass the wrong answer.

Bridge-eval helps you find those gaps, repair the system and repeat the same trial. Every attempt stays available for comparison.

## Start an evaluation

Give [the starter](core/bridge-eval/start.md) to your maintainer agent and name the system you want to evaluate. Use Node 22 or newer. No dependencies are required.

1. The maintainer inspects the system and prepares a small set of trials.
2. You run one starter in a clean project and bring the audit back.
3. The maintainer checks the evidence, archives passing cases and repeats repaired cases.
4. A final trial checks whether consolidation kept the same protection.

Before each task, the tested agent checks what the instructions say about its environment. It adapts when they are wrong and stops when a real requirement is missing.

Bridge-eval also supports a folder handoff between sessions and an experimental automated runner. Choose backend, full-stack or custom tasks and confirm the models, workspace and limits before launch. You control project trust, permissions and acceptance. Keep generated trial records private.

[Maintainer instructions](core/bridge-eval/README.md) · [Evaluation guide](core/bridge-eval/GUIDELINES.md) · [Example plan](core/bridge-eval/bridgecode.json)

The example assumes a separate Bridgecode checkout. Adapt its paths before use. To verify the evaluator, run `node --test` inside `core/bridge-eval`.
