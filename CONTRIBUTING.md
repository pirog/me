<!--
model-template: CONTRIBUTING.md.mtpl.txt
model-template-partials: [contributing-guides.md.mtpl.txt]
model-template-instructions: https://github.com/tanaabased/canon/blob/main/skills/render-model-template/SKILL.md#workflow
-->

# contributing

want to fix a bootstrap option or a Codex setting? you can check both from a checkout without reinstalling your machine. for everyday setup, start with the [README](./README.md).

## install

use the versions in [`.node-version`](./.node-version) and [`.bun-version`](./.bun-version).

```sh
# get the source and install the locked dependencies
git clone https://github.com/pirog/me.git
cd me
bun install --frozen-lockfile --ignore-scripts

# inspect the public options without running setup
bash boot.sh --help
```

## development

for a bootstrap option, edit `boot.sh`, check its help and update the [input examples](./examples/inputs/README.md) and [Piroboot reference](./docs/piroboot.md) together. for a Codex setting, find the [source configuration](./docs/inventory.md#configuration-files) and exercise regeneration in the [config tests](./codex/codex-config-sync.component.spec.js). keep generated configuration and `dist/` out of the change.

## testing

| command                                                      | purpose                                                         |
| ------------------------------------------------------------ | --------------------------------------------------------------- |
| `bunx --bun mocha codex/codex-config-sync.component.spec.js` | check generated configuration in temporary directories          |
| `bun run test`                                               | run the full suite, including isolated package and cache checks |
| `bun run lint`                                               | check JavaScript, formatting and shell scripts                  |

run tests before lint. leave the [bootstrap](./.github/workflows/pr-examples-tests.yml), [Codex](./.github/workflows/pr-codex-tests.yml) and [OpenClaw](./.github/workflows/pr-openclaw-tests.yml) examples to CI. they change macOS runner state and can use credentials. every PR revision runs `inputs`, lint, unit and component tests and [both release rehearsals](./.github/workflows/release-tests.yml).

reviewers select the other examples with `ci:agentbox`, `ci:codex`, `ci:defaults`, `ci:openclaw`, `ci:payload` and `ci:tanaab`. add `ci:discovery-done` separately, last. pushes rerun that selection, so recheck the whole diff each time. remove the marker before changing groups. if none apply, explain why and leave it off.

when in doubt, select all six. if discovery breaks, use **Run workflow** on all three example workflows for the same trusted branch and verify all seven example jobs ran at the expected commit. the Codex job covers [binding](./examples/codex/README.md), [routing](./examples/codex/routing.md) and [automation previews](./examples/codex/automations.md) separately.

<!-- model-template-partial: contributing-guides.md.mtpl.txt -->

## guides

| concern       | category | applies to                | guide                                                                                                                                                                                                |
| ------------- | -------- | ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Leia examples | tests    | `examples/*/*.md`         | [docs/contributing/leia.md](docs/contributing/leia.md) <!-- https://github.com/tanaabased/canon/blob/2fd171ed87656d22703267c1320741000f351fd4/guides/test-leia-scenario.md -->                       |
| workflows     | CI       | `.github/workflows/*.yml` | [docs/contributing/github-workflow.md](docs/contributing/github-workflow.md) <!-- https://github.com/tanaabased/canon/blob/2fd171ed87656d22703267c1320741000f351fd4/guides/ci-github-workflow.md --> |

for other changes, follow the repository instructions and nearby examples.

<!-- /model-template-partial -->

## submitting changes

[search existing issues](https://github.com/pirog/me/issues) before [opening one](https://github.com/pirog/me/issues/new/choose). keep credentials and vulnerability details out of public reports.
start commit subjects with the issue number, e.g. `#222: preserve local skill settings`. open a PR against `main`, link the issue and include your checks. use a draft while work remains.
