#!/usr/bin/env bash
set -euo pipefail
# Codex Tools also stores the marketplace under HOME, outside CODEX_HOME.
mkdir "${TMPDIR:?}/home"
HOME="$TMPDIR/home" bash install.sh
node "$CODEX_HOME/runtime.js" binding bind --plugin-data "$CODEX_HOME/data" --workspace "$PIROME_PAYLOAD_DIR" --confirm |
  jq -e '.status == "bound" and .preview.manifest.agentId == "pirog"'
