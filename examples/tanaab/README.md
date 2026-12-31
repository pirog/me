<!--
model-template: leia-example.md.mtpl.txt
model-template-partials: []
model-template-instructions: https://github.com/tanaabased/canon/blob/main/skills/render-model-template/SKILL.md#workflow
-->

# keep Codex plugin links in sync with Tanaab checkouts

clone two repositories with `boot.sh`. only Canon provides a plugin at first.
rerun bootstrap after adding and removing an Agentbox plugin to see the links change.

use the [Example Tests](../../.github/workflows/pr-examples-tests.yml) `tanaab` job on a
fresh Mac. it supplies the built wrapper, `PIROME_PAYLOAD_DIR` and `OP_SERVICE_ACCOUNT_TOKEN`
for a test SSH key. bootstrap changes the runner’s packages, checkouts and dotfiles.

## Setup

the [fixture](../../scripts/example-origin.sh) redirects the two SSH addresses to
disposable repositories. each has a file we can edit to see which revision was installed.

```bash
# should start with a plugin in Canon only
mkdir -p "$TMPDIR/canon/.codex-plugin" "$TMPDIR/agentbox"
echo '{"name":"tanaab"}' > "$TMPDIR/canon/.codex-plugin/plugin.json"
for repo in canon agentbox; do
  echo first > "$TMPDIR/$repo/state.txt"
  bash ../../scripts/example-origin.sh "tanaabased/$repo"
done
```

## Testing

select both checkouts. bootstrap discovers the plugin name from its manifest.

```bash
# should clone both selected repositories
GIT_CONFIG_GLOBAL="$TMPDIR/gitconfig" boot.sh \
  --ssh-key 'omfsw2uztmi2xqpid5g3kiv6ba/id_test' \
  --tanaab canon --tanaab agentbox

# should retain the original SSH addresses
for repo in canon agentbox; do
  test -d "$HOME/tanaab/$repo/.git"
  test "$(git -C "$HOME/tanaab/$repo" remote get-url origin)" = "git@github.com:tanaabased/$repo.git"
done

# should link Codex to the Canon checkout through a relative source link
source_link="$PIROME_PAYLOAD_DIR/dotfiles/ai/.codex/plugins/tanaab"
test -L "$source_link"
[[ $(readlink "$source_link") != /* ]]
test -L "$HOME/.codex/plugins/tanaab"
test "$HOME/.codex/plugins/tanaab" -ef "$HOME/tanaab/canon"

# should leave the plain checkout unlinked
for root in "$PIROME_PAYLOAD_DIR/dotfiles/ai" "$HOME"; do
  test ! -e "$root/.codex/plugins/agentbox-plugin"
  test ! -L "$root/.codex/plugins/agentbox-plugin"
done
```

publish a change to both repositories. leave Canon clean, but replace its generated
link with an absolute one. add a local plugin to Agentbox without committing it.

```bash
# should make a new revision available for both checkouts
for repo in canon agentbox; do
  echo second > "$TMPDIR/$repo/state.txt"
  git -C "$TMPDIR/$repo" commit -am "update state"
done

# should simulate an old absolute link
ln -sfn "$HOME/tanaab/canon" "$PIROME_PAYLOAD_DIR/dotfiles/ai/.codex/plugins/tanaab"

# should add an unpublished plugin to Agentbox
echo unpublished > "$HOME/tanaab/agentbox/local-work.txt"
mkdir "$HOME/tanaab/agentbox/.codex-plugin"
echo '{"name":"agentbox-plugin"}' > "$HOME/tanaab/agentbox/.codex-plugin/plugin.json"
```

repeat the same command. only the clean checkout should advance, but both plugins
should be available.

```bash
# should refresh the selected repositories
GIT_CONFIG_GLOBAL="$TMPDIR/gitconfig" boot.sh \
  --ssh-key 'omfsw2uztmi2xqpid5g3kiv6ba/id_test' \
  --tanaab canon --tanaab agentbox

# should fast-forward Canon
grep -Fx second "$HOME/tanaab/canon/state.txt"
test "$(git -C "$HOME/tanaab/canon" rev-parse HEAD)" = "$(git -C "$TMPDIR/canon" rev-parse HEAD)"

# should preserve local Agentbox work
grep -Fx first "$HOME/tanaab/agentbox/state.txt"
grep -Fx unpublished "$HOME/tanaab/agentbox/local-work.txt"
test "$(git -C "$HOME/tanaab/agentbox" rev-parse HEAD)" != "$(git -C "$TMPDIR/agentbox" rev-parse HEAD)"

# should generate relative links for both plugins
for plugin in tanaab agentbox-plugin; do
  link="$PIROME_PAYLOAD_DIR/dotfiles/ai/.codex/plugins/$plugin"
  test -L "$link"
  [[ $(readlink "$link") != /* ]]
  test -L "$HOME/.codex/plugins/$plugin"
done
test "$HOME/.codex/plugins/agentbox-plugin" -ef "$HOME/tanaab/agentbox"
```

remove the local manifest. even without an explicit repository selection, bootstrap
should retire the generated link in both places, including a dangling symlink.

```bash
# should remove the obsolete plugin
rm "$HOME/tanaab/agentbox/.codex-plugin/plugin.json"
GIT_CONFIG_GLOBAL="$TMPDIR/gitconfig" boot.sh --ssh-key 'omfsw2uztmi2xqpid5g3kiv6ba/id_test'

# should leave no Agentbox plugin links behind
for root in "$PIROME_PAYLOAD_DIR/dotfiles/ai" "$HOME"; do
  test ! -e "$root/.codex/plugins/agentbox-plugin"
  test ! -L "$root/.codex/plugins/agentbox-plugin"
done
```
