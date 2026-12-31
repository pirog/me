# bind the pirog profile in Codex

bootstrap the checked-out pirog profile and install the packaged Agent System plugin in disposable
Codex state. check binding, setup, packaged hook output, and model routing without a model login.

repeated installation must leave setup unchanged. automation checks use a project-lookup fixture
to inspect the disabled smoke test and enabled update, Cloud Canon and intake declarations, including the missing native
intake chat, without creating schedules. native hook approval, interactive skill use, intake
activation, and scheduled execution require separate desktop validation.

## Setup

```bash
# should bootstrap the codex setup prerequisites
boot.sh \
  --ssh-key 'omfsw2uztmi2xqpid5g3kiv6ba/id_test' \
  --force
test -d "$HOME/.codex" && ! test -L "$HOME/.codex"
test -d "$HOME/.codex/plugins" && ! test -L "$HOME/.codex/plugins"
test -L "$HOME/.codex/AGENTS.md"
test -L "$HOME/.codex/plugins/piroplugin"

# should install and enable the packaged agent system plugin
set -eo pipefail
mkdir -p "$TMPDIR/package"
tar -xzf "$AGENT_SYSTEM_PACKAGE" -C "$TMPDIR/package"
codex-tools install "$TMPDIR/package/package" --json \
  | jq -e '.ok == true and .inspection.installed == true and .inspection.enabled == true'
codex-tools cache check --repo-root "$TMPDIR/package/package" --json \
  | tee "$TMPDIR/cache.json" | jq -e '.ok == true and .status == "current"'
test -s "$(jq -r .cachePath "$TMPDIR/cache.json")/skills/codex-binding/SKILL.md"
```

## Testing

```bash
# should preview the actual pirog manifest without creating a binding
set -eo pipefail
runtime="$(jq -r .cachePath "$TMPDIR/cache.json")/dist/codex/codex-runtime.js"
node "$runtime" binding preview --workspace "$GITHUB_WORKSPACE" \
  | jq -e --arg workspace "$GITHUB_WORKSPACE" '.status == "ready" and .workspaceDir == $workspace and .manifest.status == "valid" and .manifest.agentId == "pirog"'
test ! -e "$TMPDIR/plugin-data/workspace-binding.json"

# should persist and inspect the confirmed pirog workspace binding
set -eo pipefail
runtime="$(jq -r .cachePath "$TMPDIR/cache.json")/dist/codex/codex-runtime.js"
node "$runtime" binding bind --plugin-data "$TMPDIR/plugin-data" --workspace "$GITHUB_WORKSPACE" --confirm \
  | jq -e '.status == "bound"'
node "$runtime" binding inspect --plugin-data "$TMPDIR/plugin-data" \
  | jq -e --arg workspace "$GITHUB_WORKSPACE" '.status == "bound" and .binding.workspaceDir == $workspace and .preview.manifest.status == "valid" and .preview.manifest.agentId == "pirog"'

# should enroll the 1password credential for the bound workspace
set -eo pipefail
runtime="$(jq -r .cachePath "$TMPDIR/cache.json")/dist/codex/codex-runtime.js"
node "$runtime" credentials set op --plugin-data "$TMPDIR/plugin-data" --from-env </dev/null \
  | jq -e '.status == "healthy" and .code == "codex-op-binding-ready"'

# should apply host setup before the configured agent setup steps
set -eo pipefail
runtime="$(jq -r .cachePath "$TMPDIR/cache.json")/dist/codex/codex-runtime.js"
env -u OP_SERVICE_ACCOUNT_TOKEN RUNNER_DEBUG=1 node "$runtime" setup install --plugin-data "$TMPDIR/plugin-data" </dev/null \
  | jq -e 'if
      .status == "requires-native-app-sync" and
      [.outcomes[] | select(.component == "setup") | .stepId] == ["brewfile", "dotfiles", "codex-config", "piroplugin", "tanaab-plugin", "agent-system-plugin"] and
      all(.outcomes[] | select(.component == "setup"); .code == "setup-applied" or .code == "setup-unchanged") and
      any(.outcomes[]; .component == "instance-identity" and .code == "instance-identity-ready" and (.status == "created" or .status == "unchanged"))
    then true else error("setup install: \(.)") end'

# should inspect healthy setup with intake awaiting native activation
set -eo pipefail
runtime="$(jq -r .cachePath "$TMPDIR/cache.json")/dist/codex/codex-runtime.js"
env -u OP_SERVICE_ACCOUNT_TOKEN RUNNER_DEBUG=1 node "$runtime" setup inspect --plugin-data "$TMPDIR/plugin-data" </dev/null \
  | jq -e 'if
      .status == "inspected" and
      [.findings[] | select(.component == "setup") | .stepId] == ["brewfile", "dotfiles", "codex-config", "piroplugin", "tanaab-plugin", "agent-system-plugin"] and
      all(.findings[] | select(.component == "setup"); .component == "setup" and .code == "setup-healthy" and .status == "healthy") and
      .intake.code == "intake-activation-required" and
      any(.findings[]; .component == "instance-identity" and .code == "instance-identity-ready" and .status == "healthy")
    then true else error("setup inspect: \(.)") end'

# should reuse the enrolled credential and leave repeated setup installation unchanged
set -eo pipefail
runtime="$(jq -r .cachePath "$TMPDIR/cache.json")/dist/codex/codex-runtime.js"
env -u OP_SERVICE_ACCOUNT_TOKEN RUNNER_DEBUG=1 node "$runtime" setup install --plugin-data "$TMPDIR/plugin-data" </dev/null \
  | jq -e 'if
      .status == "requires-native-app-sync" and
      [.outcomes[] | select(.component == "setup") | .stepId] == ["brewfile", "dotfiles", "codex-config", "piroplugin", "tanaab-plugin", "agent-system-plugin"] and
      all(.outcomes[] | select(.component == "setup"); .code == "setup-unchanged") and
      any(.outcomes[]; .component == "instance-identity" and .code == "instance-identity-ready" and .status == "unchanged")
    then true else error("setup convergence: \(.)") end'

# should generate configuration through focused setup repair
cd "$GITHUB_WORKSPACE"
mkdir -p "$TMPDIR/config"
cp dotfiles/ai/.codex/config.shared.toml "$TMPDIR/config/shared.toml"
TANAAB_CODEX_CONFIG_SHARED="$TMPDIR/config/shared.toml" TANAAB_CODEX_CONFIG_LOCAL="$TMPDIR/config/local.toml" TANAAB_CODEX_CONFIG_OUTPUT="$TMPDIR/config/output.toml" bun scripts/setup.js apply config
TANAAB_CODEX_CONFIG_SHARED="$TMPDIR/config/shared.toml" TANAAB_CODEX_CONFIG_LOCAL="$TMPDIR/config/local.toml" TANAAB_CODEX_CONFIG_OUTPUT="$TMPDIR/config/output.toml" bun scripts/setup.js check config
test -s "$TMPDIR/config/output.toml"

# should load pirog identity through the packaged session start hook
set -eo pipefail
plugin_root=$(jq -r .cachePath "$TMPDIR/cache.json")
printf '%s\n' '{"hook_event_name":"SessionStart","source":"startup"}' \
  | PLUGIN_DATA="$TMPDIR/plugin-data" PLUGIN_ROOT="$plugin_root" node "$plugin_root/dist/codex/codex-runtime.js" session-start \
  | jq -r '.hookSpecificOutput.additionalContext' | sed -n '/^{/,/^}/p' \
  | jq -e --arg workspace "$GITHUB_WORKSPACE" '.binding | .status == "active" and .workspaceDir == $workspace and .context.identity == {id: "pirog", name: "Mike Pirog", avatar: "assets/icon-large-circle.png"} and .context.github.host == "github.com" and .context.github.username == "pirog"'
test -s "$GITHUB_WORKSPACE/assets/icon-large-circle.png"

# should expose model routing through the packaged hook
set -eo pipefail
plugin_root=$(jq -r .cachePath "$TMPDIR/cache.json")
printf '%s\n' '{"hook_event_name":"SessionStart","source":"startup"}' \
  | PLUGIN_DATA="$TMPDIR/plugin-data" PLUGIN_ROOT="$plugin_root" node "$plugin_root/dist/codex/codex-runtime.js" session-start \
  | jq -r '.hookSpecificOutput.additionalContext' | sed -n '/^{/,/^}/p' \
  | jq -e '.routingRuntime.argvPrefix[-1] == "model-routing" and (.binding.context.capabilities | index("agent-system-model-routing") != null)'

# should match generated configuration defaults to the packaged model projection
set -eo pipefail
runtime="$(jq -r .cachePath "$TMPDIR/cache.json")/dist/codex/codex-runtime.js"
printf '%s\n' '{"action":"inspect"}' | node "$runtime" model-routing --plugin-data "$TMPDIR/plugin-data" \
  | tee "$TMPDIR/routing.json" | jq -e '.status == "available"'
cd "$GITHUB_WORKSPACE"
bun -e '
  import assert from "node:assert/strict";
  import {loadAgentModels} from "./models/agent-models.js";
  import config from "./models/agent-models-config.js";
  const routing = await Bun.file(process.env.TMPDIR + "/routing.json").json();
  const defaults = config(await loadAgentModels());
  assert.deepEqual(defaults, {model: routing.profiles.default.model, model_reasoning_effort: routing.profiles.default.thinking});
'

# should resolve each configured work profile without applying a session change
set -eo pipefail
runtime="$(jq -r .cachePath "$TMPDIR/cache.json")/dist/codex/codex-runtime.js"
for tier in low medium high; do
  jq -n --arg tier "$tier" \
    '{action: "resolve", context: "Bounded integration fixture with explicit Complexity.", assessment: {complexity: $tier, reason: "Explicit fixture Complexity."}, evidence: {complexity: $tier, source: "user"}}' \
    | node "$runtime" model-routing --plugin-data "$TMPDIR/plugin-data" \
    | jq -e --slurpfile inspected "$TMPDIR/routing.json" --arg tier "$tier" \
      '.status == "resolved" and .candidate == $inspected[0].profiles[$tier] and .application == "not-requested" and .execution == "unverified"'
done

# should preserve the other profile value under independent explicit overrides
set -eo pipefail
runtime="$(jq -r .cachePath "$TMPDIR/cache.json")/dist/codex/codex-runtime.js"
for override in '{"model":"explicit-model"}' '{"effort":"medium"}'; do
  jq -n --argjson override "$override" \
    '{action: "resolve", context: "Bounded override fixture.", assessment: {complexity: "medium", reason: "Interacting concerns."}, overrides: $override}' \
    | node "$runtime" model-routing --plugin-data "$TMPDIR/plugin-data" \
    | jq -e --slurpfile inspected "$TMPDIR/routing.json" --argjson override "$override" \
      '.candidate.model == ($override.model // $inspected[0].profiles.medium.model) and .candidate.thinking == ($override.effort // $inspected[0].profiles.medium.thinking)'
done

# should retain unresolved reasoning when explicitly selecting the default
set -eo pipefail
runtime="$(jq -r .cachePath "$TMPDIR/cache.json")/dist/codex/codex-runtime.js"
jq -n \
  '{action: "resolve", context: "No defensible tier in this fixture.", assessment: {complexity: "unset", reason: "Insufficient complexity evidence."}, fallback: "default"}' \
  | node "$runtime" model-routing --plugin-data "$TMPDIR/plugin-data" \
  | jq -e --slurpfile inspected "$TMPDIR/routing.json" \
    '.status == "unresolved" and .profile == "default" and .candidate == $inspected[0].profiles.default and .reason == "Insufficient complexity evidence."'

# should require native chat reconciliation without activating schedules
set -eo pipefail
runtime="$(jq -r .cachePath "$TMPDIR/cache.json")/dist/codex/codex-runtime.js"
cd "$GITHUB_WORKSPACE"
bun -e '
  import {loadAgentModels} from "./models/agent-models.js";
  import config from "./models/agent-models-config.js";
  const defaults = config(await loadAgentModels());
  await Bun.write(process.env.CODEX_HOME + "/config.toml", `model = ${JSON.stringify(defaults.model)}\nmodel_reasoning_effort = ${JSON.stringify(defaults.model_reasoning_effort)}\n`);
'
jq -n --arg workspace "$GITHUB_WORKSPACE" \
  '{projects: {schemaVersion: 2, projects: [{projectId: "me-fixture", projectKind: "local", hostId: "local", path: $workspace}]}, threads: [], nativeInventory: {schemaVersion: 4, threads: [], pinnedThreads: [], sections: [], unavailableHosts: [], unavailableSources: []}}' > "$TMPDIR/automation-lookups.json"
node "$runtime" automations list --plugin-data "$TMPDIR/plugin-data" < "$TMPDIR/automation-lookups.json" \
  | tee "$TMPDIR/automation-plan.json" \
  | jq -e '. as $plan | if
      .status == "requires-native-app-sync" and .actions == [] and
      any(.jobs[]; .id == "github-issue-assignment" and .enabled and .declared and .applicable and .nativeId == null) and
      any(.jobs[]; .id == "smoke-test" and .enabled == false and .declared and .applicable and .nativeId == null) and
      any(.jobs[]; .id == "system-update" and .enabled and .declared and .applicable and .nativeId == null) and
      any(.jobs[]; .id == "cloud-canon-skills" and .enabled and .declared and .applicable and .nativeId == null) and
      all([
        {id: "cloud-canon-skills", name: "CLOUD CANON SKILLS"},
        {id: "github-issue-assignment", name: "ISSUE ASSIGNMENTS"},
        {id: "system-update", name: "SYSTEM UPDATE"}
      ][]; . as $thread |
        any($plan.findings[]; .id == $thread.id and .code == "automation-thread-sync-required") and
        any($plan.conversations[]; .id == $thread.id and .name == $thread.name and .routing == "per-automation" and .nativeId == null))
    then true else error("automation plan: \(.)") end'

# should leave native state untouched during repeated automation inspection
set -eo pipefail
runtime="$(jq -r .cachePath "$TMPDIR/cache.json")/dist/codex/codex-runtime.js"
node "$runtime" automations inspect --plugin-data "$TMPDIR/plugin-data" < "$TMPDIR/automation-lookups.json" \
  | jq -e --slurpfile prior "$TMPDIR/automation-plan.json" 'if
      .status == $prior[0].status and .digest == $prior[0].digest and .actions == $prior[0].actions and
      (.findings | map(del(.automationName))) == ($prior[0].findings | map(del(.automationName))) and
      .telemetry == {execution: "unavailable", delivery: "unavailable"}
    then true else error("automation inspection changed: expected \($prior[0]), observed \(.)") end'
test ! -d "$CODEX_HOME/automations"
test -z "$(find "$TMPDIR/plugin-data" -name 'codex-automations-*.json' -print)"
```
