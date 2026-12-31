# refresh the bootstrap checkout safely

run the standalone wrapper without an explicit payload directory. check the initial SSH clone,
a safe fast-forward of a clean canonical checkout, and preservation of local work.

run in CI; local Leia execution requires explicit authorization.

## Setup

```bash
# should prepare a standalone wrapper outside the source checkout
mkdir -p "$TMPDIR"
cp "$(command -v boot.sh)" "$TMPDIR/piroboot"
chmod 700 "$TMPDIR/piroboot"
git clone --bare "$GITHUB_WORKSPACE" "$TMPDIR/me-origin.git"
git --git-dir="$TMPDIR/me-origin.git" update-ref refs/heads/main "$GITHUB_SHA"
git --git-dir="$TMPDIR/me-origin.git" symbolic-ref HEAD refs/heads/main
GIT_CONFIG_GLOBAL="$TMPDIR/gitconfig" git config --global protocol.file.allow always
GIT_CONFIG_GLOBAL="$TMPDIR/gitconfig" git config --global url."file://$TMPDIR/me-origin.git".insteadOf git@github.com:pirog/me.git
rm -rf "$HOME/tanaab/me" "$HOME/tanaab/canon"
rm -f "$HOME/.codex/plugins/tanaab"
test -n "$OP_SERVICE_ACCOUNT_TOKEN"

# should clone the canonical me payload via ssh
env -u PIROME_PAYLOAD_DIR GIT_CONFIG_GLOBAL="$TMPDIR/gitconfig" "$TMPDIR/piroboot" \
  --ssh-key 'omfsw2uztmi2xqpid5g3kiv6ba/id_test'
```

## Testing

```bash
# should materialize the canonical me checkout
test -d "$HOME/tanaab/me/.git"
test -f "$HOME/tanaab/me/boot.sh"
test -f "$HOME/tanaab/me/Brewfile"
test -d "$HOME/tanaab/me/dotfiles"
test -f "$HOME/tanaab/me/.codex-plugin/plugin.json"
test "$(git -C "$HOME/tanaab/me" remote get-url origin)" = "git@github.com:pirog/me.git"

# should fast-forward a clean canonical main checkout
git -C "$HOME/tanaab/me" reset --hard origin/main^2
test "$(git -C "$HOME/tanaab/me" rev-parse HEAD)" != "$(git -C "$HOME/tanaab/me" rev-parse origin/main)"
env -u PIROME_PAYLOAD_DIR GIT_CONFIG_GLOBAL="$TMPDIR/gitconfig" "$TMPDIR/piroboot" \
  --ssh-key 'omfsw2uztmi2xqpid5g3kiv6ba/id_test'
test "$(git -C "$HOME/tanaab/me" rev-parse HEAD)" = "$(git -C "$HOME/tanaab/me" rev-parse origin/main)"

# should preserve a dirty canonical checkout without updating it
git -C "$HOME/tanaab/me" reset --hard origin/main^2
printf '%s\n' 'local payload work' > "$HOME/tanaab/me/payload-local-work.txt"
payload_head="$(git -C "$HOME/tanaab/me" rev-parse HEAD)"
env -u PIROME_PAYLOAD_DIR GIT_CONFIG_GLOBAL="$TMPDIR/gitconfig" "$TMPDIR/piroboot" \
  --ssh-key 'omfsw2uztmi2xqpid5g3kiv6ba/id_test'
test -f "$HOME/tanaab/me/payload-local-work.txt"
test "$(git -C "$HOME/tanaab/me" rev-parse HEAD)" = "$payload_head"
test "$(git -C "$HOME/tanaab/me" rev-parse HEAD)" != "$(git -C "$HOME/tanaab/me" rev-parse origin/main)"

# should seed each published GitHub SSH known host exactly once across reruns
while IFS= read -r host; do
  test "$(grep -xcF "$host" "$HOME/.ssh/known_hosts")" = 1 || exit 1
done < "$GITHUB_WORKSPACE/examples/payload/github-known-hosts.txt"
```
