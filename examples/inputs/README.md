<!--
model-template: leia-example.md.mtpl.txt
model-template-partials: []
model-template-instructions: https://github.com/tanaabased/canon/blob/main/skills/render-model-template/SKILL.md#workflow
-->

# preview a bootstrap command before installing anything

use `--help` to see what `boot.sh` would use, including any settings inherited from
your shell. adding options changes the preview without installing anything.

the [Example Tests](../../.github/workflows/pr-examples-tests.yml) `inputs` job puts the
release build on `PATH` and provides its `STAMPED_VERSION`. these previews need no credentials. the token below is fake.
see [Piroboot](../../docs/piroboot.md) for all options and [the component tests](../../boot.component.spec.js)
for compatibility aliases and invalid inputs.

## Testing

start with the version and the built-in defaults. no repositories are selected yet.

```bash
# should identify the prepared build
version=$(boot.sh --version)
test "${version#v}" = "${STAMPED_VERSION#v}"

# should show how to run the script
boot.sh --help | grep -F 'Usage: [NONINTERACTIVE=1] [CI=1] boot.sh [options]'

# should leave repository selection empty by default
boot.sh --help | grep -F -- '--tanaab ' | grep -F '[default: none]'
```

select Canon in the environment, then override that selection on the command line.
repeated flags keep their order.

```bash
# should pick up the repository from the environment
PIROME_TANAAB=canon boot.sh --help | grep -F '[default: canon]'

# should replace that selection with the two requested checkouts
PIROME_TANAAB=canon boot.sh --tanaab agentbox --tanaab bootbox --help \
  | grep -F '[default: agentbox,bootbox]'
```

a token in the environment should appear only in masked form. use a disposable
value when checking what a terminal or CI log will show.

```bash
# should mask the token in the preview
OP_SERVICE_ACCOUNT_TOKEN=service-token-example boot.sh --help > "$TMPDIR/help.txt"
grep -F 'serv...mple' "$TMPDIR/help.txt"
if grep -qF 'service-token-example' "$TMPDIR/help.txt"; then exit 1; fi
```
