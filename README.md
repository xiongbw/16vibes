# 16Vibes

**16 personalities. Zero questions.**

What does the way you work with AI say about your coding style? 16Vibes is a planned local tool that turns Claude Code and Codex session history into a playful coding profile and a shareable roast.

![The Architect, the CEO, the Debugger and the Vibe Wizard](docs/design/classic-lineup.png)

## Project status

The first [offline adapters](docs/architecture/adapter-validation.md) are tested with synthetic transcripts. A [local CLI](docs/algorithm/report-validation.md) scores built-in synthetic examples. Selected transcript files show coverage and missing evidence only. The current formats cannot verify who authored an input. There is no installable release yet. The commands, address and statistics in the [homepage concept](docs/design/homepage-en.png) and [Roast card](docs/design/roast-zh.png) are illustrative.

Try a synthetic report from this checkout with cached dependencies.

```sh
pnpm install --offline --frozen-lockfile --ignore-scripts
pnpm build
node dist/src/cli.js demo complete --lang en
```

## How it will work

- Explore how you start a task, who makes decisions, how much detail you give and when you review the work. See the evidence behind each result.
- By default, include today up to the time of analysis and the previous 89 calendar days. Change the period or time zone as needed. The default is your system time zone.
- See which dates are covered and where evidence is balanced or missing.
- Generate a complete, partial or exploratory report locally without a model API key. Preview a share card before exporting it.
- Offer optional agent-written commentary. Preview the summary before sending it to the user's configured model provider. This may consume the user's model allowance.

These profiles are for fun. They describe coding habits and have no clinical meaning.

Browse the [16 profiles](docs/algorithm/profiles.md) or try the [synthetic examples](docs/algorithm/cases.md) in the [scoring specification](docs/algorithm/scoring.md).

## Contributing safely

Use invented examples for tests and bug reports. Keep private histories, credentials and personal reports out of the repository and issue tracker.

[简体中文](README.zh-CN.md) · [Documentation](docs/README.md)
