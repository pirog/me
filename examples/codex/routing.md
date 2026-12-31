<!--
model-template: leia-example.md.mtpl.txt
model-template-partials: []
model-template-instructions: https://github.com/tanaabased/canon/blob/main/skills/render-model-template/SKILL.md#workflow
-->

# preview a model choice for the pirog profile

check which model and reasoning effort Codex would use for a task. compare the
default with a named tier, then override just one setting without starting a session.

use the [Codex Tests](../../.github/workflows/pr-codex-tests.yml) routing step.
it supplies the Me checkout in `PIROME_PAYLOAD_DIR`, `AGENT_SYSTEM_PACKAGE` and a
fresh `CODEX_HOME`. no model login or machine bootstrap is needed.

## Setup

[bind the checkout](./bind.sh) to the packaged runtime and [generate the configuration](./config.sh)
inside the isolated home. the runtime and the generated file should agree on the defaults.

```bash
# should bind a fresh profile
bash bind.sh

# should generate a configuration that passes its own check
source config.sh
bun ../../scripts/setup.js apply config
bun ../../scripts/setup.js check config
test -s "$CODEX_HOME/config.toml"
```

## Testing

inspect the available profiles once. compare the generated settings with the
runtime's default before asking for a different tier.

```bash
# should list the available profiles
echo '{"action":"inspect"}' | node "$CODEX_HOME/runtime.js" model-routing --plugin-data "$CODEX_HOME/data" |
  tee "$TMPDIR/profiles.json" | jq -e 'select(.status == "available") | .profiles'

# should use the default model and reasoning effort in the generated configuration
model=$(jq -er '.profiles.default.model' "$TMPDIR/profiles.json")
effort=$(jq -er '.profiles.default.thinking' "$TMPDIR/profiles.json")
grep -Fx "model = \"$model\"" "$CODEX_HOME/config.toml"
grep -Fx "model_reasoning_effort = \"$effort\"" "$CODEX_HOME/config.toml"
```

the [sample request](./request.jq) describes a setup change. try each explicit
complexity level. a resolved choice is a preview and should leave the session alone.

```bash
# should preview each requested tier without applying it
for tier in low medium high; do
  jq -n -L . --arg tier "$tier" 'include "request"; explicit_tier($tier)' |
    node "$CODEX_HOME/runtime.js" model-routing --plugin-data "$CODEX_HOME/data" |
    jq -e --arg tier "$tier" --slurpfile saved "$TMPDIR/profiles.json" '
      .status == "resolved" and .candidate == $saved[0].profiles[$tier] and
      .application == "not-requested" and .execution == "unverified"'
done
```

use the medium tier as a starting point. changing the model should preserve the
tier's effort, and changing the effort should preserve its model.

```bash
# should honor an explicit model without changing the effort
jq -n -L . 'include "request"; request("medium") + {overrides:{model:"explicit-model"}}' |
  node "$CODEX_HOME/runtime.js" model-routing --plugin-data "$CODEX_HOME/data" |
  jq -e --slurpfile saved "$TMPDIR/profiles.json" '
    .candidate.model == "explicit-model" and .candidate.thinking == $saved[0].profiles.medium.thinking'

# should honor an explicit effort without changing the model
jq -n -L . 'include "request"; request("medium") + {overrides:{effort:"medium"}}' |
  node "$CODEX_HOME/runtime.js" model-routing --plugin-data "$CODEX_HOME/data" |
  jq -e --slurpfile saved "$TMPDIR/profiles.json" '
    .candidate.thinking == "medium" and .candidate.model == $saved[0].profiles.medium.model'
```

if the task lacks enough detail, choosing the default should preserve that uncertainty.

```bash
# should explain why the default was used
jq -n '{action:"resolve", context:"Update setup.", fallback:"default",
  assessment:{complexity:"unset", reason:"Insufficient complexity evidence."}}' |
  node "$CODEX_HOME/runtime.js" model-routing --plugin-data "$CODEX_HOME/data" |
  jq -e --slurpfile saved "$TMPDIR/profiles.json" '
    .status == "unresolved" and .profile == "default" and .candidate == $saved[0].profiles.default and
    .reason == "Insufficient complexity evidence."'
```
