#!/usr/bin/env bash
set -euo pipefail

# expose a disposable working tree as an SSH origin only to commands using this config.
remote=$1
root="${TMPDIR:?}/${remote##*/}"
git init -b main "$root"
git -C "$root" config user.name fixture
git -C "$root" config commit.gpgSign false
git -C "$root" config user.email fixture@example.org
git -C "$root" add --force .
git -C "$root" commit -m "initial checkout"
git config --file "$TMPDIR/gitconfig" protocol.file.allow always
git config --file "$TMPDIR/gitconfig" url."file://$root".insteadOf "git@github.com:$remote.git"
