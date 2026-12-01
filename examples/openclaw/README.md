# OpenClaw example

install the checked-out pirog profile in isolated OpenClaw state. check identity and repeat-install
convergence using the configured 1Password environment, without setup steps or a Gateway. this fixture
does not establish a working OpenClaw profile for daily use.

## Setup

```bash
# should run the openclaw version pinned by the project
expected=$(jq -er '.devDependencies.openclaw' "$GITHUB_WORKSPACE/package.json")
version=$("$OPENCLAW_TEST_BIN" --version)
printf '%s\n' "$version"
read -r name installed _ <<< "$version"
test "$name" = OpenClaw && test "$installed" = "$expected"

# should keep assignment actors, outgoing reviewers, and incoming review requesters distinct
set -o pipefail
cd "$GITHUB_WORKSPACE"
plugin_dir=$("$OPENCLAW_TEST_BIN" plugins inspect agent-system --json | jq -er '.plugin.rootDir')
bun examples/openclaw/github-policy.js "$plugin_dir"

# should use the repository's existing workspace files
"$OPENCLAW_TEST_BIN" config set agents.defaults.skipBootstrap true --strict-json
```

## Testing

```bash
# should validate and install the checked-out pirog profile
set -o pipefail
cd "$GITHUB_WORKSPACE"
"$OPENCLAW_TEST_BIN" agent-system validate
"$OPENCLAW_TEST_BIN" agent-system credentials set op --from-env
"$OPENCLAW_TEST_BIN" agent-system install --skip-setup --json \
  | jq -e '.agentId == "pirog" and (.outcomes | any(.component == "agent" and .status == "created"))'

# should register pirog with the declared identity and workspace
set -o pipefail
"$OPENCLAW_TEST_BIN" agents list --json \
  | jq -e --arg workspace "$GITHUB_WORKSPACE" 'any(.[]; .id == "pirog" and .identityName == "Mike Pirog" and .workspace == $workspace)'
"$OPENCLAW_TEST_BIN" config get agents.entries.pirog.identity --json \
  | jq -e '.name == "Mike Pirog" and .avatar == "assets/icon-large-circle.png"'
test -s "$GITHUB_WORKSPACE/assets/icon-large-circle.png"

# should resolve pirog through the installed github shim and enrolled 1password environment
set -o pipefail
cd "$GITHUB_WORKSPACE"
plugin_dir=$("$OPENCLAW_TEST_BIN" plugins inspect agent-system --json | jq -er '.plugin.rootDir')
export PATH="$(dirname "$OPENCLAW_TEST_BIN"):$PATH"
env -u GH_TOKEN -u GITHUB_TOKEN -u GH_ENTERPRISE_TOKEN -u GITHUB_ENTERPRISE_TOKEN -u OP_SERVICE_ACCOUNT_TOKEN \
  "$plugin_dir/bin/gh" api user --jq .login | grep -Fx pirog

# should leave the repeated installation converged
set -o pipefail
cd "$GITHUB_WORKSPACE"
"$OPENCLAW_TEST_BIN" agent-system install --skip-setup --json \
  | jq -e '.outcomes | any(.component == "agent" and .status == "unchanged") and all(.status == "unchanged" or .status == "skipped")'
"$OPENCLAW_TEST_BIN" config validate --json | jq -e '.valid == true'
```
