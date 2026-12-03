# OpenClaw example

install the checked-out pirog profile in isolated OpenClaw state. check identity and repeat-install
convergence using the configured 1Password environment, without setup steps or a Gateway. this fixture
does not establish a working OpenClaw profile for daily use.

## Setup

```bash
# should use the repository's existing workspace files
openclaw config set agents.defaults.skipBootstrap true --strict-json
```

## Testing

```bash
# should validate and install the checked-out pirog profile
set -o pipefail
cd "$GITHUB_WORKSPACE"
openclaw agent-system validate
openclaw agent-system credentials set op --from-env
openclaw agent-system install --skip-setup --json \
  | jq -e '.agentId == "pirog" and (.outcomes | any(.component == "agent" and .status == "created"))'

# should register pirog with the declared identity and workspace
set -o pipefail
openclaw agents list --json \
  | jq -e --arg workspace "$GITHUB_WORKSPACE" 'any(.[]; .id == "pirog" and .identityName == "Mike Pirog" and .workspace == $workspace)'
openclaw config get agents.entries.pirog.identity --json \
  | jq -e '.name == "Mike Pirog" and .avatar == "assets/icon-large-circle.png"'
test -s "$GITHUB_WORKSPACE/assets/icon-large-circle.png"

# should authenticate as pirog through both managed gh entry points
set -eo pipefail
cd "$GITHUB_WORKSPACE"
unset GH_TOKEN GITHUB_TOKEN GH_ENTERPRISE_TOKEN GITHUB_ENTERPRISE_TOKEN OP_SERVICE_ACCOUNT_TOKEN
openclaw agent-system tool gh -- api user --jq .login | grep -Fx pirog
plugin_dir=$(openclaw plugins inspect agent-system --json | jq -er '.plugin.rootDir')
"$plugin_dir/bin/gh" api user --jq .login | grep -Fx pirog

# should leave the repeated installation converged
set -o pipefail
cd "$GITHUB_WORKSPACE"
openclaw agent-system install --skip-setup --json \
  | jq -e '.outcomes | any(.component == "agent" and .status == "unchanged") and all(.status == "unchanged" or .status == "skipped")'
openclaw config validate --json | jq -e '.valid == true'
```
