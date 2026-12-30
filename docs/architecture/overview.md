# Analysis architecture

The [first release target](../decisions/README.md#0108--accepted--describe-collaboration-in-selected-records) is an offline profile of collaboration in selected coding sessions. Scope every conclusion to verified records in the chosen period. Explain incomplete coverage and possible automation or shared use. Never infer who authored the inputs. Require independent support for all four directions before showing a character. The browser implements [four experimental dimensions](../algorithm/record-style.md). Calibration remains open.

The following pipeline describes the existing personal scoring design. Its semantic inputs currently come only from synthetic examples.

1. Source adapters produce [source observations](../../GLOSSARY.md). Preserve the available evidence about origin, content boundaries, order, relationships and gaps. Report skipped records and the dates actually covered.
2. Shared feature extraction distinguishes user instructions from generated or quoted material, identifies distinct choices, associates them with goals and grades the evidence for each axis. [Scoring](../algorithm/scoring.md) consumes these behavior events independently of the filesystem, UI and model provider. Identical inputs and scoring versions should produce identical results.
3. The local report explains the evidence and any gaps. Map resolved codes to [localized profiles](../algorithm/profiles.md) after scoring. Partial and exploratory reports preserve unresolved reasons. A share card uses verified aggregates that the user can preview.
4. Optional agent commentary operates on a reviewed summary. Declining it leaves the profile and report available.

## Planned local browser experience

After a build, `pnpm start` opens a local page in the user's browser. The primary action opens record-style selection. The labeled gallery uses the same record-style reader, scoring and report view. Only fictional transcripts are processed at build time. The home page footer has a collapsed developer tools section for local file checks. Launching the page grants no access to personal history. The page and core analysis must work offline after installation. Keep the public demo limited to synthetic data.

The [current CLI prototype](../algorithm/report-validation.md#local-command) supports explicit commands with terminal or JSON output. Preserve that path for scripts and advanced use without opening a browser. The CLI retains the earlier personal scoring prototype for synthetic facts.

### Local service and browser

The target launcher starts a temporary Node.js service on an ephemeral port on `127.0.0.1` and opens the default browser. Follow the [local access rules](privacy.md). Keep explicit CLI commands independent of the service. Bundle all required assets. Core operation needs no external network, database, account, API key or third-party service.

- **Service.** Own the active session, discovery scope, selection, one-use consent and job lifecycle. Resolve reviewed file references to paths inside the service. Send only the metadata required for selection to the selection view. Refuse overlapping runs.
- **Analysis worker.** Use the existing reader, adapters and attribution rules. Report the current input number during checks and verification, then the applicable history, evaluation and reporting stages. File position is not a count of verified files. Keep results provisional until a clean worker exit. On cancellation ignore queued messages, stop the worker and wait for exit before accepting another job.
- **Report.** Use one privacy-filtered presentation model and the same rendering rules for live and [saved reports](#standalone-html-report). Reuse the existing scoring engine for eligible evidence. Transcript runs can produce developer diagnostics or [collaboration highlights](#collaboration-highlights). Keep demo facts separate. Never serialize the service state into a report.

The [browser workflow and verification notes](../algorithm/report-validation.md#browser-workflow) describe current implementation limits. The [analysis worker and coverage projection](../algorithm/report-validation.md#local-analysis-worker) have separate tests. Use loopback only for service checks and reopen exports offline after shutdown.

### Frontend and report rendering

Build the browser application with React and TypeScript. Use Vite at build time and serve the built assets locally. Follow the [Classic design guide](../design/design-system.md) with native CSS, custom properties and SVG. Keep English and Simplified Chinese resources separate from scoring and presentation logic.

Render the live report and [standalone HTML](#standalone-html-report) from shared React report components and the same filtered model. Keep service controls outside the exportable report. Prefer native HTML for expandable details and navigation, embedding only the assets and offline interactions the saved file needs. Verify equivalent content, labels and limitations in both modes and languages.

Keep the initial dependency set small and the repository in one package. Use React state for the interface. Defer external state management, database and monorepo tooling.

### Source selection

Keep both tool cards visible and initially off. Selecting a card requests standard discovery for that tool only. Show a separate file section for each selected tool, with collapsed groups and an **Add local files** control even if discovery finds nothing. Selecting a tool and checking its files are independent. Deselecting a tool invalidates pending grants and drops its references, including manual additions, without affecting other tools or the files on disk. Reselecting runs standard discovery again. Cancellation, errors and duplicate-only searches preserve previous selections.

Show file metadata such as counts and sizes before asking for confirmation. Read session contents only after users confirm the selection for analysis. Both routes share the same [input scope](#initial-input-scope), format checks and attribution requirements. The current CLI accepts individual files only.

### Manual selection

Start manual selection inside the relevant tool section. Choose one or more files or a folder. Apply the selected tool’s discovery rules within the authorized folder. Do not follow symbolic links or cross the folder boundary. Keep the same restrictions when opening files for analysis.

Use a native file or folder picker launched by the local service. If unavailable, offer explicit interactive terminal input. Cancellation leaves the selection unchanged. Inspect only the selected directory by default. Require explicit opt-in for bounded recursion. Use temporary references and check identity from discovery through opening. If a file changes, picking it directly again under the same tool refreshes its metadata and replaces the stale reference. Confirm the updated selection before reading. Folder searches never silently refresh an existing selection. Test platform behavior separately with synthetic files.

After confirmation, validate the selected files with the designated adapter. Skip unsupported inputs with an explanation. Never switch adapters automatically. Show file verification, format recognition and evidence eligibility separately. A readable file can contain an unsupported format, and a recognized transcript can still lack attributable choices.

### Candidate file defaults

During folder discovery, apply the [input exclusions](#initial-input-scope) first. Preselect eligible JSONL files whose names match the chosen tool’s main transcript naming convention. List other eligible JSONL files separately, unchecked, so users can opt in to renamed backups. An eligible file selected directly by the user starts checked even if renamed. Neither route can override exclusions.

Show the selection for review before analysis. Never open unchecked files to identify their format. Recognize Codex filenames ending in a thread UUID followed by an underscore and a rollout UUID. Preselect them alongside the original in **Session versions**. Names guide grouping and initial selection. They cannot prove a version is current. Confirm the format from the contents of authorized files before treating them as transcripts.

### Analysis scope and consent

On one page, choose sources, review the files to read, then set the dates for records and authorize the check. Keep the selected count, source breakdown and total size visible. Start every group collapsed. Its row toggles disclosure independently of the selection checkbox. Groups above eight files also support sorting by size. A group checkbox reflects all, some or none selected. Discovery uses metadata only. A conversation may span multiple dates. Changing dates filters report records and never silently alters the selection. File names and modification times cannot establish the covered interval. Report actual coverage after verification.

Offer the last 7, 30 or 90 days, the past year, all available history in the checked files and a custom date range. Default to 90 local calendar dates, including today up to the analysis instant. Show preset dates next to the selector when space permits. Omit the extra label for all dates. Custom ranges require two picks on one calendar from January 1, 2022 through today. Include both endpoints and allow a single day. The lower bound applies only to custom browser checks. Use the browser’s local time zone for all dates. Record the effective zone in the report. Apply the same [date rules](../algorithm/scoring.md#inputs-and-boundaries) across tools. If the displayed dates change before confirmation, refresh the review before proceeding.

Keep one-run permission for checked files, local processing, no upload and no modification visible. Show file and byte limits up front. Explain runtime failures when they occur. Put metadata-only discovery, scan details and the account, model and telemetry policy in an adjacent privacy disclosure. Leave originals unchanged and do not save transcript text. Verification can scan the checked files in full. Resolving [rollback](#conversation-rollback) can require structural metadata outside the chosen dates. Skip message bodies outside the interval under the [privacy requirements](privacy.md).

**Start check** (**开始检查**) or **Generate highlights** (**生成花絮**) authorizes only the corresponding purpose for the displayed selection and interval for one run. No additional checkbox or dialog is required. Never add files discovered after confirmation. Require fresh confirmation for each subsequent run, including retries.

### Experimental analysis and progress

Label local file checks as experimental developer tools. Before asking for content access, explain that the [current transcript profiles](../algorithm/report-validation.md#resolution) can show coverage but cannot verify who made the choices. These inputs cannot yield a personal profile in this version. Selecting more files cannot resolve this limitation. Offer a separate, explicitly labeled synthetic demo that requires no personal history. Never substitute it for an analysis result or mix personal data into it.

Show actual work as it happens, from file checks and format verification through history resolution, evidence evaluation and report generation. Show the current file number and total only during stages that supply both. A file scanned may still need verification. Skip inapplicable stages. Local checks use the four-color 16Vibes mark to avoid suggesting a personality result. Its gentle animation respects reduced motion and never delays cancellation or completion. Keep transcript text, project names and full paths out of progress and error messages.

| Outcome | User experience |
| --- | --- |
| User cancels | Stop work, discard provisional data and return to scope review. |
| Damaged, changed or unsupported inputs | Explain the omissions. Keep independently verified coverage when dependencies can be resolved safely. |
| No matching records | Explain whether the selection, format or dates prevented coverage. Offer to review the relevant selection. |
| Run limit or incomplete verification | Show safe diagnostics only. Suggest fewer files for a limit or a new run for a verification failure. |
| Candidates with unverified authorship | Show observed coverage and explain why a personal profile is unavailable. |

Follow the [integrity rules](#reading-changing-or-damaged-transcripts) and [resource limits](#resource-limits). Never silently retry, broaden the scope or score an interrupted run.

### Standalone coverage report

The former standalone report is now a developer diagnostic only. Present a short outcome and an adjustment action. Offer a shortcut to the date selector only when every row was excluded by date, no file is missing or unrecognized and a narrower period than all dates was selected. With all dates selected, explain the run cutoff instead. Keep these counters in collapsed details. Show the requested interval and time zone, verified file counts by tool, the number of distinct dates with candidate records and the number of candidate inputs. Count a date once across files and tools. Label candidate dates as potentially provisional. A file check establishes consistency only. Candidate records cannot establish personal activity, session counts or independent choices.

Keep material gaps and the reason a profile is unavailable visible in the summary. Return to the selection for any retry. Do not suggest adding records to resolve an attribution limit. Interrupted runs retain the diagnostic treatment above.

Collapse technical details by default. Include file verification and format status, observed candidate dates, context, duplicate, unprocessed, unsupported and excluded records, unresolved authorship, date limitations, scoring rules and run parameters. Distinguish parse errors, unparsed tails, duplicate keys, incompatible fields, resource limits and intentional exclusions. Show [version blockers](adapter-validation.md#codex-session-versions) by affected file separately from overlapping row reasons. Suggest reviewing unchecked versions only when discovery and selection establish the difference. Use run-local references and omit raw text. See the [current coverage fields](../algorithm/report-validation.md#resolution).

### Complete profile report

When [all four axes resolve](../algorithm/scoring.md#from-scores-to-a-report), present three sections on one scrollable page. Aim for a one-to-two-minute first read. Treat reading time and screenshot appeal as usability goals pending user feedback. Keep the synthetic label visible for demonstrations. Show material limitations beside the affected conclusions, including on the opening screen when they affect the profile.

1. **Profile reveal.** Introduce the [character, code and group](../algorithm/profiles.md) with a brief description of the collaboration style during the selected period.
2. **Four preferences.** Explain each pair of alternatives and show both shares. Describe the tendency in everyday language.
   Expand evidence within each card to inspect supporting and contrary choices.
3. **Working with an assistant.** Offer at most two practical experiments, with relevant trade-offs and links back to the preferences.

Keep [method and sensitivity details](#report-reliability) in a collapsed disclosure below the guide. Generate the report offline using deterministic rules and separate English and Simplified Chinese copy. Do not infer ability, population rank or rarity. Sharing and optional model commentary remain outside this report milestone.

### Evidence-based personalization

Use the resolved code to look up the character and group in the [profile key](../algorithm/profiles.md). Each of the 16 characters has consistent artwork and a core description. Select headlines, tags, explanations and suggestions from localized copy using the scored choices, evidence strength and sensitivity checks. When the evidence cannot support a more specific claim, use the basic description or omit the claim. Preserve evidence on both sides of an axis.

For example, two Director reports can both lean toward staged review. In seven independent goals with one strong review choice each, seven staged reviews support a different description from four staged and three final-only reviews. In the second case, dropping any one staged review brings the result to balance. Explain that limitation alongside the preference. Refer to the observed review arrangements without inferring why they were chosen.

Apply these rules after scoring. Changing copy or language must leave scores, evidence and profile identity unchanged. Identical inputs, rule and copy versions, and language must produce the same text. Do not vary the wording randomly.

### Profile reveal

Open a complete report with the [Classic visual style](../design/design-system.md) on warm ivory. Place the original full-body, faceted character on the left and the text on the right on wide screens. Stack the illustration above the text on narrow screens. Identify the group by name and color. Show the localized character name, four-letter code and English name from the profile key without repeating identical labels.

Use a gently playful headline, a short account of the observed collaboration style and up to four evidence-backed tags. Apply the [personalization rules](#evidence-based-personalization) to all three. A tag can describe a mix of behaviors. Omit unsupported tags and keep material caveats visible beside the relevant text. Keep the demo label visible throughout a synthetic report.

Invite readers to scroll to the four preferences. Show percentages there, leaving the opening focused on the character and the choices behind it. No click or page change is required.

### Four preference scales

Use four horizontal, two-ended scales in [profile order](../algorithm/profiles.md). Start each with its everyday question and label both ends with the letter and localized name. Keep the poles in the same order across reports. For eligible results, show both smoothed shares and position a marker toward the favored end, with the midpoint at 50%. Mark the open interval between 45% and 55% as the balance region. Use the [exact result](../algorithm/scoring.md#resolve-each-axis) for placement and classification. Show complementary whole percentages by default. Increase precision when rounding would imply an exact endpoint, midpoint or decision boundary.

| Evidence and result | Presentation |
| --- | --- |
| Directed | Name the preference and explain the observed behavior, including contrary choices. |
| Balanced | Show both shares and the actual position within the balance region. Explain the mix. |
| Some evidence below the required minimum | Show an empty track without a marker or percentages. Explain which requirements failed. |
| No eligible evidence | Omit the scale and percentages. Explain why no choice could be scored. |

Give each axis a brief evidence summary, relevant limitations and a link to its supporting details on the same page. Keep [sensitivity and eligibility](../algorithm/scoring.md#explain-sensitivity-separately) separate from preference percentages. Omit combined confidence scores and uncalibrated strength grades. Personal runs with unverified authorship are restricted to [developer diagnostics](#standalone-coverage-report).

### Behavior evidence cards

Embed **See evidence** in each [preference card](#four-preference-scales) with scored events. Keep the interpretation and material limitations visible. Expand for behavior counts and eligibility details. Generate all claims offline from structured evidence and deterministic localized copy. Include contrary choices. Distinguish goals with evidence on only one side from goals with evidence on both sides. A mixed goal alone cannot establish the sequence of choices or the reason for a change.

Keep four quantities distinct. Count retained behavior events once each, count distinct goal groups from their memberships, take independent support from the [matching rule](../algorithm/scoring.md#from-events-to-a-score) and use the engine's allocated and capped weights for scoring. A shared event may cover several goals. A goal can support both sides, so adding their support counts can overstate the independent total.

For example, seven goals with one strong review choice each, four staged and three final-only, give the same weights as three staged-only goals, two final-only goals and two mixed goals with one strong choice on each side. Each mixed goal contributes half to each side. The samples contain seven and nine events respectively. Both yield a staged share of 5/9.

Keep calculations out of the cards. Collect all axes under one collapsed **View scoring details** control at the end of [report reliability](#report-reliability), including in saved HTML. Let readers inspect the rule, contributions, exact calculation and decision boundary using run-local goal references. Apply the [report privacy requirements](privacy.md) to the summary and all expanded views.

### Your AI collaboration guide

Title the third section **Your AI collaboration guide** in English and **你的 AI 协作指南** in Simplified Chinese. Combine the character's core description with deterministic, offline templates selected from the [behavior evidence](#behavior-evidence-cards). Use the following limits as ceilings. Omit items that lack support.

| Section | Maximum | Content |
| --- | ---: | --- |
| Preference | 2 | Ground each suggestion in observed choices on its scale. Use a plain heading without a navigation link. |
| Possible friction · 可能遇到的协作摩擦 | 2 | Describe conditions under which a trade-off might matter. Avoid implying the user experienced it. |
| Try next time · 下次可以试试 | 2 | Offer an experiment the reader can try, with at most one optional, copyable example instruction per suggestion. |

Check goal membership before saying that two behaviors occurred in the same goal. Verify the relevant order separately before describing a sequence. A profile code and marginal scores alone establish neither. Where the evidence only supports separate observations, keep them separate. Avoid ability judgments, causal claims and promises of improvement.

Show the complete example instruction before offering a one-click copy action. Select the wording from local English or Simplified Chinese templates and follow the [clipboard rules](privacy.md). Copying has no effect on the score or assistant configuration.

### Report reliability

Use a collapsed **How the analysis works** / **了解分析方法** disclosure in both browser and offline HTML. Summarize limited evidence once in the reveal. Keep material gaps and possible changes of direction beside the affected preference. Preserve all four removal outcomes and per-goal calculations inside the disclosure. Do not assign a confidence score, accuracy estimate or uncalibrated rating.

1. **Analysis overview.** Distinguish the requested period, verified coverage and dates with eligible choices. Count each unit once at the appropriate level. Label synthetic inputs and omit unavailable statistics.
2. **Evidence by axis.** Show weight, independent support, dates and the [eligibility checks](../algorithm/scoring.md#resolve-each-axis). Explain any unmet conditions.
3. **Sensitivity.** Summarize the [four removal outcomes](../algorithm/scoring.md#explain-sensitivity-separately) separately for goals and sessions. Show the raw direction and eligibility counts in the details. Explain when a check is unavailable.
4. **Limitations.** Explain relevant omissions, dependence on broad follow-up questions and [known gaps](../algorithm/scoring.md#sensitivity-to-known-gaps). Separate hypothetical scenarios from removal checks. Mark unbounded effects as unknown. Limit conclusions to the observed collaboration period.
5. **Privacy and scoring.** Make the [privacy rules](privacy.md), run parameters, rule version, exact calculations and evidence references available offline. External links are optional.

### Partial and exploratory reports

Give readers a self-contained account of the choices the evidence supports. Use the [report state and each unresolved reason](../algorithm/scoring.md#from-scores-to-a-report). The same question mark can represent balance or insufficient evidence.

| Result | What readers see first |
| --- | --- |
| Three directed axes, one balanced | Present both adjacent characters with equal prominence. Explain the shared preferences and the one distinction that remains balanced. |
| Three directed axes, one insufficient | Describe the three supported preferences and the missing evidence. Omit character candidates. |
| Up to two directed axes | Lead with the observed preferences and any balanced axes. Omit character matches. |
| All axes balanced | Explain the mix of choices on each axis. Balance can persist with ample evidence. |
| All axes insufficient | Explain what was observed and which conditions were unmet. Distinguish sparse evidence from no evidence. |

For example, a balanced opening in `?TDS` gives Director and Curator equal standing. With too few opening choices, the same code gives no candidates. Show the group whenever both opening and decision preferences resolve, including in `PT??`. Never pick a group from a candidate alone.

Keep the [scales](#four-preference-scales), evidence explanations and [method details](#report-reliability) available. Include [suggestions and copyable examples](#your-ai-collaboration-guide) only where supported, without borrowing a candidate's identity. Keep the scoring gates unchanged. Avoid progress toward a character, extra types and prompts to resolve balance by collecting more data. Personal inputs with unverifiable authorship remain ineligible for profiling. Keep [developer diagnostics](#standalone-coverage-report) and highlights separate.

### Report actions and session lifetime

Keep the selection and current result in memory for the active local session. Refreshing the page during that session may restore the view without reading files again. Switching between English and Simplified Chinese preserves the report, evidence and reading position. Do not reread files or rescore to change language.

| Action | Effect |
| --- | --- |
| Adjust date range · 调整时间范围 | Focus the date selector with the same files checked. Changing dates does not trigger a read. |
| Adjust files or dates · 调整文件或日期 | Return to the existing selection to edit tools, files or dates. Require [fresh confirmation](#analysis-scope-and-consent) before any content read, even when nothing changed. |
| Save offline report · 保存离线报告 | Explain what the file contains and offer to save or cancel. |
| Return home · 返回首页 | Discard selection, access grants, analysis state and report. Leave the local interface available for a new session. |
| End session · 结束体验 | Stop work, release temporary state and stop the local service. Leave explicitly saved files alone. |

Open the first synthetic record-style report with one explicit action. Allow navigation by input number and export of the current result. Do not ask the user to select a classification. Keep developer tools separate. Future personal reports should incorporate relevant coverage and limitations in reliability.

Handle terminal interruption as an exit. After a lost connection allow a brief reconnection window for refresh, then shut down if the browser stays disconnected. Warn connected users before an idle timeout. Do not depend solely on the browser reporting tab closure.

### Standalone HTML report

Offer an explicit save action on complete, partial and exploratory profiles, currently available as labeled demos only. Exclude developer diagnostics. Warn that dates, activity counts and collaboration preferences can be sensitive. Canceling must leave no report file. Keep the live result available after canceling or a failed save.

Produce a single self-contained HTML file with the report's visuals, local assets, explanations, limitations and expandable details. Preserve the synthetic label throughout demo exports. Follow the [export restrictions](privacy.md). The file must work offline after the service exits, without source access, a local installation or a server. Omit live controls for source selection, analysis and session management. Keep [character cards](../algorithm/record-style.md#character-card) in the live browser only. Defer historical comparisons and PDF export.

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

For [Codex version recovery](adapter-validation.md#codex-session-versions), verify the selected paginated chain before resolving ordinary rollback events or applying dates. Do not revive an earlier version when a known member is unchecked or fails verification. Skip unresolved version groups and flag the gap. Never consult the local Codex database or discover additional files during recovery.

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

Browser and CLI coverage use a [grouped reader](../algorithm/report-validation.md#coverage-capacity). The first pass fixes each authorized extent, computes its digest and uses the adapter to find its thread. Group all variants by source and thread, even across nonadjacent files and Codex profiles. A file without a recognized thread remains separate. Verify the original extent and thread while projecting rows on the second pass. Only verified files participate in history resolution. Resolve each group before filtering records by date. Keep provisional counts and dates, release group details, and retain original file references and report order. The batch remains the sole commit point. Revisit this partition before introducing any cross-thread dependency.

Before issuing a browser grant, compare the reviewed file count and combined byte size with the [reader limits](../../src/reader/limits.ts). The initial scan and integrity pass each consume the full file size. Reserve both passes even for a short reporting period. Highlight the excess near the selection totals and explain it again beside the disabled start button. Provide a shortcut back to the file controls. Preserve selection order when sorting the display. Never trim a selection or merge independent runs automatically. A successful preflight cannot predict extra reads or retained state.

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

## Collaboration highlights

The local browser offers an experimental **Collaboration highlights** path. Reuse file and date selection with a distinct **Generate highlights** action. Bind a one-use grant to the reviewed scope and purpose. Reject mismatches and replay. Leave developer coverage, CLI analysis and fictional profiles separate. Do not export highlights.

The [detector](../../src/highlights/detect.ts) operates in file order after grouped history resolution and date filtering. Require continuous row and ordinal positions and confirmed Claude parent links. Break at unresolved links, known automation and excluded records. Mixed fragments interrupt adjacency. A projected rhythm may skip clean Codex turn metadata. For tool totals only, count matched pairs between adjacent eligible inputs with a trailing AI text record. A Claude assistant row with text and exactly one ordinary call can supply the call. Multiple calls on one row remain ambiguous because the return points to a row. Consecutive Codex assistant records at the end of the interval do not advance the input count. Require consistent explicit turn references and never assume equal text or join an unlinked input view.

Within an open input-to-reply interval, tool totals can span validated text-free Codex accounting or tool configuration metadata with no links or a single confirmed link to the same turn. These rows still interrupt rhythm traces, serial pairs and message-length comparisons. Serial pairs and lengths require physical adjacency. A reverse-order scene requires two to eight consecutive calls, all matching returns in exactly reverse order and an immediately following AI text record. Order is file order and does not measure latency. Tool counts require matched returns and imply no success. Input records can be automated. The stories describe patterns only and supply no behavior evidence.

For contiguous single-fragment input, assistant reply and input triples, compare nonempty trimmed Unicode code point counts. Skip messages above 4,096 UTF-16 units before trimming. Keep only a contrast category. The exact-change motif requires two unequal input lengths that sum to the intervening reply length of at least eight code points. Never send bodies, individual lengths, dates, identifiers or paths to the result view. See [privacy requirements](privacy.md).

When a file has no other scene, Catch practice can count distinct confirmed turn references with an eligible input immediately followed by AI text in the same turn. Require continuous positions within each pair and nondecreasing timestamps. Count each turn once and require at least four. The turns need not be consecutive. Never combine counts across files or versions. Apply the same history exclusions to this scene as to other single-file scenes.

Choose one scene per verified history, preferring structural matches over length, then recent matching days. Rank by motif and strength, diversify families and allow at most one length card per set. If the newest matching day is absent, favor a new motif from that day within the same family. If all its motifs are already featured, refresh one matching card from that day. Show up to three cards and optionally a second disjoint set. No random rotation or stored reading history.

Discard all provisional results on interruption, unverified files or detected appends. Withhold a whole history for invalid or unsupported rows, identity conflicts, uncertain ordering or unresolved versions. Isolate an unassigned file. A matching session identifier from a malformed record or a recognized filename can veto a related history in the same source, but can never supply a vote or establish membership. A Claude file consisting entirely of recognized, excluded metadata has no dialogue to assign and cannot invalidate independent histories. For partial runs without cards, distinguish no surviving history, no in-range candidate in surviving histories and no matching single-history pattern. Label surviving independent results as partial and omit the second set. Distinguish a clean run without eligible inputs from one without a matching scene.

Only for a complete, otherwise quiet selection, consider [daily pair counts](../../src/highlights/daily.ts) from the same scan. Skip this fallback when multiple files belong to one history. A repeated selection of the same path contributes once. Each pair requires an eligible input immediately followed in the same file by eligible AI text, with continuous positions, nondecreasing timestamps and the same recorded calendar date in the chosen zone. Aggregate across selected files only after pairing. Recorded dates may reflect candidate or write timestamps. They cannot establish activity dates or authorship.

Use the latest matching three consecutive calendar dates with positive counts. Match one pair each day, one then two then three, or equal outer counts with the middle differing by at least two. Return one card without dates or a second set. Only the last pattern needs two counts in the result. Missing dates never count as zero. Keep daily totals in memory for this run only.
