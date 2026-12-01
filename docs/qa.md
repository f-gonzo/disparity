# Quality assurance

The **Validate app** CI job runs the Node, Python and Chromium checks for every pull request. The specialist reviews below cover language, methodology, provenance and visual details that need judgment.

## Run a review

1. Run `pnpm --silent qa:plan`. By default it compares the working tree, including untracked files, with the merge base of `HEAD` and `origin/main`. Use `--base <ref>` for a different baseline or `--all` to review all four areas regardless of the diff.
2. Run each selected check once and reuse its status and relevant failures. Where agent tools are available, assign each selected area to a specialist with its own context. Generate each brief with `pnpm --silent qa:plan --area <area> --brief`, using the same baseline and audit flags. For a broad audit, run independent reviews in parallel within the available agent slots.
3. Review only the flagged paths and the evidence needed to resolve the change. Briefs contain at most 12 paths and add small, local patches up to the byte budget. Datasets, translation dictionaries, assets, lockfiles and oversized patches stay out of briefs. If they matter, query changed keys or records or select a small representative sample. Check omitted paths when they affect coverage.
4. Return up to three actionable findings in at most 180 words per area. For each, give severity, path and line or record ID, observed and expected behavior, and the proof or reproduction. Report the checks run and anything still unverified, even when there are no findings. The coordinator deduplicates findings and reruns affected checks after fixes.

The brief limits are 12 KB of UTF-8 for translations, sources and UI, and 16 KB for calculations. Run commands with short output and open only focused evidence, especially for generated data and browser traces. Expand the context only for a specific unresolved finding and record why. These limits apply to the supplied context and report length. Model usage also includes system prompts, tool calls and reasoning.

## Specialist reviews

| Area | Automated check | Review evidence |
| --- | --- | --- |
| `translations` | `node --test tests/translations.test.ts` | Compare changed strings with the English and Italian copy, in context. Check wording, terminology, units, variable substitution and text direction when relevant. Identify reviewed locales and flag languages that still need a fluent reviewer. |
| `calculations` | `node --test tests/calculation-qa.test.ts` and `python3 -m unittest discover -s scripts -p test_update_wid.py` | Independently calculate a small reference case, then trace the affected output, including units, negative values, interpolation, thresholds, rounding and pinned revisions where applicable. |
| `sources` | `python3 -m unittest discover -s scripts` | Verify a targeted sample against the primary publication or raw export. Record URL, revision or observation date, record or series, units and the compared value. Record evidence for any discrepancy. Use the [source inventory](sources.md) to reproduce imports. |
| `ui` | `pnpm test:e2e tests/e2e/usability.spec.ts` | Walk the changed flow on desktop and on a narrow touch viewport. Check readable content, layout, primary actions, keyboard focus, reduced motion and error states. Inspect one screenshot per affected viewport. |

For changes that affect data shown in multiple formats, confirm the same territory, year, metric and dataset revision in the atlas, pinned link and affected export. Chromium coverage runs in CI. Check Safari on a real device for changes to touch gestures or media export.
