#!/usr/bin/env bash
set -euo pipefail

archive=$1
destination=$2
mkdir "$destination"
tar -xzf "$archive" -C "$destination"
plugin="$destination/package"

# the shared manifest validator allows a marketplace fallback. this package must stand alone.
cmp .codex-plugin/plugin.json "$plugin/.codex-plugin/plugin.json"
diff -r assets "$plugin/assets"
diff -r skills "$plugin/skills"
cd "$plugin"
jq -e --arg version "$(jq -er .version package.json)" '.version == $version' .codex-plugin/plugin.json
bun scripts/account-binding-task.js inspect --plugin-data "$destination/private" |
  jq -e '.status == "missing"'
