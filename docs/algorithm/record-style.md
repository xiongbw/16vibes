# Collaboration style in selected records

This experimental report describes the verified portion of a selection. It cannot identify authors, personal traits or task boundaries. Client defaults, automatic inputs, pasted material, truncation and splitting messages can change the result. Never feed these observations into [personal scoring](scoring.md).

Use the selected window and recorded dates. Count eligible native single-text inputs in retained order. The first such input may be mid-session. Measure trimmed Unicode code points transiently using the bounded decoder (at most 4096 UTF-16 units). Missing lengths cannot support a comparison. Exclude disputed histories, groups with multiple files and groups affected by invalid or unsupported rows. A failed verification or interrupted run yields no score.

| Dimension | First pole | Second pole |
| --- | --- | --- |
| Span | S · 1–4 inputs | L · 8 or more inputs |
| Distribution (3+ inputs) | F · first length at least twice the median of the rest | B · median of the rest at least twice the first length |
| Rhythm (4+ inputs) | E · over half of neighboring pairs after the first input differ by a factor of at most 1.5 | V · over half differ by a factor of at least 3 |
| Tool events (4+ inputs) | D · no observed calls | T · at least as many confirmed call/result pairs as inputs |

Use the larger length divided by the smaller. Leave intervening values open. Unpaired calls, opaque searches or ambiguous tool blocks prevent a tool vote. Claude blocks with a tool_use or tool_result suffix outside the supported pairing protocol also leave this vote open. Codex completion items for MCP calls, image views, command execution and file changes can mirror other events. They cannot establish a pair and leave the tool vote open for that session. D makes no claim about unrecorded activity.

Each verified session with eligible input contributes once per dimension. Count directional votes separately for each dimension. Require at least three directional votes covering at least half of all contributing sessions. A direction must receive at least two thirds of the directional votes. Abstentions count only toward the total number of contributing sessions. Opposite net directions across clients withhold that dimension. Only four resolved dimensions yield a named style. These experimental cutoffs have no population calibration.

A completed report accounts for every selected file per client. Repeated selections, files withheld by verification or version checks, verified files with no eligible input in the window, and contributing sessions are mutually exclusive. Only the last category enters the vote denominator. Blocked runs return no partial counts.

Accept CRLF and one optional UTF-8 byte order mark at byte zero while verifying the original bytes. An unidentified file cannot invalidate an entire client. An identifier on a malformed record or a matching session filename can still disqualify a related history within that client. Empty files and metadata-only Claude files count as having no eligible input. Assign one primary reason to each withheld file, prioritizing malformed records, unsupported records, version issues, disputed history and missing identity in that order. No names, paths or identifiers enter this breakdown.

Claude Code queue operations (enqueue and dequeue) and last-prompt entries can repeat an input. Treat recognized metadata as a boundary and never measure its text. Require consistent session IDs. Mixed message shapes and unknown operations still prevent the affected history from voting.

Show subagent-only files and files with out-of-window input candidates as subsets of files without eligible input. A contributing session with only one eligible input can vote on span alone. These counts explain coverage and do not alter any thresholds.

The browser leads with a short editorial metaphor for a complete style. Tags and suggestions use resolved dimensions only. A partial code keeps question marks for open dimensions. When all four are open, replace the code with a coverage or agreement headline. Show votes, abstentions, minimum turnout and, once turnout is sufficient, the required majority at the current turnout. Explain that a character and card require all four dimensions. Distinguish a fully withheld selection from verified files without eligible inputs. For a resolved dimension, the marker position from the left is the right vote count divided by all directional votes. Open dimensions have no marker. For resolved dimensions the expanded evidence shows both counts and abstentions. File coverage and adjustment controls stay below the report. Each suggestion pairs a scenario with a copyable, locally authored instruction. Expand each rule to inspect the thresholds.

If verification detects a changed file, discard the run. On return to selection, keep the dates and other choices, uncheck the stale entry and exclude it from bulk selection. Only explicit reselection can admit a replacement under a new ID. Require fresh confirmation even when continuing with the remaining files. The browser report receives a change flag only, with no affected file identifiers.

## Character card

Only complete, unblocked results in the live browser offer **Preview share card**. Opening it draws one 1080 × 1350 image locally using the report character, a fixed two-line joke for that style, and an experimental label. The joke illustrates the style and makes no additional measurement. Fictional examples carry a sample label. **Save PNG** downloads exactly the previewed image. No transcript reread, server upload, social integration or change to scoring is involved.
