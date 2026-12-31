# refresh Tanaab checkouts and plugin links

check repository cloning, safe refresh, and Codex plugin-link updates through the real `boot.sh`
flow. local Git URL rewrites keep repository operations deterministic.

run in CI; local Leia execution requires explicit authorization.

## Setup

```bash
# should prepare a plugin and a plain repository with two revisions each
for repo in canon agentbox; do
  git init -b main "$TMPDIR/$repo-work"
  cd "$TMPDIR/$repo-work"
  git config user.email fixture@example.org
  git config user.name fixture
  if [ "$repo" = canon ]; then
    mkdir .codex-plugin
    echo '{"name":"tanaab"}' > .codex-plugin/plugin.json
  fi
  echo "$repo one" > state.txt
  git add .
  git commit -m "$repo one"
  echo "$repo two" > state.txt
  git commit -am "$repo two"
  git clone --bare . "$TMPDIR/$repo-origin.git"
done

# should route tanaab ssh clones to the local origins
GIT_CONFIG_GLOBAL="$TMPDIR/gitconfig" git config --global protocol.file.allow always
GIT_CONFIG_GLOBAL="$TMPDIR/gitconfig" git config --global url."file://$TMPDIR/canon-origin.git".insteadOf git@github.com:tanaabased/canon.git
GIT_CONFIG_GLOBAL="$TMPDIR/gitconfig" git config --global url."file://$TMPDIR/agentbox-origin.git".insteadOf git@github.com:tanaabased/agentbox.git

# should prepare clean tanaab checkout and plugin targets
rm -rf "$HOME/tanaab/canon" "$HOME/tanaab/agentbox"
rm -f "$HOME/.codex/plugins/tanaab" "$HOME/.codex/plugins/agentbox-plugin"
rm -f "$PIROME_PAYLOAD_DIR/dotfiles/ai/.codex/plugins/tanaab"
rm -f "$PIROME_PAYLOAD_DIR/dotfiles/ai/.codex/plugins/agentbox-plugin"
test -n "$OP_SERVICE_ACCOUNT_TOKEN"

# should clone two selected tanaab repositories
GIT_CONFIG_GLOBAL="$TMPDIR/gitconfig" boot.sh \
  --ssh-key 'omfsw2uztmi2xqpid5g3kiv6ba/id_test' \
  --tanaab canon \
  --tanaab agentbox
```

## Testing

```bash
# should materialize both selected repositories through their ssh identities
test -d "$HOME/tanaab/canon/.git"
test -d "$HOME/tanaab/agentbox/.git"
test "$(git -C "$HOME/tanaab/canon" remote get-url origin)" = "git@github.com:tanaabased/canon.git"
test "$(git -C "$HOME/tanaab/agentbox" remote get-url origin)" = "git@github.com:tanaabased/agentbox.git"

# should link only the repository that declares a codex plugin
test -L "$PIROME_PAYLOAD_DIR/dotfiles/ai/.codex/plugins/tanaab"
test -L "$HOME/.codex/plugins/tanaab"
case "$(readlink "$PIROME_PAYLOAD_DIR/dotfiles/ai/.codex/plugins/tanaab")" in /*) exit 1;; esac
test "$(python3 -c 'import os, sys; print(os.path.realpath(sys.argv[1]))' "$HOME/.codex/plugins/tanaab")" = "$HOME/tanaab/canon"
! test -e "$PIROME_PAYLOAD_DIR/dotfiles/ai/.codex/plugins/agentbox-plugin"
! test -L "$PIROME_PAYLOAD_DIR/dotfiles/ai/.codex/plugins/agentbox-plugin"
! test -L "$HOME/.codex/plugins/agentbox-plugin"

# should prepare clean and dirty repository refresh states
git -C "$HOME/tanaab/canon" reset --hard HEAD^
git -C "$HOME/tanaab/agentbox" reset --hard HEAD^
printf '%s\n' 'local agentbox work' > "$HOME/tanaab/agentbox/local-work.txt"
mkdir -p "$HOME/tanaab/agentbox/.codex-plugin"
printf '%s\n' '{"name":"agentbox-plugin"}' > "$HOME/tanaab/agentbox/.codex-plugin/plugin.json"
rm -f "$PIROME_PAYLOAD_DIR/dotfiles/ai/.codex/plugins/tanaab"
ln -s "$HOME/tanaab/canon" "$PIROME_PAYLOAD_DIR/dotfiles/ai/.codex/plugins/tanaab"

# should fast-forward clean work and preserve dirty work while detecting a new plugin
GIT_CONFIG_GLOBAL="$TMPDIR/gitconfig" boot.sh \
  --ssh-key 'omfsw2uztmi2xqpid5g3kiv6ba/id_test' \
  --tanaab canon \
  --tanaab agentbox
test "$(git -C "$HOME/tanaab/canon" rev-parse HEAD)" = "$(git -C "$HOME/tanaab/canon" rev-parse origin/main)"
test "$(git -C "$HOME/tanaab/agentbox" rev-parse HEAD)" != "$(git -C "$HOME/tanaab/agentbox" rev-parse origin/main)"
test -f "$HOME/tanaab/agentbox/local-work.txt"
test -L "$HOME/.codex/plugins/agentbox-plugin"
case "$(readlink "$PIROME_PAYLOAD_DIR/dotfiles/ai/.codex/plugins/tanaab")" in /*) exit 1;; esac
case "$(readlink "$PIROME_PAYLOAD_DIR/dotfiles/ai/.codex/plugins/agentbox-plugin")" in /*) exit 1;; esac

# should remove a generated link when the checkout stops declaring a plugin
rm -f "$HOME/tanaab/agentbox/.codex-plugin/plugin.json"
GIT_CONFIG_GLOBAL="$TMPDIR/gitconfig" boot.sh \
  --ssh-key 'omfsw2uztmi2xqpid5g3kiv6ba/id_test'
! test -e "$PIROME_PAYLOAD_DIR/dotfiles/ai/.codex/plugins/agentbox-plugin"
! test -L "$PIROME_PAYLOAD_DIR/dotfiles/ai/.codex/plugins/agentbox-plugin"
! test -e "$HOME/.codex/plugins/agentbox-plugin"
! test -L "$HOME/.codex/plugins/agentbox-plugin"
```
