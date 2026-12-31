<!--
model-template: leia-example.md.mtpl.txt
model-template-partials: []
model-template-instructions: https://github.com/tanaabased/canon/blob/main/skills/render-model-template/SKILL.md#workflow
-->

# bootstrap a Mac with the default package and dotfile selections

give `boot.sh` a test SSH key and a checkout of Me. one run should leave a working
shell, the default Homebrew packages and links back to that checkout.

use the [Example Tests](../../.github/workflows/pr-examples-tests.yml) `defaults` job
on a disposable Mac. it supplies the built wrapper, `PIROME_PAYLOAD_DIR` and
`OP_SERVICE_ACCOUNT_TOKEN`. this example removes Stow and replaces a test SSH key.

## Setup

start without Stow so a preinstalled copy can't hide a skipped install.
put a bogus key at the destination to exercise `--force`.

```bash
# should start without Stow
if brew list --formula stow >/dev/null 2>&1; then brew uninstall --formula --force stow; fi

# should have a conflicting test key
mkdir -p "$HOME/.ssh"
echo not-a-private-key > "$HOME/.ssh/id_test"
chmod 600 "$HOME/.ssh/id_test"
```

## Testing

leave `--tanaab` and `--debug` unset. `--force` lets the installer replace the conflicting key.

```bash
# should complete setup with the default selections
boot.sh --ssh-key 'omfsw2uztmi2xqpid5g3kiv6ba/id_test' --force 2>&1 | tee "$TMPDIR/setup.log"
grep -F 'me setup succeeded' "$TMPDIR/setup.log"

# should satisfy the checkout’s Brewfile
for tool in brew git jq stow op; do command -v "$tool"; done
brew bundle check --file "$PIROME_PAYLOAD_DIR/Brewfile" --no-upgrade
```

open a fresh login shell and an interactive one. each should find Homebrew's
`libpq` client first, even if a different `psql` is already on the machine.

```bash
# should use the Homebrew client in a login shell
zsh -lc '[[ $(command -v psql) == "$(brew --prefix)/opt/libpq/bin/psql" ]] && psql --version'

# should use the Homebrew client in an interactive shell
zsh -ic '[[ $(command -v psql) == "$(brew --prefix)/opt/libpq/bin/psql" ]] && psql --version'
```

compare the installed key with the [public fixture](./id_test.pub) without printing private material.

```bash
# should restrict the SSH directory and key to their owner
test "$(stat -f '%Lp' "$HOME/.ssh")" = 700
test -f "$HOME/.ssh/id_test"
test "$(stat -f '%Lp' "$HOME/.ssh/id_test")" = 600

# should replace the invalid key with the requested one
public=$(ssh-keygen -y -f "$HOME/.ssh/id_test" | awk '{print $1, $2}')
test "$public" = "$(awk '{print $1, $2}' id_test.pub)"
```

Stow should link each file into a real configuration directory. `-ef` checks
that both paths reach the same file, even through a chain of links.

```bash
# should use the supplied checkout in place
test "$PIROME_PAYLOAD_DIR" -ef ../..
test -d "$PIROME_PAYLOAD_DIR/.git"
test -f "$PIROME_PAYLOAD_DIR/boot.sh"
test ! -e "$HOME/tanaab/me"

# should link both configuration files to the checkout
for app in hyperdrive lando; do
  directory="$HOME/.config/$app"
  test -d "$directory"
  test ! -L "$directory"
  test -L "$directory/config.yaml"
  test "$directory/config.yaml" -ef "$PIROME_PAYLOAD_DIR/dotfiles/$app/.config/$app/config.yaml"
done

# should leave optional Canon sources and links absent
test ! -e "$HOME/tanaab/canon"
test ! -e "$HOME/.codex/plugins/tanaab"
test ! -L "$HOME/.codex/plugins/tanaab"
```
