# Analysis architecture

16Vibes is designed to turn selected local coding sessions into a profile without requiring a model call.

1. Source adapters identify user instructions and separate assistant replies, tool output and pasted material. They report skipped records and the dates actually covered.
2. Feature extraction attributes user choices to goals. [Scoring](../algorithm/scoring.md) consumes those observations independently of the filesystem, UI and model provider. Identical inputs and scoring versions should produce identical results.
3. The local report explains the evidence and any gaps. Map resolved codes to [localized profiles](../algorithm/profiles.md) after scoring. Partial and exploratory reports preserve unresolved reasons. A share card uses verified aggregates that the user can preview.
4. Optional agent commentary operates on a reviewed summary. Declining it leaves the profile and report available.

See [privacy requirements](privacy.md) and [design decisions](../decisions/README.md).
