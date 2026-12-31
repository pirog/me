<!--
model-template: leia-example.md.mtpl.txt
model-template-partials: []
model-template-instructions: https://github.com/tanaabased/canon/blob/main/skills/render-model-template/SKILL.md#workflow
-->

# preview the pirog automation plan without scheduling jobs

give Agent System a desktop with the Me project and no chats. it should tell you
which chats are missing and leave the schedules untouched.

use the [Codex Tests](../../.github/workflows/pr-codex-tests.yml) automations step.
it supplies `PIROME_PAYLOAD_DIR` and the disposable `CODEX_HOME` from the
[installation](./README.md). issue pickup needs the identity created during setup.
the [desktop fixture](./empty-desktop.jq) replaces native lookups. this doesn't
exercise scheduled execution.

## Setup

[load the profile’s model defaults](./config.sh) before previewing its schedules.

```bash
# should use the installed profile’s model defaults
source config.sh
bun ../../scripts/setup.js apply config

# should describe a desktop without any automation chats
jq -n -f empty-desktop.jq > "$TMPDIR/desktop.json"
```

## Testing

list the declared jobs. the desktop still needs to create the conversations,
so there should be no schedule changes ready to apply.

```bash
# should wait for native synchronization
node "$CODEX_HOME/runtime.js" automations list --plugin-data "$CODEX_HOME/data" < "$TMPDIR/desktop.json" |
  tee "$TMPDIR/plan.json" | jq -e 'if .status == "requires-native-app-sync" and .actions == []
    then .status else error({status, codes: [.findings[].code]} | tostring) end'
```

use the [plan filters](./automations.jq) to check the job defaults. each job
should be applicable to this profile and have no saved native ID.

```bash
# should keep the smoke test disabled
jq -e -L . 'include "automations"; declared("smoke-test"; false)' "$TMPDIR/plan.json"

# should enable issue intake and both maintenance jobs
jq -e -L . 'include "automations"; declared("github-issue-assignment"; true) and
  declared("system-update"; true) and declared("cloud-canon-skills"; true)' "$TMPDIR/plan.json"

# should request separate chats for intake and maintenance
jq -e -L . 'include "automations";
  missing_thread("github-issue-assignment"; "ISSUE ASSIGNMENTS") and
  missing_thread("system-update"; "SYSTEM UPDATE") and
  missing_thread("cloud-canon-skills"; "CLOUD CANON SKILLS")' "$TMPDIR/plan.json"
```

inspect the same desktop again. the plan should stay identical and there should
be no execution history or local schedule records.

```bash
# should reproduce the same plan on inspection
node "$CODEX_HOME/runtime.js" automations inspect --plugin-data "$CODEX_HOME/data" < "$TMPDIR/desktop.json" |
  jq -e -L . --slurpfile saved "$TMPDIR/plan.json" 'include "automations";
    plan == ($saved[0] | plan) and .telemetry == {execution:"unavailable", delivery:"unavailable"}'

# should leave both schedule directories and saved records absent
test ! -e "$CODEX_HOME/automations"
records=$(find "$CODEX_HOME/data" -name 'codex-automations-*.json' -print)
test -z "$records"
```
