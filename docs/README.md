# 16Vibes documentation

The first transcript adapters have [offline synthetic tests](architecture/adapter-validation.md). The [local browser interface and offline CLI](algorithm/report-validation.md#browser-workflow) produce synthetic reports and explain why selected transcript candidates remain unscored. The local browser also offers experimental [collaboration highlights](architecture/overview.md#collaboration-highlights) without scoring. There is no installable release yet.

- [Glossary](../GLOSSARY.md) distinguishes sessions, goals, steps and behavior events.
- [Architecture](architecture/overview.md) defines the initial input scope and explains how source records become a profile.
- [Adapter contract](architecture/adapters.md) defines the package, observation stream, verification and first fixture suite.
- [Record styles](algorithm/record-style.md) explains the experimental browser report for selected sessions.
- [Scoring specification](algorithm/scoring.md) defines observations, weights, thresholds and report states.
- [Profile key](algorithm/profiles.md) maps all 16 codes to English and Simplified Chinese names.
- [Synthetic cases](algorithm/cases.md) provide reproducible examples and evaluation criteria.
- [Privacy requirements](architecture/privacy.md) describe data boundaries and verification.
- [Design guide](design/design-system.md) links the visual references and explains how to interpret them.
- [Decision records](decisions/README.md) explain the rationale behind the design.

See the [contribution guidelines](../AGENTS.md) before proposing changes. Use fabricated examples in reports and tests.
