# 16Vibes documentation

The [local browser](algorithm/report-validation.md#browser-workflow) describes collaboration in selected records. The [adapters](architecture/adapter-validation.md), scoring and report views have offline synthetic tests. The CLI also supports synthetic personal profiles. Run the [published browser app](https://www.npmjs.com/package/16vibes) with `npx 16vibes` on Node.js 22.20.0 or later.

- [Glossary](../GLOSSARY.md) distinguishes sessions, goals, steps and behavior events.
- [Architecture](architecture/overview.md) defines the initial input scope and explains how source records become a profile.
- [Adapter contract](architecture/adapters.md) defines the package, observation stream, verification and first fixture suite.
- [Record styles](algorithm/record-style.md) explains the experimental browser report for selected sessions.
- [Scoring specification](algorithm/scoring.md) defines observations, weights, thresholds and report states.
- [Profile key](algorithm/profiles.md) maps all 16 codes to English and Simplified Chinese names.
- [Synthetic cases](algorithm/cases.md) provide reproducible examples and evaluation criteria.
- [Privacy requirements](architecture/privacy.md) describe data boundaries and verification.
- [Classic website](../site/README.md) explains the standalone homepage build and synthetic previews.
- [Design guide](design/design-system.md) links the visual references and explains how to interpret them.
- [Decision records](decisions/README.md) explain the rationale behind the design.

See the [contribution guidelines](../CONTRIBUTING.md) before proposing changes. Use fabricated examples in reports and tests.
