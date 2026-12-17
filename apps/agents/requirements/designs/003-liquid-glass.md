---
type: design
---

# Agents in Liquid Glass

**Status: proposed, 15 December 2026, ready for UX review and testing. Not approved.** The [approved OS 27 baseline](approved.md) still governs the port until the product owner approves this design in [NEOC-580](https://flying-dice.atlassian.net/browse/NEOC-580). The stories keep their approved criteria; the changes this design would make to them are listed under [Proposed story changes](003-liquid-glass-design.md#proposed-story-changes). The brief for reviewers and testers is [design 004](004-liquid-glass-brief.md).

This is a redesign of the whole Agents window around Liquid Glass, iOS and iPadOS 27's material for controls. Build the iOS app using the [entry point and instructions](../prototype/AgentsGlass.swift) together with the [model](../prototype/AgentsGlassEngine.swift), [views](../prototype/AgentsGlassViews.swift), [composer](../prototype/AgentsGlassComposer.swift), [forms and navigation](../prototype/AgentsGlassForms.swift) and [self-tests](../prototype/AgentsGlassChecks.swift). Every simulator capture in this packet is a screenshot of the prototype running in the iOS 27.2 simulator (iPhone 17, iPad Pro 13-inch (M5), iPad mini (A20 Pro)). None was drawn, mocked up or captured from the web app.

The revised build passed 230 native self-tests and 10 simulator UI cases ([Verify](#verify)).

## Contents

- [How it was designed: discover, define, develop](003-liquid-glass-design.md#how-it-was-designed-and-what-the-evidence-is-worth)
- [The design: iPhone, iPad, parts and resizing](003-liquid-glass-design.md#the-design)
- [States](#states)
- [The Fleet variant (story 020)](#the-fleet-variant-story-020)
- [Proposed story changes](#proposed-story-changes)
- [Verify](#verify), [External review](#external-review), [Handoff specs for Framework7](#handoff-specs-for-framework7) and [Known limits and decisions needed](#known-limits-and-decisions-needed)

## States

The [states matrix](003-liquid-glass-states.md#states) pairs 122 original phone and iPad captures in light and dark. [Round 4](003-liquid-glass-review.md#verify) adds two phone captures showing Stop during provider failures. [Download all 122 PNGs as a ZIP](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-agents/-/archive/725b5bb07245b7c528af4e6be11a962f0d20e5b9/neocloud-agents-725b5bb07245b7c528af4e6be11a962f0d20e5b9.zip?path=requirements/designs/images/glass).

## The Fleet variant (story 020)

Rationale, path, comparison, launch states and decisions for the remote-only release: [The Fleet variant](003-liquid-glass-design.md#the-fleet-variant-story-020).

## Proposed story changes

The story and NFR wording this design would change if approved: [Proposed story changes](003-liquid-glass-design.md#proposed-story-changes).

## Verify

Verification rounds, contrast tables and captures: [Verify](003-liquid-glass-review.md#verify).

## External review

Independent and MR review findings with dispositions: [External review](003-liquid-glass-review.md#external-review).

## Handoff specs for Framework7

Framework7 Svelte component mapping and web fidelity checks: [Handoff specs](003-liquid-glass-review.md#handoff-specs-for-framework7).

## Known limits and decisions needed

Open decisions for the product owner and untested areas: [Known limits and decisions needed](003-liquid-glass-review.md#known-limits-and-decisions-needed).
