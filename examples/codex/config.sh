#!/usr/bin/env bash
set -euo pipefail
export TANAAB_CODEX_CONFIG_SHARED="${PIROME_PAYLOAD_DIR:?}/dotfiles/ai/.codex/config.shared.toml"
export TANAAB_CODEX_CONFIG_LOCAL="${TMPDIR:?}/config.local.toml"
export TANAAB_CODEX_CONFIG_OUTPUT="${CODEX_HOME:?}/config.toml"
