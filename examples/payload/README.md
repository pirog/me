<!--
model-template: leia-example.md.mtpl.txt
model-template-partials: []
model-template-instructions: https://github.com/tanaabased/canon/blob/main/skills/render-model-template/SKILL.md#workflow
-->

# refresh a bootstrap checkout without losing local work

start with the standalone `boot.sh`. it clones Me on the first run and picks up upstream
changes on the next one. once you have local work, it leaves the checkout alone.

use the [Example Tests](../../.github/workflows/pr-examples-tests.yml) `payload` job on a
fresh Mac. it supplies the built script, `PIROME_PAYLOAD_DIR` and `OP_SERVICE_ACCOUNT_TOKEN`
for a test SSH key. these commands install packages and change your home directory.

## Setup

put the script outside the checkout so it has to find Me itself. the
[local origin](../../scripts/example-origin.sh) starts with the candidate files.
its history is independent of the branch or merge commit that triggered CI.

```bash
# should start with a standalone executable
cp "$(command -v boot.sh)" "$TMPDIR/piroboot"
chmod 700 "$TMPDIR/piroboot"
test ! -e "$HOME/tanaab/me"

# should serve this revision at the usual Me SSH address
mkdir "$TMPDIR/me"
git -C "$PIROME_PAYLOAD_DIR" archive HEAD | tar -x -C "$TMPDIR/me"
bash ../../scripts/example-origin.sh pirog/me
```

## Testing

unset the CI payload override for each run. only Git commands in that run see the local origin.

```bash
# should clone Me over the configured SSH remote
env -u PIROME_PAYLOAD_DIR GIT_CONFIG_GLOBAL="$TMPDIR/gitconfig" "$TMPDIR/piroboot" \
  --ssh-key 'omfsw2uztmi2xqpid5g3kiv6ba/id_test'
test "$(git -C "$HOME/tanaab/me" remote get-url origin)" = git@github.com:pirog/me.git

# should install a complete checkout
checkout="$HOME/tanaab/me"
test -d "$checkout/.git"
test -f "$checkout/boot.sh"
test -f "$checkout/Brewfile"
test -d "$checkout/dotfiles"
test -f "$checkout/.codex-plugin/plugin.json"
```

publish a file upstream. the next run should bring that file into the clean checkout.

```bash
# should put the local checkout one revision behind
echo first > "$TMPDIR/me/revision.txt"
git -C "$TMPDIR/me" add revision.txt
git -C "$TMPDIR/me" commit -m "add revision marker"
test ! -e "$HOME/tanaab/me/revision.txt"

# should fast-forward to the published revision
env -u PIROME_PAYLOAD_DIR GIT_CONFIG_GLOBAL="$TMPDIR/gitconfig" "$TMPDIR/piroboot" \
  --ssh-key 'omfsw2uztmi2xqpid5g3kiv6ba/id_test'
grep -Fx first "$HOME/tanaab/me/revision.txt"
test "$(git -C "$HOME/tanaab/me" rev-parse HEAD)" = "$(git -C "$TMPDIR/me" rev-parse HEAD)"
```

now publish another change and leave an untracked file in the checkout. both the local
file and the previous revision should survive.

```bash
# should create a pending update with local work
echo second > "$TMPDIR/me/revision.txt"
git -C "$TMPDIR/me" commit -am "update revision marker"
echo unpublished > "$HOME/tanaab/me/local-work.txt"

# should keep the dirty checkout at its original revision
before=$(git -C "$HOME/tanaab/me" rev-parse HEAD)
env -u PIROME_PAYLOAD_DIR GIT_CONFIG_GLOBAL="$TMPDIR/gitconfig" "$TMPDIR/piroboot" \
  --ssh-key 'omfsw2uztmi2xqpid5g3kiv6ba/id_test'
test "$(git -C "$HOME/tanaab/me" rev-parse HEAD)" = "$before"
test "$before" != "$(git -C "$TMPDIR/me" rev-parse HEAD)"

# should preserve local files and their contents
grep -Fx unpublished "$HOME/tanaab/me/local-work.txt"
grep -Fx first "$HOME/tanaab/me/revision.txt"

# should keep exactly one copy of each GitHub host key across reruns
while IFS= read -r key; do
  test "$(grep -Fxc "$key" "$HOME/.ssh/known_hosts")" = 1
done < github-known-hosts.txt
```
