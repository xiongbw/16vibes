# Offline report prototype

The [scoring rules](scoring.md) describe observed collaboration during a selected period. Version `0.3-m3.1` implements exact scoring on finalized events. Its settings have no empirical calibration. The current transcript profiles establish **no human attribution**. A named result is available only in the clearly labeled synthetic demonstrations.

## Local command

Use Node.js 22.20.0 and pnpm 11.22.0 with the committed lockfile. With cached dependencies, run from the checkout.

```sh
pnpm install --offline --frozen-lockfile --ignore-scripts
pnpm typecheck
pnpm test
node dist/src/cli.js demo complete
node dist/src/cli.js demo partial --lang zh-CN
node dist/src/cli.js demo balanced
node dist/src/cli.js demo sparse --json
node dist/src/cli.js demo gap
```

The test command includes the build. Use `pnpm build` to compile separately. The command runs locally without credentials, telemetry or model access. No global command or package installation is provided.

- `demo` loads only [built-in synthetic facts](../../src/analysis/demo.ts). Complete yields PTDS with four units per axis on two dates. Partial yields ?TDS with a balanced opening. Balanced and sparse both show ???? for different reasons. Gap shows a directed review axis with a separate sensitivity check.
- `analyze` takes one or more `--claude FILE` or `--codex FILE` selections. Select individual synthetic main transcripts for development. It never searches for files. See [supported formats](../architecture/adapter-validation.md#supported-observations). No external facts, profile labels or attribution override are accepted. A verified scan produces an exploratory report with no behavioral evidence under the current rules. File-level verification checks consistency and cannot establish authorship.
- For analysis, use `--as-of 2026-02-28T12:00:00Z --zone UTC` to freeze the clock and calendar. Use `--from YYYY-MM-DD` or `--from all` and optionally `--through YYYY-MM-DD`. Date endpoints are inclusive, subject to the analysis instant. Default to the system zone and the latest 90 calendar dates. Reproduction requires identical inputs, selection order, reference time, window, time zone data and rule version.
- Use `--lang en` (default) or `--lang zh-CN`. Use `--json` for language-independent output. Status 0 means a completed run, including sparse or partially covered input. Status 1 means no verified file or an interrupted run, with diagnostics only. Status 2 indicates a rejected request. Errors omit argument values.
- Output goes to the terminal. JSON is an internal format. Exact fractions are strings. An empty axis has null shares. With positive weight below a gate, read the failed conditions before interpreting the ratio. In text, insufficient axes omit percentages. The code uses unrounded values. Run-local file numbers follow selection order. A reference such as F1.2 identifies a file and row within the run. Dates and counts can be sensitive even without text. Keep redirected reports private.

## Resolution

[Analysis](../../src/analysis/index.ts) counts candidate dates, unverified authors, unreliable dates, original writes and unresolved answer fragments per verified file. These categories overlap. A candidate date can be provisional. No eligible event follows from a native role, channel, assistant output or apparent instruction alone. A missing author cannot be recovered with text matching. Rejected files lose provisional counts from the accepted coverage. Interruptions suppress the score. The analysis path requests no text callback.

[Semantic resolution](../../src/analysis/resolve.ts) takes ordered, synthetic facts after selection and history resolution. They supply provenance, reliable day, choice identity, source of independent support, grade, scope and known semantic conditions. These include actual alternatives, relevant handoffs and whether a change preceded reliance on a decision. The harness supplies conservative groups for uncertain goal boundaries. It supplies the assessment of voluntary conditions, including whether the brief is complete. Single-question linkage, mapping and respondent must all hold for a structured selection. Unresolved attribution and invalid dates cannot be promoted by strength.

Resolve one choice per axis across equivalent views, keeping the strongest support. Withhold conflicts. Resolve replacements per scope, retain completed decisions and merge consecutive schedules after resolving the intervals. A local exception can leave the original choice active elsewhere. Keep the first effective day for a merged schedule. Reasons identify unresolved ordering and replaced contributions, sometimes only for a subset of scopes. Cross-session provenance that cannot be assigned to one session disables the corresponding removal check.

The [scorer](../../src/scoring/axis.ts) expects finalized events. It accepts neither transcript text nor filesystem paths. For one strong choice spanning two goals with a separate opposite choice on the first, the first goal has raw weights 1/2 and 1. Its normalized weights are 1/3 and 2/3. The second keeps 1/2 and 0. A shared source alone can support only one independent goal. The JSON includes per-goal raw and normalized values, both support counts, dates, exact shares and gates. The small synthetic scorer recomputes removals individually. Throughput on large evidence sets has not been validated.

For each directed axis, the terminal summarizes the [four removal outcomes](scoring.md#explain-sensitivity-separately). JSON exposes them under `sensitivity.goal.outcomes` and `sensitivity.session.outcomes` as `same`, `balanced`, `opposite` and `insufficient`. Each check keeps `total`, raw direction retention (`retained`) and `lostEligibility`. An unavailable check is null.

For example, group seven independent review choices into three sessions on separate days, with SS, SAAA and S in order. The original S share is 5/9. Dropping the first session yields A, dropping the second leaves insufficient evidence and dropping the third yields balance. Only the second removal keeps the raw S direction. None retains an eligible S result.

## Checks

[Scoring tests](../../tests/integration/scoring.test.ts) use the [annotated cases](cases.md) independently of text recognition. They exercise the 16 named profiles, 32 one-axis edges, 256 state patterns with exact group and candidate identities for [partial and exploratory reports](../architecture/overview.md#partial-and-exploratory-reports), eight report perturbations, 128 session partitions, both cutoff settings, independent support, capped weights and broad follow-ups. [Resolution tests](../../tests/integration/analysis.test.ts) cover positive and withheld facts. [Command tests](../../tests/integration/cli.test.ts) run the compiled CLI on demonstrations and temporary synthetic files, including private markers, competing histories and failures. Repeat the [network-denied check](../architecture/adapter-validation.md#reproduce) after building.

| Cutoffs on 16 axis cases | Eligible | Directed | Direction retained after removing one goal |
| --- | ---: | ---: | ---: |
| 45/55 | 11/16 | 8/16 | 56/82 |
| 40/60 | 11/16 | 5/16 | 36/36 |

The retention denominator pools removals only for the directed rows at each setting. The stricter cutoffs move both exact edges and the sensitive row to balance. The remaining cases differ, so these ratios cannot establish accuracy. In the complete demonstration, every single-goal removal retains direction and loses eligibility. In the gap example, four S and three A choices give S at 5/9. An eighth independent goal has a review answer with an unverified respondent. Modeling either choice gives 3/5 or 1/2. Both hypothetical directions stay outside the seven observed units. A generic damaged row supplies no such opportunity.

## Isolated language experiment

The [test-only recognizer](../../tests/experiments/signals.ts) sees a single string at a time. The [audit](../../tests/integration/signals.test.ts) reads 32 [aligned expressions](../../tests/expected/expressions.ts) in each language combination through each of the three formats independently. The reference column stays in the test. Sixteen profile codes and the M2 round-trip checks play no role in this experiment. These hand-built examples are a regression set with no held-out population sample.

Results below apply separately to Claude project, Codex legacy and Codex paginated. Each pole has three reference expressions. Counts include abstentions as misses.

| Input | Each of P, V, C, T, D, B | Each of S, A | All correct | All missed | Unknown outputs including controls |
| --- | ---: | ---: | ---: | ---: | ---: |
| English | 2/3 | 2/3 | 16/24 | 8/24 | 16/32 |
| Simplified Chinese | 2/3 | 1/3 | 14/24 | 10/24 | 18/32 |
| Mixed | 2/3 | 0/3 | 12/24 | 12/24 | 20/32 |

Each language and format had zero reversals and zero claims on eight neutral controls. Precision was 2/2 or 1/1 for poles with emissions and unavailable for the two mixed review poles. Within-axis recall gaps were zero percentage points even where both sides were missed entirely. English/Chinese had 14 matched directions, 16 shared abstentions and two one-sided omissions. English/mixed had 12, 16 and four. Chinese/mixed had 12, 18 and two. Each pair had 32 comparisons and no reversals.

These patterns miss paraphrases and code-switching. A matching expression can still be quoted, automated or context-dependent in a conversation. No general language, population fairness or real-world accuracy claim follows. No signal reaches the command. Automatic attribution, goal discovery, open-ended language interpretation, inferred grades and reconstruction of missing context remain unverified. See [privacy requirements](../architecture/privacy.md).
