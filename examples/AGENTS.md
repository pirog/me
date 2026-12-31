# Leia Example Guidance

This file applies when editing `examples/*/*.md`. These walkthroughs are executable Leia specs
consumed in CI, and most scenarios mutate GitHub-hosted macOS runners.

## General Style

- Prefer behavior-focused `# should` labels over scenario labels.
- Keep each `# should` block focused on one observable contract. Split blocks whose title needs
  `and`/`or`, mixes unrelated domains, or grows past roughly 12-15 command lines unless the block is
  one coherent multiline command.
- Treat each blank-line-separated Leia block as a separate script. Do not rely on shell variables,
  functions, or working-directory changes persisting across `should` blocks.
- Prefer direct command pipelines, command substitutions, and deterministic inline values over
  writing files only to inspect them later.
- Do not capture command output into shell variables merely to grep it later. When capture is needed
  to preserve a failing command's status, print the output before assertions.
- Keep freeform `# should` prose lowercase while preserving exact casing for identifiers, paths,
  flags, environment variables, and expected output.

## Example Placement

- `inputs` owns non-mutating public interface checks: help text, displayed defaults, input
  masking and option precedence. `boot.component.spec.js` owns validation permutations,
  hidden aliases and removed inputs.
- `defaults` owns one baseline machine-seeding run with default wrapper-owned behavior plus required
  CI secrets and fixtures.
- `payload` owns payload discovery, clone, refresh, rerun, and local-work preservation behavior.
- `tanaab` owns Tanaab repository materialization, safe refresh, and Codex plugin-link
  reconciliation.
- `agentbox` owns installed-Agentbox detection, formula-backed Tailscale preservation, and automatic
  desktop-cask skips.
- `openclaw` uses the installed Agent System plugin to verify the checked-out pirog profile's
  installation, identity, and managed GitHub credentials without full setup or a Gateway. the upstream
  [workspace example](https://github.com/tanaabased/openclaw-agent-system/blob/main/examples/openclaw-workspace/README.md) owns repeat-install convergence.
- `codex` uses the Agent System tarball to verify packaged plugin installation, binding, and
  SessionStart context for that profile. `routing.md` starts with a fresh binding. `automations.md`
  needs the installed profile and its issue pickup identity. bootstrap examples need neither
  the tarball nor the installed OpenClaw plugin.
- Add coverage to the narrowest existing example that owns the behavior. Add a new example only when
  the behavior needs incompatible bootstrap inputs, crosses enough domains to blur an existing
  example, or intentionally needs another successful `boot.sh` run.

## Mutating Examples

- Profile examples use isolated runtime state. The Codex binding example runs bootstrap first because its
  setup checks require a seeded machine.
- Bootstrap examples should run the prepared `boot.sh` entrypoint once unless the example explicitly
  owns rerun, idempotency, or payload lifecycle behavior.
- Use one representative input form for a runtime flow. Prove CLI and environment spellings in
  `inputs` instead of repeating the machine-seeding path.
- Defaults-focused examples should avoid overriding wrapper-owned defaults while still providing
  required CI inputs such as payload paths, 1Password tokens, safe SSH-key fixtures, and force mode
  when needed to prove replacement behavior.
- Do not add expected-failure probes after machine mutation has begun. Keep failure-contract checks
  in `inputs` or make them fail during input validation before bootstrap side effects.
- Omit `Destroy tests` sections on ephemeral CI runners when they only clean up scenario artifacts.
  Add one only when cleanup, uninstall, or destructive behavior is itself an observable product
  contract that the scenario intentionally verifies.
- Run mutating examples with Leia retries disabled so a partial bootstrap is not retried on the same
  VM.

## Shell Fixtures

- Use `TMPDIR` for durable fixtures, unavoidable logs, and helper internals only.
- Keep checked-in fixtures beside the README that owns them; do not duplicate one fixture across
  input-form examples.
- Use Leia 1.0.0-beta.9 or newer and the selected shell's normal syntax and quoting rules. No extra
  escaping, rewriting, or helper extraction is needed for Leia's former template-literal bug.
- Do not give setup fixture commands standalone `# should` blocks unless the fixture state itself is
  the contract.
