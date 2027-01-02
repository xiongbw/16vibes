<p align="center">
  <a href="https://16vibes.com/en/">
    <img src="site/media/samples/en-social.png" alt="16Vibes: What's your coding vibe? Four illustrated AI coding characters" width="860">
  </a>
</p>

<h1 align="center">16Vibes</h1>

<p align="center"><strong>16 coding styles. Zero questions.</strong></p>
<p align="center">Think MBTI for AI coding, without the questionnaire.<br>Discover how you collaborate with AI from your selected Codex and Claude Code sessions.</p>

<p align="center">
  <a href="https://16vibes.com/en/"><strong>Website</strong></a> ·
  <a href="https://16vibes.com/en/#demo"><strong>View demo</strong></a> ·
  <a href="https://github.com/xiongbw/16vibes"><strong>⭐ Star</strong></a> ·
  <a href="https://www.npmjs.com/package/16vibes">npm</a> ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="docs/README.md">Documentation</a>
</p>

<p align="center"><strong>Local-first · No account · No model API key · No chat uploads</strong></p>

## Quick start

With Node.js 22.20.0 or later, run the [published app](https://www.npmjs.com/package/16vibes) in a terminal:

```sh
npx 16vibes
```

Select your local sessions and confirm to get a style report. Claude Code support is experimental.

## What will your AI coding style look like?

<table>
  <tr>
    <td align="center" width="56%">
      <a href="site/media/samples/en-card.png"><img src="site/media/samples/en-card.png" width="350" alt="Sample LFET Orchestra Conductor share card"></a><br>
      <strong>One character. One punchline.</strong><br>Share a card when all four dimensions are resolved.
    </td>
    <td align="center" width="44%">
      <a href="site/media/samples/en-report.png"><img src="site/media/samples/en-report.png" width="215" alt="Synthetic example of the 16Vibes collaboration style report"></a><br>
      <strong>See the evidence.</strong><br>Inspect votes, coverage and collaboration suggestions.
    </td>
  </tr>
</table>

The LFET Orchestra Conductor above is a synthetic example, not a real person's report. [Explore the interactive character gallery](https://16vibes.com/en/#characters).

<details>
<summary>Meet all 16 characters</summary>

<table>
  <tr>
    <td align="center" width="25%"><img src="site/media/art/sfed.webp" height="112" alt="The Minimalist"><br><strong>The Minimalist</strong><br><code>SFED</code></td>
    <td align="center" width="25%"><img src="site/media/art/sfet.webp" height="112" alt="Lightning Commander"><br><strong>Lightning Commander</strong><br><code>SFET</code></td>
    <td align="center" width="25%"><img src="site/media/art/sfvd.webp" height="112" alt="Flash Fiction Writer"><br><strong>Flash Fiction Writer</strong><br><code>SFVD</code></td>
    <td align="center" width="25%"><img src="site/media/art/sfvt.webp" height="112" alt="Quick Cut Editor"><br><strong>Quick Cut Editor</strong><br><code>SFVT</code></td>
  </tr>
  <tr>
    <td align="center" width="25%"><img src="site/media/art/sbed.webp" height="112" alt="Postcard Poet"><br><strong>Postcard Poet</strong><br><code>SBED</code></td>
    <td align="center" width="25%"><img src="site/media/art/sbet.webp" height="112" alt="Pocket Mechanic"><br><strong>Pocket Mechanic</strong><br><code>SBET</code></td>
    <td align="center" width="25%"><img src="site/media/art/sbvd.webp" height="112" alt="Plot Twister"><br><strong>Plot Twister</strong><br><code>SBVD</code></td>
    <td align="center" width="25%"><img src="site/media/art/sbvt.webp" height="112" alt="Spark Maker"><br><strong>Spark Maker</strong><br><code>SBVT</code></td>
  </tr>
  <tr>
    <td align="center" width="25%"><img src="site/media/art/lfed.webp" height="112" alt="Opening Narrator"><br><strong>Opening Narrator</strong><br><code>LFED</code></td>
    <td align="center" width="25%"><img src="site/media/art/lfet.webp" height="112" alt="Orchestra Conductor"><br><strong>Orchestra Conductor</strong><br><code>LFET</code></td>
    <td align="center" width="25%"><img src="site/media/art/lfvd.webp" height="112" alt="Jazz Soloist"><br><strong>Jazz Soloist</strong><br><code>LFVD</code></td>
    <td align="center" width="25%"><img src="site/media/art/lfvt.webp" height="112" alt="Studio Mixer"><br><strong>Studio Mixer</strong><br><code>LFVT</code></td>
  </tr>
  <tr>
    <td align="center" width="25%"><img src="site/media/art/lbed.webp" height="112" alt="Serial Novelist"><br><strong>Serial Novelist</strong><br><code>LBED</code></td>
    <td align="center" width="25%"><img src="site/media/art/lbet.webp" height="112" alt="Clockmaker"><br><strong>Clockmaker</strong><br><code>LBET</code></td>
    <td align="center" width="25%"><img src="site/media/art/lbvd.webp" height="112" alt="Improv Storyteller"><br><strong>Improv Storyteller</strong><br><code>LBVD</code></td>
    <td align="center" width="25%"><img src="site/media/art/lbvt.webp" height="112" alt="Film Director"><br><strong>Film Director</strong><br><code>LBVT</code></td>
  </tr>
</table>

</details>

## How it works

16Vibes measures four patterns across your verified, selected sessions:

| Dimension | What it describes |
| --- | --- |
| Span (S / L) | How many inputs you send in a session |
| Distribution (F / B) | Whether more detail appears up front or in follow-ups |
| Rhythm (E / V) | Whether follow-up message lengths stay even or vary |
| Tool activity (D / T) | Whether tool calls are absent or frequent in the observed records |

These are descriptive, rule-based patterns, not a scientific personality test. A character unlocks only when all four dimensions are resolved.

Your chosen sessions are parsed and scored locally. Once installed, the app works offline. The website shows samples only. It does not read your session history.

## Using the local app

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

## Build 16Vibes together

If you enjoy this project, a Star would mean a lot to me and motivate me to keep building! ⭐

[Star the project](https://github.com/xiongbw/16vibes) · [Share an idea or report an issue](https://github.com/xiongbw/16vibes/issues) · [Contributing](CONTRIBUTING.md)

Share your own exported character card if you'd like. Claude Code support is still experimental; compatibility feedback using synthetic examples is especially welcome.

## Contributing safely

Use invented examples. Do not send session files, screenshots, transcript text, paths, launch links, credentials or personal reports with feedback.

## License and sharing

Original code and documentation use the [MIT License](LICENSE). [Artwork and brand terms](ASSETS.md#english) cover the illustrations, logos and sample images. You can share, crop and translate your own card, including in sponsored videos, without extra credit or approval.

You can create and share noncommercial fan art and memes for free. Credit the characters to 16Vibes and make clear the work is unofficial.

[Third-party notices](THIRD_PARTY_NOTICES.md) · [Website source](site/README.md) · [Contributing](CONTRIBUTING.md)
