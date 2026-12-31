# bootstrap a Mac with the default selections

run `boot.sh` once, then inspect the resulting macOS runner. CI supplies the payload directory,
1Password token, safe test SSH key, and force mode to exercise conflicting-key replacement.
Tanaab repository selection stays empty and debug stays off.

run in CI; local Leia execution requires explicit authorization.

## Setup

```bash
# should remove a core formula first
brew uninstall --formula --force stow || true

# should prepare clean default checkout targets
rm -rf "$HOME/tanaab/me" "$HOME/tanaab/canon"
rm -f "$HOME/.codex/plugins/tanaab"

# should have the workflow me payload available
test "$PIROME_PAYLOAD_DIR" = "$GITHUB_WORKSPACE"
test -d "$PIROME_PAYLOAD_DIR/.git"

# should have the op token test secret available
test -n "$OP_SERVICE_ACCOUNT_TOKEN"

# should run boot.sh once and overwrite a conflicting ssh key
mkdir -p "$HOME/.ssh"
printf '%s\n' 'not-a-private-key' > "$HOME/.ssh/id_test"
chmod 600 "$HOME/.ssh/id_test"
set -eo pipefail
boot.sh \
  --ssh-key 'omfsw2uztmi2xqpid5g3kiv6ba/id_test' \
  --force 2>&1 | tee "$TMPDIR/setup.log"
```

## Testing

```bash
# should report successful setup completion
grep -F 'me setup succeeded' "$TMPDIR/setup.log"

# should ensure homebrew is installed
command -v brew >/dev/null

# should install core homebrew packages
command -v git >/dev/null
command -v jq >/dev/null
command -v stow >/dev/null
command -v op >/dev/null

# should satisfy the me payload Brewfile
brew bundle check --file "$PIROME_PAYLOAD_DIR/Brewfile" --no-upgrade

# should run the libpq client in a fresh login zsh
zsh -lc '[[ $(command -v psql) == "$(brew --prefix)/opt/libpq/bin/psql" ]] && psql --version'

# should run the libpq client in a fresh interactive zsh
zsh -ic '[[ $(command -v psql) == "$(brew --prefix)/opt/libpq/bin/psql" ]] && psql --version'

# should protect the ssh directory permissions
test "$(stat -f '%Lp' "$HOME/.ssh")" = "700"

# should overwrite the conflicting ssh key
test -f "$HOME/.ssh/id_test"
test "$(stat -f '%Lp' "$HOME/.ssh/id_test")" = "600"
test "$(ssh-keygen -y -f "$HOME/.ssh/id_test" | awk '{print $1 " " $2}')" = "$(awk '{print $1 " " $2}' id_test.pub)"

# should use the workflow me payload in place
test -d "$PIROME_PAYLOAD_DIR/.git"
test -f "$PIROME_PAYLOAD_DIR/boot.sh"
! test -e "$HOME/tanaab/me"

# should leave tanaab repository selection empty by default
! test -e "$HOME/tanaab/canon"

# should stow the hyperdrive config from the me payload
test -d "$HOME/.config/hyperdrive" && ! test -L "$HOME/.config/hyperdrive"
test -L "$HOME/.config/hyperdrive/config.yaml"
test "$(python3 -c 'import os, sys; print(os.path.realpath(sys.argv[1]))' "$HOME/.config/hyperdrive/config.yaml")" = "$PIROME_PAYLOAD_DIR/dotfiles/hyperdrive/.config/hyperdrive/config.yaml"
cmp -s "$HOME/.config/hyperdrive/config.yaml" "$PIROME_PAYLOAD_DIR/dotfiles/hyperdrive/.config/hyperdrive/config.yaml"

# should stow the lando config from the me payload
test -d "$HOME/.config/lando" && ! test -L "$HOME/.config/lando"
test -L "$HOME/.config/lando/config.yaml"
test "$(python3 -c 'import os, sys; print(os.path.realpath(sys.argv[1]))' "$HOME/.config/lando/config.yaml")" = "$PIROME_PAYLOAD_DIR/dotfiles/lando/.config/lando/config.yaml"
cmp -s "$HOME/.config/lando/config.yaml" "$PIROME_PAYLOAD_DIR/dotfiles/lando/.config/lando/config.yaml"

# should not generate a tanaab plugin link without a matching checkout
! test -e "$HOME/.codex/plugins/tanaab"
! test -L "$HOME/.codex/plugins/tanaab"
```
