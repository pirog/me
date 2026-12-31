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

run tests before lint. leave the [bootstrap](./.github/workflows/pr-examples-tests.yml), [Codex](./.github/workflows/pr-codex-tests.yml) and [OpenClaw](./.github/workflows/pr-openclaw-tests.yml) examples to CI. they change macOS runner state and can use credentials. CI also [builds and checks the plugin](./.github/workflows/release-tests.yml).

<!-- model-template-partial: contributing-guides.md.mtpl.txt -->

## guides

| concern       | category | applies to                | guide                                                                                                                                                                                                |
| ------------- | -------- | ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Leia examples | tests    | `examples/*/README.md`    | [docs/contributing/leia.md](docs/contributing/leia.md) <!-- https://github.com/tanaabased/canon/blob/2fd171ed87656d22703267c1320741000f351fd4/guides/test-leia-scenario.md -->                       |
| workflows     | CI       | `.github/workflows/*.yml` | [docs/contributing/github-workflow.md](docs/contributing/github-workflow.md) <!-- https://github.com/tanaabased/canon/blob/2fd171ed87656d22703267c1320741000f351fd4/guides/ci-github-workflow.md --> |

for other changes, follow the repository instructions and nearby examples.

<!-- /model-template-partial -->

## submitting changes

[search existing issues](https://github.com/pirog/me/issues) before [opening one](https://github.com/pirog/me/issues/new/choose). keep credentials and vulnerability details out of public reports.
start commit subjects with the issue number, e.g. `#222: preserve local skill settings`. open a PR against `main`, link the issue and include your checks. use a draft while work remains.
