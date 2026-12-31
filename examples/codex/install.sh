#!/usr/bin/env bash
set -euo pipefail
: "${CODEX_HOME:?}" "${TMPDIR:?}" "${AGENT_SYSTEM_PACKAGE:?}"
export CODEX_TOOLS_CODEX_HOME="$CODEX_HOME"
source_dir="${CODEX_HOME}-source"
mkdir "$source_dir"
tar -xzf "$AGENT_SYSTEM_PACKAGE" -C "$source_dir"
tools=../../node_modules/.bin/codex-tools
"$tools" install "$source_dir/package" --json |
  jq -e '.ok and .inspection.installed and .inspection.enabled'
"$tools" cache check --repo-root "$source_dir/package" --json |
  jq -er 'select(.ok and .status == "current") | .cachePath' > "$TMPDIR/cache-path"
root=$(cat "$TMPDIR/cache-path")
test -s "$root/skills/codex-binding/SKILL.md"
runtime="$root/codex/codex-runtime.js"
if [[ ! -f "$runtime" ]]; then runtime="$root/dist/codex/codex-runtime.js"; fi
test -f "$runtime"
ln -s "$runtime" "$CODEX_HOME/runtime.js"
