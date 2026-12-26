# Scoring specification · v0.3 candidate

16Vibes describes how a person worked with a coding assistant during a selected period. A profile makes no claim about skill, productivity, psychology or future behavior. This document defines the design target for contributors. There is no released scorer. The numerical settings are a baseline for testing and have no empirical calibration yet.

[Profile key](profiles.md) · [Synthetic cases](cases.md) · [Decision records](../decisions/README.md)

## Inputs and boundaries

Default to the most recent 90 days. Support a user-selected interval or all available history. Never expand a selection silently. Report actual coverage, skipped records and known gaps. For a repeatable run, fix the selected sources, interval, reference time, date boundaries, normalized observations and rule version. The same inputs must give the same scores in any display language.

Adapters identify authorship, order and source context. Extraction assigns evidence. Scoring consumes that evidence without access to the filesystem, network, UI or a model. Keep parsing, scoring, base copy and rendering offline. No account, API key or telemetry is needed. Tags, achievements, Roast copy and optional agent commentary cannot change scores. Follow the [data handling requirements](../architecture/privacy.md), including consent and preview for any optional outgoing summary.

## What counts as evidence

A **goal** is an independently deliverable user outcome. A step advances a goal. A session is a storage container. One goal can span several sessions and a single session can contain several goals. An **event** is an observable user choice relevant to one axis. Use a local reason and source relationship to explain it without exposing raw input.

1. Separate user-authored requirements from assistant turns, tool output, injected context, quoted material, code and logs. Retain actual instructions around pasted content. A Markdown list may be a genuine request. Check negation and attribution before matching phrases. Never execute logged commands.
2. Identify events from the user’s words and the sequence of choices. Other roles can supply context. An automatic tool action or an agent’s own plan cannot establish a user preference. Missing evidence never counts toward the opposite pole.
3. Associate each event with a goal. Use **NEW** for a clear independent deliverable, **CONTINUE** for dependent steps or corrections and **UNKNOWN** for ambiguous boundaries. Neither elapsed time nor a new session establishes a new goal. Merge across sessions only with reliable continuity evidence.
4. Cap an uncertain group as one goal and flag the ambiguity. Preserve attributable events. For sensitivity checks compare plausible partitions. A single instruction spanning several goals can supply only one instance of the same decision. It cannot create multiple independent witnesses.

For example, adding, deleting and totaling items can all serve one shopping cart goal. Asking for each step separately changes handoff evidence. It does not create three opportunities to count the same storage choice.

## The four axes

The first letter in each pair is the left pole. Read the rows from top to bottom to form a code. Evaluate each independently. A message can support several axes only when there is a reason for each.

| Axis | Observation | Left evidence | Right evidence | Abstain when |
| --- | --- | --- | --- | --- |
| P/V | Starting a goal | **Plan**. Compare or design before implementation | **Vibe**. Try something to discover which direction to take | Only a generic request, a tool default or a missing opening is available |
| C/T | Who decides between viable alternatives | **Control**. The user chooses or reserves the choice | **Trust**. The user explicitly delegates the choice | Advice, routine approval, a mandatory constraint or an autonomous choice is all that appears |
| D/B | How the initial request describes the deliverable | **Detailed**. Volunteer specific conditions, scenarios, examples or acceptance criteria | **Brief**. Give a compact, self-contained goal with clear room to elaborate | Only an atomic edit, a reference to missing context or an acknowledgment appears |
| S/A | Handoffs for related work | **Stepwise**. Ask for intermediate review before continuing | **All at once**. Commission the whole outcome with one final handoff | Pauses come from tools, retries or the assistant alone |

### Timing and attribution

- **P/V** uses the user’s requested opening strategy. Before substantive execution, an explicit replacement supersedes the previous request. A later recovery plan does not rewrite the opening. A prototype used to choose a design supports V. A prototype delivered to an existing design alone says nothing about initial strategy.
- **C/T** measures authority within a specific choice. Track architecture, implementation, product, workflow and verification decisions for explanation and deduplication. Give the domains equal treatment. A person can choose storage and delegate layout in the same goal. Asking for a recommendation leaves ownership open.
- **D/B** combines unsolicited additions to the initial request before work starts. Keep answers to agent questions and later revisions separate. Consider context, use cases, behavior, constraints, examples, edge cases and acceptance tests. Count each condition once. Scope lists and coordination instructions alone do not increase detail. Raw length can be a weak cue only. Check meaning across languages. An unrecognized instruction is unknown.
- **S/A** follows the review schedule chosen by the user, even when the assistant offered the options. Replace a superseded instruction before execution. Retain both choices if the user changes strategy after a real handoff. A planning checkpoint alone does not establish how implementation will be delivered.

## From events to a score

For each axis, count each user choice once. Keep the strongest evidence for duplicate expressions of the same event. Grade evidence quality symmetrically. A clear choice and an equally clear delegation deserve equal weight.

| Grade | Weight | Treatment |
| --- | ---: | --- |
| Strong | 1 | Direct, unambiguous user choice |
| Medium | 0.5 | Attributable action with supporting context but less explicit evidence |
| Weak | 0 | No direct contribution. A separately specified pattern may use its observations once |
| Invalid | 0 | Exclude material that cannot represent a user choice |

No pattern promotion follows from repetition alone. Fixture grades are explicit. Automated grading rules still need validation.

For each goal sum the surviving left and right weights as `x` and `y`. Apply one shared cap per axis per goal, with no session cap.

```text
denominator = max(1, x + y)
goal_left   = x / denominator
goal_right  = y / denominator

L = sum(goal_left)
R = sum(goal_right)
E = L + R
left_share  = (L + α) / (E + 2α)    with α = 1
right_share = 1 - left_share
```

Two strong choices on opposite sides of a goal contribute 0.5 each. One medium observation alone retains its weight of 0.5. Smoothing pulls small samples toward the midpoint. Shares express observed tendencies, never a percentile or probability of correctness.

### Resolve each axis

1. Require `E ≥ 4`, at least three independent goals with reliable evidence and at least two distinct dates with evidence for this axis. Otherwise return `INSUFFICIENT`. With zero evidence display no percentage.
2. Compare the **unrounded** left share. At or above 55% select `LEFT`. At or below 45% select `RIGHT`. Strictly between them return `BALANCED`.
3. A selected side needs reliable support from at least two independent goals. If it lacks that support, return `INSUFFICIENT`. Count distinct sources of support even when an event spans multiple goals.

Retain the reason for every unresolved axis. Never round a score into a classification. Compare 40% and 60% as stricter cutoffs in evaluation only.

## From scores to a report

Use P/V, C/T, D/B, S/A in that order. A directed axis is LEFT or RIGHT. Render each other position as `?`.

| Directed axes | Report | Output |
| ---: | --- | --- |
| 4 | Complete | Four letters and one [named profile](profiles.md) |
| 3 | Partial | Three letters and one unresolved position. For balance show the two neighboring possibilities. For insufficient coverage explain the gap |
| 0–2 | Exploratory | Supported habits, balance, actual coverage and verified observations. No single character |

Show the group whenever the first two axes are directed. Thus `PC??` has a group while `?TBS` does not. Balance can be a meaningful result even with extensive evidence. Additional history is an option for sparse coverage only.

### Explain sensitivity separately

Show evidence weight, supporting goals and dates alongside the tendency. For a directed result, remove each contributing goal in turn and recompute the unrounded direction using the same cutoffs. Report the fraction retaining the original direction. A change to balance counts as a change. Check minimum coverage on the full sample and report any loss of eligibility separately. Repeat by session where provenance permits. These checks do not veto the result or estimate long-term stability.

Candidate display bands, with each lower bound inclusive, are slight at 55%, clear at 65% and strong at 80%. After the coverage gates pass, evidence bands start at 4, 10 and 25 units. Retention below 80% is sensitive, from 80% moderately stable and from 95% stable. Do not claim stability when the check cannot be evaluated.

## Limits before implementation

Adapters still need to establish which provenance, timing and continuity signals survive in each tool. Exact date handling, how to allocate a shared event across goals, unresolved changes after work starts and automated language rules need explicit, versioned decisions. Avoid guessing missing chronology or multiplying evidence. The [case suite](cases.md) specifies known inputs and expected outputs separately from language recognition.
