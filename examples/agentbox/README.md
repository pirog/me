<!--
model-template: leia-example.md.mtpl.txt
model-template-partials: []
model-template-instructions: https://github.com/tanaabased/canon/blob/main/skills/render-model-template/SKILL.md#workflow
-->

# keep the Homebrew Tailscale formula on an Agentbox host

bootstrap a Mac that already has Agentbox and formula-backed Tailscale. keep the
command-line tools and skip the desktop apps, including a cask you opted out of yourself.

use the [Example Tests](../../.github/workflows/pr-examples-tests.yml) `agentbox` job on
a disposable Mac. it supplies `boot.sh`, `PIROME_PAYLOAD_DIR` and `OP_SERVICE_ACCOUNT_TOKEN`
for a test SSH key. these steps use `sudo` and change system files and installed packages.

## Setup

start with only the Tailscale formula. stand in for an installed Agentbox host
with its health executable and launch daemon marker.

```bash
# should start without the three desktop casks
brew uninstall --cask --force tailscale-app 1password codex-app || true
brew install tailscale

# should expose the installed Agentbox markers
sudo mkdir -p /opt/tanaab/agentbox/bin
sudo touch /opt/tanaab/agentbox/bin/health.sh
sudo chmod 755 /opt/tanaab/agentbox/bin/health.sh
sudo touch /Library/LaunchDaemons/dev.tanaab.agentbox.health.plist
```

## Testing

skip `codex-app` explicitly. the debug output should show that Agentbox detection
adds the desktop versions of Tailscale and 1Password to that list.

```bash
# should detect the installed host during bootstrap
HOMEBREW_BUNDLE_CASK_SKIP=codex-app boot.sh --debug \
  --ssh-key 'omfsw2uztmi2xqpid5g3kiv6ba/id_test' 2>&1 | tee "$TMPDIR/setup.log"
grep -F 'AGENTBOX_HOST_DETECTED=1' "$TMPDIR/setup.log"

# should extend the inherited skip list
grep -F 'HOMEBREW_BUNDLE_CASK_SKIP=codex-app' "$TMPDIR/setup.log" |
  grep -F 'tailscale-app' | grep -F '1password'
```

check what Homebrew actually installed. the two Tailscale commands and the beta
1Password CLI should still be available.

```bash
# should keep the Tailscale formula
brew list --formula tailscale >/dev/null
command -v tailscale
command -v tailscaled

# should keep desktop apps off the host
brew list --cask > "$TMPDIR/casks.txt"
if grep -Ex 'tailscale-app|1password|codex-app' "$TMPDIR/casks.txt"; then exit 1; fi

# should retain the beta 1Password CLI
brew list --cask 1password-cli@beta >/dev/null
command -v op

# should satisfy the rest of the Brewfile
HOMEBREW_BUNDLE_CASK_SKIP="codex-app tailscale-app 1password" \
  brew bundle check --file "$PIROME_PAYLOAD_DIR/Brewfile" --no-upgrade
```
