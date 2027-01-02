<!--
model-template: leia-example.md.mtpl.txt
model-template-partials: []
model-template-instructions: https://github.com/tanaabased/canon/blob/main/skills/render-model-template/SKILL.md#workflow
-->

# preview the pirog automation plan without scheduling jobs

start with the Me project and no chats. check which chats are missing, then
create disposable chats on the CI runner to preview the polling windows.
neither step schedules a job.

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

# should enable issue intake, reviews and system updates
jq -e -L . 'include "automations"; declared("github-issue-assignment"; true) and
  declared("github-review-request"; true) and declared("system-update"; true)' "$TMPDIR/plan.json"

# should request separate chats for intake and maintenance
jq -e -L . 'include "automations";
  missing_thread("github-issue-assignment"; "ISSUE ASSIGNMENTS") and
  missing_thread("system-update"; "SYSTEM UPDATE")' "$TMPDIR/plan.json"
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

once the chats exist, Agent System can show the recurrence rules it would send
to Codex. the [CI helper](./preview-schedules.js) uses the runner's Codex app
server for chats and simulates sidebar placement. it stops at the plan.

both jobs run daily from 3–6 am and 8 am–4 pm local time. assignments stop
at 5:55 am and 3:55 pm. reviews stop at 5:45 am and 3:45 pm.

```bash
# should preview the polling windows without installing schedules
node preview-schedules.js < "$TMPDIR/desktop.json" > "$TMPDIR/polling.json"
test ! -e "$CODEX_HOME/automations"

# should poll assignments every five minutes during both windows
jq -e -L . 'include "automations"; polls("github-issue-assignment"; 5)' "$TMPDIR/polling.json"

# should poll reviews every fifteen minutes during both windows
jq -e -L . 'include "automations"; polls("github-review-request"; 15)' "$TMPDIR/polling.json"
```
