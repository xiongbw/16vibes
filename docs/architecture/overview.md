# Analysis architecture

16Vibes is designed to turn selected local coding sessions into a profile without requiring a model call.

1. Source adapters produce [source observations](../../GLOSSARY.md). Preserve the available evidence about origin, content boundaries, order, relationships and gaps. Report skipped records and the dates actually covered.
2. Shared feature extraction distinguishes user instructions from generated or quoted material, identifies distinct choices, associates them with goals and grades the evidence for each axis. [Scoring](../algorithm/scoring.md) consumes these behavior events independently of the filesystem, UI and model provider. Identical inputs and scoring versions should produce identical results.
3. The local report explains the evidence and any gaps. Map resolved codes to [localized profiles](../algorithm/profiles.md) after scoring. Partial and exploratory reports preserve unresolved reasons. A share card uses verified aggregates that the user can preview.
4. Optional agent commentary operates on a reviewed summary. Declining it leaves the profile and report available.

## Initial input scope

Use only the [main session transcripts](../../GLOSSARY.md) the user selects locally. For Claude Code this means project transcripts. For Codex it means session rollouts. A transcript can include generated context and copies of earlier messages. Count only attributable user choices, once each. Exclude separate subagent transcripts and standalone prompt histories, including both tools' `history.jsonl` files.

Use inherited content in a selected fork only as context. Never open an unselected parent to recover an original. Count eligible originals in the selection once and evaluate new choices after the fork independently. A missing parent can leave the opening unknown.

Report missing transcripts and known gaps alongside the dates actually observed. Never fill missing context from prompt history or expand the requested interval. For example, if only a reply survives, keep the opening strategy unknown. Other choices in that reply can still be evaluated on their own merits.

## From source observations to choices

A tool can record the same instruction as a message and again as model input. Preserve any links between those views. A shared extractor can then recognize one user choice across several records. Conversely, one message can contain several distinct choices. Adapters must leave goal boundaries, direction and evidence strength to that extractor.

Use raw text transiently in local memory during parsing and extraction. Pass only the attributed evidence, local references, coverage and reasons needed downstream. Identical wording alone cannot establish that two decisions are the same.

See [privacy requirements](privacy.md) and [design decisions](../decisions/README.md).

### Question and answer links

Distinguish a group of questions from an individual question. Preserve the scope of native links, available option order, candidate answer fragments, authorship cues and unresolved references. A call identifier can locate a group without identifying the question answered. The shared extractor can also resolve an explicit text reference to a unique question in the relevant context. Retain the basis of the link and any conflict. Adjacency, elapsed time and option number alone cannot resolve competing questions.

Count each identifiable answer fragment with a gap once across confirmed duplicate views. Attach every applicable reason once per fragment. Reason counts overlap and cannot be added to recover the number of affected answers. Report fragments with unresolved duplicate identity separately. Keep row dispositions independent of answer counts. A gap can prevent decoding a selection while leaving [independent evidence](../algorithm/scoring.md#choices-made-through-a-prompt) usable.

### Multiple views and repeated inputs

Use identity rules verified for each format and identifier scope. Keep a model-facing message without a proven link as context. It supplies neither a new candidate nor a confirmed duplicate. An independently supported user event remains eligible. Equal text, adjacent timestamps or equal strings from different identifier namespaces cannot establish identity.

For a verified single-message key in the same scope, reconcile matching original records when all evidence-bearing fields agree, including content, origin, ancestry and event time. Count one input and each additional row as a confirmed duplicate. Retain the run-local references for every occurrence. Keep distinct user inputs with identical wording as candidates unless copying is established. Shared extraction handles reminders, independent goals and uncertain boundaries under the [goal rules](../algorithm/scoring.md#what-counts-as-evidence).

When records under the same verified key disagree on evidence-bearing fields, flag the whole identity group and preserve the variants through extraction. File order cannot resolve the conflict. Withhold disputed evidence. Retain a common choice once only if each interpretation independently establishes the same trustworthy choice, author, goal, axis, direction, grade and date. Matching substrings alone cannot establish this. If origin itself becomes unreliable, withhold all dependent choices.

### Conversation rollback

Resolve the effective conversation for the selected inputs at the fixed analysis instant before filtering evidence dates. Distinguish a confirmed removal of conversation turns from restoring files, summarizing context, starting a fork or merely requesting a rewind. None of those other signals alone proves that earlier turns were withdrawn. Preserve independently eligible originals through summarization. A summary supplies no new user choice.

Use format-specific structural evidence. A turn count refers to turns under the relevant protocol. Never subtract that many physical lines. Several files can represent successive states of a single thread. Neither file modification time nor the last physical row establishes the active version. If several versions remain plausible, retain only choices independently supported with identical identity, attribution, goal, axis, direction, grade and date in every plausible version. Report disputed coverage separately from confirmed withdrawals. Never follow an unselected history reference.

### Compaction and continuity

Identify generated summaries and replacement context before interpreting message roles. Do not import nested replacement history as another stream of original user messages. Record compression separately from verified missing history. A compaction marker alone proves neither loss nor a new goal. Preserve eligible original observations once. Do not use generated prose to reconstruct decisions, attribution, execution, delivery or continuity.

An independent instruction after compression retains its own observation date. Establish continuity through trustworthy original evidence. Apply the [schedule rules](../algorithm/scoring.md#schedule-scope-and-dates) within the selected interval.

### Reading changing or damaged transcripts

Fix the initial byte extent for each file. Verify file identity and agreement of the original bytes across passes before releasing evidence. For a verified append, use only the initial extent. On replacement, truncation, rewrite or failed verification, discard the file's provisional results, report the loss and reassess any dependent links. Preserve independent inputs. File length alone cannot distinguish an append from a rewrite followed by growth.

Reject duplicate object keys after escape decoding, even if the values match. Continue at the next line after a malformed interior record. Flag the gap and withhold interpretations that depend on missing context. A valid final record can qualify without a newline. If decoding or JSON parsing fails at an unterminated final record, report an unparsed tail and omit it for this run. Retry on the next analysis. Do not assume the writer is active or that the damage is permanent.

Accept irrelevant extra fields when the known record semantics remain supported. Isolate unknown events and inspect which relationships could be affected. An explicitly unsupported history mode blocks all evidence dependent on that mode, even if individual records look familiar. Only apply a missing-field default under a verified format profile. A missing header alone cannot establish a default.

### Resource limits

Use common safety limits across formats. Bound record bytes during reading and enforce both nesting depth and aggregate structural complexity before materializing a full object. Ignore escaped punctuation inside strings when measuring structure. On a breach, discard the entire record, drain to the next line boundary or the fixed end in bounded chunks and continue. Never interpret a prefix. Distinguish size, depth and structural complexity in diagnostics. Reassess dependencies, including missing mode declarations and possible changes to the active conversation.

Report limit counts by source and format where established. Leave unknown formats unattributed. Compare equivalent synthetic choices across formats and poles using the [resource controls](../algorithm/cases.md#resource-controls). Do not infer lost directions or adjust weights from record length.

If a run-wide resource limit prevents completing the scan or required verification, suppress all scores and types. Return safe coverage diagnostics only, distinguish unread input from confirmed skips and suggest a smaller selection. Processing order must never select the evidence for a profile. The [prototype ceilings](adapter-validation.md#safety-and-limitations) count JSON values and retained state. Production defaults still require calibration.

### Archives and compressed rollouts

Honor the selected files or directories. Do not expand discovery to a separate archive directory. An explicitly included archived main transcript can qualify under the same rules as an active one. Exclude subagents in both locations. Report the scope actually scanned and leave unknown UI archive state unresolved.

File compression and conversation compaction are independent. Bounded offline decoding of Codex `.jsonl.zst` is an initial target gated on validation. Until enabled, report compressed-only selections as uncovered. Never restore files into the source directory or persist decompressed transcripts.

When the selection includes both canonical representations of the exact same Codex rollout in the same directory, fix the plain representation at discovery. Report the other as unused, without assuming byte equality or confirmed duplication. Never switch to the compressed sibling on failure. Do not search outside the selection for a preferred representation. Neither a shared thread ID nor matching filenames across directories establish this pairing.

Apply [resource limits](#resource-limits) to decoded records. Bound decoder memory and cumulative decoded bytes across the entire file, including concatenated frames. Keep results provisional through complete stream validation and source verification. If decoding fails or a file-wide decompression limit is exceeded, discard the entire file's contributions, report the reason and reassess dependencies. Preserve independent files unless a run-wide stop applies.

### Adapter acceptance

Keep test annotations separate from observations. A fixture can identify a deleted user input. A real analysis may see only an unlinked model-facing view. Count such views separately without claiming a confirmed duplicate or a missing human choice. A confirmed broken link establishes a structural gap only.

Check [paired fixtures](../algorithm/cases.md#paired-source-acceptance) against independent expectations at each layer. Require exact per-case agreement for deterministic core cases. For ambiguity, specify both the evidence that survives and the interpretations that must be withheld. Measure adapter correctness against observable input separately from losses between the original task and the report. An adapter can correctly represent a source that omits critical choices.

### Mixed messages and user attribution

Preserve ordered fragments, their parent record, original boundaries, origin cues and gaps. Keep tool results, generated material, non-text boundaries and unknown blocks distinct. In a mixed tool-result message, a neighboring text block is a candidate with unresolved authorship until independently attributable. Do not propagate a result's origin to every sibling or promote nested result text. Never recover lost block boundaries by guessing from flattened text.

Within one input the extractor may read consecutive text fragments together only when their origin agrees, order and continuity are reliable and the combined meaning is complete. Keep original references. Do not bridge images, tool results, unknown blocks or gaps. Assess independently meaningful instructions on either side under the [attribution rules](../algorithm/scoring.md#ordinary-input-and-mixed-origin).
