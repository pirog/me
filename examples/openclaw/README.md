<!--
model-template: leia-example.md.mtpl.txt
model-template-partials: []
model-template-instructions: https://github.com/tanaabased/canon/blob/main/skills/render-model-template/SKILL.md#workflow
-->

# install the pirog profile in OpenClaw

install the checked-out profile without running machine setup or starting a Gateway.
the registered agent should point back to this checkout and authenticate to GitHub as `pirog`.

use the [OpenClaw Tests](../../.github/workflows/pr-openclaw-tests.yml) `openclaw` job.
it supplies a disposable OpenClaw workspace, Agent System and `OP_SERVICE_ACCOUNT_TOKEN`.
the credential checks contact 1Password and GitHub. run them only in CI.

## Setup

keep the existing workspace files. run Agent System commands that read the manifest
from the repository root, two directories above this example.

```bash
# should keep OpenClaw from seeding new workspace files
openclaw config set agents.defaults.skipBootstrap true --strict-json

# should validate this profile before installation
(cd ../.. && openclaw agent-system validate)

# should enroll the CI credential
(cd ../.. && openclaw agent-system credentials set op --from-env)
```

## Testing

`--skip-setup` registers the agent without applying its host or agent setup steps.

```bash
# should create the pirog agent
(cd ../.. && openclaw agent-system install --skip-setup --json) |
  jq -e '.agentId == "pirog" and any(.outcomes[]; .component == "agent" and .status == "created")'

# should use this checkout as Mike Pirog’s workspace
openclaw agents list --json | jq -e --arg root "$(cd ../.. && pwd -P)" '
  any(.[]; .id == "pirog" and .identityName == "Mike Pirog" and .workspace == $root)'

# should register the profile’s name and avatar
openclaw config get agents.entries.pirog.identity --json |
  jq -e '.name == "Mike Pirog" and .avatar == "assets/icon-large-circle.png"'
test -s ../../assets/icon-large-circle.png

# should leave a valid OpenClaw configuration
openclaw config validate --json | jq -e '.valid'
```

remove inherited tokens before each lookup. both the managed command and the plugin’s
`gh` executable should resolve the enrolled account on their own.

```bash
# should authenticate through the Agent System command
unset GH_TOKEN GITHUB_TOKEN GH_ENTERPRISE_TOKEN GITHUB_ENTERPRISE_TOKEN OP_SERVICE_ACCOUNT_TOKEN
(cd ../.. && openclaw agent-system tool gh -- api user --jq .login) | grep -Fx pirog

# should authenticate through the installed GitHub shim
unset GH_TOKEN GITHUB_TOKEN GH_ENTERPRISE_TOKEN GITHUB_ENTERPRISE_TOKEN OP_SERVICE_ACCOUNT_TOKEN
plugin=$(openclaw plugins inspect agent-system --json | jq -er '.plugin.rootDir')
(cd ../.. && "$plugin/bin/gh" api user --jq .login) | grep -Fx pirog
```
