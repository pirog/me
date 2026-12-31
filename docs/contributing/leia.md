---
standard: test
owner: test
tags: [test]
status: complete
managed-by: tanaab/canon
source: guides/test-leia-scenario.md
version: '1.0.0-3-g2fd171e'
---

<!--
model-template: guide.md.mtpl.txt
model-template-partials: []
model-template-instructions: https://github.com/tanaabased/canon/blob/main/skills/render-model-template/SKILL.md#workflow
-->

# Write a Leia scenario

**STANDARD:** [Testing](https://github.com/tanaabased/canon/blob/2fd171ed87656d22703267c1320741000f351fd4/standards/testing.md)

## Why

A good example answers a question someone actually has. A reader can open the directory, follow the README and see the answer for themselves. Leia runs those same commands in CI so you find out when the example stops working.

## Before you start

Identify the candidate build, the supported runtime and where the scenario can safely run. Read the repository's execution rules. Use fresh CI runners for machine changes, secrets or platform-dependent work. Local execution of those scenarios requires explicit authorization.

Use the project's installed Leia 2.x and existing runner. If setup is missing, prepare the applicable [supporting files](#inventory) and add the dependency in the package that owns the examples.

```sh
# should install the project's scenario runner
bun add --dev '@lando/leia@^2.0.0'
```

Expose `"leia": "bun ./node_modules/.bin/leia"` in `package.json`. Use an exact beta only for an intentional prerelease rollout.

## Steps

Follow the [rendering instructions](https://github.com/tanaabased/canon/blob/2fd171ed87656d22703267c1320741000f351fd4/skills/render-model-template/SKILL.md#workflow) for `.mtpl.txt` files.

1. Pick [one question](#scope-and-placement). What will the reader try, what should happen and what mistake would break it?
2. Render the [example template](https://github.com/tanaabased/canon/blob/2fd171ed87656d22703267c1320741000f351fd4/templates/leia-example.md.mtpl.txt) at `examples/<scenario>/README.md`. Give the directory a recognizable name. Open with the initial situation, action and result in a sentence or two.
3. Make the directory a [working example](#working-directory). Include the smallest useful inputs. Describe any preparation the reader needs to do before trying the commands.
4. Write the commands you’d show in the product docs. Add just enough to [check the answer](#assertions-and-output). Link the example from the relevant usage or configuration instructions.
5. [Verify](#verification) the page by hand and with Leia where safe. Check that [CI](#github-actions) runs the same example against the candidate.

## Inventory

Use the package that owns the examples unless a different target was requested. Reuse existing project setup. Only add files the scenario needs.

| Destination          | Template                                                                                                                                | When to use                                                                   | Ownership |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | --------- |
| `.bun-version`       | [.bun-version](https://github.com/tanaabased/canon/blob/2fd171ed87656d22703267c1320741000f351fd4/templates/.bun-version.mtpl.txt)       | At the repository root when the project selects Bun for Leia.                 | `starter` |
| `Brewfile`           | [Brewfile](https://github.com/tanaabased/canon/blob/2fd171ed87656d22703267c1320741000f351fd4/templates/Brewfile.mtpl.txt)               | Required at the repository root for core and project-specific system tools.   | `starter` |
| `examples/AGENTS.md` | [Editing guidance](https://github.com/tanaabased/canon/blob/2fd171ed87656d22703267c1320741000f351fd4/templates/leia-examples-agents.md) | Only when example authors need durable instructions beyond the root guidance. | `starter` |
| `package.json`       | [package.json](https://github.com/tanaabased/canon/blob/2fd171ed87656d22703267c1320741000f351fd4/templates/package.json.mtpl.txt)       | When setting up the Leia script or development dependency.                    | `starter` |

## Rules

### Scope and placement

- **Keep one promise per example.** Keep dependent steps together when they tell one story. Split independent tasks, even if they share expensive setup. Selective testing can run them separately.
- **Give unusual cases a home.** A tricky configuration or a bug report’s reproduction steps can make a great example. Show the working result and link the issue if it helps explain why someone would try this.
- **Choose the [smallest useful test](https://github.com/tanaabased/canon/blob/2fd171ed87656d22703267c1320741000f351fd4/standards/testing.md#levels).** Use Leia for an installed command, public import, file layout or host interaction a checkout could hide. Test internal decisions and permutations in unit or component tests.
- **Review the introduction both ways.** Each promise needs a check. Each check, including those buried inside a longer block, needs to advance that promise. Move unrelated checks to their own example or a cheaper test. Don’t widen the introduction to keep them.
- **Keep distinct coverage.** Before removing duplication, locate the surviving check for each failure, including safety and platform differences. Report uncovered behavior. Add another install, restart, platform or provider call only when it reveals a different problem.

### Rework an existing example

1. Collect each `# should` line under its original path and section. Read the commands and helpers, including setup and cleanup. Add any hidden behavior and correct promises the checks don’t prove.
2. Outline one reader task per directory. Keep dependent steps together, such as detecting drift, repairing it and confirming recovery. Compare nearby examples for overlap. For a suite migration, agree on the paths and runner requirements before writing commands.
3. Recreate the starting state independently. A fresh install can miss an upgrade failure. Use static fixtures for stable inputs. Share repeated preparation when it’s incidental to the task. Keep the action a reader came to learn in Testing.
4. Set the old script aside. Write the public command and the result a reader can check. For example, show the edited file at the new commit. A changed commit ID alone can’t prove the edit. Match each original failure to a working check. Keep existing coverage until verified or explicitly retired.
5. Review setup, commands, helpers and cleanup together. Could a reader follow the example without decoding a fixture or querying private records? Rewrite unclear steps or name the missing interface. Update links and runner inputs together and verify each example on its original platforms.

### Working directory

Start in the example directory. Name required tools, credentials by variable name and any disposable environment the reader needs. Explain how to prepare the example locally when supported. For CI-only examples, name the workflow, what it supplies and where to check the result. Keep checkout paths such as `GITHUB_WORKSPACE` in the workflow. An example must run without leftovers from another one.

- Keep fixed inputs beside the README. Use real product assets directly where appropriate. Keep shared fixtures in `test/` and shared scripts in `scripts/` once multiple examples need them. Keep secrets and generated state out of source control.
- Build the candidate from the revision under test using the project’s packaging process. For `npm` packages, install the tarball in an isolated consumer. Run its executable or import its public exports without workspace links or checkout dependencies. Check installed declarations there when types matter.
- For a standalone binary, run it outside the checkout with its release assets. Test without a JavaScript runtime when you promise that independence. When installation or onboarding is the point, show the real public command.

### Readability

**Would you put this block on the documentation site?** Aim for one to three lines a reader could paste into a terminal. A readable multiline command is fine. Don’t cram a script onto one line.

When shortening an existing example, start with the steps you’d teach a first-time user. Show one run. Let CI repeat it across runtimes and let a fixture handle process bookkeeping. If a repeat run is the point, show the second invocation and what should stay the same.

Use `## Setup` for necessary preparation and `## Testing` for the actions and results. Explain non-obvious choices between fences. Begin every blank-line-separated test with `# should ...` and name one outcome. Lowercase ordinary words, capitalize proper names and acronyms in full and preserve exact literals.

Leia can run a fenced YAML example as shell commands. Link to sample configuration instead. Compare the parsed tests with the outline. Look for blocks without a `# should` line and missing blank lines that join two tests.

Use Leia’s shell defaults unless a test needs different behavior. Leia already enables `-e` and `pipefail` for Bash and Zsh. With `sh`, it sets only `-e`.

Leia starts a fresh shell for each test and can continue after a failure. Keep a guard and the action it protects in the same test. For example, verify a job is paused before deleting it in that block. Use an isolated file for state shared across tests. Don’t rely on an earlier `cd` or `export`. If a `cd` would leave a reader in the wrong directory for the next command, run that step in a subshell.

### Assertions and output

- **Check what the reader can observe.** Prefer a working command, a public API result or a status field. A successful exit is enough when it guarantees the outcome. Skip preflight checks the next command already performs clearly. Keep guards against unsafe targets.
- **Show the result that matters.** Pick a value that distinguishes success from a plausible failure. Prefer a direct pipeline for a single check. Capture output once if repeating the operation would change state or you need several observations.
- **Leave debugging out of the happy path.** Check a log when the record itself matters. Prefer stable fields or tokens over debug wording, spacing or color. On failure, show bounded, secret-safe diagnostics.

### When the example gets complicated

1. Look for a command a user would reach for. If checking health takes fifteen file probes, propose a doctor command that reports health and explains drift. Describe its inputs, output and failure behavior. Keep proposals out of runnable instructions.
2. For a library, put a tiny consumer beside the README. Show the meaningful call and result. A library doesn’t need a CLI to have examples.
3. Use a narrow helper for test-only work such as starting a mock, waiting for readiness or correlating records. Keep it beside the example until shared. Consider a hidden test command only when it needs product internals. Keep the user’s action and expected result visible in the README.

Wait for readiness with a deadline. Report early exits separately from timeouts. Check helper paths after each directory change. Test reusable helper logic independently. A waiter can return the matching review. Keep the command that requests it and the check for approval in the walkthrough.

### Model-backed scenarios

Skip the model when a direct command answers the question. When you need the agent loop, use a strict mock such as [AIMock](https://github.com/CopilotKit/aimock) for predictable model replies. Let the real product perform the work. A scripted choice can show that an assignment works, but it can’t tell you whether a model would choose the right issue.

- Give the reader a named fixture and explain the reply it supplies. Keep model setup and protocol details in the fixture or helper. Reject unexpected requests and keep live credentials and fallback out of the mock run.
- Show the real trigger and its observable effect. A recorded tool request alone can’t establish that the tool succeeded. Check mock evidence when the interaction matters.
- Use a live model only when its judgment or capabilities matter. Use one configurable CI default, choosing the lowest-cost generally available model that fits. Explain any specific model requirement. Limit turns and tokens. Never retry for a preferred answer.

### Cleanup

Omit `## Cleanup` for scratch files, local installs and other state that disappears with a disposable runner. Include it only when teardown demonstrates promised behavior, another task shares the environment or a resource can outlive the runner.

Leia can continue after a failed step. Handle partial setup safely. For example, close a test-created GitHub issue only by the repository and number recorded when this run created it. Arrange failure cleanup in the harness or workflow if necessary. Touch only resources this run owns. Capture diagnostics first, preserve the original failure and report cleanup failures.

### Run Leia

Use Bun for the [Leia CLI](https://github.com/lando/leia/blob/main/CLI.md#bun). Run the product with its supported runtime. For a Node CLI, use the installed command with Node available and no `--bun` override. Keep a CommonJS boundary only for helpers that need it.

Use the installed Leia CLI directly if a wrapper shadows the candidate or removes necessary failure evidence. Explain the exception, verify command resolution and take responsibility for temporary state, diagnostics and cleanup.

### GitHub Actions

Check how the existing workflow selects the example. Preserve that approach when adding coverage. For label-driven selection, follow the [selective testing guide](#related-material).

For a new fixed matrix, render the [workflow template](https://github.com/tanaabased/canon/blob/2fd171ed87656d22703267c1320741000f351fd4/templates/pr-examples-tests.yml.mtpl.txt) into `.github/workflows/pr-examples-tests.yml`.

- Prepare dependencies and the candidate in a shared sequence on fresh runners. Keep scenario behavior in the README. Use one matrix entry per example named for its directory. Keep a full run available when selection is uncertain.
- For OpenClaw scenarios, use the [OpenClaw setup step](https://github.com/tanaabased/canon/blob/2fd171ed87656d22703267c1320741000f351fd4/templates/workflow-openclaw-setup.yml.mtpl.txt) in install mode by default. Run `openclaw-setup` in the example when onboarding is part of the journey. Skip it when CI already prepared the profile. Install the candidate in the example when that’s the behavior under test.
- For standalone Codex CLI or app-server scenarios, use the [Codex setup step](https://github.com/tanaabased/canon/blob/2fd171ed87656d22703267c1320741000f351fd4/templates/workflow-codex-setup.yml.mtpl.txt). Reuse its isolated home. Leave installation to the scenario when that’s the behavior under test.
- Prefer [run-leia v1](https://github.com/tanaabased/actions/blob/main/run-leia/README.md) with an explicit shell, stdin when needed and zero retries for deterministic checks. Let the action manage temporary state. Use an ignored local `TMPDIR` if the runner’s default is unreliable.
- Pass shared test credentials directly to the Leia step in a trusted matrix. Separate jobs with different privileges. Fail clearly if required credentials are missing and check sensitive output for leaks without printing secrets. To test unauthenticated behavior, unset the variable on the command itself, such as `env -u TEST_TOKEN my-command`. The runner still has the credential.

## Examples

Suppose you want to set a port without losing the default host. Put this consumer in `examples/service/index.ts`.

```ts
import { merge } from '@tanaab/merge';

const defaults = { service: { host: 'localhost' } };
const settings = merge(defaults, { service: { port: 8080 } });
console.log(JSON.stringify(settings));
```

Here’s the accompanying README. A shallow merge would lose the host, so checking the port alone would miss the bug.

````md
# Set a service port

Give the service a port and keep the host from its defaults.

Run this from the example directory with Bun, `jq` and `@tanaab/merge` installed.

## Testing

```bash
# should keep the default host when adding a port
bun index.ts | jq -e 'select(.service.host == "localhost" and .service.port == 8080)'
```
````

## Verification

Read the introduction and follow each step from the example directory with only the stated prerequisites. Would a reader know what a successful result means? Check for unrelated work, hidden CI assumptions and missing steps.

For a safe local example, run the selected README from the project root. Otherwise use the approved CI job.

```sh
# should run the service example against the installed package
bun run leia examples/service/README.md --shell bash --retry 0
```

Confirm the intended candidate and checks actually ran. Introduce a plausible fault in a disposable copy, check the failure and restore the original. In the service example, try a shallow merge and watch the host disappear. In read-only review, trace the failure instead. Report the candidate, runtime, results and any unverified behavior.

## Related material

- To test collaborating modules without installing the product, see [Write a TypeScript or JavaScript component test](https://github.com/tanaabased/canon/blob/main/guides/test-typescript-component.md).
- To select independent examples by change, see [Adopt selective testing](https://github.com/tanaabased/canon/blob/main/guides/ci-selective-testing.md).
- To run scenarios in a CI matrix, see [Write a GitHub Actions workflow](https://github.com/tanaabased/canon/blob/main/guides/ci-github-workflow.md).
- To link a working example from the product README, see [Write a README](https://github.com/tanaabased/canon/blob/main/guides/docs-readme.md).
- To check Markdown syntax, shell behavior or harness options, see the [Leia scenario reference](https://github.com/lando/leia/blob/main/ADVANCED.md).
