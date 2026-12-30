# Offline report prototype

The [scoring rules](scoring.md) describe observed collaboration during a selected period. Version `0.3-m3.1` implements exact scoring on finalized events. Its settings have no empirical calibration. The current transcript profiles establish **no human attribution**. A named personal result is available only in the clearly labeled synthetic demonstrations. The separate [style report](record-style.md) names a pattern in the selected records.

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

## Local package check

Run `pnpm pack:local` from the checkout after installing build dependencies. This creates a private test archive with the launcher, worker, compiled imports, browser bundle and third-party notices. Inspect the file list and try the archive locally with npm bundled with Node.js.

```sh
tar -tf dist/16vibes-0.0.0-local.tgz
npx --offline --yes --ignore-scripts --package=./dist/16vibes-0.0.0-local.tgz -- 16vibes
```

Keep the terminal open. Verify that the local page loads, select only synthetic fixtures from both clients and check their separate contribution counts in the report. Stop with Ctrl+C. A public package has not been released.

## Browser workflow

- Choose **Explore collaboration style** with synthetic roots. Authorize **Generate style report** once. Verify the [scoring cases](../../tests/integration/style.test.ts) and [grant and rendering cases](../../tests/integration/style-web.test.ts). Confirm that changing the language preserves the result without another read and editing the selection requires a new grant.

- With synthetic roots only, choose **Collaboration highlights · Experimental**. Verify that **Generate highlights** requests a fresh purpose-specific grant for the checked files and dates. Exercise empty dates, quiet conversations, damaged copies and independent histories. Change languages with evidence open. Verify disjoint sets, cancellation, no export controls and no transcript markers. See [highlight regressions](../../tests/integration/highlights.test.ts) and [grant isolation](../../tests/integration/highlight-session.test.ts).

After building, run `pnpm start`. The [launcher](../../src/local/launch.ts) starts a temporary service and opens the default browser. Keep the terminal link private. Its fragment carries a per-launch secret that the page removes from the address bar. The page keeps this key in memory. On reload, supported browsers can pass the key once through a same-origin worker for up to eight seconds, scoped to the same Navigation API history entry. Browsers that ignore the SharedWorker extended lifetime option can use a message-only service worker scoped to an unused asset subdirectory. The browser may retain its registration and static script after an abrupt close. Normal exit requests unregistration. No session data is written to browser storage. If the worker ends or the browser lacks support, reopen the original terminal link within 90 seconds to reconnect in the same tab or a new one. The recovery screen distinguishes a missing key from a dropped connection. Reconnecting restores the current report or the source selection mode from service memory and never starts a read. A successful same-tab handoff also restores language and unsubmitted source, checkbox and date choices. Match checks only by current file ID and keep stale files disabled. Reopening the original link without a handoff restores only service state, so review the selection again. The service ends on explicit exit, terminal interruption, 90 seconds without a heartbeat or 30 minutes idle with a warning in the last minute. A fresh launch starts empty.

- With synthetic roots, check **Preview share card** for each named sample and a local style in both languages. Download **Save PNG** and compare the bytes with the preview. Verify the 1080 × 1350 dimensions, matching character and code, sample label where applicable, no synthetic secret markers or external requests, and no automatic download. Confirm that partial results and saved HTML omit this control.
- Choose **View a sample**. Switch between 16 complete and two partial reports with **Next sample** or the number selector. The [gallery](../../tests/fixtures/style-samples.ts) runs fictional JSONL through the record reader and scorer at build time. Check the [shared view](../../src/web/StyleView.tsx) in both languages and in saved HTML. Keep the synthetic label visible. Moving to a local report requires a separate file selection and confirmation.
- Expand **Developer tools** in the home page footer and choose **Check local files**. Verify that the sample report has no diagnostic shortcut. For development use invented transcripts only. Set `CLAUDE_CONFIG_DIR` and `CODEX_HOME` to absolute synthetic roots before using standard discovery. Claude checks one project directory level below `projects`. Codex checks `sessions/YYYY/MM/DD`. Select one card and then the other. Verify that both cards remain visible, each tool has its own groups and previously unchecked files stay unchecked. Deselect a card and verify only that tool’s files disappear. Reselect to repeat discovery. Check that an empty location still offers **Add local files** and cancelling the picker preserves other selections. No discovery runs on launch.
- Use **Add local files** within a tool section to pick files or a folder for that adapter. The [picker](../../src/local/picker.ts) uses macOS AppKit, Windows PowerShell with Windows Forms or Linux Python 3 with PyGObject and GTK 3 when available. No helper is installed automatically. If unavailable, choose the terminal fallback and type one absolute path without shell quoting. Repeat to add more files. Cancel with an empty line. A noninteractive terminal cannot supply a path.
- Review names, counts, sizes and dates. Browser dates use local time. Check the effective zone in the check summary. Standard names and direct file picks start checked. Other eligible names require opt-in. Only an explicit request includes subfolders of a custom location. Discovery checks at most 20,000 entries and directory operations, 12 nested levels and 4,096 candidates. Narrow an oversized search. The reader accepts at most 256 selected files and enforces [resource limits](../architecture/overview.md#resource-limits).
- The browser and service both check the combined selection against 1 GiB before authorization. Two complete scans share the 2 GiB cumulative read budget. Shorter date ranges still require both passes. Check group and individual selection, including a partially checked group. Verify that each group starts collapsed. Toggle the row independently of the group checkbox. For groups larger than eight files, check **Largest first**. Pick a single day and a cross-month custom range. Verify the January 2022 lower bound and that one click alone cannot authorize a check. Verify that the selection summary matches the files read and the **Start check** label stays fixed. Verify that a one-byte excess blocks a grant, including across tools, and a smaller selection allows review again. Optional rereads and the retained state limit can still interrupt the run.
- **Start check** consumes one grant bound to the reviewed IDs and resolved dates. Only the service maps IDs to paths. Symlinks, multiply linked files, subagent transcripts and prompt histories are excluded. Recheck ancestors, file identity, size and timestamps before reading. After a change, including an append, pick the file again under the same tool and confirm the refreshed selection. The CLI retains its original append rules. A verified file may still contain no recognized rows. Ordinary transcripts cannot supply a personal profile. Do not substitute sample data.
- Switch language without rescanning. **Save offline HTML** requires confirmation. A clean render includes only report data, bundled styles, inline artwork and a clipboard handler for visible examples. Keep dates, counts and preferences private. Clipboard access may depend on the browser. **Adjust files or dates** returns to review. **Home** clears the selection and result. **End session** stops the service. Simulate a dropped exit request and verify the page reports a disconnect without claiming shutdown. Selecting the current sample again should leave its report available.

[Service tests](../../tests/integration/local.test.ts) use synthetic roots, injected choices, real worker execution and loopback HTTP. [Rendering tests](../../tests/integration/web.test.ts) exercise both languages, boundary rounding and sensitive markers in exports. To run all compiled tests with loopback available and external networking denied on macOS, use the following after building.

```sh
sandbox-exec -p '(version 1)(allow default)(deny network*)(allow network-bind network-inbound (local ip "localhost:*"))(allow network-outbound (remote ip "localhost:*"))' node --test dist/tests/integration/*.test.js
```

For a browser check, use an isolated profile with external page requests blocked and synthetic roots only. Inspect desktop and narrow layouts. Cancel a save, then save each sample. Verify that diagnostics have no save action. Uncheck one file and check an interval excluding all records. Use **Adjust date range** and verify focus, preserved checkboxes and no automatic read. Change dates and confirm again. Mixed failures must not suggest a date-only fix. Check the full files for markers, source names and credentials. End the service, disable networking and reopen each file. Expand the evidence and verify any copy action with a mock clipboard. These flows were exercised in headless Chrome on macOS. Native panel configuration and synthetic URL conversion were checked separately on macOS. Interactive system dialogs, Windows reparse point behavior, Linux desktop availability and other browsers still require platform validation.

## Coverage capacity

The browser worker and CLI use the same [grouped scan](../../src/reader/index.ts). Only per-file aggregation can run in group order. The original ordered callback API keeps its smaller [experimental limits](../architecture/adapter-validation.md#safety-and-limitations). The grouped reader caps each history at 100,000 state units and the complete run at 1,000,000. Inventory independently bounds work to 100,000 units per file and 1,000,000 overall, charging each line and any projected header details. Both passes and all span reads charge one cumulative byte budget. At exactly 1 GiB, any additional span read exceeds the budget. No work or byte allowance is replenished by finishing a group. Any limit interruption withholds the report.

[Grouped regression tests](../../tests/integration/grouped.test.ts) compare observations with ordered delivery for interleaved histories, late Claude identifiers, rollbacks outside the time window and reversed selections. They cover same-size rewrites, dense related and independent files, budget exhaustion after an earlier group and date-dependent span reads.

Run the optional [synthetic worker workloads](../../tests/capacity.ts) in fresh processes after building. Allow at least 1.25 GiB of free temporary space plus filesystem overhead. Each run creates and removes its own files. No paths are accepted.

```sh
node dist/tests/capacity.js dense
node dist/tests/capacity.js medium
node dist/tests/capacity.js gib
node dist/tests/capacity.js larger
```

| Input | Files | Expected worker outcome |
| --- | ---: | --- |
| 12 MiB, many small records | 60 | Coverage |
| 401.67 MiB | 137 | Cancellation during verification, then coverage on a fresh run |
| 1 GiB | 200 | Coverage with no optional span reads |
| 1.25 GiB | 200 | Read limit, no partial coverage |

The last case calls the internal worker directly to test the guard. Browser preflight refuses this size before any file content is read. Successful runs check the exact candidate, duplicate, withdrawal and outside-window counts with a far-apart copy. These are generated Codex legacy workloads with controlled density. Worker wall time excludes file creation. Peak resident memory includes the Node process, fixture generation and worker. Neither number is a guarantee for other hardware, transcript shapes or platforms. This experiment does not measure personal attribution, automatic behavior recognition or large-scale scoring.

## Resolution

[Analysis](../../src/analysis/index.ts) counts candidate dates, unverified authors, unreliable dates, original writes and unresolved answer fragments per verified file. These categories overlap. A candidate date can be provisional. No eligible event follows from a native role, channel, assistant output or apparent instruction alone. A missing author cannot be recovered with text matching. Rejected files lose provisional counts from the accepted coverage. Interruptions suppress the score. The analysis path requests no text callback.

[Semantic resolution](../../src/analysis/resolve.ts) takes ordered, synthetic facts after selection and history resolution. They supply provenance, reliable day, choice identity, source of independent support, grade, scope and known semantic conditions. These include actual alternatives, relevant handoffs and whether a change preceded reliance on a decision. The harness supplies conservative groups for uncertain goal boundaries. It supplies the assessment of voluntary conditions, including whether the brief is complete. Single-question linkage, mapping and respondent must all hold for a structured selection. Unresolved attribution and invalid dates cannot be promoted by strength.

Resolve one choice per axis across equivalent views, keeping the strongest support. Withhold conflicts. Resolve replacements per scope, retain completed decisions and merge consecutive schedules after resolving the intervals. A local exception can leave the original choice active elsewhere. Keep the first effective day for a merged schedule. Reasons identify unresolved ordering and replaced contributions, sometimes only for a subset of scopes. Cross-session provenance that cannot be assigned to one session disables the corresponding removal check.

The [scorer](../../src/scoring/axis.ts) expects finalized events. It accepts neither transcript text nor filesystem paths. For one strong choice spanning two goals with a separate opposite choice on the first, the first goal has raw weights 1/2 and 1. Its normalized weights are 1/3 and 2/3. The second keeps 1/2 and 0. A shared source alone can support only one independent goal. The JSON includes per-goal raw and normalized values, both support counts, dates, exact shares and gates. The small synthetic scorer recomputes removals individually. Throughput on large evidence sets has not been validated.

For each directed axis, the terminal summarizes the [four removal outcomes](scoring.md#explain-sensitivity-separately). JSON exposes them under `sensitivity.goal.outcomes` and `sensitivity.session.outcomes` as `same`, `balanced`, `opposite` and `insufficient`. Each check keeps `total`, raw direction retention (`retained`) and `lostEligibility`. An unavailable check is null.

For example, group seven independent review choices into three sessions on separate days, with SS, SAAA and S in order. The original S share is 5/9. Dropping the first session yields A, dropping the second leaves insufficient evidence and dropping the third yields balance. Only the second removal keeps the raw S direction. None retains an eligible S result.

## Local analysis worker

The internal [runner](../../src/local/runner.ts) takes a service-owned selection and run parameters. Its caller must enforce scope and consent before starting work. It exposes no HTTP endpoints. The [coverage projection](../../src/local/coverage.ts) sends structured counts, diagnostic categories, dates and run-local file references. An interrupted run returns its reason, suggested action and selection and attempt counts only.

[Worker tests](../../tests/integration/runner.test.ts) compare all three synthetic transcript formats with the CLI, including same-day candidates and damaged tails. They check progress order, privacy markers, cancellation at every processing stage, single-job exclusion, restart, skipped files, run limits and failure handling. These checks do not establish browser authorization or UI behavior.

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
