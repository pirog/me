#!/usr/bin/env bash
set -euo pipefail
export PLUGIN_DATA="${TMPDIR:?}/data"
PLUGIN_ROOT=$(cat "$TMPDIR/cache-path")
export PLUGIN_ROOT
printf '%s\n' '{"hook_event_name":"SessionStart","source":"startup"}' |
  node "$TMPDIR/runtime.js" session-start |
  jq -er '.hookSpecificOutput.additionalContext' | sed -n '/^{/,/^}/p' |
  jq -e '{binding: .binding | {status, workspaceDir, context: (.context | {identity, github: (.github | {host, username}), capabilities})}, routing: .routingRuntime.argvPrefix[-1]}'
