<!--
model-template: leia-example.md.mtpl.txt
model-template-partials: []
model-template-instructions: https://github.com/tanaabased/canon/blob/main/skills/render-model-template/SKILL.md#workflow
-->

# bind the pirog profile in Codex

preview the Me workspace, bind it and run setup twice. the second run should reuse
the saved credential, keep the same installation and leave every setup step unchanged.

use the [Codex Tests](../../.github/workflows/pr-codex-tests.yml) binding step on a disposable Mac.
it supplies `boot.sh`, `PIROME_PAYLOAD_DIR`, `AGENT_SYSTEM_PACKAGE`, an isolated `CODEX_HOME`
and `OP_SERVICE_ACCOUNT_TOKEN`. this installs packages and changes the runner’s home directory.
no model login or desktop schedule is needed.

## Setup

bootstrap the Mac, then [install Agent System](./install.sh) from the prepared tarball.
`$CODEX_HOME/runtime.js` points to the installed plugin's runtime. each command below uses
the same private data directory.

```bash
# should bootstrap the Mac with the test SSH key
boot.sh --ssh-key 'omfsw2uztmi2xqpid5g3kiv6ba/id_test' --force

# should keep the Codex directories local
for directory in "$HOME/.codex" "$HOME/.codex/plugins"; do
  test -d "$directory"
  test ! -L "$directory"
done

# should link the instructions and Piroplugin
test -L "$HOME/.codex/AGENTS.md"
test -L "$HOME/.codex/plugins/piroplugin"

# should enable the packaged Agent System plugin
bash install.sh
```

## Testing

preview the identity before confirming it. a preview should leave no binding behind.

```bash
# should recognize the pirog profile without binding it
node "$CODEX_HOME/runtime.js" binding preview --workspace "$PIROME_PAYLOAD_DIR" |
  jq -e '.status == "ready" and .workspaceDir == env.PIROME_PAYLOAD_DIR and
    .manifest.status == "valid" and .manifest.agentId == "pirog"'
test ! -e "$CODEX_HOME/data/workspace-binding.json"

# should bind the confirmed workspace
node "$CODEX_HOME/runtime.js" binding bind --plugin-data "$CODEX_HOME/data" \
  --workspace "$PIROME_PAYLOAD_DIR" --confirm | jq -e '.status == "bound"'

# should read back the same workspace and identity
node "$CODEX_HOME/runtime.js" binding inspect --plugin-data "$CODEX_HOME/data" |
  jq -e '.status == "bound" and .binding.workspaceDir == env.PIROME_PAYLOAD_DIR and
    .preview.manifest.status == "valid" and .preview.manifest.agentId == "pirog"'
```

enroll the credential once. remove the token from each setup command's environment so
a missing enrollment can't pass unnoticed. desktop synchronization remains pending.

```bash
# should enroll the 1Password credential
node "$CODEX_HOME/runtime.js" credentials set op --plugin-data "$CODEX_HOME/data" --from-env </dev/null |
  jq -e '.status == "healthy" and .code == "codex-op-binding-ready"'

# should apply host setup before the agent steps
env -u OP_SERVICE_ACCOUNT_TOKEN RUNNER_DEBUG=1 \
  node "$CODEX_HOME/runtime.js" setup install --plugin-data "$CODEX_HOME/data" </dev/null |
  tee "$TMPDIR/install.json" | jq -e '.status == "requires-native-app-sync"'

# should complete the declared steps in order
jq -e -L . 'include "setup"; .outcomes | (steps | in_order) and
  all(steps[]; .code == "setup-applied" or .code == "setup-unchanged") and
  (identity == "created" or identity == "unchanged")' "$TMPDIR/install.json"

# should report healthy setup while intake awaits native activation
env -u OP_SERVICE_ACCOUNT_TOKEN node "$CODEX_HOME/runtime.js" setup inspect --plugin-data "$CODEX_HOME/data" </dev/null |
  jq -e -L . 'include "setup"; .status == "inspected" and .intake.code == "intake-activation-required" and
    (.findings | (steps | in_order) and identity == "healthy" and
      all(steps[]; .code == "setup-healthy" and .status == "healthy"))'
```

repeat the installation. even the installation identity should come back unchanged.
the [setup filter](./setup.jq) lists the expected host and agent steps.

```bash
# should leave a second installation unchanged
env -u OP_SERVICE_ACCOUNT_TOKEN node "$CODEX_HOME/runtime.js" setup install --plugin-data "$CODEX_HOME/data" </dev/null |
  jq -e -L . 'include "setup"; .status == "requires-native-app-sync" and
    (.outcomes | (steps | in_order) and all(steps[]; .code == "setup-unchanged") and identity == "unchanged")'
```

send the [startup event](./session-start.sh) to the packaged hook. this checks the
context a new session receives without granting desktop hook trust.

```bash
# should load the bound identity at startup
bash session-start.sh > "$TMPDIR/session.json"
jq -e '.binding | .status == "active" and .workspaceDir == env.PIROME_PAYLOAD_DIR and
  .context.identity == {id:"pirog", name:"Mike Pirog", avatar:"assets/icon-large-circle.png"} and
  .context.github == {host:"github.com", username:"pirog"}' "$TMPDIR/session.json"
test -s ../../assets/icon-large-circle.png

# should expose model routing to the session
jq -e '.routing == "model-routing" and
  (.binding.context.capabilities | index("agent-system-model-routing") != null)' "$TMPDIR/session.json"
```

[inspect the automation plan](./automations.md) using this installation. to try
[model routing](./routing.md) on its own, start with a fresh profile.
