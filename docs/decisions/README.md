# Decision records

Accepted decisions guide implementation. Add a numbered record for material changes, including context, decision, consequences and status. Preserve superseded decisions and link to their replacements.

## 0001 · Accepted · Local analysis

Session logs may contain private code. Local scoring and template-based Roast keep the core flow independent of accounts, model quotas and network access. This requires maintained adapters, privacy tests and explicit handling of incomplete history.

## 0002 · Accepted · Four axes and 16 profiles

A short code makes coding habits easy to discuss. Use four binary axes for sufficiently supported profiles. Expose the observations behind the result. Weak evidence can leave a profile unresolved. The report should explain missing evidence.

## 0003 · Accepted · Optional agent interpretation

Users may want a personalized explanation. Let their configured agent interpret reviewed data with explicit consent. Provider usage may incur charges. The local score remains authoritative and the base report works without a skill.

## 0004 · Accepted · Classic and Roast

The site introduces recognizable characters in Classic style. The share card leads with a Roast to invite conversation. Keep the same character identity across both. See [references](../design/design-system.md).

## 0005 · Accepted · Score user choices by goal

The same outcome can take one session or many. Counting session boundaries can reverse a result. Group independent user choices by goal and cap each goal on each axis. Score the opening approach, decision authority, initial requirement detail and handoff schedule. Repeated fixes may follow failed attempts, so revision counts cannot establish a handoff preference. Use equal weights for equally reliable evidence on either side. The [scoring specification](../algorithm/scoring.md) records the candidate parameters and the [synthetic cases](../algorithm/cases.md) test their consequences.

## 0006 · Accepted · Preserve unresolved directions

Sparse observations and evenly divided evidence call for different explanations. Use complete, partial and exploratory reports for four, three and fewer than three directed axes respectively. Show a group only when positions one and two are both resolved. Only a complete code selects a [character](../algorithm/profiles.md). Evaluate missed observations by direction and language before drawing conclusions about coverage.

## 0007 · Accepted · Limit initial analysis to selected main session transcripts

Standalone prompt histories can repeat a request while omitting the question that prompted it. Treating a reply as a fresh opening could change both strategy and detail scores. Start with user-selected local Claude Code and Codex main session transcripts only. Exclude independent prompt histories and subagent transcripts. Accept narrower [coverage](../architecture/overview.md#initial-input-scope) and explain gaps when transcripts are missing.

## 0008 · Accepted · Require attribution for structured choices

An option can express the same preference as a written instruction, but software can also supply an answer. Require a linked question, an unambiguous selection among known options and evidence that the user answered. Preserve unresolved reasons and measure selection gaps separately. Apply the [ordinary axis rules](../algorithm/scoring.md#choices-made-through-a-prompt) once attribution is established.

## 0009 · Accepted · Separate source observations from behavior events

Filtering to plain user text loses the context needed to distinguish a fresh instruction from an answer or a replay. Tool-specific scoring would let equivalent choices receive different treatment. Keep [source interpretation in adapters and behavior rules in a shared extractor](../architecture/overview.md#from-source-observations-to-choices). Limit transcript text to transient local processing through extraction.

## 0010 · Accepted · Explain sensitivity to known gaps separately

Losing one choice near a cutoff can turn a balanced sample into a directed one. Retain the observed result and [flag when a known gap could change it](../algorithm/scoring.md#sensitivity-to-known-gaps). Keep hypothetical choices out of scoring and eligibility. This preserves a reproducible report while exposing limitations of the source.

## 0011 · Accepted · Use one calendar for selection and evidence dates

Two observations around midnight can fall on one or two dates depending on the time zone. Use the system time zone by default and allow an override. Fix that zone and the analysis instant across sources. The [default window](../algorithm/scoring.md#inputs-and-boundaries) includes today through that instant and the preceding 89 local dates. This keeps the date gate consistent across tools and clock changes.

Choices without a reliable evidence date can also change eligibility by adding weight or support. Exclude them from scoring in every mode, even for all available history. Report their loss separately so users can see where this rule reduces coverage.

## 0012 · Accepted · Date choices by original observation

A tool can process an input before it emits a user event and write the record later. Use the original user event time when reliable. If only the original write time is available, allow it and report that fallback separately. A delay across midnight can change the [evidence dates](../algorithm/scoring.md#inputs-and-boundaries). Neither clock proves when the user pressed send. Copy times never qualify.

## 0013 · Accepted · Keep inherited history as context

A fork can copy an earlier decision under a new identifier and date, or refer to history elsewhere. Count the original once only when selected and eligible. Never follow a reference beyond the selection. This can reduce coverage when users select only a fork. Preserve independently attributable new choices after the fork. See [input scope](../architecture/overview.md).

## 0014 · Accepted · Resolve the opening against work on the goal

Lock the requested opening when substantive work on that goal starts. A read-only diagnosis can be the work itself, while a baseline test can be preparation. A first-write rule could leave a requested comparison open to revision longer than a trial. Where order is unresolved, retain only choices that survive every supported ordering. Report disputed evidence separately. See [timing and attribution](../algorithm/scoring.md#timing-and-attribution).

## 0015 · Accepted · Use the first review opportunity for schedule changes

Starting work and handing it over can occur far apart. An explicit change to the same review schedule before the first actual handoff replaces the old schedule. If a handoff separates the choices, retain both under the goal cap. A concrete result must be presented for review. Requiring a reply would lose deliveries with no recorded response. Assistant activity alone supplies no user choice. See [examples](../algorithm/cases.md#execution-order-and-review).

## 0016 · Accepted · Resolve repeated schedule changes between reviews

Extend 0015 to each relevant handoff. Keep the last effective instruction for the same scope in each interval, including the open one. Merge consecutive identical schedules before applying the goal cap. This prevents temporary reversals and extra checkpoints from multiplying evidence. Returning to a prior schedule after a different effective schedule remains a distinct choice. See [repeated changes](../algorithm/cases.md#repeated-schedule-changes).

## 0017 · Accepted · Match schedule changes to the work reviewed

A local exception leaves the shared instruction in force elsewhere. Count that instruction once. Only a handoff covering the changed work separates its old and new schedules. This prevents unrelated reviews and arbitrary module counts from changing the score. Keep the [goal cap](../algorithm/scoring.md#schedule-scope-and-dates).

## 0018 · Accepted · Preserve the first effective day of a merged schedule

Within the selected period, date a merged schedule by its first effective choice. Reaffirmation can show persistence, but counting additional dates would make eligibility depend on how often a tool invites or records confirmations. See [date controls](../algorithm/cases.md#local-exceptions-and-dates).

## 0019 · Accepted · Check use of a decision when authority changes

An explicit delegation suffices on its own. When authority over the same choice changes, retain the earlier choice only if work already relied on it or the requested decision itself was delivered. This distinguishes a completed selection from an assistant announcing intentions. Retain the new choice and report unresolved prior use separately. See [replacement cases](../algorithm/cases.md#replacing-a-decision).

## 0020 · Accepted · Count authority within genuine decision scopes

A single broad delegation survives a local exception when it still covers a real decision. Counting every implied subdecision would give complex projects more weight. A user can also choose a boundary and delegate a narrower choice. Require viable alternatives and attributable authority at each level. This preserves explicit delegation without treating external mandates as personal choices. See [scope controls](../algorithm/cases.md#delegation-scope).

## 0021 · Accepted · Separate volunteered conditions within a reply

Compare the meaning of each added requirement with the question it answers. A single message can answer a question and independently introduce other requirements. Counting the entire reply would reward tools that elicit more detail. Discarding it would penalize users who combine their instructions. Combine qualifying additions with the opening request once per goal. See [mixed replies](../algorithm/cases.md#mixed-replies-and-initial-detail).

## 0022 · Accepted · Test dependence on broad requirements questions

A general question can elicit details before a user has time to volunteer them. Keep independently supported opening evidence. For a separate D/B check, remove all goals with a substantive answer to a broad requirements question before execution, regardless of direction. Removing only B would bias the comparison toward D. Including every narrow clarification could obscure the specific effect under study. Report lost eligibility separately from direction changes. See [comparison cases](../algorithm/cases.md#broad-follow-up-comparison).

## 0023 · Accepted · Resolve question links at the individual question

Allow an explicit reference with one supported match as well as a reliable native question link. Requiring native identifiers would lose clear text replies. Choosing a nearby question would misattribute answers. When reliable links conflict, withhold the dependent selection. Under decision 0008 an option still requires unambiguous mapping. Independently expressed authority can survive a missing option order. See [linkage cases](../algorithm/cases.md#question-linkage-and-authority).

## 0024 · Accepted · Count affected answers separately from reasons

Several views may represent one answer, and one answer may have multiple gaps. Count confirmed identities once, retain overlapping reasons and report unresolved duplicate candidates separately. This preserves information about simultaneous failures without penalizing more verbose formats. See [answer coverage](../architecture/overview.md#question-and-answer-links).

## 0025 · Accepted · Separate source identity from repeated decisions

A model-facing message can accompany a user event without a verifiable link. Keep it as context and reserve duplicate counts for established copies. Conversely, two separately supported user events can express one decision. Preserve both observations and resolve repetition against goals in shared extraction. Otherwise transcript verbosity or repeated reminders can alter weighting. See [multiple views](../algorithm/cases.md#multiple-views-of-an-input).

## 0026 · Accepted · Reconcile matching records and isolate conflicting evidence

Within a verified message identity scope, collapse equivalent occurrences and retain their references. Flag conflicting variants together. A later line alone does not establish a correction. Keep a choice once only if every supported version independently establishes it and the conflict leaves its provenance trustworthy. This preserves unrelated evidence while avoiding arbitrary choices from file order. See [identity rules](../architecture/overview.md#multiple-views-and-repeated-inputs).

## 0027 · Accepted · Score the retained conversation at analysis time

Use the effective conversation at the fixed run instant, then apply the requested interval. A later rollback can change a report for an earlier month. This avoids rewarding formats that leave withdrawn turns readable and makes no claim to reconstruct an earlier snapshot. Exclude withdrawn choices and their supporting context. Preserve ordinary replacement rules when the conversation remains intact. See [rollback cases](../algorithm/cases.md#retained-conversation-after-rollback).

## 0028 · Accepted · Preserve agreement across plausible retained histories

When the active history is uncertain, keep only the same trustworthy choices under every supported version. Choosing the newest file can silently restore discarded turns. Excluding the whole thread loses verifiable common history. Flag uncertainty separately from known removals. See [conversation rollback](../architecture/overview.md#conversation-rollback).

## 0029 · Accepted · Exclude generated summaries from behavioral inference

A generated account can introduce conditions or omit a reservation of authority. Allow structural detection of compaction and possible missing context. Never complete a vague acknowledgment using summary claims. Assess independent later instructions on their own. See [summary controls](../algorithm/cases.md#summary-and-restatement-controls).

## 0030 · Accepted · Date reaffirmations within the selected interval

Apply decision 0018 across a gap when original evidence establishes the same goal, scope and schedule. Require independent evidence of an intervening effective change before splitting a reaffirmation. Count the first independently qualified observation inside the selection. This can move the date when the interval changes and avoids importing earlier text. See [schedule rules](../algorithm/scoring.md#schedule-scope-and-dates).

## 0031 · Accepted · Preserve independent evidence across damaged lines

Continue after a malformed line and track missing context. Accept complete final records without a newline. An unparseable unterminated tail could be a partial write or lasting damage. Exclude it for this run without guessing why. See [damaged inputs](../algorithm/cases.md#damaged-and-evolving-inputs).

## 0032 · Accepted · Verify the original extent of changing files

Use the initial extent only when identity and original bytes can be verified. Pure appends can wait for the next run. Reject provisional contributions from changed or unverifiable files. The extra verification prevents combining interpretations from different contents of a single file. See [reader behavior](../architecture/overview.md#reading-changing-or-damaged-transcripts).

## 0033 · Accepted · Limit compatibility failures to affected semantics

A new field can be harmless while a change in history mode can alter the meaning of every candidate in a file. Preserve compatible observations and isolate failures at the scope that depends on the unknown semantics. Avoid version-only acceptance or rejection. See [format controls](../algorithm/cases.md#damaged-and-evolving-inputs).

## 0034 · Accepted · Reject over-limit records as units

A truncated instruction can reverse an interpretation. Limit bytes, nesting and aggregate structure before full object construction. Discard the entire offending record, report the specific limit and resume at the next record. A shallow collection can consume substantial memory. See [resource limits](../architecture/overview.md#resource-limits).

## 0035 · Accepted · Check differential loss under shared limits

Use shared safety limits. Different envelopes can still admit different subsets of identical instructions. Report losses by known source and format and investigate pole-specific differences on paired synthetic cases. Length cannot establish missing intent. See [resource controls](../algorithm/cases.md#resource-controls).

## 0036 · Accepted · Withhold profiles after resource exhaustion interrupts a run

Unread inputs could change which choices remain effective. If a run-wide limit prevents completing required work, provide safe coverage diagnostics and suggest a smaller selection. A profile from the first files would depend on processing order. See [resource limits](../architecture/overview.md#resource-limits).

## 0037 · Accepted · Respect the selected archive scope

Archive status can be independent of a transcript's observable content. Allow selected archived main transcripts without expanding the selection or claiming knowledge of an unobservable UI filter. See [archive scope](../architecture/overview.md#archives-and-compressed-rollouts).

## 0038 · Accepted · Fix the selected rollout representation

Prefer plain over compressed only for a selected canonical sibling pair. Do not count the unused representation as a verified duplicate by name alone. Automatic fallback could reintroduce withdrawn history. See [selection controls](../algorithm/cases.md#archive-and-compression-controls).

## 0039 · Accepted · Validate compressed inputs before releasing evidence

Target bounded offline decoding subject to validation. Report unsupported compressed files explicitly. Even complete JSON lines can precede a late decoder error. Discard provisional contributions on stream failure or file-wide decoding limit and reassess affected links. See [compression controls](../algorithm/cases.md#archive-and-compression-controls).

## 0040 · Accepted · Separate known fixture loss from observed gaps

A synthetic deletion can leave only an unlinked model view. Count the view in analysis without claiming a missing human decision. Keep the known loss in the evaluation ledger. See [adapter acceptance](../architecture/overview.md#adapter-acceptance).

## 0041 · Accepted · Require exact core cases at each layer

A false positive can hide an omission in a matching score. Verify provenance and normalized observations independently of evidence and scoring. Specify what must survive and what must be withheld in ambiguous cases. Require zero discrepancies per deterministic core case. See [paired controls](../algorithm/cases.md#paired-source-acceptance).

## 0042 · Accepted · Measure observability and report loss separately

A correct reader can still lose end-to-end coverage when upstream history is incomplete. Measure both against their own denominators and track changes in report eligibility and direction. Leave broader language and fairness thresholds open pending validation. See [paired controls](../algorithm/cases.md#paired-source-acceptance).

## 0043 · Accepted · Recognize explicit adoption within its scope

A user may define acceptance criteria by selecting individual conditions or adopting an unambiguous complete list. Count the selected conditions once. A uniquely referenced decision among viable alternatives can establish authority without repeating the option name. Do not transfer adoption to unrelated instructions. See [adoption rules](../algorithm/scoring.md#adopting-referenced-material).

## 0044 · Accepted · Preserve uncertainty about missing requirements

A missing incorporated specification can hide qualifying detail. Withhold D/B when the missing content matters, retain independent decisions and keep the selected input boundary intact. See [referenced material controls](../algorithm/cases.md#referenced-material-controls).

## 0045 · Accepted · Preserve meaning across mixed message boundaries

Flattening can create an instruction across an unknown block. Preserve fragment references and require compatible origin, order and continuity for joint interpretation. Withhold disputed judgments even when simply removing a fragment would leave an apparently valid brief. Keep independent choices. See [mixed messages](../architecture/overview.md#mixed-messages-and-user-attribution).

## 0046 · Accepted · Disclose presumed authorship for ordinary interactive input

A verified interactive profile can support a limited presumption for ordinary native inputs. Keep this basis visible because hidden automation can look identical. Mixed or conflicting origins and structured answers require separate evidence. See [attribution rules](../algorithm/scoring.md#ordinary-input-and-mixed-origin).

## 0047 · Accepted · Start with one strict TypeScript package

Use Node.js, pnpm, compiled ESM and the built-in Node test runner. A single package keeps initial build and test configuration small. Isolate filesystem code so future consumers can reuse pure analysis and scoring. Reconsider workspaces with a second independent deliverable. See [package boundaries](../architecture/adapters.md#package-and-boundaries).

## 0048 · Accepted · Separate provisional observations from verified results

A late decoder failure can invalidate a file and a later withdrawal can change earlier evidence. Stream provisional observations, close each file explicitly and require a complete batch before scoring. This requires dependency tracking and bounded temporary state. See [three stages](../architecture/adapters.md#three-stages).

## 0049 · Accepted · Generate temporary synthetic histories

Keep history files ignored. Track reproducible synthetic generators and independent expectations to exercise valid formats, damaged bytes and late failures without admitting personal logs into version control. See [first fixture suite](../architecture/adapters.md#first-fixture-suite).

## 0050 · Accepted · Reject duplicate object keys

Conflicting mode declarations can change the meaning of every later input. Reject the entire row on any duplicate decoded object key, including repeated values and escape aliases. Report `duplicate_key` and continue at the next boundary. See [parser controls](../architecture/adapter-validation.md#safety-and-limitations).

## 0051 · Accepted · Keep clock reliability separate from candidate coverage

For the initial [profiles](../architecture/adapter-validation.md#supported-observations), keep Claude timestamps provisional. Use original Codex writes as a reported fallback. Prefer paginated event start, then completion when start is absent. Preserve clock conflicts and exclude copy clocks. The same collaboration can have different observable date coverage across formats.

## 0052 · Accepted · Keep attribution unconfirmed in the first profiles

An input channel or role can also carry automated input. None of the current profiles establishes the interactive precondition of decision 0046. Keep native candidates and gaps. Test authorship assumptions only in the [separate ledger](../architecture/adapter-validation.md#paired-results).

## 0053 · Accepted · Bound the initial reader experiments

Limit bytes, nesting, values, file count, cumulative I/O and retained state under [shared experimental ceilings](../architecture/adapter-validation.md#safety-and-limitations). The same content can cross a limit in just one format. Keep per-format diagnostics. Revisit defaults before deployment.

## 0054 · Accepted · Require verifiable retained history

Count complete user turns for confirmed rollback, including steers within the same turn. Compare the retained state as well as the supported fields across common prefixes. Multiple entries for the same verified identity can differ in object order or unrelated envelope fields. Preserve conflicts and withhold disputed content. See [history checks](../architecture/adapter-validation.md#safety-and-limitations).

## 0055 · Accepted · Validate plain transcripts first

Keep the compression gate in decision 0039 closed for this implementation. Explicitly report missing compressed coverage. Maintain plain sibling precedence with no fallback until decoder memory, cumulative output and late failure behavior are independently verified.

## 0056 · Accepted · Separate transcript coverage, semantic fixtures and recognition experiments

The [current readers](../architecture/adapter-validation.md) cannot establish a human author. Even a clear sentence can be automated. Keep decision 0052 in force for all three profiles, with no CLI override. Use verified observations for coverage. Use explicit synthetic facts to exercise resolution, scoring and report generation. Test isolated expressions separately without sending answer keys to the recognizer. A complete demonstration cannot establish automatic profiling capability. See [validation](../algorithm/report-validation.md).

## 0057 · Accepted · Divide shared choices and match independent support

A single delegation covering several outcomes must conserve its weight. Divide it equally over distinct surviving goal groups before applying each cap. Count independent support using a maximum matching between goal groups and independent choice sources, both overall and per side. This avoids letting traversal order or multiple scopes supply extra witnesses. Uncertain related outcomes share a group until the boundary is resolved. See [scoring](../algorithm/scoring.md#from-events-to-a-score).

## 0058 · Accepted · Preserve missing premises

Source attribution, semantic validity and evidence strength answer different questions. Medium strength cannot repair uncertain authorship or meaning. Test timing and scope against explicit facts. Withhold disputed opening judgments. Keep an uncontested replacement when prior use or review remains unresolved. Record reasons and test both surviving choices and omissions. The [resolution contract](../algorithm/report-validation.md#resolution) identifies the assumptions supplied by the fixture.

## 0059 · Accepted · Explain sensitivity without a confidence percentage

Show weight, independent support and evidence dates. Report direction retention and lost eligibility separately. Removing a goal removes only its original allocation. Redistributing the weight could hide dependence on that goal. Omit a session check if provenance is incomplete. Keep 45% and 55% as the comparison baseline and evaluate 40% and 60% separately. Test bounded gaps outside the observed score. Treat a generic skip as unknown. See [examples](../algorithm/report-validation.md#checks).

## 0060 · Accepted · Isolate demonstrations at the command boundary

Accept built-in synthetic facts only in demo mode. Analysis accepts explicitly selected files and no annotations. Default to localized terminal output, with language-independent JSON on request. Write neither to disk by default. Hide percentages for insufficient axes in terminal prose. Keep exact nonzero-sample fractions with their state in JSON. Omit numerical shares for empty samples. See [CLI](../algorithm/report-validation.md#local-command).

## 0061 · Accepted · Resolve established replacements before removing undated contributions

An undated change cannot earn weight. Filtering it first can restore a superseded instruction. When synthetic facts establish the scope, sequence and replacement independently, resolve the change first and exclude undated contributions from the result. An inherited copy cannot replace an original. Withhold a brief judgment if disputed additions could change it. Preserve unrelated choices. See [date requirements](../algorithm/scoring.md#inputs-and-boundaries).

## 0062 · Accepted · Launch the local browser experience from the terminal

One launch command will open the [local browser interface](../architecture/overview.md#planned-local-browser-experience) for selection, consent, progress and results. This keeps the ordinary user journey in one place and leaves technical diagnostics available on demand. Decision 0060 continues to govern explicit CLI commands. The browser flow is planned. It changes neither the attribution rules nor the permission to read selected sources.

## 0063 · Accepted · Separate discovery from analysis

In the [planned browser flow](../architecture/overview.md#source-selection), users choose which tools to search and initiate discovery. Manual selection also accommodates relocated transcripts. Discovery is limited to file metadata. Confirm the analysis scope separately before reading session contents. The location of a file establishes neither its format nor the author of any message.

## 0064 · Accepted · Bind manual selections to an explicit tool

The planned [manual selection](../architecture/overview.md#manual-selection) accepts individual files, multiple files or a folder for a named tool. This supports relocated histories while keeping discovery within the authorized location. Skip symbolic links and unsupported inputs. Explain mismatches without guessing another format or expanding access.

## 0065 · Accepted · Leave unfamiliar filenames unchecked during discovery

A backup folder can contain both renamed transcripts and unrelated JSONL data. Use [candidate file defaults](../architecture/overview.md#candidate-file-defaults) to preselect standard names and files the user chose individually. Require explicit selection of other eligible files. Confirm the final list before reading contents. Filename matching grants no exception to input exclusions or format validation.

## 0066 · Accepted · Review dates and authorize one analysis together

Combine file review, date selection and the local data handling explanation on the [analysis scope page](../architecture/overview.md#analysis-scope-and-consent). A single explicit action authorizes one run. Discovery consent never carries over to content access. Showing the requested interval separately from verified coverage keeps users from mistaking file metadata for a record of their activity.

## 0067 · Accepted · Disclose attribution limits before experimental analysis

Keep [experimental analysis](../architecture/overview.md#experimental-analysis-and-progress) available for local coverage checks. Explain the current attribution limit before consent so users can decide whether coverage alone is useful. Show real progress and allow cancellation. Distinguish an interrupted run from a completed check with no attributable choices. A synthetic report always requires a separate user action and a clear label.

## 0068 · Superseded by 0091 · Give coverage a standalone summary

Use a [coverage report](../architecture/overview.md#standalone-coverage-report) with visible limitations and expandable diagnostic details. This lets users check what the analysis covered even when no personal profile is available. Defer activity heatmaps, usage trends and personal tool comparisons for separate evaluation. Candidate timestamps and file counts alone cannot establish who was active.

## 0069 · Superseded by 0093 · Keep profile explanations and limitations together

Organize the [complete profile report](../architecture/overview.md#complete-profile-report) as one scrollable page with five sections. Readers can move freely between the character, preferences, evidence, collaboration suggestions and reliability checks. Surface material uncertainty where it changes the interpretation. Ground personal statements in scored evidence and label general advice separately. The entire reading experience must work offline.

## 0070 · Accepted · Personalize explanations within each profile

Two people with the same four letters can differ in how often they made opposing choices. Keep character identity fixed and [adapt the explanation](../architecture/overview.md#evidence-based-personalization) to supported behavior. Include contrary observations and fall back to conservative copy when details lack support. Keep all copy selection deterministic and downstream of scoring.

## 0071 · Accepted · Introduce the character before showing percentages

Use a [Classic profile reveal](../architecture/overview.md#profile-reveal) with a recognizable character, a playful headline and a short, evidence-based description. Allow up to four supported tags. Readers encounter the four pairs of percentages together in the next section so they can interpret each pair in context. Show limitations that affect the headline immediately.

## 0072 · Accepted · Show each preference on a two-ended scale

Use [four horizontal scales](../architecture/overview.md#four-preference-scales). A radar chart would give one pole more area despite both choices having equal standing. Distinguish balance, insufficient support and an absence of evidence. Explain the observed choices and limitations next to each result and link to the evidence. Keep percentages separate from reliability and defer strength grades until calibrated.

## 0073 · Accepted · Explain choices with inspectable evidence cards

Identical scores can reflect different combinations of choices. Give each axis a [behavior evidence card](../architecture/overview.md#behavior-evidence-cards) that describes both sides and mixed goals. Keep events, goals, independent support and weight distinct. Show limitations up front and let readers inspect the arithmetic and individual contributions using local references. Keep transcript content and source identities out of every view.

## 0074 · Accepted · Ground collaboration suggestions in observed choices

The [collaboration guide](../architecture/overview.md#your-ai-collaboration-guide) separates observed patterns, conditional trade-offs and optional experiments. Identical profiles can arise from choices in different goals. Require evidence for any claimed connection or sequence. Use offline localized templates and let readers copy a visible example on request. Readers decide where to use it. The report never applies it for them.

## 0075 · Accepted · Explain reliability through eligible removal outcomes

The [reliability section](../architecture/overview.md#report-reliability) separates coverage, eligibility, sensitivity, limitations and privacy. A removal can preserve the numerical direction while leaving too little evidence to classify. Count each [final outcome](../algorithm/scoring.md#explain-sensitivity-separately) once and keep the two overlapping audit metrics available. Present known gaps separately. Make the explanation and calculations available offline.

## 0076 · Accepted · Explain unresolved preferences on their own terms

A balanced axis and an axis with insufficient evidence can produce identical codes. In [partial and exploratory reports](../architecture/overview.md#partial-and-exploratory-reports), use the reason to explain each unresolved axis. Present two characters with equal prominence only for a single balanced axis alongside three directed axes. Show a group only when both defining preferences resolve. Retain supported guidance and reliability details without introducing progress toward a type or changing eligibility.

## 0077 · Accepted · Keep reports temporary unless the reader saves one

Use an [in-memory session](../architecture/overview.md#report-actions-and-session-lifetime) with explicit and automatic shutdown. Returning home clears the current analysis. Reanalysis requires fresh consent. Language changes reuse the result. Offer a [standalone HTML report](../architecture/overview.md#standalone-html-report) for private offline use on request. Explain the sensitivity of the saved file and preserve limitations and demo labels. Omit automatic history, trend comparisons, PDF and share cards from this milestone.

## 0078 · Accepted · Run local analysis behind a temporary browser interface

Use a [loopback Node.js service](../architecture/overview.md#local-service-and-browser) with authenticated local requests and an independent analysis worker. Synchronous verification must leave the service responsive to cancellation. Reuse the existing contracts, adapters and scoring rules. Keep the CLI available independently and share a filtered presentation model between browser and offline HTML. Bundle core resources for operation without external services.

## 0079 · Accepted · Share React report components between browser and export

Use [React, TypeScript and Vite](../architecture/overview.md#frontend-and-report-rendering) to build the local interface. Shared report components keep behavior explanations and limitations consistent across live and saved views. Use native CSS, custom properties and SVG for Classic styling, and separate localized resources for English and Simplified Chinese. Ship prebuilt assets and avoid unnecessary runtime dependencies.

## 0080 · Accepted · Keep path selection outside the browser

Use a tool-specific [native picker](../architecture/overview.md#manual-selection) for files or a folder, with interactive terminal input if unavailable. Browsers receive review metadata and temporary references. Only inspect subfolders of a custom location on explicit request. Bind each one-run authorization to reviewed file identities, tools and dates. Keep discovery and analysis separate and verify exclusions, cancellation and replacement on synthetic inputs.

## 0081 · Accepted · Check the two full scans before authorizing a browser run

The [existing ceilings](../architecture/adapter-validation.md#safety-and-limitations) apply across tools. Both the initial scan and verification read the selected files in full. Check count and total size from metadata at [scope review](../architecture/overview.md#resource-limits) and on the service before issuing a grant. Let readers adjust the selection explicitly. Automatic batching could separate linked histories and change duplicate or rollback resolution. Distinguish runtime limits and discard partial results. Evaluate larger ceilings independently on synthetic workloads.

## 0082 · Partially superseded by 0095 · Separate report dates from file consent

Keep [dates and file access](../architecture/overview.md#analysis-scope-and-consent) on one page. Ask for sources and dates first, show the scan footprint and allow manual changes before authorization. Date filtering acts on records after history resolution. Never discard a file based on its name or modification date.

## 0083 · Accepted · Release independent histories within one coverage run

Group authorized files by adapter source and thread established from contents. Keep every variant together until [history resolution](../architecture/overview.md#resource-limits). Release the rows after provisional aggregation. Preserve input references and withhold all aggregate results on interruption. This partition relies on current history rules. Keep ordered callbacks separate.

## 0084 · Accepted · Increase experimental capacity for grouped coverage

Following [synthetic capacity checks](../algorithm/report-validation.md#coverage-capacity), allow up to 1 GiB and 256 files in browser and CLI coverage, with two full scans sharing 2 GiB of reads. Keep 100,000 state units per group and cap total state work at 1,000,000. Keep structural protections and stricter ordered reader limits. Capacity does not change attribution or scoring eligibility.

## 0085 · Accepted · Separate prototype acceptance from personal profiling

Evaluate the [offline prototype](../algorithm/report-validation.md) on synthetic evidence and transcript coverage separately. Require a dedicated review of automatic attribution and choice extraction before proceeding to sharing. Passing synthetic tests cannot establish personal profiling accuracy.

## 0086 · Partially superseded by 0096 and 0104 · Make file consent directly inspectable

Nested disclosures obscured the files behind a selection. Show small groups directly, provide a partially checked state for mixed selections and put the selected count on the [analysis button](../architecture/overview.md#analysis-scope-and-consent). Keep explicit per-run consent and the existing resource checks.

## 0087 · Superseded by 0089 · Keep time zone overrides optional

Free text allowed invalid time zones during ordinary date selection. Show the computer time zone by default and offer listed alternatives in advanced settings. Preserve the effective zone in the report and leave CLI controls unchanged.

## 0088 · Accepted · Collect scoring calculations under reliability

Repeated disclosures interrupted the [behavior evidence cards](../architecture/overview.md#behavior-evidence-cards). Keep observations, opposing choices and caveats on the cards. Provide a single expandable calculation section under reliability in live and saved reports. Scoring and evidence eligibility stay unchanged.

## 0089 · Accepted · Use local dates in the browser

Even an optional override adds a second decision to date selection. Use the browser’s local time zone when opening or revisiting the scope page. Keep the effective zone in coverage reports and exports for reproducibility. The CLI still supports explicit zones.

## 0090 · Superseded by [0099](#0099--accepted--keep-source-selection-visible) · Separate adding a source from replacing it

A highlighted tool could obscure files still selected from another tool. Start with a direct search per tool. Offer explicit addition or replacement after discovery and removal when both sources are present. Commit replacements only after finding new eligible files. Preserve unchecked items during additions. Reveal manual selection and folder recursion on demand. All discovery remains metadata-only until separate consent.

## 0091 · Accepted · Reserve file coverage for developer diagnostics

File verification and candidate counts cannot answer a personal profiling question. Keep the synthetic preview explicit and isolate local file checks in developer tools. Give concise guidance, collapse technical details and exclude diagnostics from report export. Keep useful coverage and limitations alongside supported profile conclusions. This supersedes the standalone coverage result and its export. Consent, scoring and calendar rules are unchanged.

## 0092 · Accepted · Analyze synthetic inputs before revealing a result

Run the built-in semantic facts through evidence resolution and scoring on demand. Show the processing stages without an artificial delay. Open the shared report automatically and offer another numbered input. Cover all 16 profiles, partial and exploratory results, mixed behavior and missing evidence. A gap can qualify a conclusion independently of the report type. These fixtures test the journey from supplied facts to a report. They cannot establish extraction accuracy or personal attribution. Keep local diagnostics separate as in 0091.

## 0093 · Accepted · Keep the first read short

Repeated warnings and a separate audit chapter obscured the [profile](../architecture/overview.md#complete-profile-report). Aim for a one-to-two-minute read with a character reveal, four preferences and up to two practical suggestions. Put behavior counts inside each scale and move the reliability checks and calculations from 0075 and 0088 into one collapsed method disclosure. Summarize limited support once and show consequential gaps next to affected findings. Keep sample labeling, scoring, eligibility and audit data intact in both languages and offline HTML. This changes presentation only.

## 0094 · Accepted · Use plain collaboration guide headings

In the shorter report from 0093, adjacent scales can share the same scroll position. Following a heading link may give no visible feedback. Keep the [guide](../architecture/overview.md#your-ai-collaboration-guide) headings static in both languages and offline exports. Keep the copy action with each example and the evidence disclosure on its scale.

## 0095 · Accepted · Pick files before filtering records

Showing dates above the file list implied that discovery had already checked record timestamps. Reverse that order from 0082 on the [scope page](../architecture/overview.md#analysis-scope-and-consent). Keep metadata-only discovery, full scans after consent and the default 90 local dates. When dates alone exclude all rows, offer a direct return to the date selector with the same selection. Require fresh authorization before reading again. Never widen the period automatically or recommend widening an all-dates check.

## 0096 · Accepted · Separate file disclosure from selection

Keep all [file groups](../architecture/overview.md#analysis-scope-and-consent) collapsed initially, replacing the small-group exception in 0086. The checkbox changes selection and the rest of the row shows or hides files. Keep the permission summary visible and let readers expand scan details. Show preset dates inline when space permits. Use a two-click calendar for custom dates from January 2022 through today without limiting all dates or changing the CLI.

## 0097 · Accepted · Keep routine actions self-explanatory

Avoid instructions that repeat visible controls. Keep capability limits, one-run consent and recovery actions visible on the [check page](../architecture/overview.md#analysis-scope-and-consent). Disclose discovery and scan mechanics on demand. Explain runtime limits when they affect the check.

## 0098 · Accepted · Verify Codex session versions before counting records

Recognize underscore-suffixed rollouts as [session versions](../architecture/overview.md#candidate-file-defaults). Selecting the old file alone can restore withdrawn records. Combining every suffix can double-count or discard continuations. Resolve only verified [paginated chains](../architecture/adapter-validation.md#codex-session-versions) within consent, withhold disputed histories and preserve independent threads. Do not infer the active version from timestamps or read a vendor database.

## 0099 · Accepted · Keep source selection visible

Replacing the initial controls with add and change actions made combined selection hard to predict. Keep both [source cards](../architecture/overview.md#source-selection) visible throughout selection. Each card toggles one tool and its file section. Scope manual additions to that section, keep file checkboxes independent and require separate consent for reading. This supersedes 0090.

## 0100 · Accepted · Keep local check progress neutral

A single character during a [local check](../architecture/overview.md#experimental-analysis-and-progress) can look like a prediction. Use the four-color brand mark with optional motion. Let the worker determine the stage and file counts. Never hold a result for the animation to finish.

## 0101 · Accepted · Preserve history across verified auxiliary records

Classify [known metadata](../architecture/adapter-validation.md#auxiliary-records-and-compatibility) according to the persisted envelope. A token count must not erase independent input during rollback. Require compatible identifiers and ordering, never infer a human choice from metadata and keep disputed histories withheld. Extend missing-mode recognition only to individually verified header versions.

## 0102 · Accepted · Explain skipped records and version checks separately

A verified file can contain valid records outside the adapter's projection or budget. Keep the [diagnostic summary](../architecture/overview.md#standalone-coverage-report) compact, distinguish reasons in details and reserve selection guidance for known unchecked versions. Preserve the underlying row dispositions and the conservative treatment of disputed history. Expose no paths, native identifiers or transcript content.

## 0103 · Accepted · Preserve bounded Codex start signals

Expose [start counts](../architecture/adapters.md#codex-start-diagnostics) in developer diagnostics. A session header cannot describe every later start and a start cannot establish who supplied each input. Keep only categorical signals, count lineage separately and leave unresolved authors unscored.

## 0104 · Accepted · Simplify manual selection and check labels

Open the picker directly from either file or folder selection. Group the optional subfolder checkbox with the folder button and default it to off. Keep the count in the [selection summary](../architecture/overview.md#analysis-scope-and-consent) and use a fixed **Start check** label. One-run consent and limits remain unchanged.

## 0105 · Accepted · Separate experimental collaboration highlights

Offer [collaboration highlights](../architecture/overview.md#collaboration-highlights) alongside the fictional demo. Require separate one-run consent for sequence and message-length analysis. A pattern can be interesting even when its author is unknown. Keep file checks in developer tools, personal scoring closed and highlights out of exports. No model, account, background collection or additional client setup.

## 0106 · Accepted · Use recorded dates for quiet selections

When a complete [highlights](../architecture/overview.md#collaboration-highlights) run has no single-history scene, allow one three-day pattern across selected sessions. Count adjacent pairs within each file and date. Never assemble dialogue across files, infer a routine or store activity dates. Withhold this fallback on partial data or multiple versions of a history.

## 0107 · Accepted · Count distinct turns with adjacent pairs

Allow a single-file Catch practice scene in [collaboration highlights](../architecture/overview.md#collaboration-highlights). Require at least four distinct confirmed turns. Each must contain an immediately adjacent input and AI text pair. The turns may be separated. Show only the qualifying turn count. Do not infer response speed, authorship or personal traits.

## 0108 · Accepted · Describe collaboration in selected records

Ordinary transcripts can contain automated or shared inputs. The first release will describe the collaboration style visible in the verified portion of the selected records during the selected period. Keep the four-direction requirement for a named character. Explain the supporting observations and coverage gaps. Leave unresolved dimensions open.

This changes the subject of the [planned report](../architecture/overview.md). The [personal scoring prototype](../algorithm/scoring.md) retains its attribution requirements. Neither its axis definitions nor its thresholds automatically transfer to record-level analysis. Selecting files grants no new permissions. Keep diagnostics, highlights and synthetic examples separate.

## 0109 · Accepted · Score four dimensions of recorded collaboration

Implement [record styles](../algorithm/record-style.md) independently of the synthetic personal profiles. A record can establish input counts, relative lengths and matched tool events without establishing intent. Require a separate one-run grant. Withhold the character if any dimension is unresolved. Treat numerical boundaries as experimental.

## 0110 · Accepted · Separate coverage from agreement

For each [record-style dimension](../algorithm/record-style.md), require directional votes from at least three sessions and at least half of the contributing sessions. Require two-thirds agreement among those votes. This prevents two sessions from deciding a dimension while allowing some abstentions. Retain the veto for opposing client trends.

## 0111 · Accepted · Use one browser experience for previews and local records

Use the same record adapters, voting rules and report view for fictional and local inputs. Label samples and keep the personal scoring prototype out of the browser flow. Explain supported observations even when there is too little evidence to name a character. Keep explicit file consent independent of preview navigation.

## 0112 · Accepted · Test a single-command local launcher

Target a GitHub source release and an npm launcher for users with Node.js. The first download needs network access. Bundle the browser and worker so analysis stays local and requires no build tools. Keep the checkout and [test package](../algorithm/report-validation.md#local-package-check) private in their manifests pending release review.

## 0113 · Accepted · Save a local character PNG

Offer one [Roast card](../algorithm/record-style.md#character-card) for a resolved collaboration style. Reuse the report character and keep the preview collapsed below the report. Restrict rendering to a known code, language and sample flag. Keep full local reports private and omit sharing from partial results and saved HTML.

## 0114 · Accepted · Show both possibilities for a single split vote

Apply the distinction in decision 0076 to the [record style report](../algorithm/record-style.md). Show two equally prominent candidates only when three dimensions resolve and the fourth has enough directional votes but no two-thirds majority or client conflict. Keep the original code and votes. Neither candidate unlocks a share card.

## 0115 · Accepted · Allow a brief in-memory handoff on reload

For the [local browser](../algorithm/report-validation.md#browser-workflow), allow one handoff within eight seconds to a reload of the same history entry when the browser keeps a shared worker alive. Consume the handoff only after the latest recipient has installed its own page-hide listener and acknowledged receipt. Interrupted reloads may retry within the original deadline. Keep authentication unchanged. Never write the key to storage or hand off file selections, analysis grants or reports. Query existing session status only. When recovery fails, show restart guidance with optional terminal instructions.

## 0116 · Accepted · Preserve unsubmitted choices across a same-tab reload

Amend 0115 to include temporary UI choices in the same in-memory handoff. Limit the draft to language, mode, source categories, random run-local file IDs with check states and date controls. No names, paths, contents, grants or reports. Restore the service's current job or report before considering a draft. Match choices by ID only and require fresh confirmation. See [browser validation](../algorithm/report-validation.md#browser-workflow).

## 0117 · Accepted · Bridge reloads when shared workers terminate between documents

Amend 0115 and 0116 for browsers that ignore the extended lifetime option. Use a same-origin service worker with a scope outside the application page and no fetch handler. Extend the deposit event for eight seconds and apply the same entry, expiry and recipient acknowledgement checks to both transports. Only the static script and registration may outlive the worker. Keep credentials and drafts in memory and request unregistration on explicit exit. Preserve the original [reconnection path](../algorithm/report-validation.md#browser-workflow) when handoff fails.

## 0118 · Accepted · Offer one local collaboration style workflow

The [browser](../algorithm/report-validation.md#browser-workflow) opens only record selection and style analysis. Keep synthetic galleries, HTML snapshots, developer checks and highlights for tests. Keep the four-direction requirement for sharing and all verification rules. Preserve the character layout and label cards with the scope of the result. Collapse secondary details while keeping consent, failures and recovery visible.

Home clears the current analysis. Remove the exit screen and browser shutdown control. Keep terminal interruption, authenticated service shutdown, disconnect and idle expiry. The message-only relay may leave a static registration after tab closure. Never store session state there.

## 0119 · Accepted · Simplify manual path selection and share cards

Amend 0080 to offer interactive terminal input alongside the [system picker](../architecture/overview.md#manual-selection) for deep locations. Accept one absolute path per prompt outside the browser. Distinguish a five-minute native timeout from cancellation and failure, preserving prior selections.

Amend 0118 to keep selection context in the report and remove the scope caption and flanking rules from the [character card](../algorithm/record-style.md#character-card) in both languages. Retain the character, brand, domain and sample marking.

## 0120 · Accepted · Build the public homepage as static files

Apply decision 0004 to the [Classic homepage](../design/design-system.md#classic-website). Build both languages from reviewed website assets. Refresh portraits, localized definitions and synthetic images separately from the product. Use `https://16vibes.com` as the canonical origin and `16vibes.com` as plain text on character cards. Prepare the site for Git-backed Cloudflare Pages with only the static directory as output. The [static output](../../site/README.md#static-output) must work without local service access, transcripts, telemetry or credentials. Keep domain and package release state independent. Give visitors a sample to explore before the package becomes available. Let them copy the command for later while showing availability separately in the hero and start guide.
