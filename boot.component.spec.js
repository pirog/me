import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

describe('boot', () => {
  let home;
  before(() => {
    home = mkdtempSync(path.join(tmpdir(), 'boot-options-'));
  });
  after(() => rmSync(home, { recursive: true, force: true }));

  function run(args, env = {}) {
    return spawnSync('bash', [path.join(import.meta.dirname, 'boot.sh'), ...args], {
      cwd: home,
      env: { PATH: '/usr/bin:/bin', HOME: home, SCRIPT_VERSION: 'fixture', CI: '1', ...env },
      encoding: 'utf8',
      timeout: 5000,
    });
  }

  function help(args = [], env = {}) {
    const { status, stdout, stderr } = run([...args, '--help'], env);
    assert.equal(status, 0, stderr);
    return stdout;
  }

  function checkDefault(output, flag, expected) {
    const line = output.split('\n').find((text) => text.trimStart().startsWith(flag + ' '));
    assert.ok(line?.includes('[default: ' + expected + ']'), line ?? flag);
  }

  it('should advertise the supported controls without exposing internal or retired inputs', () => {
    const text = help();
    for (const flag of [
      '--ssh-key',
      '--op-token',
      '--tanaab',
      '--version',
      '--debug',
      '--force',
      '--help',
      '--yes',
    ])
      assert.ok(text.includes(flag + ' '), flag);
    for (const key of [
      'PIROME_SSH_KEY',
      'PIROME_OP_TOKEN',
      'PIROME_TANAAB',
      'PIROME_FORCE',
      'PIROME_DEBUG',
      'NONINTERACTIVE',
      'CI',
    ])
      assert.match(text, new RegExp('^ +' + key + ' +\\S', 'm'));
    assert.doesNotMatch(
      text,
      /--ssh-keys|--tanaabs|--me|PIROME_(SSH_KEYS|TANAABS|ME|PAYLOAD_DIR)|TANAAB_/,
    );
    checkDefault(
      text,
      '--ssh-key',
      'vmruk4ny353aly6tbom7z3v2hy/id_pirog,vmruk4ny353aly6tbom7z3v2hy/id_agentbox1',
    );
    for (const flag of ['--op-token', '--tanaab']) checkDefault(text, flag, 'none');
    for (const flag of ['--debug', '--force']) checkDefault(text, flag, 'off');
  });

  it('should mask credentials at every level of precedence', () => {
    const service = { OP_SERVICE_ACCOUNT_TOKEN: 'service-token-example' };
    const local = { ...service, PIROME_OP_TOKEN: 'pirome-token-example' };
    for (const [args, env, masked] of [
      [[], service, 'serv...mple'],
      [[], local, 'piro...mple'],
      [['--op-token', 'cli-token-example'], local, 'cli-...mple'],
    ]) {
      const text = help(args, env);
      assert.ok(!text.includes('-token-example'));
      checkDefault(text, '--op-token', masked);
    }
  });

  it('should replace environment SSH keys with the ordered CLI selection', () => {
    const env = { PIROME_SSH_KEY: 'vault/a:id_a' };
    checkDefault(help([], env), '--ssh-key', 'vault/a:id_a');
    checkDefault(
      help([], { ...env, PIROME_SSH_KEYS: 'vault/b' }),
      '--ssh-key',
      'vault/a:id_a,vault/b',
    );
    const args = ['--ssh-key', 'vault/b:id_b', '--ssh-key', 'vault/c'];
    const text = help(args, env);
    assert.ok(!text.includes('vault/a'));
    checkDefault(text, '--ssh-key', 'vault/b:id_b,vault/c');
    checkDefault(help(['--ssh-keys', 'vault/a,vault/b']), '--ssh-key', 'vault/a,vault/b');
  });

  it('should combine repository aliases and deduplicate explicit selections', () => {
    const env = { PIROME_TANAAB: 'canon' };
    checkDefault(help([], { PIROME_TANAAB: 'canon,agentbox' }), '--tanaab', 'canon,agentbox');
    checkDefault(
      help([], { ...env, PIROME_TANAABS: 'agentbox,bootbox' }),
      '--tanaab',
      'canon,agentbox,bootbox',
    );
    checkDefault(
      help(['--tanaab', 'agentbox', '--tanaab', 'bootbox', '--tanaab', 'agentbox'], env),
      '--tanaab',
      'agentbox,bootbox',
    );
    checkDefault(help(['--tanaabs', 'canon,agentbox']), '--tanaab', 'canon,agentbox');
    checkDefault(
      help([
        '--tanaab',
        'canon:codex-plugin',
        '--tanaab',
        'openclaw-agent-system:codex-plugin-build',
      ]),
      '--tanaab',
      'canon:codex-plugin,openclaw-agent-system:codex-plugin-build',
    );
  });

  it('should let explicit switches override disabled environment values', () => {
    for (const [flag, key] of [
      ['--debug', 'PIROME_DEBUG'],
      ['--force', 'PIROME_FORCE'],
    ]) {
      checkDefault(help([], { [key]: '1' }), flag, 'on');
      checkDefault(help([flag], { [key]: 'off' }), flag, 'on');
    }
    checkDefault(help([], { RUNNER_DEBUG: '0', DEBUG: '1' }), '--debug', 'on');
  });

  function reject(args, message, env = {}) {
    const { status, stdout, stderr } = run(args, env);
    assert.ok(status > 0);
    const output = stdout + stderr;
    assert.ok(output.includes(message), output);
    return output;
  }

  it('should reject interactive conflicts before parsing options', () => {
    reject(['--help'], 'cannot run force-interactive mode in CI.', { INTERACTIVE: '1' });
    reject(['--help'], 'both $INTERACTIVE and $NONINTERACTIVE are set.', {
      INTERACTIVE: '1',
      NONINTERACTIVE: '1',
    });
  });

  for (const option of ['--ssh-key', '--op-token', '--tanaab']) {
    it('should reject missing and empty values for ' + option, () => {
      assert.match(reject([option], 'option ' + option + ' requires a value.'), /Usage:/);
      assert.match(reject([option + '='], 'option ' + option + ' must not be empty.'), /Usage:/);
    });
  }

  it('should reject invalid repository selections before bootstrap', () => {
    reject(['--tanaab', 'off'], 'source modes and falsey disable values are no longer supported.');
    reject(['--tanaab', '../canon'], 'must be a safe GitHub repository name');
    reject(['--tanaab', 'canon:build'], 'has an unsupported suffix');
  });

  it('should print usage for removed or unknown options', () => {
    assert.match(reject(['--me', 'ssh'], 'unrecognized option --me'), /Usage:/);
    assert.match(reject(['--not-real'], 'unrecognized option'), /Usage:.*boot\.sh \[options\]/);
  });
});
