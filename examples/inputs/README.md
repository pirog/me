# check bootstrap options before installation

check help, defaults, validation, secret masking, and option/environment precedence without
seeding a machine. the [defaults](../defaults/README.md), [payload](../payload/README.md), and
[Tanaab](../tanaab/README.md) examples cover the mutating paths.

## Setup

```bash
# should capture the prepared wrapper’s help
mkdir -p "$TMPDIR"
boot.sh --help > "$TMPDIR/boot-help.txt"
```

## Testing

```bash
# should show boot.sh usage
grep -F "Usage:" "$TMPDIR/boot-help.txt"
grep -F "[NONINTERACTIVE=1]" "$TMPDIR/boot-help.txt"
grep -F "[CI=1]" "$TMPDIR/boot-help.txt"
grep -F "boot.sh [options]" "$TMPDIR/boot-help.txt"

# should document public options
grep -F -- "--ssh-key" "$TMPDIR/boot-help.txt"
grep -F -- "--op-token" "$TMPDIR/boot-help.txt"
grep -F -- "--tanaab" "$TMPDIR/boot-help.txt"
grep -F -- "--version" "$TMPDIR/boot-help.txt"
grep -F -- "--debug" "$TMPDIR/boot-help.txt"
grep -F -- "--force" "$TMPDIR/boot-help.txt"
grep -F -- "--help" "$TMPDIR/boot-help.txt"
grep -F -- "--yes" "$TMPDIR/boot-help.txt"

# should document public environment variables
grep -F "PIROME_SSH_KEY      comma-separated list of 1password ssh keys" "$TMPDIR/boot-help.txt"
grep -F "PIROME_OP_TOKEN     1password service account token" "$TMPDIR/boot-help.txt"
grep -F "PIROME_TANAAB       comma-separated list of @tanaabased repository names" "$TMPDIR/boot-help.txt"
grep -F "PIROME_FORCE        set to a truthy value" "$TMPDIR/boot-help.txt"
grep -F "PIROME_DEBUG        set to a truthy value" "$TMPDIR/boot-help.txt"
grep -F "NONINTERACTIVE      installs without prompting for user input" "$TMPDIR/boot-help.txt"
grep -F "CI                  installs in CI mode" "$TMPDIR/boot-help.txt"

# should keep hidden and removed inputs out of help
if grep -F -- "--ssh-keys" "$TMPDIR/boot-help.txt"; then exit 1; fi
if grep -F "PIROME_SSH_KEYS" "$TMPDIR/boot-help.txt"; then exit 1; fi
if grep -F -- "--tanaabs" "$TMPDIR/boot-help.txt"; then exit 1; fi
if grep -F "PIROME_TANAABS" "$TMPDIR/boot-help.txt"; then exit 1; fi
if grep -F -- "--me" "$TMPDIR/boot-help.txt"; then exit 1; fi
if grep -F "PIROME_ME" "$TMPDIR/boot-help.txt"; then exit 1; fi
if grep -F "PIROME_PAYLOAD_DIR" "$TMPDIR/boot-help.txt"; then exit 1; fi
if grep -F "TANAAB_" "$TMPDIR/boot-help.txt"; then exit 1; fi

# should show default input values
grep -F -- "--ssh-key" "$TMPDIR/boot-help.txt" | grep -F "[default: vmruk4ny353aly6tbom7z3v2hy/id_pirog,vmruk4ny353aly6tbom7z3v2hy/id_agentbox1]"
env -u PIROME_OP_TOKEN -u OP_SERVICE_ACCOUNT_TOKEN boot.sh --help | grep -F -- "--op-token" | grep -F "[default: none]"
grep -F -- "--tanaab" "$TMPDIR/boot-help.txt" | grep -F "[default: none]"
grep -F -- "--debug" "$TMPDIR/boot-help.txt" | grep -F "[default: off]"
grep -F -- "--force" "$TMPDIR/boot-help.txt" | grep -F "[default: off]"

# should show op token input precedence without leaking tokens
OP_SERVICE_ACCOUNT_TOKEN="service-token-example" boot.sh --help | grep -F -- "--op-token" | grep -F "[default: serv...mple]"
PIROME_OP_TOKEN="pirome-token-example" OP_SERVICE_ACCOUNT_TOKEN="service-token-example" boot.sh --help | grep -F -- "--op-token" | grep -F "[default: piro...mple]"
PIROME_OP_TOKEN="pirome-token-example" boot.sh --op-token "cli-token-example" --help | grep -F -- "--op-token" | grep -F "[default: cli-...mple]"
if PIROME_OP_TOKEN="pirome-token-example" boot.sh --op-token "cli-token-example" --help | grep -F "cli-token-example"; then exit 1; fi

# should show ssh key input precedence
PIROME_SSH_KEY="env-vault/env-item:id_env" boot.sh --help | grep -F -- "--ssh-key" | grep -F "[default: env-vault/env-item:id_env]"
PIROME_SSH_KEY="env-vault/env-item:id_env" PIROME_SSH_KEYS="extra-vault/extra-item:id_extra" boot.sh --help | grep -F -- "--ssh-key" | grep -F "[default: env-vault/env-item:id_env,extra-vault/extra-item:id_extra]"
PIROME_SSH_KEY="env-vault/env-item:id_env" boot.sh --ssh-key "cli-vault/cli-item:id_cli" --help | grep -F -- "--ssh-key" | grep -F "[default: cli-vault/cli-item:id_cli]"
if PIROME_SSH_KEY="env-vault/env-item:id_env" boot.sh --ssh-key "cli-vault/cli-item:id_cli" --help | grep -F "env-vault/env-item:id_env"; then exit 1; fi
boot.sh --ssh-key "cli-vault/first-item:id_first" --ssh-key "cli-vault/second-item:id_second" --help | grep -F -- "--ssh-key" | grep -F "[default: cli-vault/first-item:id_first,cli-vault/second-item:id_second]"
boot.sh --ssh-keys "cli-vault/first-item:id_first,cli-vault/second-item:id_second" --help | grep -F -- "--ssh-key" | grep -F "[default: cli-vault/first-item:id_first,cli-vault/second-item:id_second]"

# should show tanaab repository input precedence
PIROME_TANAAB="canon,agentbox" boot.sh --help | grep -F -- "--tanaab" | grep -F "[default: canon,agentbox]"
PIROME_TANAAB="canon" PIROME_TANAABS="agentbox,bootbox" boot.sh --help | grep -F -- "--tanaab" | grep -F "[default: canon,agentbox,bootbox]"
PIROME_TANAAB="canon" boot.sh --tanaab agentbox --tanaab bootbox --help | grep -F -- "--tanaab" | grep -F "[default: agentbox,bootbox]"
if PIROME_TANAAB="canon" boot.sh --tanaab agentbox --help | grep -F "[default: canon"; then exit 1; fi
boot.sh --tanaabs "canon,agentbox" --help | grep -F -- "--tanaab" | grep -F "[default: canon,agentbox]"
boot.sh --tanaab canon --tanaab canon --help | grep -F -- "--tanaab" | grep -F "[default: canon]"
boot.sh --tanaab canon:codex-plugin --tanaab openclaw-agent-system:codex-plugin-build --help | grep -F -- "--tanaab" | grep -F "[default: canon:codex-plugin,openclaw-agent-system:codex-plugin-build]"

# should show force and debug input precedence
PIROME_FORCE=1 boot.sh --help | grep -F -- "--force" | grep -F "[default: on]"
PIROME_DEBUG=1 boot.sh --help | grep -F -- "--debug" | grep -F "[default: on]"
PIROME_FORCE=off boot.sh --force --help | grep -F -- "--force" | grep -F "[default: on]"
PIROME_DEBUG=off boot.sh --debug --help | grep -F -- "--debug" | grep -F "[default: on]"
RUNNER_DEBUG=0 DEBUG=1 boot.sh --help | grep -F -- "--debug" | grep -F "[default: on]"

# should print a version string
test -n "$(boot.sh --version)"

# should reject force-interactive mode in CI
if output="$(CI=1 INTERACTIVE=1 boot.sh --help 2>&1)"; then exit 1; fi
grep -F "cannot run force-interactive mode in CI." <<<"$output"

# should reject contradictory interactive controls
if output="$(CI=1 INTERACTIVE=1 NONINTERACTIVE=1 boot.sh --help 2>&1)"; then exit 1; fi
grep -F 'both $INTERACTIVE and $NONINTERACTIVE are set.' <<<"$output"

# should fail when ssh key values are missing
if output="$(boot.sh --ssh-key 2>&1)"; then exit 1; fi
grep -F "option --ssh-key requires a value." <<<"$output"
grep -F "Usage:" <<<"$output"

# should fail when ssh key values are empty
if output="$(boot.sh --ssh-key= 2>&1)"; then exit 1; fi
grep -F "option --ssh-key must not be empty." <<<"$output"
grep -F "Usage:" <<<"$output"

# should fail when op token values are missing
if output="$(boot.sh --op-token 2>&1)"; then exit 1; fi
grep -F "option --op-token requires a value." <<<"$output"
grep -F "Usage:" <<<"$output"

# should fail when op token values are empty
if output="$(boot.sh --op-token= 2>&1)"; then exit 1; fi
grep -F "option --op-token must not be empty." <<<"$output"
grep -F "Usage:" <<<"$output"

# should fail when tanaab values are missing
if output="$(boot.sh --tanaab 2>&1)"; then exit 1; fi
grep -F "option --tanaab requires a value." <<<"$output"
grep -F "Usage:" <<<"$output"

# should fail when tanaab values are empty
if output="$(boot.sh --tanaab= 2>&1)"; then exit 1; fi
grep -F "option --tanaab must not be empty." <<<"$output"
grep -F "Usage:" <<<"$output"

# should reject removed tanaab source modes
if output="$(boot.sh --tanaab off 2>&1)"; then exit 1; fi
grep -F "source modes and falsey disable values are no longer supported." <<<"$output"

# should reject tanaab paths instead of repository names
if output="$(boot.sh --tanaab ../canon 2>&1)"; then exit 1; fi
grep -F "must be a safe GitHub repository name" <<<"$output"

# should reject unsupported tanaab action suffixes before bootstrap
if output="$(boot.sh --tanaab canon:build 2>&1)"; then exit 1; fi
grep -F "has an unsupported suffix" <<<"$output"

# should reject the removed me source option
if output="$(boot.sh --me ssh 2>&1)"; then exit 1; fi
grep -F "unrecognized option --me" <<<"$output"
grep -F "Usage:" <<<"$output"

# should fail on unknown options with usage context
if output="$(boot.sh --not-real 2>&1)"; then exit 1; fi
grep -F "unrecognized option" <<<"$output"
grep -F "Usage:" <<<"$output"
grep -F "boot.sh [options]" <<<"$output"
```
