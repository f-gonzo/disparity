# Disparity

For a quality review, follow [the QA workflow](docs/qa.md). Run `pnpm --silent qa:plan` and delegate each affected area to a separate specialist when agent tools are available. Pass each specialist only its own brief and the relevant test result. Use `--all` for an explicit full audit. Each specialist reads only the QA instructions for their assigned area and returns evidence to the coordinating agent.

Run the relevant deterministic checks before review. Report checks that could not run and claims that still need a language, primary-source or visual check. For normal changes and test commands, see [CONTRIBUTING.md](CONTRIBUTING.md) and [README.md](README.md).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
