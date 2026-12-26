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

## Evaluation requirements

Report correct, opposite and missed directions by reference pole, axis, language and source. Include abstentions for observable reference events in the recall denominator. Track unsupported claims on genuinely unknown inputs separately. Report precision, recall, the absolute recall gap in percentage points, unknown rates and denominators. A zero denominator is unavailable. For equivalent translations separate agreement on a direction, shared unknowns, one-sided omissions and reversals.

Compare both cutoff settings on the same inputs. Measure classification coverage and directional retention separately. Verify deterministic repetition, swapped-pole symmetry and resilience to irrelevant material. Equal weights alone cannot prevent bias if one direction is missed more often. Follow the [privacy checks](../architecture/privacy.md) when adapters and exports exist.
