# Adapter contract

See [offline validation](adapter-validation.md) for the implemented subset, reproduction steps, measured results and limitations. The [architecture](overview.md) defines observable behavior. The names below describe internal types, with no public serialization guarantee.

## Package and boundaries

Start with one pnpm package. Compile strict TypeScript to ESM with a project-local compiler. Run the compiled tests with Node's built-in test runner. Pin the package manager and commit the lockfile with the manifest. Record the tested Node versions when the package is created. Revisit workspaces when a second independently delivered application needs shared modules.

| Module path | Responsibility |
| --- | --- |
| `src/contracts/` | Observation, verification, coverage and evidence types, with no platform imports |
| `src/reader/` | Selected files, byte limits, record framing, file verification and optional bounded decoding |
| `src/adapters/claude/`, `src/adapters/codex/` | Format recognition, structural validation, ordered fragments and native relationships |
| `src/analysis/` | [Candidate admission and synthetic fact resolution](../algorithm/report-validation.md#resolution). Automatic attribution and goal recognition remain unverified |
| `src/scoring/` | Pure [scoring rules](../algorithm/scoring.md) over finalized evidence |
| `src/cli.ts`, `src/report/` | Explicit local selections, isolated demonstrations, localized text and structured output |
| `tests/fixtures/`, `tests/expected/` | Invented input generators and independently written expectations |
| `tests/integration/` | Offline reader, adapter, cross-source, privacy and interruption tests |

Treat external values as unknown until checked at runtime. Preserve the ability to detect duplicate keys and reject excessive structure before constructing a complete object. Never execute input, follow embedded paths or require a vendor installation. Keep messages for users outside the reason codes.

## Three stages

Freeze the selection, time zone, analysis instant, date bounds, limits and format revisions for one run. Assign opaque references scoped to this run. The coordinator consumes provisional observations and file results, then produces one batch result.

| Message | Required information | Effect |
| --- | --- | --- |
| `observation` | File reference, source and profile, physical row reference and order, primary disposition, ordered fragments, time basis, links and reasons | Provisional only. A damaged row can have no fragments. |
| `file_result` | File reference, verified, rejected or skipped status, row and fragment counts, verification outcome and reasons | Close that file once. Invalidate all contributions from rejected files and re-evaluate dependencies. |
| `batch_result` | Complete or interrupted status, coverage, resolved gaps and, only on completion, finalized evidence eligible for scoring | Close the run once. An interrupted result contains diagnostics only. |

A verified file can still contain gaps. Complete the batch only after all selected inputs have a terminal disposition and all required checks and cross-file history resolution have finished. Leave disputed links explicitly unresolved. A missing terminal result or premature stream end cannot commit provisional work. An unparsed final JSONL row in an otherwise verified file is a row gap. A decompression failure invalidates the file. Run-wide resource exhaustion blocks all scoring.

Keep only the bounded state needed for verification and extraction. Defer access to message text until scope and effective history permit interpretation. Where a later record can withdraw a message, a structural pass followed by verified bounded rereads can supply the eligible text. Do not retain a transcript in the event queue. Drop text after local extraction. No text, native identifiers or paths in terminal records or diagnostics. Apply the [privacy requirements](privacy.md) throughout.

## Observations and attribution

- Keep physical order distinct from logical order. Record available parent, turn, call, answer, alternate view, inheritance and withdrawal links. Distinguish confirmed, unresolved and conflicting links.
- Preserve the original event, original write, copy or unknown time basis with any available instant. A copy time cannot provide an evidence date.
- Fragment kinds include text, structured answer, assistant output, tool call, tool result, generated context, summary, non-text boundary and unknown. Preserve position, origin cues and valid source spans. Do not flatten across boundaries.
- The shared extractor records the basis for direct or presumed user attribution, known non-user origin or unresolved origin. Only attributable choices can proceed. Keep this basis separate from evidence strength. See [mixed messages](overview.md#mixed-messages-and-user-attribution).
- A finalized behavior event carries a choice reference, contributing observation references, distinct surviving goal groups, an independent support source, optional session provenance, axis, pole, grade, evidence date, date basis, attribution basis and reasons. Source adapters assign none of the personality labels.

## Coverage and diagnostics

Assign each processed row one primary disposition from `candidate`, `context`, `excluded`, `duplicate`, `invalid` or `unsupported`. A mixed row with candidate text can also have excluded fragments. Count files, rows, fragments and choices separately. The internal `invalid` total counts unprocessed records. Preserve specific parsing, tail, field and limit reasons. An unknown record type is unsupported. Metadata can be excluded or serve as structural context. Keep provisional row counts from rejected files distinguishable from accepted coverage. Never count unread input as processed.

Use fixed reason codes with a scope and optional run-local references. Multiple reasons can describe the same unit. Initial examples follow.

| Scope | Example codes |
| --- | --- |
| File | `unreadable`, `unused_sibling`, `unsupported_compression`, `decode_failed`, `decoded_limit`, `file_changed`, `verification_failed` |
| Row | `invalid_json`, `invalid_utf8`, `duplicate_key`, `unparsed_tail`, `size_limit`, `depth_limit`, `structure_limit`, `unknown_event`, `unsupported_mode` |
| Fragment or link | `unknown_origin`, `unlinked_view`, `missing_parent`, `identity_conflict`, `order_uncertain`, `withdrawn`, `unresolved_version`, `date_unresolved` |
| Batch | `run_limit`, `incomplete_verification` |

A `run_limit` interruption may carry a `limit` field identifying the exhausted budget (`files`, `readBytes` or `units`). Leave it absent if the cause is unknown. No provisional evidence survives an interruption.

## First fixture suite

Generate temporary JSONL during tests and clean it up after each run. Keep the repository-wide history ignore rules. Never derive expected results from the adapter under test or pass labels into the reader. For each profile, record the versioned source basis, required fields, limitations and the evidence for interactive origin and time semantics.

| Profile | Normal path | Adversarial controls |
| --- | --- | --- |
| Claude Code project transcript | Main parent chain, user text, assistant response and tool linkage | Mixed tool result and text, missing parent, repeated message identity, malformed tail |
| Codex legacy rollout | Recognized metadata and native user event | Model view without the original, duplicate-looking independent inputs, malformed tail |
| Codex paginated rollout | Recognized metadata and completed user item with ordered blocks | Non-text boundary, conflicting item identity, missing original, malformed tail |

For every profile include a verified complete last row without a newline, a failing file verification and an interrupted batch. Assert exact references, dispositions, retained fragments, order, time basis, reasons and terminal counts. Repeat with synthetic sensitive markers and check diagnostics for leaks. Run the [paired controls](../algorithm/cases.md#paired-source-acceptance) independently of format-specific assertions.

### Codex tool responses

For [Codex response items](https://github.com/openai/codex/blob/main/codex-rs/protocol/src/models.rs), link custom tool calls and outputs separately from function calls, even when their call IDs coincide. Check custom input and output envelopes without decoding or exposing tool content. A web search call is a boundary without a paired return. Unknown variants still interrupt verification.

### Codex start diagnostics

For supported Codex profiles, project optional [turn attribution](https://github.com/openai/codex/blob/rust-v0.180.0/codex-rs/protocol/src/turn_input.rs#L131-L153) on task_started and turn_started records only. Match the nested turn ID against the outer ID before interpreting the trigger. Count exec, scheduled heartbeat, other trigger, missing attribution, unset trigger, conflicting ID and unreadable projection separately. An ill-shaped or over-budget field used by this projection leaves the underlying start intact. Parent or initiating-agent presence is an overlapping count. Never export native IDs, agent paths or arbitrary trigger strings.

Count dated, in-window retained starts per verified file after history resolution. Skip uncertain order and ambiguous history. The unit is a start record, independent of input count. No start means no signal. [Steering](https://github.com/openai/codex/blob/rust-v0.180.0/codex-rs/app-server-protocol/src/protocol/v2/turn.rs#L180-L193) can add input without changing the original trigger. Keep candidate selection, exclusions, author admission and scoring independent of these diagnostics.
