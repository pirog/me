---
standard: ci
owner: ci
tags: [ci]
status: complete
managed-by: tanaab/canon
source: guides/ci-github-workflow.md
version: '1.0.0-3-g2fd171e'
---

<!--
model-template: guide.md.mtpl.txt
model-template-partials: []
model-template-instructions: https://github.com/tanaabased/canon/blob/main/skills/render-model-template/SKILL.md#workflow
-->

# Write a GitHub Actions workflow

**STANDARD:** [CI](https://github.com/tanaabased/canon/blob/2fd171ed87656d22703267c1320741000f351fd4/standards/ci.md)

## Why

A workflow decides when a check runs, which revision it tests and what it can change. A passing test on the wrong commit can give a reviewer false confidence. A release job that checks out a moving tag can publish a different build on retry.

## Before you start

Identify the event, the revision to check out and the result someone relies on. Find the project’s actual commands, supported runners, required check names and any callers of the workflow. For a release, identify each destination and the artifact it expects.

## Steps

Follow the [rendering instructions](https://github.com/tanaabased/canon/blob/2fd171ed87656d22703267c1320741000f351fd4/skills/render-model-template/SKILL.md#workflow) for `.mtpl.txt` files.

1. Trace the existing path from the event through filters, conditions, jobs and dependencies to the final check or publication. Include the case where a job is skipped.
2. Choose a [workflow file](#workflow-files) for each independent result. Reuse a workflow for a shared sequence of jobs. Use an action to share a step. Keep product behavior in the command or action that implements it.
3. Set the trigger, permissions, runner and checkout for each job. Connect jobs with `needs` only where one result depends on another. Name the outputs or artifacts that cross that boundary.
4. Wire the project’s commands into the job and [verify the result](#verification). Compare the old and new check names before replacing an existing gate.

## Rules

### Workflow design

- **Keep steps linear.** Chain actions and project commands. Share harmless setup across a matrix. Keep scenario behavior in its test and use the action’s diagnostics before adding shell code.
- **Split distinct paths.** One platform fix or a failure diagnostic can justify an `if`. When several steps branch on the same choice, group them in a job. Give work with its own trigger or purpose a separate workflow.
- **Describe the matrix in YAML.** List known values or objects directly. Use contexts such as `matrix.os` for inputs and `runs-on`. Reserve `fromJSON` for data supplied as JSON, such as a discovery job’s output.
- **Trust successful steps.** Let failures stop the job. Add a check only for a distinct outcome the preceding step doesn’t guarantee. Test an action’s promises in its own caller tests.
- **Extract repeated behavior.** Prefer existing Tanaab actions. When several repositories repeat the same setup or logic, propose a shared action in [the catalog](https://github.com/tanaabased/actions). Keep project choices in the caller.

### Workflow files

Put workflows in `.github/workflows/`. Name PR checks `pr-*.yml` and test suites `pr-<concern>-tests.yml`. Give each required check a stable name. Coordinate renames with the repository rules that require those checks.

Combine checks that run and fail together under one owner and status. Give independent gates separate files when their commands, runners, matrices, failure owners or required checks differ. For example, separate PR rehearsals from publishing so you don’t need to switch credentials or guard every publishing step with an event check.

| Typical file             | Result                                                              |
| ------------------------ | ------------------------------------------------------------------- |
| `pr-linter.yml`          | Lint, formatting and applicable static checks                       |
| `pr-unit-tests.yml`      | Unit tests                                                          |
| `pr-component-tests.yml` | Independently gated component behavior                              |
| `pr-examples-tests.yml`  | Leia scenarios against the installed product                        |
| `pr-build-checks.yml`    | A production build or an extracted package check                    |
| `pr-release-tests.yml`   | A pull request rehearsal of release preparation and native dry runs |
| `release.yml`            | Publication from a published release                                |

Choose files for the results the project needs. Name other automation after its task, e.g. `gha-fixture-cleanup.yml`. Keep existing filenames that callers or trusted publishers depend on.

### Workflow starters

- For lint, unit tests or a full component suite, render [one PR check](https://github.com/tanaabased/canon/blob/2fd171ed87656d22703267c1320741000f351fd4/templates/pr-check.yml.mtpl.txt) per gate. Choose a single runner or an OS matrix.
- For a fixed list of Leia scenarios, render [example tests](https://github.com/tanaabased/canon/blob/2fd171ed87656d22703267c1320741000f351fd4/templates/pr-examples-tests.yml.mtpl.txt).
- For selective [example tests](https://github.com/tanaabased/canon/blob/2fd171ed87656d22703267c1320741000f351fd4/templates/pr-selective-examples-tests.yml.mtpl.txt) or [component tests](https://github.com/tanaabased/canon/blob/2fd171ed87656d22703267c1320741000f351fd4/templates/pr-selective-component-tests.yml.mtpl.txt), verify that selecting all groups covers the full suite. Compare the files and runners with an inventory independent of discovery and check actual jobs on the same revision. Keep the full check until coverage matches.

For either Leia workflow, use [setup-openclaw](https://github.com/tanaabased/canon/blob/2fd171ed87656d22703267c1320741000f351fd4/templates/workflow-openclaw-setup.yml.mtpl.txt) when the scenario needs OpenClaw. Install mode puts the CLI and helpers on `PATH`. Use `export-env` for paths later steps need. Inputs such as `profile` and `agent-system` also trigger onboarding. Choose those only for a prerequisite. Keep [run mode](https://github.com/tanaabased/actions/tree/main/setup-openclaw#run-mode) separate from setup inputs.

Use [setup-codex](https://github.com/tanaabased/canon/blob/2fd171ed87656d22703267c1320741000f351fd4/templates/workflow-codex-setup.yml.mtpl.txt) before Leia when the scenario runs the standalone CLI or app-server. Let the action set `PATH`, `CODEX_HOME` and `CODEX_TOOLS_CODEX_HOME`. Prepare any tarball it consumes first. Skip setup for static checks, OpenClaw’s bundled Codex provider and tests of Codex Tools’ own CLI provisioning.

Render each starter into the corresponding [workflow file](#workflow-files). Preserve required check names, trigger filters and project-specific setup. Verify the action refs and inputs before use.

### Events and permissions

- Trigger PR checks automatically. Cancel superseded runs when safe. Queue runs that must finish in order.
- Run every required check on each PR revision. A check can keep the same name while running different tests for different changes.
- Reassess selective tests on every revision. A reviewer can skip a selective suite when the complete diff and inventory rule out every group. Record why and leave the discovery marker off. Recheck missing or stale selections. An empty result alone proves nothing. Run the full suite if coverage remains uncertain.
- Prefer the normal event or a rerun. Reserve `workflow_dispatch` for a named operator task such as recovery. Validate its inputs and trusted ref.
- Give each job only the permissions it needs. Verify the revision before privileged work and expose credentials only to the steps that need them. Keep untrusted pull request code and artifacts out of privileged execution paths.
- For a reusable workflow, resolve the caller’s job-level `uses` to a file at the selected revision. Confirm it accepts `workflow_call`. Match the inputs, secrets and expected outputs to that contract. Check permissions at both ends.
- Check what happens when filters, an empty selection or a failed dependency prevent execution. A required gate needs a result that accurately reflects what ran. Never count a skipped test as passing.

A trusted matrix can pass the same narrowly scoped test credential directly to the consuming step across scenarios. Avoid conditional secret expressions and duplicate workflows just to omit an unused variable. Group scenarios with matching access when practical. Separate jobs when trust or privileges differ. Keep production credentials and publishing tokens out of test matrices. If automatic authentication changes a test, clear or replace the variable on the command in that scenario.

### Runners and tools

- Start with Ubuntu x64. Add a macOS or Windows job when a suite exercises platform behavior such as Keychain access or Windows executable lookup. A PowerShell example alone does not establish Windows support.
- Look up the [runner’s reference label](https://github.com/tanaabased/canon/blob/2fd171ed87656d22703267c1320741000f351fd4/standards/ci.md#runners) in [GitHub’s runner images](https://github.com/actions/runner-images#available-images). Pin `runs-on` or its matrix entry to an OS version. Prefer the version matching `-latest`. For example, when `macos-latest` points to macOS 26, use `macos-26`. Test runner upgrades in a pull request before merging.
- Prefer the [Tanaab Actions catalog](https://github.com/tanaabased/actions#readme) when the selected release supports the runner, inputs and host. Use `tanaabased/actions/<action>@v1` unless the project requires an immutable pin. Keep an upstream action when the wrapper cannot meet the contract. When testing an action under development, call the checked-out copy so the test exercises the proposed changes.
- Compare the selected action and runtime versions with stable releases supported by the project. Verify the release notes and inputs before recommending a change. Respect deliberate pins and prerelease channels. Explain the benefit, compatibility cost and verification needed. Report unavailable evidence.
- For JavaScript and TypeScript, prefer `setup-bun` for development and `setup-node` for Node consumers. Let those actions read `.bun-version` and `.node-version` from the repository root. A Bun harness launching an installed Node CLI needs both runtimes.
- Run the owning package’s scripts. For compatibility jobs, use its `package.json` engine ranges to choose versions to test, such as the minimum supported Node.js version. Set an explicit runtime input only for a compatibility target or host requirement. Check what earlier steps provide first.
- Keep dependency installation, caching and project checks in the caller. For Bun projects use `bun install --frozen-lockfile --ignore-scripts`. Run the project’s type check for TypeScript.
- When a job rewrites tracked files, format and validate the final result before committing, syncing or pushing it.

### Release composition

Identify where each package ships and check its publishers against the [GitHub release status](https://github.com/tanaabased/canon/blob/2fd171ed87656d22703267c1320741000f351fd4/standards/releases.md#github-releases) and [channel mappings](https://github.com/tanaabased/canon/blob/2fd171ed87656d22703267c1320741000f351fd4/standards/releases.md#channels). A regular release can be non-Latest, so checking only the prerelease flag can promote the wrong version. Reuse equivalent workflows.

- On `pull_request`, rehearse preparation and native dry runs in `.github/workflows/pr-release-tests.yml` without publication credentials. Keep lint, type checks and tests in their own PR checks.
- On `release.published`, publish from `.github/workflows/release.yml`. Skip source checks that already passed for the approved revision. Validate the newly prepared files and the exact archive being published.

Give each destination its own job and permissions. Use names such as `publish-npm` / `Publish npm`, `publish-clawhub` / `Publish ClawHub` and `publish-repo` / `Publish repo`. Check out the event SHA with full history in each job. Match publisher permissions to the chosen authentication method.

In registry jobs, use [`prepare-release`](https://github.com/tanaabased/actions/tree/main/prepare-release) to stamp files in a publisher’s checkout without pushing changes.

Use [`publish-repo`](https://github.com/tanaabased/actions/blob/main/publish-repo/README.md) in every project’s repository job and rehearse it with `dry-run: true`. It already runs [`prepare-release-action`](https://github.com/tanaabased/prepare-release-action) internally. Format and validate command-owned changes inside its preparation commands. The action stamps release files afterward and syncs internally. When preparing committed build artifacts, use `PREPARE_RELEASE_VERSION` for version inputs before building.

List only the rolling tags that should move in `sync-tags`, one per line. Supply `sync-token` from the repository’s release secret. Rehearse with the native dry run. There is no separate validation hook between stamping and sync.

## Examples

### Pull request checks

For independent Bun checks, render the [PR check template](https://github.com/tanaabased/canon/blob/2fd171ed87656d22703267c1320741000f351fd4/templates/pr-check.yml.mtpl.txt) once for `bun run lint` and once for `bun run test`. A lint failure can then surface without waiting for unit tests.

### Action test matrix

An action catalog tests `setup-bun` on Ubuntu, macOS and Windows because each runner must install and launch a different native binary. The job checks out the branch and calls `uses: ./setup-bun` on each runner. The workflow chooses the platforms and reports failures separately. The action’s test steps supply a fixture and compare the installed version with its expected output.

### Homebrew dependencies

When a runner uses Homebrew, put it on `PATH` first. Unless the project pins or explicitly refreshes its own installation, disable implicit updates for the job and refresh immediately before the first install on each runner. Clear the override only for the refresh.

```yaml
env:
  HOMEBREW_NO_AUTO_UPDATE: '1'
steps:
  - name: Refresh Homebrew when needed
    shell: bash
    run: HOMEBREW_NO_AUTO_UPDATE= brew update-if-needed
  - name: Install dependencies
    shell: bash
    run: brew bundle --file "$GITHUB_WORKSPACE/Brewfile" --no-upgrade
```

## Violations

### Switching scenarios inside the matrix

```yaml
example: ${{ fromJSON(github.event_name == 'workflow_dispatch' && '["backup"]' || '["workspace","setup"]') }}
```

**Corrected:** Give the manual backup its own `workflow_dispatch` workflow. Keep the PR list literal.

```yaml
matrix:
  example: [workspace, setup]
```

When a discovery job supplies the files, read its output in the matrix.

```yaml
matrix:
  scenario: ${{ fromJSON(needs.discover.outputs.files) }}
```

### Switching test credentials

```yaml
env:
  TEST_TOKEN: ${{ matrix.example == 'setup' && secrets.TEST_TOKEN || '' }}
```

**Corrected:** For scenarios authorized to use the same test account, put this on the test step. Keep any unauthenticated case in the scenario.

```yaml
env:
  TEST_TOKEN: ${{ secrets.TEST_TOKEN }}
```

### Checking the installer twice

Running `command -v bun` and comparing versions after `setup-bun` retests the installer. Let the next command use the runtime.

```yaml
- uses: tanaabased/actions/setup-bun@v1
- run: bun install --frozen-lockfile --ignore-scripts
```

Likewise, trust `publish-repo` with `dry-run: true` to skip synchronization. Inspecting an archive’s public exports can still catch a packaging error even when packing succeeds.

### Checking out a moving tag

Checking out a release tag in a publication job can pick up a later commit if repository synchronization moves the tag. Fetching full history alone leaves that race in place.

```yaml
- uses: actions/checkout@v7
  with:
    ref: ${{ github.ref }}
    fetch-depth: 0
```

**Corrected:**

```yaml
- uses: actions/checkout@v7
  with:
    ref: ${{ github.sha }}
    fetch-depth: 0
```

## Verification

1. Parse each changed workflow and run the project’s workflow checks. Inspect the resulting jobs, permissions, output names and artifact paths. A text comparison alone can miss a changed condition.
2. Trace a matching event and one that should skip the work. Check each matrix result, failure path and cancellation rule against the intended gate. Compare required checks with the job names GitHub reports, including matrix values.
3. For PR checks, run the commands from a clean install and confirm they discover the intended tests. Verify that an unreliable selection runs the full suite and that the results cover the latest PR revision.
4. For publication, confirm each job starts from the same revision and the rehearsal exercises the artifact that would ship. Verify the final generated files after the last rewrite.
5. Report local findings separately from observed runner results. If event delivery, hosted settings or runner behavior remain unverified, name the missing evidence. A dry run cannot establish successful publication.

## Related material

- To group expensive tests and check which groups PR labels select, see [Adopt selective testing](https://github.com/tanaabased/canon/blob/main/guides/ci-selective-testing.md).
- To exercise the installed product with an executable Markdown example, see [Write a Leia scenario](https://github.com/tanaabased/canon/blob/main/guides/test-leia-scenario.md).
- To change an action’s inputs, implementation or caller tests, see [Build a GitHub Action](https://github.com/tanaabased/canon/blob/main/guides/code-github-action.md).
- To check readiness and prepare a GitHub Release draft, see [Prepare a GitHub Release](https://github.com/tanaabased/canon/blob/main/guides/release-preparation.md).
- To configure trusted publishing and verify the `npm` tarball, see [Configure `npm` releases](https://github.com/tanaabased/canon/blob/main/guides/release-npm-package.md).
- To configure ClawHub publication and rehearsal, see [Configure ClawHub releases](https://github.com/tanaabased/canon/blob/main/guides/release-clawhub-package.md).
- To check event syntax, job dependencies or reusable inputs, see [GitHub workflow syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax).
- To handle untrusted inputs in privileged workflows, see [GitHub’s secure use reference](https://docs.github.com/en/actions/reference/security/secure-use).
