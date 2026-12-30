# Offline adapter validation

The readers cover explicitly selected plain JSONL files. The [offline CLI](../algorithm/report-validation.md) uses their coverage diagnostics. The readers have no automatic history discovery or network dependency. Run it only with invented inputs during development. [Source boundaries](overview.md) and the [contract](adapters.md) describe the intended downstream use.

## Reproduce

Tested with Node.js 22.20.0 and pnpm 11.22.0. Use the committed lockfile and the project-local TypeScript compiler.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm typecheck
pnpm test
```

The test script builds ESM with `pnpm build` and runs the compiled tests with `node:test`. With the dependencies available locally, add `--offline` to the install. For a fully network-denied check on macOS after building, omit the two tests that listen on loopback. Run those separately with the [browser service checks](../algorithm/report-validation.md#browser-workflow).

```sh
sandbox-exec -p '(version 1)(allow default)(deny network*)' node --test --test-skip-pattern='^(loopback launch|disconnected service)' dist/tests/integration/*.test.js
```

[Generators](../../tests/fixtures/sessions.ts) write temporary owner-only files in unique directories. Tests register cleanup per directory. [Expectations](../../tests/expected/sessions.ts) are maintained separately. No annotations enter the reader.

## Supported observations

These are narrow projections of versioned readers and writers. The fixtures include synthetic session metadata, IDs, timestamps and message envelopes. They exercise fields needed for normalization. They have not been replayed through the vendors' clients.

| Profile | Required cues and interpretation | Limits |
| --- | --- | --- |
| Claude project | [Python SDK v0.2.205 reader](https://github.com/anthropics/claude-agent-sdk-python/blob/v0.2.205/src/claude_agent_sdk/_internal/sessions.py). Match session, UUID, message type and role. Keep parent edges, string or ordered block content, parallel call links and missing parents. | [Fork copies](https://github.com/anthropics/claude-agent-sdk-python/blob/v0.2.205/src/claude_agent_sdk/_internal/session_mutations.py) cannot supply dates. Original timestamps are candidate days only. Exclude detected sidechains, team entries and meta input. Summaries are context. |
| Codex legacy | [0.104.0 policy](https://github.com/openai/codex/blob/rust-v0.104.0/codex-rs/core/src/rollout/policy.rs) and [0.180.0 policy](https://github.com/openai/codex/blob/rust-v0.180.0/codex-rs/rollout/src/policy.rs). Read native `event_msg` user messages. Report original [write time](https://github.com/openai/codex/blob/rust-v0.180.0/codex-rs/rollout/src/recorder.rs) separately. | A flattened message cannot restore lost block order. Preserve attached media boundaries. A user-role response item alone is an unlinked model view. |
| Codex paginated | [0.180.0 completed items](https://github.com/openai/codex/blob/rust-v0.180.0/codex-rs/protocol/src/protocol.rs) require matching thread, turn, [UserMessage](https://github.com/openai/codex/blob/rust-v0.180.0/codex-rs/protocol/src/items.rs) ID and ordered content. Validate [UTF-8 ranges](https://github.com/openai/codex/blob/rust-v0.180.0/codex-rs/protocol/src/user_input.rs) on eligible text. | Prefer valid start, then completion if start is absent, then original write if no event clock exists. Zero completion is missing. Invalid or reversed event clocks leave the date unresolved. |

Codex requires first-row session metadata with a thread ID and version. Recognized explicit modes are checked against record shapes. An absent mode defaults to legacy only for 0.104.0, [0.120.0](https://github.com/openai/codex/blob/rust-v0.120.0/codex-rs/protocol/src/protocol.rs#L2479-L2507) and 0.180.0 with timestamp, originator and working-directory fields. A later header blocks interpretation. Track physical ordinal separately from input order. Preserve a fork cutoff only when the parent and exclusive ordinal are available. Never substitute line numbers for ordinals. Unresolved lineage stays local to the selection.

All three profiles leave human attribution unresolved. CLI and editor channels provide context only. Known automation and inherited input are excluded. Tool-result text, nested replacement history, generated summaries and model-facing user text never enter the text callback. Question group slots and option counts can survive without a verified respondent or single-question target. Neither goal inference nor automatic author identification is tested here.

### Auxiliary records and compatibility

[Compatibility tests](../../tests/integration/compatibility.test.ts) cover the [0.120.0 user event](https://github.com/openai/codex/blob/rust-v0.120.0/codex-rs/rollout/src/policy.rs#L83-L110) and the current [Codex persistence policy](https://github.com/openai/codex/blob/main/codex-rs/rollout/src/policy.rs#L30-L58). The [wire format](https://github.com/openai/codex/blob/main/codex-rs/history/src/rollout_payload.rs#L46-L91) identifies token usage and dynamic tool inventories by their outer type. Requiring another type inside those payloads used to invalidate otherwise verifiable chains. Treat these records and token count events as structural context only. Preserve their ordinals and check applicable thread and turn links. They may occur inside a turn or between its end and rollback. Unknown outer records remain unsupported and block dependent version recovery. These checks project structural fields only. They do not validate usage totals or tool definitions.

Treat [subagent metadata](https://github.com/openai/codex/blob/main/codex-rs/protocol/src/protocol.rs#L3447-L3455), including the older agent role alias, as exclusion signals. Claude [title, tag and agent metadata](https://github.com/anthropics/claude-agent-sdk-python/blob/main/src/claude_agent_sdk/_internal/sessions.py#L1680-L1690) are excluded without establishing the transcript format. These projections establish neither broader release compatibility nor real-world event frequencies.

## History regression controls

The [history tests](../../tests/integration/history.test.ts) check both withheld content and surviving observations.

- Codex rollback requires distinct turn starts, matching explicit turn contexts and uninterrupted boundaries. If ordinals are present, they must advance by one across the sequence being withdrawn, including the rollback edge. Fully unnumbered turns can still qualify. A gap breaks proof across that edge. A later independent input can still survive.
- Claude branches compete when multiple children of the same parent lead to candidate input. Withhold each divergent path from its first edge, including assistant text before the next input. Preserve shared assistant context. A parallel tool-only path does not establish a competing input.
- Codex completed user and assistant messages must match the header thread. Reject conflicting explicit thread IDs on events, response items and turn contexts before interpreting content or applying a rollback.
- Register scoped paginated user item IDs before filtering inherited or generated content. Same-key variants with conflicting origins remain disputed even when their text matches. Check the origin implied by the fork cutoff as well as metadata. The decoder tests check that disputed bodies remain unread.

## Safety and limitations

- [scan](../../src/reader/index.ts) accepts a fixed selection and reference instant. One calendar uses the supplied zone or system default. The default interval includes the current local day through the reference instant and 89 prior dates. The caller can supply inclusive date labels or `from: 'all'`. Reproduction across machines also depends on their time zone data.
- The [reader](../../src/reader/extent.ts) checks a regular file, fixes its extent and verifies identity and original-range bytes across reads. Transient digests stay internal. A pure append waits for the next run. A changed file loses provisional work. If a late reread invalidates a dependency already resolved across files, the run stops. This is a consistency check across passes, without filesystem snapshot guarantees.
- The [parser](../../src/reader/json.ts) validates UTF-8, syntax, depth and total JSON values before building containers. Reject repeated decoded keys at every level, even equal values. A scalar, object or array counts as one value. Keys do not count. The line budget excludes LF and includes CR. A broken unterminated encoding or syntax becomes an unparsed tail. Size, depth, structure and duplicate-key failures retain their specific codes.
- Ordered observations enforce 4 MiB per line. Grouped reports grow a line buffer on demand up to 16 MiB. Both passes verify the full bytes. A larger line remains invalid because its identity and rollback effects cannot be checked. Both readers enforce depth 64, 65,536 values and 256 files. Ordered observation delivery retains its 256 MiB cumulative read and 100,000 state unit ceilings. The [grouped coverage reader](../algorithm/report-validation.md#coverage-capacity) uses 2 GiB cumulative reads including verification and optional rereads, 100,000 state units per source and thread group and 1,000,000 across the run. Count each row, fragment, link, question slot and stored span. Tests can lower limits. Structural labels and identifiers are bounded to 512 encoded bytes including quotes. Oversized labels cannot establish identity. These limits require calibration before release.
- [Identity](../../src/reader/identity.ts) compares supported fields within a source thread and message family. Object order and unrelated envelope fields do not matter. Compare string tokens as encoded bytes to avoid decoding excluded bodies. Different string escape spellings can conservatively cause a conflict. Preserve physical references. Distinct legacy inputs have no verified per-message key. A matching model view never establishes identity.
- [History](../../src/adapters/history.ts) resolves explicit complete user turns, including multiple inputs within one turn. Missing boundaries, gaps and ambiguous continuations withhold dependent content. Outside [verified Codex versions](#codex-session-versions), multiple files for one thread must agree on a common prefix and its retained state. Unresolved variants remain structural. This cannot reconstruct every native rewind, resume, detached branch or revert.
- Text is transient, limited to in-window native candidates and assistant context. All callbacks are provisional. Consumers must discard rejected files and interrupted batches. File counts include processed rows even when rejected. Batch coverage includes verified rows only on completion. Overlapping reasons count once per affected row. Dates on observations are meaningful only with their clock basis. M2 always returns an empty evidence array on completion. Interrupted runs carry diagnostics alone.
- No directory traversal or compressed decoding. Select files individually, including any archive files. Selected canonical siblings prefer plain even if it fails. A compressed-only selection reports `unsupported_compression`. This does not establish UI archive state. See [privacy controls](../../tests/integration/privacy.test.ts).

## Paired results

[Paired tests](../../tests/integration/paired.test.ts) run eight batches independently per format. Each has four goals over two dates. Exact agreement checks include row and block positions, observed days, provenance, losses and retained content. [Format tests](../../tests/integration/adapters.test.ts) also check clock basis, links, reasons and terminal counts.

| Per format, both directions combined | Expected and matched native candidates | Retained annotated choices | Conditional masks |
| --- | ---: | ---: | --- |
| Intact | 16/16 | 32/32 | PTDS, VCBA |
| Fourth opening unavailable | 14/14 | 28/32 | ?T?S, ?C?A |
| Fourth answer unavailable | 14/14 | 28/32 | P?D?, V?B? |
| Fourth alternatives unavailable | 16/16 | 30/32 | P?DS, V?BA |

Each format matches 60 of 60 observable native candidates and 60 of 60 emitted candidates. Missing, extra and misattributed candidate counts are all zero in these controls. The test ledger retains 118 of 128 annotated choices per format. Each C and T direction retains 14/16, each other direction 15/16. The masks show the expected eligibility effect **assuming** reliable authorship, dates, independent goals and strong choices, using the [paired case assumptions](../algorithm/cases.md#paired-source-acceptance). The test supplies those premises separately to the synthetic resolver and verifies the masks and weights with the scorer. The same 24 selections through the transcript report all yield zero evidence and `????`. These conditional masks provide no measure of language accuracy.

The multilingual round-trip control preserves all 576 synthetic request bodies across 16 profiles, four goals, three language combinations and three envelopes. It checks text integrity only.

At an intentionally small 830-byte line budget the same padded UTF-8 test input survives in legacy only, for every pole. Normal boundary tests accept exactly the limit. Equal ceilings can produce different losses because envelope sizes differ. Do not extrapolate from these controlled examples to population fairness.

### Codex session versions

Codex can keep a [stable thread ID across reverts](https://github.com/openai/codex/blob/main/codex-rs/rollout/src/list.rs#L1478-L1486). In a paginated [history position](https://github.com/openai/codex/blob/main/codex-rs/protocol/src/protocol.rs#L3389-L3401), `thread_id` identifies the prefix rollout. The new file's [first ordinal](https://github.com/openai/codex/blob/main/codex-rs/rollout/src/ordinal.rs#L20-L28) equals the exclusive end of the retained prefix.

The [resolver](../../src/adapters/codex/versions.ts) requires matching thread headers, a single root, consecutive ordinals and one connected chain. Verify each exclusive ordinal against the referenced file's local byte offset, including the newline. Count byte-identical copies of a version once. A confirmed version header immediately following a complete turn preserves the rollback boundary, including across nested versions. It cannot complete an open turn or bridge an ordinal gap. Withhold superseded tails before body delivery. Mark incomplete, branched, conflicting, unsupported or unverified groups with `unresolved_version`. This is scoped to reviewed files. A standalone original supplied without any indication of a newer version cannot reveal an undiscovered revert.

[Synthetic checks](../../tests/integration/versions.test.ts) exercise nested reverts, repeated versions, missing members, malformed boundaries, partial selection, verification failure, independent threads, both reader modes and selection order. They establish structural recovery only.

The [version checks](../../tests/integration/versions.test.ts) distinguish a known partial selection from an incomplete or disconnected chain, incompatible headers, forks, conflicting copies, branches, ordering gaps, offset mismatches and unusable records. Only the first detected blocker is reported per group. Attach it once to the first row of each affected verified file. Count `unresolved_version` separately on every affected row. These counts overlap. Neither count measures lost user choices. A failed verification cannot establish an unchecked file. A fork with a physical history base remains unresolved even if its parent is selected. Cross-thread recovery is outside this reader.

### Opaque Codex boundaries

Validate the envelopes of world state, additional tools, applied thread settings and raw response completion. Treat completed Extension, ImageView and McpToolCall items as boundaries and ContextCompaction as a summary. Require matching thread and turn fields for those completed items. Never interpret nested data as inputs or tool returns. Recognize [Codex turn interruptions](https://github.com/openai/codex/blob/main/codex-rs/protocol/src/protocol.rs#L4520-L4556) with known reasons and optional turn identity. An interruption neither withdraws inputs nor proves a completed turn. Clear rollback proof at this boundary. A conflicting active turn or rollback across the boundary still disqualifies the history. The synthetic highlights regression covers intact scenes, broken adjacency, malformed records and scope mismatches.


### Detached Claude records

Use the [community transcript field inventory](https://clawdipedia.cc/reference/transcript-format) as a source of synthetic test shapes. An API request blob can contain a message replica. Accept its detached envelope only, without using the body as a message or taking its identifier as a chain key. Check supplied session IDs even before the first dialogue row. Isolate defects in auxiliary values only after checking the envelope. Reject unexpected fields, including chain and fork keys. Unknown operations never establish a session. See the [synthetic coverage tests](../../tests/integration/style.test.ts).

The [Claude transcript field inventory](https://agentgrep.org/backends/claude/) and [session record examples](https://seanthegeek.net/doubleagent/research/claude-code.html) describe versioned API snapshots. The snapshot version is separate from history version selection. Allow the request's optional thread descriptor only as a type-only object. Reject unexpected scope fields. A file history delta can lack a session field, but a supplied one must match. Never use a backup, request, route, tool inventory, artifact monitor or data flow summary to establish a session, add a tool pair or reconstruct dialogue. Conflicting explicit owner identifiers invalidate the history. Derivation and history suppression markers remain unsupported.

The last-prompt preview requires consistent session identity and a detached envelope. Isolate missing, null, array and object preview values without projecting any dialogue. Reject numeric and boolean previews. Allow only explicitly typed scalar display extensions. Unknown fields, malformed leaf references and chain or scope fields remain blocking. Distinguish absent or unusable session fields, conflicts, unexpected links, extra fields and non-text previews in aggregate diagnostics. A preview before the first dialogue row cannot establish that row's identity.


Use a fixed vocabulary for [additional session state](https://seanthegeek.net/doubleagent/research/claude-code.html), including display preferences, isolation, memory settings, artifact links and denial summaries. These detached metadata records require matching session scope and cannot establish identity. Relocation, fork references, observer references and development modifications remain unsupported. For other unknown session-scoped records, distinguish envelope-only, array, object and scalar extensions without revealing keys or values. These structural categories never authorize a record.

### Missing preview values and history pointers

A missing picker preview can accompany an [explicit history pointer or rewind](https://github.com/anthropics/claude-code/issues/87893). This public report describes a possible shape, not a guarantee for all client versions. Accept a boolean explicit marker without a preview only if the session matches and the pointer repeats the current unique, consecutive parent chain tip. The rewind flag must be absent or false. Do not select a branch from a pointer. Reject an older or unknown target, a rewind, missing proof of continuity, duplicate keys, inherited or sidechain history, and unexpected fields. A validated repeat is metadata only. The usual history and version checks still apply.

Count missing-preview extensions in one, two and three-or-more field buckets. Shape and risk flags can overlap but count each row once per flag. For unsupported object state, distinguish a single object from multiple fields and separate empty, flat, nested and array-bearing structures. A nested array of objects can trigger both nesting flags. Detect fixed categories for potential history, dialogue, usage and settings signals without decoding values or exposing keys. None of these flags establishes that an unknown event is safe.
