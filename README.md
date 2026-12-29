# 16Vibes

**16 personalities. Zero questions.**

What does the way you work with AI say about your coding style? 16Vibes is a planned local tool that describes the collaboration style visible in selected Claude Code and Codex records through a playful profile and a shareable roast.

![The Architect, the CEO, the Debugger and the Vibe Wizard](docs/design/classic-lineup.png)

## Project status

The first [offline adapters](docs/architecture/adapter-validation.md) are tested with synthetic transcripts. A [local CLI](docs/algorithm/report-validation.md) scores built-in synthetic examples. The CLI shows coverage and missing evidence for selected files. The current formats cannot verify who authored an input. There is no installable release yet. The commands, address and statistics in the [homepage concept](docs/design/homepage-en.png) and [Roast card](docs/design/roast-zh.png) are illustrative.

From a checkout, install and build once with Node.js 22.20.0 and pnpm 11.22.0. Add `--offline` to the install command when dependencies are cached.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm build
pnpm start
```

After building, **`pnpm start`** opens your local browser. Choose **Explore collaboration style**, select files and dates, then press **Generate style report**. This authorizes one local analysis of input counts, relative lengths and paired tool events. The [experimental report](docs/algorithm/record-style.md) shows session votes and unresolved dimensions. Four supported directions unlock a character. This describes selected records only. The report stays in memory and cannot be exported.

Choose **Analyze a sample** to score the first set of fictional choices and open its report automatically. **Analyze next sample** cycles through 21 inputs covering all 16 profiles and cases with limited or conflicting evidence. You can save each report as a standalone HTML file. Launching and exploring samples do not search for transcripts.

For **Collaboration highlights · Experimental**, choose Claude Code or Codex, review the selected files and dates, then press **Generate highlights**. This grants one run of local analysis of interaction patterns, daily pair counts across sessions and message lengths. Expand **See the evidence** on a card to check the pattern. Inputs may be automated. No profile or export is available. Some selections yield no highlights.

Personal profiles from local files are unavailable. For diagnostics only, expand **Developer tools** in the home page footer and select **Check local files**. Diagnostics cannot be exported as reports. Select Claude Code, Codex or both to find files in their standard locations. Use **Add local files** under the corresponding tool to choose other files or folders. Deselecting a tool drops its files from this check. Review the selected count above the file list. In diagnostics, only **Start check** reads checked files. Confirm each run separately. Develop and test with synthetic data only. Keep the terminal launch link and personal reports private. Choose **End session** or press Ctrl+C to exit.

Choose files first, then select the dates to count. The check reads each selected file in full and counts only records within the chosen period. If all records fall outside that period, **Adjust date range** keeps your selection. Press **Start check** again to authorize another read. Click a group row to show its files. Use the checkbox to change selection. For **Custom**, pick the first and last day on one calendar, from January 1, 2022 through today in local time. **All dates** has no lower bound.

Browser and CLI coverage analysis support up to 256 files and 1 GiB of input experimentally. Two full scans share a 2 GiB read budget. Extra checks or a dense history can still interrupt analysis. See the [synthetic capacity checks](docs/algorithm/report-validation.md#coverage-capacity).

The terminal version remains available via `node dist/src/cli.js demo complete --lang en`. See the [browser workflow and checks](docs/algorithm/report-validation.md#browser-workflow).

## How it will work

- Explore how you start a task, who makes decisions, how much detail you give and when you review the work. See the evidence behind each result.
- By default, include today up to the time of analysis and the previous 89 calendar days. Choose a different period as needed.
- See which dates are covered and where evidence is balanced or missing.
- Generate a complete, partial or exploratory report locally without a model API key. Preview a share card before exporting it.
- Offer optional agent-written commentary. Preview the summary before sending it to the user's configured model provider. This may consume the user's model allowance.

These profiles are for fun. They describe coding habits and have no clinical meaning.

Browse the [16 profiles](docs/algorithm/profiles.md) or try the [synthetic examples](docs/algorithm/cases.md) in the [scoring specification](docs/algorithm/scoring.md).

## Contributing safely

Use invented examples for tests and bug reports. Keep private histories, credentials and personal reports out of the repository and issue tracker.

[简体中文](README.zh-CN.md) · [Documentation](docs/README.md)
