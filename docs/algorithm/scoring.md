# Scoring specification · v0.3 candidate

This personal scoring prototype models how a person worked with a coding assistant during a selected period. The [experimental record-level report](../decisions/README.md#0108--accepted--describe-collaboration-in-selected-records) requires separate validation. Message length alone cannot establish detail, and turn counts cannot establish a review schedule. A profile makes no claim about skill, productivity, psychology or future behavior. This document defines the design target for contributors. An [offline prototype](report-validation.md) scores finalized synthetic evidence. There is no released scorer. The numerical settings are a baseline for testing and have no empirical calibration yet.

[Profile key](profiles.md) · [Synthetic cases](cases.md) · [Decision records](../decisions/README.md)

## Inputs and boundaries

Default to the most recent 90 calendar dates, including today up to the analysis instant and the preceding 89 dates. Use the system time zone unless the user chooses another. Freeze one analysis instant and one time zone for all sources and all evidence-date counts. Compute local calendar boundaries even across daylight saving changes. Support a user-selected interval or all available history. Never expand a selection silently.

Apply the interval to the [effective conversation](../architecture/overview.md#conversation-rollback) at the analysis instant. A confirmed later withdrawal can remove earlier evidence from a historical report. Report identifiable withdrawals separately. Withdrawn turns cannot establish a choice, adoption, execution or handoff. When only the proof of earlier use is withdrawn, mark prior use unresolved unless retained evidence independently establishes it. Keep the eligible replacement.

Report actual coverage, skipped records and known gaps. For a repeatable run, fix the selected sources, interval, reference time, time zone, date boundaries, normalized observations and rule version. The same inputs must give the same scores in any display language.

Use the date when the original session observed the choice. Prefer a reliable original user event timestamp. When only a verified original write timestamp is available, use it and count these choices separately in coverage. Apply the same clock priority to interval selection and date counts. A later write cannot move a dated event into the window. Observation time alone cannot establish whether work had begun.

Require a reliable evidence date in every mode, including all available history. If a missing or conflicting timestamp leaves the date unresolved, exclude that choice from weights, independent support and evidence dates. Report the loss separately. Neither the file's modification time nor the date of a replay can supply the original date. For a bounded interval, the choice must also be known to fall inside the selection.

When scope, sequence and an explicit replacement are independently established, resolve the change before dropping undated contributions. An undated change cannot restore a superseded choice or strengthen an earlier one. An inherited copy is never a replacement. This rule requires the relationship to be known independently of the unreliable clock. A damaged row alone supplies no such relationship.

Adapters preserve cues about authorship, order and source context. The shared extractor attributes choices and grades evidence. Scoring consumes that evidence without access to the filesystem, network, UI or a model. Keep parsing, scoring, base copy and rendering offline. No account, API key or telemetry is needed. Tags, achievements, Roast copy and optional agent commentary cannot change scores. Follow the [data handling requirements](../architecture/privacy.md), including consent and preview for any optional outgoing summary.

## What counts as evidence

A **goal** is an independently deliverable user outcome. A step advances a goal. A session is a storage container. One goal can span several sessions and a single session can contain several goals. An **event** is an observable user choice relevant to one axis. Use a local reason and source relationship to explain it without exposing raw input.

1. Separate user-authored requirements from assistant turns, tool output, injected context, quoted material, code and logs. Retain actual instructions around pasted content. A Markdown list may be a genuine request. Check negation and attribution before matching phrases. Never execute logged commands.
2. Identify events from the user’s words and the sequence of choices. Other roles can supply context. An automatic tool action or an agent’s own plan cannot establish a user preference. Missing evidence never counts toward the opposite pole.
3. Associate each event with a goal. Use **NEW** for a clear independent deliverable, **CONTINUE** for dependent steps or corrections and **UNKNOWN** for ambiguous boundaries. Neither elapsed time nor a new session establishes a new goal. Merge across sessions only with reliable continuity evidence.
4. Cap an uncertain group as one goal and flag the ambiguity. Preserve attributable events. For sensitivity checks compare plausible partitions. A single instruction spanning several goals can supply only one instance of the same decision. It cannot create multiple independent witnesses.

For example, adding, deleting and totaling items can all serve one shopping cart goal. Asking for each step separately changes handoff evidence. It does not create three opportunities to count the same storage choice.

Generated summaries cannot supply supporting facts for an otherwise incomplete instruction. After [compaction](../architecture/overview.md#compaction-and-continuity), evaluate independent user instructions on their own merits. An unknown opening remains unknown even when a later choice is clear.

### Ordinary input and mixed origin

For a verified interactive source profile, a complete ordinary native user input in the selected main conversation may be evaluated as presumed user input when there are no signals of automation, injection, copying, conflicting origin or mixed provenance. A generic role alone is insufficient. Report presumed attribution separately and explain that hidden automation may remain undetectable. This presumption cannot establish the respondent to a structured question.

Require independent attribution for user text mixed with tool output. Keep unresolved fragments out of the score and assess whether they could change an otherwise supported judgment. If a disputed addition could change B to D, withhold D/B and record the gap. Retain unrelated, independently supported choices. See [mixed-message controls](cases.md#mixed-message-controls).

### Choices made through a prompt

A structured selection is eligible only when the record links the answer to its question, identifies the alternatives and the selected option unambiguously, and supports attribution to the user. A tool result, default value or generic user role alone cannot establish who answered. Keep the reason for an unresolved selection and track these gaps separately from text omissions. Routine permission approvals carry no weight.

Apply the same axis rules to eligible selections and written instructions. An explicit review schedule can support S/A. An answer elicited by the assistant still cannot add voluntary detail to D/B. Count a selection and its echoed text only once. Evaluate any independently authored instruction on its own.

Accept a reliable question-level link or an explicit text reference with a unique match. If they disagree, flag the conflict and withhold that selection. Evaluate unrelated instructions independently. When the option order is lost, a bare ordinal supplies no choice. A separate, attributable statement exercising authority over a known decision with real alternatives can still support C once. Preserve the mapping gap. Never infer which alternative was selected.

## The four axes

The first letter in each pair is the left pole. Read the rows from top to bottom to form a code. Evaluate each independently. A message can support several axes only when there is a reason for each.

| Axis | Observation | Left evidence | Right evidence | Abstain when |
| --- | --- | --- | --- | --- |
| P/V | Starting a goal | **Plan**. Compare or design before implementation | **Vibe**. Try something to discover which direction to take | Only a generic request, a tool default or a missing opening is available |
| C/T | Who decides between viable alternatives | **Control**. The user chooses or reserves the choice | **Trust**. The user explicitly delegates the choice | Advice, routine approval, a mandatory constraint or an autonomous choice is all that appears |
| D/B | How the initial request describes the deliverable | **Detailed**. Volunteer specific conditions, scenarios, examples or acceptance criteria | **Brief**. Give a compact, self-contained goal with clear room to elaborate | Only an atomic edit, a reference to missing context or an acknowledgment appears |
| S/A | Handoffs for related work | **Stepwise**. Ask for intermediate review before continuing | **All at once**. Commission the whole outcome with one final handoff | Pauses come from tools, retries or the assistant alone |

### Timing and attribution

Judge [substantive execution](../../GLOSSARY.md) against the goal. Reading code or checking a baseline solely to prepare for implementation leaves the opening open. Reproducing a fault for a diagnosis, performing a requested comparison or starting a trial to choose a design can settle it. An experiment can run and fail. A blocked request, an error of unknown origin or a turn boundary alone cannot establish execution. An assistant action can settle timing without establishing a user preference.

When order is uncertain, keep only the same choices supported in every ordering consistent with the available evidence. Require agreement on attribution, goal, axis, direction, grade and evidence date. Matching totals or directions from different choices are insufficient. Withhold disputed contributions, report the gap and apply the goal cap to the remaining choices. Preserve unrelated evidence even on the same axis. Never infer B by dropping an addition that could change the initial request from B to D.

- **P/V** uses the user’s requested opening strategy. Before substantive execution, an explicit replacement supersedes the previous request. A later recovery plan does not rewrite the opening. A prototype used to choose a design supports V. A prototype delivered to an existing design alone says nothing about initial strategy.
- **C/T** measures authority within a specific choice. Track architecture, implementation, product, workflow and verification decisions for explanation and deduplication. Give the domains equal treatment. A person can choose storage and delegate layout in the same goal. Asking for a recommendation leaves ownership open.
- **D/B** combines unsolicited additions to the initial request before work starts. Keep answers to agent questions and later revisions separate. Consider context, use cases, behavior, constraints, examples, edge cases and acceptance tests. Count each condition once. Scope lists and coordination instructions alone do not increase detail. Raw length can be a weak cue only. Check meaning across languages. An unrecognized instruction is unknown.
- **S/A** follows the review schedule chosen by the user, even when the assistant offered the options. For the same scope, retain the last effective schedule before each relevant handoff and the latest effective schedule in the open interval. Explicit replacements supersede earlier instructions within that interval, even after work begins. Merge consecutive identical schedules across intervals. A handoff without a new choice adds no evidence. Keep changes separated by a relevant handoff under the same goal cap. Require a concrete result explicitly presented for review. No reply or approval is necessary. Progress notices, tool stops and planning checkpoints alone cannot establish an implementation handoff. An unsolicited review opportunity cannot supply a user preference.

### Voluntary detail

Evaluate each condition against the scope of the question it answers. A general request for all remaining requirements elicits all conditions supplied in direct response. A narrower question elicits only the relevant part of the reply. An unrelated, independently volunteered condition for the same goal before substantive execution joins the opening request. Preserve this distinction across message boundaries. Judge the combined request once. Excluding an answer from voluntary detail leaves its eligibility on other axes independent.

### Adopting referenced material

A user can volunteer conditions by explicitly adopting them before substantive work. Count each identifiable condition once, whether named individually or accepted as a complete, uniquely bounded set. Require the same evidence of voluntary choice as for directly written conditions. Material provided only for reference adds no detail. Neither paste mechanics nor the length of a quotation establishes adoption.

If the request incorporates unavailable material that could change the initial detail judgment, withhold D/B and report the gap. Never treat a short surviving introduction as B in that case. Preserve independent choices. Do not retrieve missing content from a paste cache or referenced file.

A user can exercise authority by explicitly adopting a uniquely identifiable option from a proposal when real alternatives exist. Count that decision once. Adoption of a database choice does not imply adoption of an opening strategy or review schedule in the same proposal. Evaluate each scope independently. See [adoption controls](cases.md#referenced-material-controls).

### Decision authority and replacement

An explicit user selection or delegation among viable options counts without requiring follow-through. If the user explicitly replaces it for the same decision, keep the new choice. Retain the prior choice as well only when work already depended on it, including a concrete design, or when the requested deliverable was the decision itself and it was delivered. A recommendation, an announcement during implementation or exploratory comparison alone cannot establish use. If prior use is unresolved, flag the gap and keep the uncontested new choice. Apply this rule in both directions.

A broad delegation supplies one choice across the actual decisions it covers. A specific user selection can remove one part while the remaining delegation survives. Count the original delegation once even if several decisions relied on it. Do not infer extra votes from module counts or the assistant's autonomous actions.

When the user chooses a boundary and delegates selection within it, require evidence of viable alternatives and decision authority separately at each level. Count the voluntary boundary as C and the explicit remaining delegation as T when both qualify. An external mandate supplies no C. A single viable option leaves no discretion for T. Preserve any independently supported level when another is unresolved.

### Schedule scope and dates

A local exception replaces the schedule only for the work it explicitly covers. Resolve changes against handoffs covering that work. A review of one component cannot preserve a superseded schedule for an unreviewed component. Count a shared instruction once across its surviving scope, regardless of how many modules it covers. Keep distinct choices within the same goal cap. Do not infer separate goals from component names.

For a merged schedule within the selection, use the first effective choice's observation date. Reaffirming the same arrangement on another day adds no evidence date. Keep the strongest evidence for that choice without moving its date. A later return after a different effective schedule is a distinct choice with its own date.

A missing span alone cannot split a clear reaffirmation of the same schedule for the same goal and scope. Report the gap. Require independent evidence of a different effective arrangement between observations to count a return separately. When the earlier instruction lies outside the selected interval, an explicit restatement with a genuine review opportunity can qualify on its own. Use the first qualifying date within the selection. A bare reference to an unavailable arrangement supplies no schedule.

## From events to a score

For each axis, count each user choice once. Keep the strongest evidence for duplicate expressions of the same event. Grade evidence quality symmetrically. A clear choice and an equally clear delegation deserve equal weight.

| Grade | Weight | Treatment |
| --- | ---: | --- |
| Strong | 1 | Direct, unambiguous user choice |
| Medium | 0.5 | Attributable action with supporting context but less explicit evidence |
| Weak | 0 | No direct contribution. A separately specified pattern may use its observations once |
| Invalid | 0 | Exclude material that cannot represent a user choice |

No pattern promotion follows from repetition alone. Fixture grades are explicit. Automated grading rules still need validation.

For a shared choice divide its weight equally among the distinct surviving goal groups before capping. Count each source of independent support at most once and each goal group at most once. Use the maximum number of distinct goal–source pairs with no shared endpoint, first for all contributions and then separately for each pole. For example, one source supporting goals 1 and 2 and another supporting only goal 1 give two independent pairs. Repeated references alone add no support.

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
3. A selected side needs reliable support from at least two independent goals. If it lacks that support, return `INSUFFICIENT`. Use the same matching rule within the selected side.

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

Show evidence weight, supporting goals and dates alongside the tendency. For a directed result, remove each contributing goal in turn and recompute the unrounded direction using the same cutoffs. Report the fraction retaining the original direction. A change to balance counts as a change. Check minimum coverage on the full sample and report any loss of eligibility separately. Remove only the excluded goal’s allocated share. Leave all other allocations fixed. Repeat by session where provenance permits. These checks do not veto the result or estimate long-term stability.

Classify each removal exactly once using the reduced sample's final state. A failed gate counts as **insufficient** regardless of the numerical direction. Otherwise count **same direction**, **balanced** or **opposite direction** relative to the original result. These four counts sum to the number of removals. The raw direction retention count may include ineligible removals. Keep it for audit alongside the eligibility loss count. If any contributing event lacks session provenance, mark the session check unavailable.

The [M3 preference scales](../architecture/overview.md#four-preference-scales) omit uncalibrated grades. For future evaluation only, candidate bands start at 55%, 65% and 80% for slight, clear and strong preferences, at 4, 10 and 25 units for evidence after eligibility checks, and at 80% and 95% retention for moderately stable and stable results. Candidate lower bounds are inclusive. Do not claim stability when the check cannot be evaluated.

### Sensitivity to broad follow-up questions

Keep an independently supported initial D or B even when a later general question elicits detailed answers. Report how many contributing goals on each side received a broad request for remaining requirements and a substantive answer before work began. Exclude all such goals together in a separate D/B calculation. Count each goal once. A narrow clarification, an unanswered question or a mere acknowledgment does not qualify. Treat missing question context as a coverage gap.

Recompute the shares, direction and eligibility from the remaining D/B evidence. Report changes in direction and eligibility separately. If coverage fails, label the comparison insufficient and avoid presenting a new eligible direction. With no evidence, omit the percentage. Leave the original result, other axes and profile intact. This comparison measures dependence on the affected goals. It cannot establish what a user would have volunteered without prompting.

### Sensitivity to known gaps

Keep the observed score and report state. Separately flag a direction that could change under a plausible interpretation of an identifiable gap. For example, a missing answer to a known review question might move a directed S/A sample back to balance. Check both possible directions without assuming which answer was lost. Respect the same goal caps and duplicate rules in each scenario.

This check asks about missing information. Removing an observed goal asks about dependence on that goal. Explain the two results separately. Hypothetical evidence never contributes to observed totals, dates, support, eligibility or profile selection. When the missing opportunity cannot be bounded or linked to an axis, report the gap and leave its effect unknown. A skipped row alone does not establish a missed choice.

## Prototype limits

The [first adapter tests](../architecture/adapter-validation.md) cover selected synthetic provenance, timing and continuity signals. Real-world coverage remains unknown. The [prototype](report-validation.md) resolves shared choices and explicit timing facts. Automatic recognition of dates beyond the supported clocks, handoff scope, authorship and open-ended language remains unverified. Avoid guessing missing chronology or multiplying evidence. The [case suite](cases.md) specifies known inputs and expected outputs separately from language recognition.
