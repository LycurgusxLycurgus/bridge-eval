# Quantum mechanics

The hard part of quantum mechanics is that it breaks a rule that seems too obvious to question: **if something can happen in two ways, having both ways available should make it more likely, or at least not less.** In nature, opening a second way can stop the thing from happening altogether.

## An experiment

A *beam splitter* is a half-silvered mirror. Send light at it and half goes through and half reflects. Send a single photon (the smallest packet of light) at it, put a detector on each side, and only one detector clicks, each with 50% probability.

Now remove those detectors. Use ordinary mirrors to steer the two paths back together at a *second* beam splitter, and put detectors D1 and D2 after that:

```
             ┌──────── upper path ────────┐
photon ──> splitter 1                splitter 2 ──> D1 or D2
             └──────── lower path ────────┘
```

You might reason that the photon takes one path or the other, reaches the second splitter, and again goes either way. So D1 and D2 should each click half the time.

But with the paths carefully matched, **D1 clicks every time and D2 never does.** Yet if you block the lower path, D2 starts clicking. Having the lower path open was somehow *preventing* clicks at D2.

## The rule that explains it

Quantum mechanics assigns each way of reaching a result a number called an **amplitude**. Unlike a probability, an amplitude can be negative. (In general it is a complex number, which you can picture as an arrow that can point in any direction.) The rules are:

1. If there are several ways to reach the same final situation, **add their amplitudes**.
2. Then **square the size of the total** to get the probability.

Each splitter multiplies the amplitude by about 0.71 (which is 1/√2) for each exit. To conserve total probability, one of the four routes through a splitter must also pick up a minus sign. Here it is the route from the lower path to D2.

| Final result | Via upper path | Via lower path | Total | Probability |
|---|---|---|---|---|
| D1 | +½ | +½ | 1 | 100% |
| D2 | +½ | −½ | 0 | 0% |

The two ways of reaching D2 cancel. This is **interference**. Water waves do it too, when a crest meets a trough. The difference is that a water wave spreads its energy around, while a photon is always detected as one whole click. The thing that is interfering is the amplitude, which governs where that click can occur.

A state in which amplitude is present for both paths is called a **superposition**. It is not the same as "the photon is on one path and we don't know which." That would give 50/50, which is not what happens.

## Why watching changes things

Suppose something records which path the photon took, even a single atom that gets disturbed on the lower path. Now "D2 via upper, atom undisturbed" and "D2 via lower, atom disturbed" are **different final situations**. Rule 1 says you only add amplitudes for the same final situation, so these no longer cancel. You square each and then add: ¼ + ¼ = 50% for D2, and likewise for D1.

No conscious observer is needed. What matters is that the information exists somewhere in the physical world. The photon and atom are now **entangled**: they have one joint state that can't be split into a separate state for each. Large objects constantly leave such records in their surroundings, which is the main reason you don't see a chair interfering with itself. This process is called *decoherence*.

## Where else this leads

The same amplitudes, spread over positions, form a **wavefunction**, which changes over time according to the **Schrödinger equation**.

- **Energy levels.** An electron bound in an atom has a wave that is confined. Only certain wave patterns persist steadily, somewhat as a guitar string supports only certain notes. So only certain energies are allowed. (Unlike a string, the wave is not a material thing vibrating.)
- **Uncertainty principle.** A particle's momentum is tied to its wavelength. A wave with one precise wavelength is spread out in space, and making a narrow pulse requires mixing many wavelengths. So no state has both a sharp position and a sharp momentum. This isn't merely clumsy measurement.

## What is still argued about

The rules above predict experiments extraordinarily well. What happens when you get one particular click is disputed. Some hold that the wavefunction really collapses, others that every outcome occurs in separate branches, others that the wavefunction describes our information, or that hidden variables guide the particle. This is called the **measurement problem**.

## Try it yourself

In the original setup, you slip a piece of glass into the lower path that delays the wave by exactly half a wavelength, which flips the sign of its amplitude. Which detector clicks?

<br>

**Answer:** D2, every time. The D1 amplitudes become ½ − ½ = 0, and the D2 amplitudes become ½ + ½ = 1. The glass absorbs nothing, yet it completely changes the outcome, because it changes how the two ways combine.
