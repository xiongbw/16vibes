# Data handling requirements

- Read only the selected sources. Keep parsing, scoring, default copy generation and rendering local. Bundle runtime assets needed for offline analysis. Treat log text as untrusted data and never execute embedded commands.
- Use transcript text only transiently in local memory for parsing and extraction. Do not persist raw or cleaned excerpts, including in caches, diagnostics, errors or generated files. Show actual coverage. Keep project names, paths, identifiers, secrets and verbatim prompts off share cards by default.
- Before invoking an optional agent, show the exact outgoing summary, explain possible provider processing and charges, and require opt-in. Exclude raw prompts by default. Do not grant the integration unrestricted history access. Declining must preserve the local result.
- Test with fabricated sessions and synthetic secret markers. Check that markers cannot reach exports or diagnostics. Verify the local path with networking disabled. Do not include real histories in bug reports.
- To resolve rollback, inspect only necessary structural metadata outside the evidence interval within selected inputs. Skip out-of-window message bodies. Never use withdrawn content for scoring, interpretation or proof of earlier work. If resolution would require excluded text or another source, leave the affected history unresolved.
