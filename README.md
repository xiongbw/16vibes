# 16Vibes

**16 coding styles. Zero questions.**

Explore the coding style in your selected Claude Code and Codex sessions. 16Vibes runs locally without an account or a model API key.

![The Architect, the CEO, the Debugger and the Vibe Wizard](docs/design/classic-lineup.png)

[简体中文](README.zh-CN.md) · [Documentation](docs/README.md) · [Website source](site/README.md)

## Quick start

With Node.js 22.20.0 or later, run the [published app](https://www.npmjs.com/package/16vibes) in a terminal:

```sh
npx 16vibes
```

If asked to install `16vibes`, confirm to continue. Keep the terminal open. If the browser does not open automatically, open the link shown in the terminal on this computer. Keep the link private. Run the same command next time.

1. Choose **Explore collaboration style**. Select Codex, Claude Code (experimental) or both. Only names and metadata are checked at this point. If nothing appears, use **Add local files** under the tool.
2. Expand a group to review individual files. Check the selection and dates (last 90 days by default). For **Custom**, pick both dates on the calendar. **All dates** removes the lower bound.
3. Choose **Generate style report** to authorize one local run. The app scans checked files in full and counts eligible records within the selected dates. It leaves files unchanged and keeps results in memory.
4. For a confirmed character, expand **Preview share card** and choose **Save PNG**. The image contains the character, code and a preset joke. It omits session details.

**Home** clears your selection and report. Press **Ctrl+C** in the terminal to stop the service immediately. It also stops after 90 seconds without a browser heartbeat or 30 minutes of inactivity.

## Common questions

- **Deep folder?** Paste its path in the Windows address bar or press **⌘⇧G** in the Mac dialog. You can also choose **Paste a path in the launch terminal** and enter one absolute path there.

- **No result?** Expand **File breakdown**. Unsupported records or uncertain versions can exclude an entire history. If records are outside the period, choose **Adjust files or dates**. Each retry needs confirmation.
- **Too many files?** Select up to 256 files totaling at most 1 GiB. Shortening the period does not reduce the scan size. Additional checks may still exceed [resource limits](docs/algorithm/report-validation.md#coverage-capacity).
- **Lost the page?** A same-tab reload can restore the view without starting another analysis. If needed, reopen the full private terminal link while the service is still running. If the service stopped, rerun `npx 16vibes` or use `pnpm start` for a source build. Review your choices before continuing.

## Reading the report

The [style report](docs/algorithm/record-style.md) compares input counts, opening and follow-up lengths, variation between neighboring follow-ups and tool activity across sessions. Four resolved dimensions unlock a character and share card. If only one dimension has a split vote with enough evidence and no client conflict, the report shows two possible characters side by side. A question mark means the dimension is unresolved. Expand **Votes and rule** to inspect the evidence.

These results are for fun and describe only the selected records. Automation, pasted text and client settings can affect the result. The records cannot establish who authored an input.

## Run from source

Clone the repository and build once with Node.js 22.20.0 and pnpm 11.22.0. Add `--offline` to the install command when dependencies are cached.

```sh
git clone https://github.com/xiongbw/16vibes
cd 16vibes
pnpm install --frozen-lockfile --ignore-scripts
pnpm build
pnpm start
```

**To reopen**, run `pnpm start` in the project directory. Keep the terminal open. If the browser does not open automatically, open the private link shown in the terminal on this computer. Do not share it. Run `pnpm build` again after updating the source.

## Contributing safely

Use invented examples. Do not send session files, screenshots, transcript text, paths, launch links, credentials or personal reports with feedback.

## License and sharing

Original code and documentation use the [MIT License](LICENSE). [Artwork and brand terms](ASSETS.md#english) cover the illustrations, logos and sample images. You can share, crop and translate your own card, including in sponsored videos, without extra credit or approval.

You can create and share noncommercial fan art and memes for free. Credit the characters to 16Vibes and make clear the work is unofficial.

[Third-party notices](THIRD_PARTY_NOTICES.md) · [Contributing](CONTRIBUTING.md)
