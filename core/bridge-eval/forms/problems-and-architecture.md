# <System> · Problems & Architecture

**<version>** · <date> · <as built, or design> · **<fundamental, or derived from <parent> by changing <one thing>>**

<The questions this document answers, in two or three sentences.> The [core flow](<path>) explains how the work proceeds, step by step.

# A · The whole

## A.1 <The common difficulty, as a question?>

<The difficulty as anyone would recognize it, without this system's words.>

<The usual cure, and why it is not enough.>

**The central choice.** <What this system does differently, what it costs, and how a reader would recognize that it worked.>

## A.2 The architecture in one view

```text
<One large drawing: who decides, what each part holds, what crosses each
boundary and in which direction, and where the result is seen.>
```

<The boundaries that matter most, and why.>

**One decision, end to end.** <One real decision followed through the parts, from the request to its effect.>

## A.3 Problem map

Ordered by how much is lost when the problem is not solved.

| | Fundamental problem | Principle | Where it lives |
|---|---|---|---|
| P1 | <...> | <...> | <...> |

## A.4 Concept index

[<Term>](#p1) · <...>

# B · Fundamental problems

<a id="p1"></a>
## P1 · <The failure, in ordinary words>

**Problem.** <What fails, when, and what a person loses. If a model causes it, what in the model does.>

**Principle.** <The choice that prevents it, why it works, what it costs and when it stops helping.>

**Mechanism.** <Who does what, with which part, on what input, and what the reader would see happen.>

```text
<A small drawing, when the relationship is easier to see than to read. Otherwise remove this block.>
```

**Limits.** <The success that would mislead, and what still gets through.> [E1](#e1)

# Architecture and solutions

## From problem to effect

| Problem | What carries it | What it changes | What can still fail |
|---|---|---|---|
| [P1](#p1) | <...> | <...> | <...> |

## How the parts share the work

```text
<The record or state that several problems share: who writes it, who reads it, for what.>
```

- **What stays valid, and until when.** <...>
- **Where authority changes hands.** <...>
- **What cost is avoided.** <...>

# C · Translating an existing rule set

<How to decide whether a rule moves to another system.>

| A rule | The failure behind it | What it becomes here |
|---|---|---|
| <...> | <...> | <...> |

# D · Reference and evidence

## D.1 The technology

| Part | What it is |
|---|---|
| <...> | <...> |

**Would a rewrite help?** <Yes or no, from where the time and the errors really come from.>

## D.2 The files

```text
<path>      <what it holds>
```

## D.3 The records

<Each stored form with its fields, how it is saved, recovered and carried to a new version.>

## D.4 What is refused

| Command or action | Refuses | Until |
|---|---|---|
| <...> | <...> | <...> |

## D.5 <Each other contract needed to rebuild the system>

# E · Where it goes next

What is known about future work, separate from current behavior.

## E.1 Known weaknesses

| Weakness | Now | Target |
|---|---|---|
| <...> | <...> | <...> |

## E.2 The order

1. <What comes first, and why.>

# F · Evidence register

Marks: [real run] an agent on a whole request · [test] a program or a guard used directly · [simulation] a participant or an input supplied by the tester · [owner] a decision of the owner · [conjecture] reasoned, not observed. Marks combine.

<a id="e1"></a>
**E1 · <Claim>.** [<mark>] <What was observed, in which version and conditions.> *Limit:* <what it does not show.>
