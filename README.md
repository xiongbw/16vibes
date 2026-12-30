# 16Vibes

**16 coding styles. Zero questions.**

Explore the coding style in your selected Claude Code and Codex sessions. 16Vibes runs locally without an account or a model API key.

![The Architect, the CEO, the Debugger and the Vibe Wizard](docs/design/classic-lineup.png)

## Quick start

The experimental browser app runs from source. There is no packaged release yet.

From a checkout, install and build once with Node.js 22.20.0 and pnpm 11.22.0. Add `--offline` to the install command when dependencies are cached.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm build
pnpm start
```

**To reopen**, run `pnpm start` in the project directory. Keep the terminal open. If the browser does not open automatically, open the private link shown in the terminal on this computer. Do not share it. Run `pnpm build` again after updating the source.

- **View a sample** previews the report without searching for local files. **Next sample** cycles through 16 complete and two partial reports. Fictional transcripts use the same readers and scoring rules. Only samples can be saved as offline HTML.
- **Explore collaboration style** lets you choose Claude Code, Codex or both. Review the files and dates, then press **Generate style report** to authorize one local analysis. The default window is the last 90 days. The full report stays in memory.
- For a named style, expand **Preview share card** near the bottom of the report and choose **Save PNG**. The image shows the character, code and a preset joke. It omits session details. Sample cards are labeled.

## Other features and limits

For **Collaboration highlights · Experimental**, choose Claude Code or Codex, review the selected files and dates, then press **Generate highlights**. This grants one run of local analysis of interaction patterns, daily pair counts across sessions and message lengths. Expand **See the evidence** on a card to check the pattern. Inputs may be automated. No profile or export is available. Some selections yield no highlights.

Personal profiles from local files are unavailable. For diagnostics only, expand **Developer tools** in the home page footer and select **Check local files**. Diagnostics cannot be exported as reports. Select Claude Code, Codex or both to find files in their standard locations. Use **Add local files** under the corresponding tool to choose other files or folders. Deselecting a tool drops its files from this check. Review the selected count above the file list. In diagnostics, only **Start check** reads checked files. Confirm each run separately. Develop and test with synthetic data only. Keep the terminal launch link and personal reports private. Choose **End session** or press Ctrl+C to exit.

Choose files first, then select the dates to count. The check reads each selected file in full and counts only records within the chosen period. If all records fall outside that period, **Adjust date range** keeps your selection. Press **Start check** again to authorize another read. Click a group row to show its files. Use the checkbox to change selection. For **Custom**, pick the first and last day on one calendar, from January 1, 2022 through today in local time. **All dates** has no lower bound.

Browser and CLI coverage analysis support up to 256 files and 1 GiB of input experimentally. Two full scans share a 2 GiB read budget. Extra checks or a dense history can still interrupt analysis. See the [synthetic capacity checks](docs/algorithm/report-validation.md#coverage-capacity).

The terminal version remains available via `node dist/src/cli.js demo complete --lang en`. See the [browser workflow and checks](docs/algorithm/report-validation.md#browser-workflow).

## Reading the report

The [style report](docs/algorithm/record-style.md) compares input counts, opening and follow-up lengths, variation between neighboring follow-ups and tool activity across sessions. Four resolved dimensions unlock a character and share card. If only one dimension has a split vote with enough evidence and no client conflict, the report shows two possible characters side by side. A question mark means the dimension is unresolved. Expand **Votes and rule** to inspect the evidence.

These results are for fun and describe only the selected records. Automation, pasted text and client settings can affect the result. The records cannot establish who authored an input.

## Contributing safely

Use invented examples for tests and bug reports. Keep private histories, credentials and personal reports out of the repository and issue tracker.

[简体中文](README.zh-CN.md) · [Documentation](docs/README.md)
