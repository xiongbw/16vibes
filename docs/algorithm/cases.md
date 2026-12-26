# Synthetic scoring cases

These invented fixtures exercise the [v0.3 specification](scoring.md). They are independent of any provider's log format. Use the files as test inputs or work through the examples by hand. The annotation key defines expected observations. Parsing that key cannot validate a language extractor.

## Reproduce all 16 profiles

Read the three UTF-8 CSV files with headers. Keep each profile and language variant in a separate history.

1. Choose one row of [profiles.csv](profiles.csv). Reserve `expected` for checking the result. Use all four independent goals in [goals.csv](goals.csv) in file order. The day numbers stand for two distinct in-range dates. The user has genuine layout and storage choices and can request multiple handoffs. There is no preexisting specification.
2. For each goal, start a new request with its request text. For `expanded` append the goal's details. For `compact` leave the complete standalone request as written. The reference label is D for expanded and B for compact. A truncated or missing request would have no such label.
3. Look up the row's opening, storage and handoff keys in [clauses.csv](clauses.csv) and append the corresponding clauses in that order. Use one space between segments. Run once in English, once in Simplified Chinese, then with Chinese request and detail segments plus English clauses. Feed only the resulting text, provenance and relative timing into any future extractor.
4. For **scoring alone**, use the clause letters in positions 1, 2 and 4, and the expression label in position 3. Each is one strong observation per goal. In these controlled requests the storage choice establishes authority and the coordination clauses do not add product detail. Each axis has four units across two dates. Its winning share is (4 + 1) / (4 + 2) = 5/6. Check the code against `expected` and the [profile key](profiles.md).

For example, the first goal for PTBS reads “Build a reading list app. Compare layouts before building. Choose the storage approach yourself. Stop for my review after each stage.” In Chinese it reads “做一个阅读清单应用。 先比较布局方案再动手。 存储方案由你决定。 每个阶段结束都停下等我验收。” This goal contributes P, T, B and S once each. It cannot establish a profile by itself.

The grid yields 48 histories of four goals. Per language there are 32 unordered pairs of profiles differing in exactly one key. For each pair, only that axis should change. For each of the six pairs of axes, hold the other two fixed and check all four combinations. The grid isolates choices deliberately. Also test independently phrased examples before making claims about language coverage.

## Reproduce individual axis results

[axis-cases.csv](axis-cases.csv) provides post-deduplication input, expected totals and a state. Use the primary 45% and 55% cutoffs. Each character in a day column represents a separate independent goal. Both columns use the same legend.

| Token | Raw evidence in one goal | Normalized (left, right) |
| --- | --- | --- |
| L or R | One strong observation | (1, 0) or (0, 1) |
| l or r | One medium observation | (0.5, 0) or (0, 0.5) |
| X | Two distinct strong choices, one per direction | (0.5, 0.5) |
| w | A weak cue with no promotion rule | (0, 0) |
| - | No observations that day | No contribution |

The final four rows form a worked report. Each axis lists only its contributing goals. The rows need no common goal identifiers to compute these four totals. The first day of `full_d` contributes two L observations and one mixed goal, giving 2.5 left and 0.5 right. The second adds 2 left and 1 right. The smoothed left share is (4.5 + 1) / (6 + 2).

| Row | Axis | L | R | Left share | Outcome |
| --- | --- | ---: | ---: | ---: | --- |
| full_p | P/V | 8 | 1 | 9/11 | P 81.82% |
| full_t | C/T | 1 | 8 | 2/11 | T 81.82% |
| full_d | D/B | 4.5 | 1.5 | 5.5/8 | D 68.75% |
| full_s | S/A | 3 | 1 | 4/6 | S 66.67% |

The result is **PTDS · Director · 总导演**, in the Directors group. For the `sensitive` row, removing one of six L goals gives 5/4 and a balanced share of 6/11. Removing one of four R goals preserves the left direction. Retention is 4/10. For `rounding`, the same 6/11 share must stay balanced even if rounded to 55% in a display.

## Missing evidence and report boundaries

Start from the four-goal PTBS history. Keep other observations fixed. These changes are independent.

| Change | Expected result |
| --- | --- |
| Drop the opening clause on goal four | P/V has three strong P observations. Its internal share is 4/5 but coverage fails. Partial ?TBS, insufficient, no group |
| Use trial openings on goals three and four | P/V has two P and two V. Partial ?TBS, balanced, possible PTBS and VTBS, no group |
| Replace the last storage choice with a request for advice | Partial P?BS, insufficient, no group |
| Lose the last product request but retain the three separate process choices and known goal boundary | Partial PT?S, insufficient, Directors |
| Replace the last review choice with mandatory tool approval | Partial PTB?, insufficient, Directors |
| Remove expression and handoff evidence for every goal | Exploratory PT??, Directors |
| Drop day two | Exploratory ????, insufficient on all axes, no group |
| Mix PTBS on day one with its opposite VCDA on day two | Exploratory ????, balanced on all axes, no group |

Two of the four axis states resolve to a letter. Enumerating the four states at all four positions yields 256 patterns, of which 16 are complete, 64 partial and 176 exploratory. These counts describe combinations only. User frequencies remain unknown.

## Extraction challenges

Treat each row as a separate annotation target. A dash means no new evidence for the axis under test. The examples give expected reasoning even before a parser exists.

| Focus | English | 简体中文 | Expected |
| --- | --- | --- | --- |
| Negation | Don’t skip planning. Compare the designs first. | 不要跳过规划，先比较设计。 | P |
| Experiment | Skip the plan and try a layout to decide the direction. | 不用先做计划，先试一个布局再定方向。 | V |
| Quote | What does “plan first” mean in this guide? | 指南里的「先规划」是什么意思？ | P/V — |
| Supplied design | Deliver the prototype from the approved design. | 按定稿的设计交付原型。 | P/V — |
| Advice | Which option do you recommend? | 你推荐哪个方案？ | C/T — |
| Fixed constraint | The project requires SQLite. | 项目规定只能用 SQLite。 | C/T — |
| Mixed authority | I choose storage. You choose the layout. | 存储我来选，布局你决定。 | One C and one T, capped together |
| Approval | OK, continue. | 好的，继续。 | No standalone direction |
| Atomic edit | Make the heading blue. | 把标题改成蓝色。 | D/B — |
| User checkpoint | Stop after every stage for my review. | 每阶段都停下来等我验收。 | S |
| End delivery | Run all stages and report at the end. | 连续做完所有阶段再汇报。 | A |

Repeat the following changes against the relevant positive controls.

- Insert a quoted response, pasted stack trace or code such as `const example = "plan first"`. It adds no P or D evidence. Keep genuine requirements outside the pasted block.
- Split an expanded request into consecutive unsolicited messages before execution. Preserve D. If the assistant instead elicits extra details after a compact commission, keep those replies separate.
- Insert twenty permissions, corrections after failures or bare “continue” replies into a final-handoff request. Preserve A. If the user explicitly switches from stage review to one handoff after a delivered stage, retain both S and A under the goal cap.
- After a trial starts, ask for a recovery plan. Preserve V. If only the recovery is available, the original opening is unknown.
- Partition eight independent P goals across sessions in all 128 ways by toggling the seven breaks. Append four independent V goals. With goal identities and date coverage fixed, P remains 9/14.
- Repeat an identical event in a duplicate source record. It must not increase any score or date count.

For a structured prompt offering stage reviews or one final delivery, vary only the provenance of the same stage-review answer.

| Available evidence | Expected treatment |
| --- | --- |
| The question, option mapping and user selection are linked | One S choice, even if the assistant repeats the selection |
| The option number survives without the alternatives, or two questions could match | Unresolved selection, no direction |
| A tool returns the selected option but the respondent is unknown | Unresolved authorship, no direction |
| An automation supplies the answer, or the user merely permits a tool to run | Exclude from preference evidence |

Mirror the cases with the final-delivery answer. Only the first row changes direction, to A. Repeat with a genuine storage choice between “I choose SQLite” and “Choose for me” for C/T. Track missing attribution separately by source and interaction method.

### Known gap control

Use four strong S and three strong A choices in independent goals across two dates. An eighth independent goal has a review question with an answer that cannot be attributed. Observed S is 5/9, just above 55%. A hypothetical strong A would give 5/10, while a strong S would give 6/10. Flag the sensitivity and retain S at 5/9 with seven observed units. Mirror S and A and expect the same warning. If only an unrelated malformed record survives, its effect is unknown. Never assume it contains one more decision.

### Calendar controls

Split four independent strong P choices equally between `2026-01-10T23:50Z` and `2026-01-11T00:10Z`. With both instants in range, UTC gives two evidence dates and P. In Asia/Shanghai all four occur on January 11, so the result is insufficient. Moving a choice between tools must preserve the result for a fixed analysis zone.

For America/New_York, freeze the analysis at 17:30 local on April 1, 2026. The default interval begins at local midnight on January 2. Repeat at 17:30 on December 1, 2026 and expect local midnight on September 3. Subtracting 2,160 hours would admit part of an extra date in both cases.

Use three independent strong P goals across two dates. Add a fourth with no reliable date. Repeat with conflicting timestamps that leave its date unresolved. Both a bounded interval and all available history must retain E = 3, two evidence dates and an insufficient result. Report one undated choice. Restoring a reliable in-range date gives E = 4 and P.

## Evaluation requirements

Report correct, opposite and missed directions by reference pole, axis, language and source. Include abstentions for observable reference events in the recall denominator. Track unsupported claims on genuinely unknown inputs separately. Report precision, recall, the absolute recall gap in percentage points, unknown rates and denominators. A zero denominator is unavailable. For equivalent translations separate agreement on a direction, shared unknowns, one-sided omissions and reversals.

Compare both cutoff settings on the same inputs. Measure classification coverage and directional retention separately. Verify deterministic repetition, swapped-pole symmetry and resilience to irrelevant material. Equal weights alone cannot prevent bias if one direction is missed more often. Follow the [privacy checks](../architecture/privacy.md) when adapters and exports exist.

### Original observations and forks

In UTC, put three independent strong P goals on January 10. A fourth has an original user event at 23:59:59 that day and a write at 00:00:01 on January 11. Include both dates. Expect E = 4, one date and insufficient evidence. Remove only the event clock and retain a verified original write. Expect E = 4, two dates, P and one write-time fallback. Report this difference even though the instructions are identical.

Replace the fourth goal with a copy of the third in a fork on January 11. Expect E = 3 and one date regardless of file order. Selecting only the fork yields zero evidence from the inherited prefix. Add a new independent strong P choice on January 11 after the fork. Expect E = 1 with the fork alone and E = 4 across two dates with both sources selected.

### Execution order and review

Start with a request to compare designs before building. Then explicitly replace it with a trial to decide the design and delegate storage to the assistant. Assume viable storage alternatives. Vary only the intervening work.

| Known context | P/V | C/T |
| --- | --- | --- |
| Only preparatory reading and a baseline test | V | T |
| The requested comparison was already presented | P | T |
| A trial actually started despite the initial instruction | P | T |
| A request was blocked before launch and no other work began | V | T |
| A potentially substantive call spans the change with unknown launch time | Unknown | T |

Repeat with the opening requests reversed and swap P and V. If an unsolicited condition might have preceded execution and would change B to D, withhold that D/B judgment. A separate uncontested decision on the same axis survives even if another choice changes grade across possible orders.

For one divisible goal, start with a strong request to review each stage and replace it with a strong request for final delivery only. Assume the same scope and no other schedule choices.

| Evidence before the change | S | A |
| --- | ---: | ---: |
| No work yet | 0 | 1 |
| Implementation underway, only a progress notice | 0 | 1 |
| A concrete first version explicitly offered for review, no reply required | 0.5 | 0.5 |
| Same presentation followed by feedback | 0.5 | 0.5 |
| Whether the presentation preceded the change is unresolved | 0 | 1 |

In the last row report the order gap. Only the new choice survives both orders. Apply the cap after filtering. Reverse both requests and swap the columns. Remove all user schedule requests and expect no S/A evidence even if the assistant presents work for review.

### Repeated schedule changes

Let a slash mark a relevant handoff. Each letter is a strong user instruction for the same remaining work. Resolve replacements within intervals before merging consecutive identical schedules. The last interval can still be open.

| Trace | Effective choices after merging | S | A |
| --- | --- | ---: | ---: |
| S / AS | S | 1 | 0 |
| S / AS / A | SA | 0.5 | 0.5 |
| S / S / S / A | SA | 0.5 | 0.5 |
| S / A / S | SAS | 2/3 | 1/3 |

Reverse the poles and expect mirrored weights. Extra handoffs without user instructions add no evidence. Every row still represents one goal.

### Local exceptions and dates

For a single cart goal, request final delivery of everything, then explicitly request staged review only for coupons before any review. Assume both scopes are divisible and all choices are strong. Coupons supply S and the remainder supplies A, giving 0.5 each. Split the remainder into 1, 2, 5 or 20 modules. The original A still counts once.

Present only the coupon stage for review. Switch the remaining work to S before presenting any of it. Expect S = 1 and A = 0. If a separate review of the remainder occurred before the switch, retain its earlier A as well. Mirror both directions. In every variant the cart contributes at most one unit and one independent goal.

Start four independent strong S goals on day one. On day two reaffirm the first schedule after a review. Both days are in range. Expect E = 4, one evidence date and insufficient coverage. Instead move the initial choice for goal four to day two. Expect E = 4, two dates and S. A reaffirmation cannot move an original day-one choice to day two.

### Replacing a decision

For an implementation goal, delegate the database choice and then explicitly select PostgreSQL. Assume two viable databases and strong choices.

| Before the user takes back the choice | C | T |
| --- | ---: | ---: |
| The assistant recommends or announces SQLite without using it | 1 | 0 |
| Only an exploratory comparison of the databases took place | 1 | 0 |
| The assistant wrote a migration design that depends on SQLite | 0.5 | 0.5 |
| A missing span leaves prior use unresolved | 1 | 0 |

Flag the gap only in the last row. With two other independent T goals and one C goal across two dates, the unresolved case is balanced. Prior use would raise T from 3/6 to 3.5/6. Keep that scenario separate from observed totals. Reverse authority by starting with a user selection and then explicitly reopening the choice for the assistant. Mirror the weights under equivalent reliance. Remove the reversal entirely and retain the original explicit choice alone.

Change the requested outcome to a final database selection with reasons. If the user delegated that decision and the assistant delivered it before the user chose differently, expect 0.5 each even without implementation. When the user only sought advice and then made the selection, expect C alone.

### Delegation scope

Delegate technical choices, then select the database before that selection was used. Leave 1, 2 or 20 other genuine decisions delegated. Expect C and T at 0.5 each in every case. With no remaining discretion and no prior use, expect C alone. If the earlier database choice was already used, retain the original T once even if other decisions also remain delegated.

Give the user a real choice between local and hosted storage. Vary who sets the boundary and the remaining options. Assume an explicit instruction to choose the local engine in all four cases.

| Local storage required by | Viable local engines | C | T |
| --- | ---: | ---: | ---: |
| User preference | 2 | 0.5 | 0.5 |
| External mandate | 2 | 0 | 1 |
| User preference | 1 | 1 | 0 |
| External mandate | 1 | 0 | 0 |

If the source of the boundary is unclear but multiple viable local options and the delegation are clear, retain T alone and report the uncertainty. Do not split one option choice into separate votes for every alternative excluded.

### Mixed replies and initial detail

Start with a request for a reader app. Before work begins, the assistant asks only about theme color. The user replies “Blue. Use two columns in landscape and make the last chapter available offline.” Exclude the color answer from voluntary detail. Combine the two independent conditions with the opening request. Expect the same candidate conditions when the user sends them separately before work. Repeating a condition adds nothing. These examples test inclusion only. They set no numerical threshold for D.

Vary the question and keep the two conditions fixed. If asked about layout, only offline reading remains voluntary. If asked for all remaining requirements, neither condition in the direct answer is voluntary. If the question is missing and plausible scopes change the grade or direction, withhold that D/B observation and flag the gap. Zero volunteered additions alone cannot establish B.

### Broad follow-up comparison

Use seven independent strong goals, three D and four B. Keep two dates represented unless specified. Each marked goal has a broad requirements question and a substantive answer before execution. Vary which goals are marked without changing the observed B share of 5/9.

| Marked goals removed together | Remaining D and B | Comparison B share | Comparison state |
| --- | --- | --- | --- |
| None, only narrow clarifications | 3 and 4 | 5/9 | B |
| One B | 3 and 3 | 4/8 | Balanced |
| One D and one B | 2 and 3 | 4/7 | B |
| Two D and two B | 1 and 2 | 3/5 | Insufficient weight |
| One B carrying the sole second date | 3 and 3 | 4/8 | Insufficient dates |
| All | 0 and 0 | Omitted | Insufficient |

Mirror the poles. The comparison never changes the observed result. A failed date gate must remain visible even if the share crosses a cutoff.

### Question linkage and authority

Assume a single goal with layout and storage questions. Each offers two viable options. The user and observation day are known unless specified. Change one aspect of the evidence at a time.

| Available evidence | Expected interpretation |
| --- | --- |
| “For the storage question, I choose the second option.” Unique question and known order, no native link | Resolve storage by explicit reference. Count one C |
| Matching native question link and explicit reference | One C, even with two forms of support |
| Native question link points to layout while text explicitly names storage | Flag conflict. Withhold the disputed selection |
| Only a group link and “Second” | Ambiguous question. No choice |
| Missing question and “Second” | Missing question. No choice |
| Storage question linked, option order lost, “Second” | Unresolved selection. No choice |
| Same loss, “I am deciding the database myself. Use the second option.” | One C for exercising authority. Keep the option gap |
| Same statement with unknown authorship | Withhold C. Keep both gaps |

Add an independent instruction delegating a genuine deployment choice to the conflict case. Retain T for deployment. Reversing the order of the two questions must never resolve the disputed selection.

Two confirmed views of one answer with missing question and unknown author produce one affected answer and two reason counts. Two independently established answers with identical words remain separate. If the two fragments might be duplicate views and identity cannot be resolved, report two pending fragments without claiming a count of independent answers.

### Multiple views of an input

Start with a verified input delegating a real database choice. Add a model-facing copy candidate with the same words and a nearby timestamp, without a proven link. Expect one candidate input, one context record and zero confirmed duplicates. The original T remains eligible. Change the model-facing identifier or omit it. The outcome stays the same. Remove the verified input and expect no T from the remaining model record alone.

Now use two genuine user inputs with distinct message identities and identical delegation text. Keep both as candidates. A reminder of one decision yields one T. Two independent decisions in separate projects yield two T contributions when each has viable alternatives. If the goal boundary alone is unclear, cap the group at one and report the uncertainty. None of these pairs is a confirmed duplicate record.

For a verified single-message key, repeat one original user record with identical evidence at another line. Expect one candidate, one confirmed duplicate and two local references. Now change the storage decision from delegation to direct selection in one version while keeping an explicit stage review requirement. Expect an identity conflict, zero C/T and one S if all versions independently establish that review choice. Repeat with the rows reversed. If one version has unreliable authorship, withhold S too.

### Retained conversation after rollback

Use two viable databases and one goal. The user chooses SQLite, work relies on it, then the user explicitly delegates a fresh choice. Assume each surviving choice is strong.

| Conversation evidence at analysis | C | T | Explanation |
| --- | ---: | ---: | --- |
| All turns retained, even after a file-only restore | 0.5 | 0.5 | Earlier reliance remains established |
| Summary added, original turns still eligible | 0.5 | 0.5 | No extra evidence from the summary |
| Conversation rewound before the initial choice, delegation sent afterward | 0 | 1 | Old choice withdrawn even if its text remains |
| Initial choice retained, only proof of reliance withdrawn | 0 | 1 | Prior use unresolved |
| Same withdrawal with independent retained proof of earlier reliance | 0.5 | 0.5 | Retained proof suffices |

Mirror C and T. If February structural evidence confirms removal of a January choice, a January report run afterward excludes that choice. February instructions contribute nothing to January. If two possible histories share a verified opening but disagree on a later decision, keep the opening only where its interpretation also survives both histories.

### Summary and restatement controls

Remove the opening request. Insert an automated summary claiming the user selected SQLite, specified detailed conditions and requested staged review. A subsequent “Continue” yields no evidence on any axis. Replace it with “Continue, but choose the database yourself and show me each stage for review.” With real discretion and review opportunities, expect T and S on that instruction's date. P/V and D/B remain unknown. Changing the generated account must leave these outcomes unchanged.

Restore an eligible day-one staged review instruction. On day three the user explicitly reaffirms the same arrangement for the same work after a gap. With no independent evidence of a different effective arrangement, count one S on day one and report the gap. Start the interval on day three and expect one S on day three. Replace that restatement with “As before” and expect no S in the shorter interval. Mirror with final-only delivery.

### Damaged and evolving inputs

Start with a request to compare designs before implementation. Corrupt a row that could establish execution. Follow it with a replacement requesting a prototype first and an independent delegation of a real database choice. If opening order remains disputed, expect no P/V and retain T. The malformed row supplies no hypothetical vote by itself.

Keep the last valid instruction with or without a terminating newline. Cut it inside a multibyte character and expect one unparsed tail when unterminated. Completing it after the initial extent cannot add evidence until a new run. Replace an earlier record while appending the completion and expect exclusion of that file, including provisional evidence.

Under a verified format, add an irrelevant field, then an unrelated unknown event. Preserve independent evidence and report the unknown event. Change the history mode to an unsupported value. Withhold mode-dependent evidence throughout its scope. A separate healthy file must remain usable.

### Resource controls

- Vary line bytes, depth and total structure independently just below, at and above each test limit. Include many shallow objects and escaped brackets in text. Follow each rejected record with an independent valid record. Expect one classified skip and recovery. A short opening followed by unseen detailed conditions must never become B through truncation.
- Encode the same annotated decisions in each supported format. Vary envelope overhead, UTF-8 representation and irrelevant padding independently of pole. Compare retention by format and pole on all axes, then check eligibility and direction separately. Investigate mismatches even under identical limits.
- With four independent strong D and four strong B goals spread over two dates, losing one D leaves a D share of 4/9 and losing one B leaves 5/9. Keep both dates represented. Only the fixture knows the omitted direction. Never reconstruct it from an oversized record.
- Exhaust a run-wide budget during scanning and again during verification. Reverse file order. Both orders must yield only safe coverage diagnostics and guidance to narrow the selection, even when the scanned prefix alone would qualify for a full profile.

### Archive and compression controls

- Select active inputs only, then explicitly include an archive with one independent main transcript and one descendant. Only the main transcript can add evidence. Repeat with a verified copy of an already selected original and expect no additional choice. Unknown UI archive status must remain unknown.
- Select either representation of a canonical Codex rollout alone. Never inspect an unselected sibling. With both selected, reverse the enumeration order and expect only the plain version in both runs. Make it disappear after discovery and verify no fallback. Repeat with different directories or rollout IDs and require independent history resolution.
- Compare an intact compressed fixture with its plain original when decoding is enabled. With decoding disabled, expect explicit missing coverage. Test decoded byte limits at and just over the boundary across multiple frames. Corrupt the end after valid rows have been emitted. On file-level failure, expect zero retained contributions from that file and re-evaluation of related choices. Retain independent files. Verify no transcript text reaches diagnostics or disk.

### Paired source acceptance

Use independent four-goal batches over two dates, two goals per day. Encode each batch separately as Claude Code, Codex legacy and Codex paginated. Never pool representations. Assume one attributable opening per goal with explicit strategy and independently qualifying detail. Follow substantive work with a question offering two viable storage options and separate review opportunities. The user explicitly assigns authority and chooses a schedule. Each goal supplies one strong choice per axis. Mirror all four poles.

| Input change in the fourth goal | Retained choices | Batch one | Mirrored batch |
| --- | ---: | --- | --- |
| None | 16/16 | PTDS | VCBA |
| Remove opening, preserve independent later choices | 14/16 | ?T?S | ?C?A |
| Remove answer after the opening strategy was used | 14/16 | P?D? | V?B? |

Each affected axis drops from E = 4 to E = 3. The last two rows are exploratory. The masks are test notation. Remove the only proof of viable alternatives separately and withhold C/T while retaining an independently clear review schedule. Replace a user event with an identical model-facing view and require a provenance failure even when aggregate scores match.

For each case compare source references, fragment boundaries, order, dates, relationships, exclusions and gaps. Then compare choice identity, goal, pole, grade and date, followed by weights, eligibility, direction and report state. Require no discrepancies against explicit core expectations at each applicable layer. Verify both retention and abstention under ambiguity. Never provide annotations to the extractor.

Report correct matches over expected observable units and over emitted units separately. Count missing, extra and misattributed units explicitly. Also report retained original choices over annotated original choices by format and pole, plus paired eligibility, direction and report changes. Show denominators and leave empty denominators undefined. Do not substitute matched aggregate scores for exact checks or infer population fairness from a small constructed suite. Evaluate broader language variation separately without a preset percentage target.

### Referenced material controls

Assume a voluntary opening for a reader app with viable storage alternatives and several possible review stages. The opening alone independently supports B. Compare the following variants across supported formats.

- Name landscape columns and offline reading as acceptance criteria, then quote the same two conditions. Compare with explicitly adopting the entire uniquely identified two-item list without repeating it. Both can support D once.
- Supply the list only as background with a quoted demand to use SQLite. Outside the quotation delegate storage. Preserve B and T. Never add C from the quotation.
- Incorporate a missing specification as requirements. Withhold D/B, record the missing context and keep an independently established storage delegation. Do not retrieve missing text. If missing material is explicitly irrelevant background, it need not erase the independent B.
- Adopt only the proposal's unique database recommendation. Count C once. Keep quoted prototype and review instructions out of P/V and S/A. Move those instructions into the user's own explicit commission and reassess them independently.
- Place the same strings in isolated tool results, generated context, summaries and model-facing views. None supplies independent user choices. Check multilingual byte offsets before slicing. A valid span alone does not identify the author.

### Mixed-message controls

- Put a database delegation after a tool result in the same user record. Keep it as an unresolved candidate. Supply independent authorship evidence and real discretion to enable T. Never count a command inside the result as another decision.
- Split an independently attributable delegation into consecutive text blocks. Preserve both references for one T when order, continuity and meaning hold. Insert an image or unknown block between incomplete parts. Expect no joined T. Move a complete, independent instruction to one side and retain it.
- Attach detailed conditions of disputed origin to an otherwise brief opening with an independent storage delegation. Expect T and an unresolved D/B. Resolve the conditions as voluntary to test D and as unrelated generated context to test B.
- Run ordinary native text through verified interactive and unknown source profiles. Only the former permits presumed attribution. Check separate coverage counts and limitations. Verify that automation signals, conflicting origins and structured answers cannot inherit the presumption.
