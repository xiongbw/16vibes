# Contributing to 16Vibes

- Read the [documentation](docs/README.md) and the relevant design decisions. Keep public behavior and documentation aligned.
- Keep scoring deterministic, explainable and usable offline. No account, API key or telemetry is required for the core experience. Optional commentary must not alter scores.
- Follow the [privacy requirements](docs/architecture/privacy.md). Use synthetic fixtures. Never access personal histories without explicit permission or include real sessions, credentials, private paths or personal reports in commits, CI or issues.
- Use English for technical documentation and commit messages. Keep English and Simplified Chinese user-facing content aligned. Separate localized copy from logic.
- Keep changes focused. Review staged files and diffs. Track dependency lockfiles alongside manifests. Exclude builds, local drafts and duplicate exports.
- Validate documentation links and run applicable checks defined by the project. Cover adapters with synthetic inputs and scoring with repeatable cases. Report checks that could not run.

## Optional local guidance

If `.local/AGENTS.md` exists, read it for workspace-specific guidance. The repository is self-contained without it.
