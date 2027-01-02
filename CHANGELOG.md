## {{ UNRELEASED_VERSION }} - [{{ UNRELEASED_DATE }}]({{ UNRELEASED_LINK }})

## v1.2.1 - [January 2, 2027](https://github.com/pirog/me/releases/tag/v1.2.1)

- fixed unsigned commits in Codex by using the same 1Password SSH key for signing and pushing through Agent System. [ced0577](https://github.com/pirog/me/commit/ced0577b48a315da535823e5e913383c73ece769)

## v1.2.0 - [January 2, 2027](https://github.com/pirog/me/releases/tag/v1.2.0)

### new features

- added `psql` to the macOS setup through Homebrew’s `libpq`. [#209](https://github.com/pirog/me/pull/209)
- added ShellCheck to the base `Brewfile` so you can run `shellcheck` from the terminal. [#226](https://github.com/pirog/me/issues/226)
- added syntax highlighting and file icons for Canon model templates in VS Code. [7f3c981](https://github.com/pirog/me/commit/7f3c981)
- enabled code-only reviews in Codex when `@smutlord`, `@emoriwan` or `@5acredflame` requests one. [#216](https://github.com/pirog/me/pull/216)
- added a nightly check to `SYSTEM UPDATE` that disables duplicate Cloud Canon skills in local Codex and reports the saved count. [#185](https://github.com/pirog/me/issues/185)

### bug fixes

- kept saved Cloud Canon exclusions and unrelated skill preferences when regenerating Codex settings. [#223](https://github.com/pirog/me/pull/223)
- restored `$piro-skill-author` with Canon 1.0’s `$tanaab-skill-advisor` and kept all five `piro-*` skill names and artwork. [#222](https://github.com/pirog/me/issues/222)
- aligned the task and chat names for `SMOKE TEST` and kept it disabled. [#207](https://github.com/pirog/me/pull/207)

### improvements

- changed Piroboot to build Canon and Agent System from source and install their Codex plugins from `dist/`. [bf136a2](https://github.com/pirog/me/commit/bf136a2)
- routed milestone pickup for Me, Agent System and tanaabot to `tanaab-book1`, with a limit of one issue per project. [#202](https://github.com/pirog/me/pull/202)
- made `@5acredflame` the sole automatic reviewer for pull requests opened through issue assignments. [#216](https://github.com/pirog/me/pull/216)
- added `@pirog` as an automatic assignee on pull requests opened through issue assignments. [845d480](https://github.com/pirog/me/commit/845d480)
- limited polling to 3–6 am and 8 am–4 pm local time daily, every 5 minutes for issue assignments and every 15 minutes for review requests. [#225](https://github.com/pirog/me/pull/225)
- switched the default, medium and high Codex profiles to GPT-6.3 Astra, with medium reasoning effort for the medium tier. [8370ab6](https://github.com/pirog/me/commit/8370ab6)
- restored pirog’s voice across chats and added guidance for working with the other agents. [#214](https://github.com/pirog/me/issues/214)
- moved the Piroboot guide and machine inventory to `docs/piroboot.md` and `docs/inventory.md`. [#223](https://github.com/pirog/me/pull/223)

### upgrade notes

- install [Agent System from `main`](https://github.com/pirog/me#quickstart) for this profile. `v0.10.0` rejects polling windows and PR assignees. [#224](https://github.com/pirog/me/issues/224)

## v1.1.0 - [November 22, 2026](https://github.com/pirog/me/releases/tag/v1.1.0)

### new features

- added private Codex account defaults for `pirog` and `tanaabot` for GitHub and Google. trust Piroplugin's account-policy hooks in `/hooks`. [#133](https://github.com/pirog/me/issues/133) [#171](https://github.com/pirog/me/pull/171)
- added `SYSTEM UPDATE` to refresh Me, Canon, and Agent System independently, preserve local work, and report installed state. [#160](https://github.com/pirog/me/pull/160) [#163](https://github.com/pirog/me/pull/163) [#193](https://github.com/pirog/me/pull/193)

### bug fixes

- fixed plugin refresh so a retry repairs a home link left missing after Stow fails. [#198](https://github.com/pirog/me/issues/198)

### improvements

- migrated the profile to `github.issue-pickup`, which requires Agent System `v0.10.0` or newer. [#184](https://github.com/pirog/me/pull/184)
- updated the Codex model profiles to GPT-6.2. [#189](https://github.com/pirog/me/pull/189)

## v1.0.0 - [October 27, 2026](https://github.com/pirog/me/releases/tag/v1.0.0)

### new features

- added custom assessment, implementation, and reply skills selected by the Agent System profile. [#125](https://github.com/pirog/me/issues/125)
- enabled Codex issue assignments and feedback under Agent System's v3 workflow policy. [#126](https://github.com/pirog/me/pull/126) [#128](https://github.com/pirog/me/pull/128)

### bug fixes

- excluded Agent System runtime state from npm packages and managed plugin caches. [ef7bc5b](https://github.com/pirog/me/commit/ef7bc5bc7632c4f8ae8cc066c6b0d767c3f679f8)

### improvements

- delegated `piro-skill-author` tooling to Canon while preserving piro names, prompts, and artwork.
- removed `piro-work-on-task` and `piro-clean-up-task`, retaining temporary native PR startup and archival guidance. [#123](https://github.com/pirog/me/issues/123)
- removed retired planning skills and their actor and repository registries. [#114](https://github.com/pirog/me/issues/114)
- updated `piro-voice` using reviewed maintainer writing and shared it across the stage skills. [#142](https://github.com/pirog/me/issues/142) [#125](https://github.com/pirog/me/issues/125)
- updated the medium `agent.yaml` profile to `gpt-6.1-sol` with high reasoning effort. [#110](https://github.com/pirog/me/issues/110)

### developer notes

- aligned Node.js and Bun versions across local development, plugin packaging, and CI. [#145](https://github.com/pirog/me/issues/145)
- consolidated setup repairs under `scripts/setup.js`, retiring the `aisync` command. [#114](https://github.com/pirog/me/issues/114)
- excluded `openclaw` from Dependabot updates so runtime upgrades remain explicit. [#132](https://github.com/pirog/me/issues/132)

## v1.0.0-beta.14 - [September 29, 2026](https://github.com/pirog/me/releases/tag/v1.0.0-beta.14)

- Updated npm tag synchronization for `@pirog/me` to use the dedicated `NPM_DEPLOY_TOKEN` credential. [#106](https://github.com/pirog/me/issues/106)

## v1.0.0-beta.13 - [September 29, 2026](https://github.com/pirog/me/releases/tag/v1.0.0-beta.13)

- Added sanitized setup failure diagnostics when `RUNNER_DEBUG=1`. [#98](https://github.com/pirog/me/pull/98)
- Fixed false `Brewfile` drift by disabling automatic Homebrew updates during readiness checks. [#102](https://github.com/pirog/me/pull/102)
- Moved setup steps out of `agent.yaml` into separate `setup-host.yaml` and `setup-agent.yaml` manifests. [#100](https://github.com/pirog/me/pull/100) [#105](https://github.com/pirog/me/pull/105)

## v1.0.0-beta.12 - [September 26, 2026](https://github.com/pirog/me/releases/tag/v1.0.0-beta.12)

### Features

- Added an Agent System profile in `agent.yaml` for repeatable setup checks and focused repairs. [#86](https://github.com/pirog/me/pull/86) [#88](https://github.com/pirog/me/pull/88)
- Added bootstrap actions to install local Codex plugins and build plugins that need preparation. [#88](https://github.com/pirog/me/pull/88)

### Codex Plugins

- Added Agent System to Pirostore as an optional local plugin. [#86](https://github.com/pirog/me/pull/86)
- Added Leia 2.0 to Pirostore as an optional pinned npm plugin. [#74](https://github.com/pirog/me/pull/74) [#76](https://github.com/pirog/me/pull/76)
- Added skills-only installation through the public `@pirog/me` npm package, retaining the `piroplugin` identity. [#96](https://github.com/pirog/me/pull/96)

### Bug Fixes

- Fixed AI configuration sync overwriting native Codex marketplace and plugin settings. [#88](https://github.com/pirog/me/pull/88)
- Fixed automation reconciliation to read saved Codex state directly.
- Fixed Homebrew command precedence in shells that inherit an existing Homebrew environment. [#92](https://github.com/pirog/me/pull/92)
- Fixed Morning Closeout omitting GitHub completions when their Codex tasks were absent or already archived. [#70](https://github.com/pirog/me/pull/70)
- Fixed task cleanup archiving recurring heartbeat tasks after a completed report. [#84](https://github.com/pirog/me/issues/84)

### Improvements

- Added heartbeat-aware automation reconciliation that preserves task bindings through updates, pauses, and resumes. [#84](https://github.com/pirog/me/issues/84)
- Reorganized setup guidance, moving the component inventory to `INVENTORY.md` and the Piroboot CLI reference to `PIROBOOT.md`. [#96](https://github.com/pirog/me/pull/96)
- Replaced `$piro-me-doctor` with `$agent-system-doctor` and `$agent-system-install` for profile checks and repairs. [#94](https://github.com/pirog/me/pull/94)
- Updated Work on Task routing and Codex defaults to use Agent System's `agent.yaml` profiles, replacing `MODEL_ROUTING.yaml`. [#87](https://github.com/pirog/me/pull/87)

### Developer Notes

- Updated `codex:check` and `codex:sync` to use shared Codex Tools instead of the repository's custom cache-sync implementation. [#79](https://github.com/pirog/me/pull/79)
- Updated repository and npm publishing to validate and run independently, allowing either delivery to be retried on its own. [#96](https://github.com/pirog/me/pull/96)

## v1.0.0-beta.11 - [September 13, 2026](https://github.com/pirog/me/releases/tag/v1.0.0-beta.11)

### Model Routing

- Added brief routing explanations to task assessments, including disagreements with issue metadata. [#67](https://github.com/pirog/me/pull/67)
- Added complexity-based Work on Task routing: Terra/medium, Sol/high, and Astra/high, applied through native task creation. [#67](https://github.com/pirog/me/pull/67)
- Added `MODEL_ROUTING.yaml` as the shared policy for task models, reasoning effort, and Codex defaults. [#67](https://github.com/pirog/me/pull/67)
- Added routing from native fields, fallback metadata, or content assessment when reliable metadata is absent. [#67](https://github.com/pirog/me/pull/67)
- Updated Codex defaults to Astra/high with Fast mode off, shared with automations that inherit defaults. [#65](https://github.com/pirog/me/pull/65) [#67](https://github.com/pirog/me/pull/67)

### Work Planning And Voice

- Added shared GitHub issue `Work size` resolution for planning, discovery, and morning closeout. [#57](https://github.com/pirog/me/pull/57)
- Added task-operation preflights with bounded recovery and explicit limits for partially available automation data. [#56](https://github.com/pirog/me/pull/56) [#59](https://github.com/pirog/me/pull/59) [#60](https://github.com/pirog/me/pull/60)
- Added the default Pirog Voice skill for human-facing prose and stronger collaborator pushback. [#61](https://github.com/pirog/me/pull/61)
- Removed `big-test-bucket` from planning and workload discovery to keep test fixtures out of real work. [#56](https://github.com/pirog/me/pull/56)

### Fixes And Developer Improvements

- Fixed `aisync` package selection and configuration-path precedence, and tightened sync CLI argument validation. [#68](https://github.com/pirog/me/pull/68)
- Fixed Codex configuration generation dropping empty arrays. [#67](https://github.com/pirog/me/pull/67)
- Fixed sync operations treating filesystem access errors as missing paths, risking lost settings, cache entries, or skill links. [#68](https://github.com/pirog/me/pull/68)
- Updated Leia examples to native ESM and removed obsolete CommonJS workarounds. [#67](https://github.com/pirog/me/pull/67)

## v1.0.0-beta.10 - [August 25, 2026](https://github.com/pirog/me/releases/tag/v1.0.0-beta.10)

### Breaking Changes

- Removed the pre-seeded `tanaabot` OpenClaw identity and workspace while retaining the opt-in tooling bundle. [#39](https://github.com/pirog/me/pull/39)
- Renamed `$piro-me-readiness` to `$piro-me-doctor` and added grouped, versioned diagnostics with focused remediation. [#39](https://github.com/pirog/me/pull/39)

### Work System

- Added `GOALS.md`, `ACTORS.md`, and `WORK_REPOS.md` as shared sources for direction, actors, priorities, and repository discovery. [#44](https://github.com/pirog/me/pull/44) [#51](https://github.com/pirog/me/pull/51)
- Added `$piro-automation` for declarative, approval-gated reconciliation of Codex scheduled tasks. [#53](https://github.com/pirog/me/pull/53)
- Added `$piro-clean-up-task` for evidence-gated archival across PR, Git, retained-checkout, and conversation outcomes. [#39](https://github.com/pirog/me/pull/39)
- Added `$piro-find-work` for goal-aware assignment recommendations across reviewed actors and unassigned issues. [#52](https://github.com/pirog/me/pull/52)
- Added `$piro-morning-closeout` plus weekday closeout and daily planning automations. [#53](https://github.com/pirog/me/pull/53)
- Added `$piro-plan-work` with bounded capacity and exact Codex task selection. [#44](https://github.com/pirog/me/pull/44)
- Added `$piro-work-on-task` for implementation planning in Codex-managed issue and pull-request worktrees. [#39](https://github.com/pirog/me/pull/39)
- Fixed `$piro-clean-up-task` to accept later PR-head commits when the task commit remains preserved.
- Removed `Task score` from `$piro-plan-work` evidence, ordering, output, and missing-data rules. [#48](https://github.com/pirog/me/pull/48)

### Machine Profile

- Added a guarded default Warp agent execution profile. [#39](https://github.com/pirog/me/pull/39)
- Added `clawhub` to the opt-in OpenClaw development bundle.
- Added GitHub SSH host keys to `~/.ssh/known_hosts` before bootstrap repository clones. [#43](https://github.com/pirog/me/pull/43)
- Fixed the shared Codex default to use the ChatGPT-compatible `gpt-5.6-sol` model ID. [#39](https://github.com/pirog/me/pull/39)
- Updated the machine profile and `$piro-me-doctor` to require Homebrew `node@26` and `.tool-versions` Node 26. [#43](https://github.com/pirog/me/pull/43)

### Developer Improvements

- Added canonical GitHub issue forms for Task, Bug, and Feature intake. [#39](https://github.com/pirog/me/pull/39)
- Marked `package.json` private to prevent accidental npm publication. [#39](https://github.com/pirog/me/pull/39)
- Reduced duplicate automation, cache-sync, and skill-parser code while preserving public behavior.
- Updated release validation to run unit tests and revalidate formatted, stamped plugin artifacts.

## v1.0.0-beta.8 - [July 27, 2026](https://github.com/pirog/me/releases/tag/v1.0.0-beta.8)

### New Features

- Added a pre-seeded OpenClaw development workspace for `tanaabot` (`MODEL L3-37`). [#33](https://github.com/pirog/me/pull/33)
- Added `Brewfile.openclaw` as an opt-in OpenClaw app and CLI profile, removing OpenClaw from the default bootstrap. [#33](https://github.com/pirog/me/pull/33)

### Bug Fixes

- Fixed Bun resolution and readiness checks to require the exact Homebrew-managed `1.3.14` runtime. [#33](https://github.com/pirog/me/pull/33)
- Fixed Zsh startup on hosts with insecure completion paths by removing unused shell-managed completions.

### Developer Improvements

- Refactored `aisync`, `codexsync`, `$piro-me-readiness`, and `piro-skill-author` into scoped modules with focused unit coverage. [#33](https://github.com/pirog/me/pull/33)
- Updated `piro-skill-author` to generate OpenClaw metadata and optimize existing skills and skill portfolios. [#33](https://github.com/pirog/me/pull/33)

## v1.0.0-beta.7 - [July 14, 2026](https://github.com/pirog/me/releases/tag/v1.0.0-beta.7)

### Breaking Changes

- Removed the external Janus runtime requirement in favor of a self-contained Homebrew Vim profile. [#32](https://github.com/pirog/me/pull/32)
- Removed Oh My Zsh and Powerlevel10k from the personal shell profile. [#32](https://github.com/pirog/me/pull/32)
- Removed public `--me` and `PIROME_ME` payload selection; `boot.sh` now resolves the checkout automatically. [#30](https://github.com/pirog/me/pull/30)

### New Features

- Added automatic `me` payload materialization, safe refresh, and repeatable `--tanaab` repository checkout and plugin-link reconciliation. [#30](https://github.com/pirog/me/pull/30)
- Added file-backed Warp settings with Tanaab and Solarized dark and light themes. [#32](https://github.com/pirog/me/pull/32)
- Added a portable Tanaab palette and matching Codex TUI theme. [#32](https://github.com/pirog/me/pull/32)
- Added a VS Code dotpkg with four complete Tanaab UI and syntax themes. [#32](https://github.com/pirog/me/pull/32)

### Bug Fixes

- Fixed Codex config sync to reject local overrides that would silently shadow shared settings. [#30](https://github.com/pirog/me/pull/30)
- Fixed Codex theme serialization to preserve empty font tables.
- Fixed hosted bootstrap confirmation through piped invocations by reading from `/dev/tty`. [#30](https://github.com/pirog/me/pull/30)
- Fixed `me` bootstrap on `agentbox` hosts to skip conflicting desktop casks and recognize daemon-backed Tailscale readiness. [#30](https://github.com/pirog/me/pull/30)

### Improvements

- Updated Codex defaults with `gpt-5.6`, shared desktop appearance preferences, Tanaab chrome colors, and v2 pet sprites.
- Updated the Homebrew inventory with a trusted Bun tap plus Codex, Chrome, OpenClaw, Tailscale, VS Code, Vim, and Warp. [#26](https://github.com/pirog/me/pull/26) [#30](https://github.com/pirog/me/pull/30) [#32](https://github.com/pirog/me/pull/32)
- Updated published documentation with `/llms.txt` metadata and an `ADVANCED.md` configuration reference.

## v1.0.0-beta.6 - [June 3, 2026](https://github.com/pirog/me/releases/tag/v1.0.0-beta.6)

- Added `l337` and `l338` Codex pet profiles.
- Fixed Vim Janus bootstrap paths and documented the external Janus runtime expectation. [#23](https://github.com/pirog/me/pull/23)
- Updated GitHub CLI defaults to use SSH for Git operations.
- Updated readiness checks for Homebrew `node@24`, active `node` path/version, Vim links, and the Janus runtime. [#23](https://github.com/pirog/me/pull/23) [#25](https://github.com/pirog/me/pull/25)
- Updated shell startup to load Homebrew cleanly and prefer Homebrew `node@24` on `PATH`. [#25](https://github.com/pirog/me/pull/25)
- Updated SSH and bootstrap defaults from `botbox1` toward `agentbox1` while preserving legacy host compatibility.
- Updated the machine profile to require Homebrew `node@24` and `.tool-versions` Node 24. [#25](https://github.com/pirog/me/pull/25)

## v1.0.0-beta.5 - [May 24, 2026](https://github.com/pirog/me/releases/tag/v1.0.0-beta.5)

- Fixed `boot.sh` so delegated Bootbox runs stay non-interactive after the wrapper confirmation gate. [#22](https://github.com/pirog/me/pull/22)

## v1.0.0-beta.4 - [May 2, 2026](https://github.com/pirog/me/releases/tag/v1.0.0-beta.4)

### Codex

- Added `$piro-me-readiness` for read-only validation of this `me` checkout, Codex plugin links, app connector identities, and local machine readiness. [#19](https://github.com/pirog/me/pull/19)
- Added readiness maintenance guidance so future machine prerequisites are kept in the right source of truth. [#19](https://github.com/pirog/me/pull/19)
- Updated Codex guidance for monday connector identity checks and generated pull request title prefixes. [#19](https://github.com/pirog/me/pull/19)

### Machine Profile

- Added manual setup guidance for 1Password Developer features, GitHub and monday Codex app connectors, and Tailscale readiness. [#19](https://github.com/pirog/me/pull/19)
- Updated the Brewfile for 1Password Environment support and Tailscale app readiness. [#19](https://github.com/pirog/me/pull/19)

## v1.0.0-beta.3 - [April 26, 2026](https://github.com/pirog/me/releases/tag/v1.0.0-beta.3)

- Updated release archives to reinstall production dependencies before packaging so dev dependencies stay out of GitHub assets.

## v1.0.0-beta.2 - [April 26, 2026](https://github.com/pirog/me/releases/tag/v1.0.0-beta.2)

### Codex

- Added generated Codex config sync with portable shared defaults and machine-local overrides.
- Added portable Codex defaults for `gpt-5.5`, `xhigh` reasoning, Fast mode, Memories, VS Code file links, and disabled commit attribution.
- Updated `piroplugin` and repo-local Codex tooling for GPT-5.5. [#17](https://github.com/pirog/me/pull/17)

### Developer Tools

- Added `aisync` and `codexsync` Bun CLIs for AI dotpkg restows and plugin cache management. [#15](https://github.com/pirog/me/pull/15)
- Added focused unit tests for Codex sync helpers, config generation, and CLI support.
- Updated `aisync` and `codexsync` help output to match shared Tanaab CLI standards.

## v1.0.0-beta.1 - [April 13, 2026](https://github.com/pirog/me/releases/tag/v1.0.0-beta.1)

### Bootstrap

- Added `--me` and `--tanaab` materialization of `~/tanaab/me` and `~/tanaab/canon` before applying the machine profile.
- Added hosted `boot.sh` installs at [boot.pirog.me](https://boot.pirog.me/boot.sh).
- Removed legacy `piroboot.sh`.

### Machine Profile

- Added `Brewfile` as the base dependency inventory for Git, GitHub CLI, Bun, Node, Python, Stow, 1Password CLI, Tailscale, ImageMagick, and Zsh.
- Added `ai` dotpkg for Codex defaults and `Pirostore` marketplace config.
- Added `gh` dotpkg for GitHub CLI config.
- Added `git` dotpkg for Git config and Lando includes.
- Added `hyperdrive` dotpkg for Hyperdrive config.
- Added `lando` dotpkg for Lando config.
- Added `ssh` dotpkg for SSH config and public-key material.
- Added `theme` dotpkg for Tanaab light and dark theme assets.
- Added `vim` dotpkg for Vim config.
- Added `zsh` dotpkg for shell and prompt config.

### Codex

- Added `Pirostore` marketplace entries for `piroplugin` and the paired `tanaab` plugin.
- Added `piro-skill-author` as the initial repo-local Pirobased skill.
- Added `piroplugin` as the repo's Codex plugin bundle and release archive surface.

## v0.3.1 - [April 11, 2026](https://github.com/pirog/me/releases/tag/v0.3.1)

- Fixed bug causing `prepare-release-action` to export an incorrectly formated `plugin.json`

## v0.3.0 - [April 11, 2026](https://github.com/pirog/me/releases/tag/v0.3.0)

- Added `piroplugin` Codex plugin packaging, version stamping, and GitHub Release archive uploads alongside the hosted `dist/` surface.
- Added repo-local `AGENTS.md` guidance for CI-owned `Leia` and `bun run build` validation plus `boot.sh` and plugin invariants.
- Added the initial `piro-skill-author` surface, shared `references/skill-standard.md`, and local `piro` or `pirog` skill canon for repo-contained skills.
- Moved most reusable Tanaab coding, template, and canon skill work into `tanaabased/canon`, narrowing this repo to Piro-specific skills and plugin assets.
- Removed the bundled Brewfile-generation surface after splitting that workflow into its own repository.
- Updated the hosted bootstrap surface to use a thin `boot.sh` wrapper around bootbox while keeping legacy `piroboot.sh` in-tree as reference.

## v0.2.1 - [March 13, 2026](https://github.com/pirog/me/releases/tag/v0.2.1)

- Added a `theme` dotfiles package with importable Tanaab theme JSON files and documented the available stow packages in the README
- Expanded `tanaab-coding` guidance for Bun-backed JavaScript GitHub Actions with a dedicated action README template, composite-action runtime conventions, focused input-test scaffolds, and workflow smoke-test assertion patterns
- Relaxed `tanaab-coding` `utils/` guidance so repo-shaped helpers are reviewed case-by-case instead of being treated as automatic violations
- Removed hardcoded SSH `HostName` IP mappings from the shared ssh dotfile package so host aliases can resolve through local hosts or DNS

## v0.2.0 - [March 12, 2026](https://github.com/pirog/me/releases/tag/v0.2.0)

- Added `skill-sensei` for Pirog and Tanaab based skill generation, stack auditing, and branded skill standardization
- Added `tanaab-coding` as the umbrella router for coding, testing, release, documentation, and template work
- Added `tanaab-coding-core` as the shared engineering doctrine layer for the Tanaab coding stack
- Added `tanaab-documentation` for README structure, durable docs policy, and README-to-VitePress escalation decisions
- Added `tanaab-frontend` for Vue 3, VitePress 1, and SCSS frontend implementation guidance
- Added `tanaab-github-actions` for workflow authoring, release automation mechanics, and GitHub-hosted CI triage
- Added `tanaab-javascript` for Bun-first JavaScript and TypeScript implementation, runtime, and linting guidance
- Added `tanaab-release` for changelog, release-note, release-contract, and release-readiness guidance
- Added `tanaab-shell` for shell scripting, CLI contract, logging, and shellcheck-oriented shell guidance
- Added `tanaab-templates` for reusable README, CLI, linting, and shell scaffolds across the coding stack
- Added `tanaab-testing` for test strategy, focused coverage, and CI or release gate recommendations
- Consolidated prior one-off coding skills such as `bunify`, `changelog-updates`, `cli-styles`, `esmify`, `gh-fix-ci`, and `mocha-tests` into the `tanaab-coding` stack
- Introduced shared stack doctrine and reusable templates for CLI structure, lint and format config, README structure, and cross-skill routing

## v0.1.2 - [March 9, 2026](https://github.com/pirog/me/releases/tag/v0.1.2)

- Fixed bug preventing `brew shellenv` from `eval`ing correctly
- Added `sync-verified` to `tanaabot` release flow

## v0.1.1 - [March 9, 2026](https://github.com/pirog/me/releases/tag/v0.1.1)

- Fixed bug preventing `dist` files from being stored in `git`

## v0.1.0 - [March 9, 2026](https://github.com/pirog/me/releases/tag/v0.1.0)

- Added Bun-based build, lint, and release packaging that stamps versioned shell artifacts into `dist/`.
- Added CI workflows for linting, release artifact validation, and a macOS smoke test of the bootstrap script.
- Added conflict-aware dotfile installation with GNU Stow, including simulation and automatic backups before overwriting files.
- Added reusable AI and Codex skill bundles alongside personal dotfiles for git, ssh, vim, zsh, and related tools.
- Added the `piroboot.sh` bootstrap script for supported macOS machines with Homebrew, Brewfiles, dotfile packages, and optional 1Password-managed SSH keys.
