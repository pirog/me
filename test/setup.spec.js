import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  chmod,
  mkdtemp,
  mkdir,
  readFile,
  readlink,
  realpath,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { runSetup } from '../lib/setup.js';
import { GENERATED_MARKER } from '../lib/codex-config-sync.js';

// Run the real package scripts while keeping dependency installation inside the fixture a no-op.
async function stubPluginDependencies(bin, source, scripts = {}) {
  const bun = execFileSync('bun', ['-p', 'process.execPath'], { encoding: 'utf8' }).trim();
  await writeFile(
    path.join(source, 'package.json'),
    JSON.stringify({ scripts: { 'codex:sync': 'codex-tools cache sync', ...scripts } }),
  );
  await writeFile(
    path.join(bin, 'bun'),
    `#!/bin/sh\n[ "$1" = install ] && exit 0\nexec "${bun}" "$@"\n`,
    { mode: 0o755 },
  );
}

async function linkPlugin(links, home, name, source) {
  const homeLinks = path.join(home, '.codex', 'plugins');
  const link = path.join(links, name);
  await mkdir(homeLinks, { recursive: true });
  await symlink(path.relative(links, source), link);
  await symlink(path.relative(homeLinks, link), path.join(homeLinks, name));
}

// Only the fixture checkout's origin and input list are needed. Keep Git remotes untouched.
async function stubPluginCheckout(bin, source) {
  await mkdir(source, { recursive: true });
  await writeFile(
    path.join(bin, 'git'),
    `#!/bin/sh
[ "$1" = -C ] && [ "$2" = '${source}' ] || exit 2
case "$3" in
  rev-parse) echo fixture-revision ;;
  config) echo 'git@github.com:tanaabased/${path.basename(source)}.git' ;;
  ls-files) cd "$2" || exit 2; for file in *; do if [ -f "$file" ]; then printf '%s\\0' "$file"; fi; done ;;
  *) exit 2 ;;
esac
`,
    { mode: 0o755 },
  );
}

describe('lib/setup', () => {
  it('should delegate the build-bearing plugin repair to sync once and stamp only successful work', async () => {
    const home = await mkdtemp(path.join(os.tmpdir(), 'me-sync-home-'));
    const root = path.join(home, 'tanaab', 'me');
    const source = path.join(home, 'tanaab', 'openclaw-agent-system');
    const links = path.join(root, 'dotfiles', 'ai', '.codex', 'plugins');
    const bin = path.join(home, 'bin');
    const log = path.join(home, 'calls');
    const cli = path.join(source, 'node_modules', '.bin', 'codex-tools');
    await mkdir(links, { recursive: true });
    await mkdir(bin);
    await mkdir(path.dirname(cli), { recursive: true });
    await stubPluginCheckout(bin, source);
    await writeFile(path.join(source, '.gitignore'), 'node_modules/\ndist/\n');
    await linkPlugin(links, home, 'agent-system', source);
    await stubPluginDependencies(bin, source, {
      'codex:install': 'codex-tools install ./dist',
      sync: `echo build >> '${log}' && mkdir -p dist/.codex-plugin && echo '{}' > dist/.codex-plugin/plugin.json`,
    });
    await writeFile(
      cli,
      '#!/bin/sh\nif [ "$1" = status ]; then echo \'{"ok":true,"inspection":{"installed":true,"enabled":true}}\'; fi\n',
    );
    await chmod(cli, 0o755);
    const original = process.env.PATH;
    process.env.PATH = `${bin}:${original}`;
    const args = ['plugin', 'openclaw-agent-system', 'agent-system', 'optional', 'build'];
    const stamp = path.join(source, 'node_modules', '.cache', 'me-setup-build.sha256');
    try {
      assert.equal(await runSetup(['apply', ...args], { root, home }), 0);
      assert.equal(await readFile(log, 'utf8'), 'build\n');
      const before = await readFile(stamp, 'utf8');
      assert.match(before, /^[a-f0-9]{64}\n$/);
      await writeFile(path.join(source, 'SKILL.md'), 'changed');
      await writeFile(path.join(bin, 'bun'), '#!/bin/sh\nexit 1\n');
      assert.equal(await runSetup(['apply', ...args], { root, home }), 2);
      assert.equal(await readFile(stamp, 'utf8'), before);
    } finally {
      process.env.PATH = original;
      await rm(home, { recursive: true, force: true });
    }
  });

  it('should rebuild and sync the built plugin on skill-only and template-only changes', async () => {
    const home = await mkdtemp(path.join(os.tmpdir(), 'me-dist-home-'));
    const root = path.join(home, 'tanaab', 'me');
    const source = path.join(home, 'tanaab', 'canon');
    const links = path.join(root, 'dotfiles', 'ai', '.codex', 'plugins');
    const cli = path.join(root, 'node_modules', '.bin', 'codex-tools');
    const bin = path.join(home, 'bin');
    const original = process.env.PATH;
    try {
      await mkdir(links, { recursive: true });
      await mkdir(bin);
      await mkdir(path.dirname(cli), { recursive: true });
      await stubPluginCheckout(bin, source);
      await linkPlugin(links, home, 'tanaab', source);
      await writeFile(path.join(source, '.gitignore'), 'dist/\nnode_modules/\n');
      await writeFile(path.join(source, 'SKILL.md'), 'one');
      await writeFile(path.join(source, 'file.mtpl.txt'), 'two');
      await stubPluginDependencies(bin, source, {
        'codex:install': 'codex-tools install ./dist',
        'codex:check': 'codex-tools cache check --repo-root ./dist',
        'codex:sync': 'codex-tools cache sync --repo-root ./dist',
        sync: 'mkdir -p dist/.codex-plugin && echo "{}" > dist/.codex-plugin/plugin.json && cat SKILL.md file.mtpl.txt > dist/content',
      });
      await writeFile(
        path.join(bin, 'codex'),
        `#!/bin/sh
echo '{"installed":[{"pluginId":"tanaab@pirostore","installed":true}]}'
`,
        { mode: 0o755 },
      );
      await writeFile(
        cli,
        `#!/bin/sh
case "$1 $2" in
  "install ./dist") test -f dist/content ;;
  "cache sync") test "$4" = ./dist && test "$5" = --marketplace && cp "$4/content" '${home}/cached' ;;
  "cache check") test "$4" = ./dist && test "$5" = --marketplace || exit 2
    echo '{"ok":true,"inspection":{"installed":true,"enabled":true}}'
    cmp -s "$4/content" '${home}/cached' ;;
  *) exit 2 ;;
esac
`,
        { mode: 0o755 },
      );
      process.env.PATH = `${bin}:${path.dirname(cli)}:${original}`;
      const reports = [];
      const refresh = () =>
        runSetup(['refresh', 'plugin', 'canon', 'tanaab', 'optional', 'build'], {
          root,
          home,
          report: (code) => reports.push(code),
        });
      assert.equal(await refresh(), 0);
      assert.equal(await readFile(path.join(home, 'cached'), 'utf8'), 'onetwo');
      for (const [file, result] of [
        ['SKILL.md', 'newtwo'],
        ['file.mtpl.txt', 'newnew'],
      ]) {
        await writeFile(path.join(source, file), 'new');
        assert.equal(await refresh(), 0);
        assert.equal(await readFile(path.join(home, 'cached'), 'utf8'), result);
      }
      assert.equal(await refresh(), 0);
      assert.equal(reports.at(-1), 'unchanged');
      await writeFile(path.join(home, 'cached'), 'stale');
      assert.equal(await refresh(), 0);
      assert.equal(await readFile(path.join(home, 'cached'), 'utf8'), 'newnew');
      await writeFile(path.join(source, 'SKILL.md'), 'broken');
      await writeFile(path.join(bin, 'bun'), '#!/bin/sh\nexit 1\n');
      assert.equal(await refresh(), 2);
      assert.equal(await readFile(path.join(home, 'cached'), 'utf8'), 'newnew');
    } finally {
      process.env.PATH = original;
      await rm(home, { recursive: true, force: true });
    }
  });

  it('should repair the inspected configuration target without invoking Stow', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'me-setup-root-'));
    const home = await mkdtemp(path.join(os.tmpdir(), 'me-setup-home-'));
    const codex = path.join(home, '.codex');
    const output = path.join(codex, 'config.toml');
    const local = path.join(codex, 'config.local.toml');
    const environment = {
      PATH: '/nonexistent-setup-bin',
      TANAAB_CODEX_CONFIG_SHARED: '',
      TANAAB_CODEX_CONFIG_LOCAL: '',
      TANAAB_CODEX_CONFIG_OUTPUT: '',
      TANAAB_CODEX_CONFIG_SYNC: 'false',
      TANAAB_STOW_TARGET: '/nonexistent-setup-home',
    };
    const original = Object.fromEntries(
      Object.keys(environment).map((key) => [key, process.env[key]]),
    );
    await mkdir(codex);
    await mkdir(path.join(root, '.agent-system'));
    await writeFile(
      path.join(root, '.agent-system', 'agent.yaml'),
      JSON.stringify({
        'schema-version': 1,
        models: { default: { model: 'openai/fixture-model', effort: 'high' } },
      }),
    );
    await writeFile(path.join(codex, 'config.shared.toml'), 'personality = "pragmatic"\n');
    await writeFile(local, 'custom_setting = "preserved"\n');
    await writeFile(
      output,
      '# Generated by @pirog/me aisync.\nmodel = "old"\n[plugins."fixture@store"]\nenabled = true\n',
    );
    Object.assign(process.env, environment);
    try {
      assert.equal(await runSetup(['check', 'config'], { root, home }), 1);
      assert.equal(await runSetup(['apply', 'config'], { root, home }), 0);
      assert.equal(await runSetup(['check', 'config'], { root, home }), 0);
      const content = await readFile(output, 'utf8');
      const config = globalThis.Bun.TOML.parse(content);
      assert.equal(config.model, 'fixture-model');
      assert.equal(config.custom_setting, 'preserved');
      assert.deepEqual(config.plugins['fixture@store'], { enabled: true });
      assert.ok(content.startsWith(`# ${GENERATED_MARKER}`));
      assert.equal(await readFile(local, 'utf8'), 'custom_setting = "preserved"\n');
    } finally {
      for (const [key, value] of Object.entries(original)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
      await rm(root, { recursive: true });
      await rm(home, { recursive: true });
    }
  });

  it('should accept compatible Homebrew Bun versions and repair only unsupported versions', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'me-setup-root-'));
    const home = await mkdtemp(path.join(os.tmpdir(), 'me-setup-home-'));
    const bin = path.join(home, 'bin');
    const bunPrefix = path.join(home, 'bun-formula');
    const nodePrefix = path.join(home, 'node-formula');
    await mkdir(bin);
    await mkdir(path.join(bunPrefix, 'bin'), { recursive: true });
    await mkdir(path.join(nodePrefix, 'bin'), { recursive: true });
    await writeFile(path.join(bunPrefix, 'bin', 'bun'), '#!/bin/sh\necho 9.8.7\n');
    await chmod(path.join(bunPrefix, 'bin', 'bun'), 0o755);
    await writeFile(path.join(nodePrefix, 'bin', 'node'), '#!/bin/sh\necho v26.1.0\n');
    await chmod(path.join(nodePrefix, 'bin', 'node'), 0o755);
    await writeFile(path.join(root, 'Brewfile'), 'brew "stow"\n');
    await writeFile(path.join(root, '.bun-version'), '9.8.7\n');
    await writeFile(
      path.join(root, 'package.json'),
      JSON.stringify({ engines: { bun: '>=9.8.6 <9.9.0' } }),
    );
    const upgrades = path.join(home, 'brew-upgrades');
    const brew = path.join(bin, 'brew');
    for (const command of ['curl', 'git', 'stow', 'zsh']) {
      const executable = path.join(bin, command);
      await writeFile(executable, '#!/bin/sh\nexit 0\n');
      await chmod(executable, 0o755);
    }
    await writeFile(
      brew,
      `#!/bin/sh
if [ "$1" = list ]; then exit 1; fi
if [ "$1" = upgrade ]; then
  echo upgrade >> '${upgrades}'
  printf '#!/bin/sh\necho 9.8.8\n' > '${bunPrefix}/bin/bun'
  exit 0
fi
if [ "$1" = bundle ]; then
  if [ "$2" = check ]; then
    [ "$HOMEBREW_NO_AUTO_UPDATE" = 1 ] || exit 1
  else
    [ "$HOMEBREW_NO_AUTO_UPDATE" = 0 ] || exit 2
  fi
  exit 0
fi
if [ "$2" = oven-sh/bun/bun ]; then echo '${bunPrefix}'; exit 0; fi
if [ "$2" = node@26 ]; then echo '${nodePrefix}'; exit 0; fi
exit 2
`,
    );
    await chmod(brew, 0o755);

    const originalPath = process.env.PATH;
    const originalAutoUpdate = process.env.HOMEBREW_NO_AUTO_UPDATE;
    const originalDebug = process.env.RUNNER_DEBUG;
    const originalWrite = process.stderr.write;
    let stderr = '';
    process.stderr.write = (chunk) => {
      stderr += chunk;
      return true;
    };
    process.env.PATH = `${bin}:${originalPath}`;
    process.env.HOMEBREW_NO_AUTO_UPDATE = '0';
    try {
      assert.equal(await runSetup(['check', 'brewfile'], { root, home }), 0);
      assert.equal(await runSetup(['apply', 'brewfile'], { root, home }), 0);
      await writeFile(path.join(bunPrefix, 'bin', 'bun'), '#!/bin/sh\necho 9.8.8\n');
      assert.equal(await runSetup(['check', 'brewfile'], { root, home }), 0);
      assert.equal(await runSetup(['apply', 'brewfile'], { root, home }), 0);
      await assert.rejects(readFile(upgrades), { code: 'ENOENT' });
      await writeFile(path.join(bunPrefix, 'bin', 'bun'), '#!/bin/sh\necho 9.8.5\n');
      delete process.env.RUNNER_DEBUG;
      assert.equal(await runSetup(['check', 'brewfile'], { root, home }), 1);
      assert.equal(stderr, '');
      process.env.RUNNER_DEBUG = '1';
      assert.equal(await runSetup(['check', 'brewfile'], { root, home }), 1);
      assert.match(
        stderr,
        /operation=dependencies\.check reason=homebrew bun 9\.8\.5.*>=9\.8\.6 <9\.9\.0/,
      );
      assert.equal(await runSetup(['apply', 'brewfile'], { root, home }), 0);
      assert.equal(await readFile(upgrades, 'utf8'), 'upgrade\n');
      assert.equal(await runSetup(['check', 'brewfile'], { root, home }), 0);
      assert.equal(await runSetup(['apply', 'brewfile'], { root, home }), 0);
      assert.equal(await readFile(upgrades, 'utf8'), 'upgrade\n');
      await writeFile(path.join(bunPrefix, 'bin', 'bun'), '#!/bin/sh\necho 9.9.0\n');
      assert.equal(await runSetup(['check', 'brewfile'], { root, home }), 1);
    } finally {
      process.stderr.write = originalWrite;
      if (originalDebug === undefined) delete process.env.RUNNER_DEBUG;
      else process.env.RUNNER_DEBUG = originalDebug;
      process.env.PATH = originalPath;
      if (originalAutoUpdate === undefined) delete process.env.HOMEBREW_NO_AUTO_UPDATE;
      else process.env.HOMEBREW_NO_AUTO_UPDATE = originalAutoUpdate;
    }
  });

  it('should distinguish an unchanged Stow simulation from pending links', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'me-setup-root-'));
    const home = await mkdtemp(path.join(os.tmpdir(), 'me-setup-home-'));
    const bin = path.join(home, 'bin');
    const stow = path.join(bin, 'stow');
    await mkdir(bin);
    const sourceCodex = path.join(root, 'dotfiles', 'ai', '.codex');
    const homeCodex = path.join(home, '.codex');
    const log = path.join(home, 'stow-args');
    await mkdir(path.join(sourceCodex, 'plugins'), { recursive: true });
    await mkdir(path.join(homeCodex, 'plugins'), { recursive: true });
    await writeFile(
      stow,
      `#!/bin/sh\nprintf '%s\\n' "$@" > '${log}'\necho "WARNING: in simulation mode so not modifying filesystem."\n`,
    );
    await chmod(stow, 0o755);
    const originalPath = process.env.PATH;
    process.env.PATH = `${bin}:${originalPath}`;
    try {
      assert.equal(await runSetup(['check', 'dotfiles'], { root, home }), 0);
      const inspected = (await readFile(log, 'utf8')).split('\n');
      assert.ok(inspected.includes('--simulate'));
      assert.ok(inspected.includes('--restow'));
      assert.ok(inspected.includes('--no-folding'));
      await rm(homeCodex, { recursive: true });
      await symlink(sourceCodex, homeCodex);
      assert.equal(await runSetup(['check', 'dotfiles'], { root, home }), 1);
      assert.equal(await runSetup(['apply', 'dotfiles'], { root, home }), 2);
      assert.equal(await readlink(homeCodex), sourceCodex);
      await rm(homeCodex);
      await mkdir(homeCodex);
      await symlink(path.join(sourceCodex, 'plugins'), path.join(homeCodex, 'plugins'));
      assert.equal(await runSetup(['check', 'dotfiles'], { root, home }), 1);
      await rm(path.join(homeCodex, 'plugins'));
      await mkdir(path.join(homeCodex, 'plugins'));
      await writeFile(stow, '#!/bin/sh\necho "LINK: .codex/config.shared.toml"\n');
      assert.equal(await runSetup(['check', 'dotfiles'], { root, home }), 1);
      await writeFile(stow, `#!/bin/sh\nprintf '%s\\n' "$@" > '${log}'\n`);
      assert.equal(await runSetup(['apply', 'dotfiles'], { root, home }), 0);
      assert.match(await readFile(log, 'utf8'), /--restow/);
      assert.match(await readFile(log, 'utf8'), /--no-folding/);
    } finally {
      process.env.PATH = originalPath;
    }
  });

  it('should skip a declared optional source plugin only when no checkout or link exists', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'me-setup-root-'));
    const home = await mkdtemp(path.join(os.tmpdir(), 'me-setup-home-'));
    const args = ['check', 'plugin', 'canon', 'tanaab', 'optional'];

    const reports = [];
    assert.equal(await runSetup(args, { root, home, report: (code) => reports.push(code) }), 0);
    assert.deepEqual(reports, ['absent']);
    await mkdir(path.join(root, 'dotfiles', 'ai', '.codex', 'plugins'), { recursive: true });
    await symlink(
      'missing-source',
      path.join(root, 'dotfiles', 'ai', '.codex', 'plugins', 'tanaab'),
    );
    assert.equal(await runSetup(args, { root, home }), 2);
  });

  it('should reject malformed step declarations before any work', async () => {
    assert.equal(await runSetup(['check', 'plugin', '../canon', 'tanaab']), 2);
    assert.equal(await runSetup(['check', 'dotfiles', 'unexpected']), 2);
    assert.equal(await runSetup(['repair', 'dotfiles']), 2);
  });

  it('should check local plugin installation and cache drift', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'me-setup-root-'));
    const home = await mkdtemp(path.join(os.tmpdir(), 'me-setup-home-'));
    const source = path.join(home, 'tanaab', 'canon');
    const links = path.join(root, 'dotfiles', 'ai', '.codex', 'plugins');
    const cli = path.join(root, 'node_modules', '.bin', 'codex-tools');
    await mkdir(path.dirname(cli), { recursive: true });
    await mkdir(links, { recursive: true });
    const bin = path.dirname(cli);
    await stubPluginCheckout(bin, source);
    await linkPlugin(links, home, 'tanaab', source);
    await writeFile(
      cli,
      '#!/bin/sh\nif [ "$1" = status ]; then echo \'{"ok":true,"inspection":{"installed":true,"enabled":true}}\'; exit 0; fi\nexit 0\n',
    );
    await chmod(cli, 0o755);
    const args = ['check', 'plugin', 'canon', 'tanaab', 'optional'];
    const originalPath = process.env.PATH;
    process.env.PATH = `${bin}:${originalPath}`;
    try {
      assert.equal(await runSetup(args, { root, home }), 0);

      await writeFile(
        cli,
        '#!/bin/sh\nif [ "$1" = status ]; then echo \'{"ok":true,"inspection":{"installed":true,"enabled":true}}\'; exit 0; fi\nexit 1\n',
      );
      assert.equal(await runSetup(args, { root, home }), 1);

      await writeFile(
        cli,
        '#!/bin/sh\necho \'{"ok":false,"inspection":{"installed":false,"enabled":false}}\'\nexit 1\n',
      );
      const codex = path.join(path.dirname(cli), 'codex');

      for (const [pluginId, expected] of [
        ['tanaab@created-by-me-remote', 0],
        ['tanaab@pirostore', 1],
      ]) {
        const inventory = { installed: [{ pluginId, installed: true, version: '0.14.1' }] };
        await writeFile(
          codex,
          `#!/bin/sh\n[ "$*" = "plugin list --json --marketplace=pirostore" ] || exit 2\necho '${JSON.stringify(inventory)}'\n`,
        );
        await chmod(codex, 0o755);
        assert.equal(await runSetup(args, { root, home }), expected);
      }
      await writeFile(codex, '#!/bin/sh\nexit 1\n');
      assert.equal(await runSetup(args, { root, home }), 2);
    } finally {
      process.env.PATH = originalPath;
    }
  });

  it('should select the source version through Install before syncing an installed plugin', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'me-setup-root-'));
    const home = await mkdtemp(path.join(os.tmpdir(), 'me-setup-home-'));
    const links = path.join(root, 'dotfiles', 'ai', '.codex', 'plugins');
    const cli = path.join(root, 'node_modules', '.bin', 'codex-tools');
    const bin = path.join(home, 'bin');
    const log = path.join(home, 'codex-tools-args');
    await mkdir(links, { recursive: true });
    await mkdir(path.dirname(cli), { recursive: true });
    await mkdir(bin);
    await linkPlugin(links, home, 'piroplugin', root);
    await stubPluginDependencies(bin, root);
    await writeFile(
      cli,
      `#!/bin/sh\nif [ "$1" = status ]; then echo '{"ok":true,"inspection":{"installed":true,"enabled":true}}'; exit 0; fi\nprintf '%s\\n' "$@" >> '${log}'\n`,
    );
    await chmod(cli, 0o755);
    const originalPath = process.env.PATH;
    process.env.PATH = `${bin}:${originalPath}`;
    try {
      assert.equal(await runSetup(['apply', 'plugin', 'me', 'piroplugin'], { root, home }), 0);
      assert.deepEqual((await readFile(log, 'utf8')).trim().split('\n'), [
        'install',
        root,
        '--marketplace',
        'pirostore',
        'cache',
        'sync',
        '--marketplace',
        'pirostore',
      ]);
    } finally {
      process.env.PATH = originalPath;
    }
  });

  it('should repair a missing home plugin link after Stow fails', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'me-setup-root-'));
    const home = await mkdtemp(path.join(os.tmpdir(), 'me-setup-home-'));
    const bin = path.join(home, 'bin');
    const cli = path.join(root, 'node_modules', '.bin', 'codex-tools');
    const log = path.join(home, 'stow-args');
    const link = path.join(root, 'dotfiles', 'ai', '.codex', 'plugins', 'piroplugin');
    const homeLink = path.join(home, '.codex', 'plugins', 'piroplugin');
    await mkdir(bin);
    await mkdir(path.dirname(cli), { recursive: true });
    await stubPluginDependencies(bin, root);
    await writeFile(
      path.join(bin, 'stow'),
      `#!/bin/sh
if [ ! -e '${log}' ]; then touch '${log}'; exit 1; fi
printf '%s\\n' "$@" > '${log}'
ln -s '${link}' '${homeLink}'
`,
      { mode: 0o755 },
    );
    await writeFile(
      cli,
      '#!/bin/sh\nif [ "$1" = status ]; then echo \'{"ok":true,"inspection":{"installed":true,"enabled":true}}\'; fi\n',
      { mode: 0o755 },
    );
    const originalPath = process.env.PATH;
    process.env.PATH = `${bin}:${originalPath}`;
    const request = ['refresh', 'plugin', 'me', 'piroplugin'];
    const reports = [];
    const options = { root, home, report: (code) => reports.push(code) };
    try {
      assert.equal(await runSetup(request, options), 2);
      assert.ok(reports.includes('link-failed'));
      assert.equal(path.resolve(path.dirname(link), await readlink(link)), root);
      await assert.rejects(readlink(homeLink), { code: 'ENOENT' });

      reports.length = 0;
      assert.equal(await runSetup(request, options), 0);
      assert.ok(reports.includes('refreshed'));
      assert.equal(await realpath(homeLink), await realpath(root));
      const args = (await readFile(log, 'utf8')).trim().split('\n');
      assert.equal(args[args.indexOf('--target') + 1], home);
      assert.equal(args.at(-1), 'ai');
      assert.ok(args.includes('--restow'));
      assert.ok(args.includes('--no-folding'));
      await assert.rejects(readFile(path.join(home, '.codex', 'config.toml')), { code: 'ENOENT' });

      reports.length = 0;
      assert.equal(await runSetup(request, options), 0);
      assert.deepEqual(reports, ['unchanged']);

      await rm(homeLink);
      await writeFile(homeLink, 'occupied');
      reports.length = 0;
      assert.equal(await runSetup(request, options), 2);
      assert.deepEqual(reports, ['link-blocked']);
      assert.equal(await readFile(homeLink, 'utf8'), 'occupied');
    } finally {
      process.env.PATH = originalPath;
      await rm(root, { recursive: true });
      await rm(home, { recursive: true });
    }
  });

  it('should emit bounded safe operation diagnostics only in runner debug mode', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'me-setup-root-'));
    const home = await mkdtemp(path.join(os.tmpdir(), 'me-setup-home-'));
    const links = path.join(root, 'dotfiles', 'ai', '.codex', 'plugins');
    const cli = path.join(root, 'node_modules', '.bin', 'codex-tools');
    const bin = path.join(home, 'bin');
    await mkdir(links, { recursive: true });
    await mkdir(path.dirname(cli), { recursive: true });
    await mkdir(bin);
    await linkPlugin(links, home, 'piroplugin', root);
    await stubPluginDependencies(bin, root);
    await writeFile(
      cli,
      `#!/bin/sh\nif [ "$1" = status ]; then echo '{"ok":true,"inspection":{"installed":true,"enabled":true}}'; exit 0; fi\necho 'permission denied token=super-secret' >&2\necho '${'x'.repeat(20000)}' >&2\nexit 1\n`,
    );
    await chmod(cli, 0o755);
    const originalPath = process.env.PATH;
    const originalDebug = process.env.RUNNER_DEBUG;
    let stderr = '';
    const originalWrite = process.stderr.write;
    process.stderr.write = (chunk) => {
      stderr += chunk;
      return true;
    };
    process.env.PATH = `${bin}:${originalPath}`;
    try {
      delete process.env.RUNNER_DEBUG;
      assert.equal(await runSetup(['apply', 'plugin', 'me', 'piroplugin'], { root, home }), 2);
      assert.doesNotMatch(stderr, /debug: setup operation=/);
      assert.match(stderr, /^plugin: .* failed \(1\)\.$/m);
      stderr = '';
      process.env.RUNNER_DEBUG = '1';
      assert.equal(await runSetup(['apply', 'plugin', 'me', 'piroplugin'], { root, home }), 2);
      assert.match(stderr, /debug: setup operation=plugin\.install reason=access was denied/);
      assert.doesNotMatch(stderr, /super-secret|permission denied|x{100}/);
      assert.ok(Buffer.byteLength(stderr) < 500);
    } finally {
      process.stderr.write = originalWrite;
      process.env.PATH = originalPath;
      if (originalDebug === undefined) delete process.env.RUNNER_DEBUG;
      else process.env.RUNNER_DEBUG = originalDebug;
    }
  });

  it('should isolate refresh failures and leave a verified plugin alone on repeat', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'me-setup-root-'));
    const home = await mkdtemp(path.join(os.tmpdir(), 'me-setup-home-'));
    const links = path.join(root, 'dotfiles', 'ai', '.codex', 'plugins');
    const cli = path.join(root, 'node_modules', '.bin', 'codex-tools');
    const bin = path.join(home, 'bin');
    const log = path.join(home, 'codex-tools-args');
    const canon = path.join(home, 'tanaab', 'canon');
    const cacheReady = path.join(home, 'cache-ready');
    await mkdir(links, { recursive: true });
    await mkdir(path.dirname(cli), { recursive: true });
    await mkdir(bin);
    await stubPluginCheckout(bin, canon);
    await linkPlugin(links, home, 'tanaab', canon);
    const codex = path.join(bin, 'codex');
    await writeFile(
      codex,
      `#!/bin/sh\necho '{"installed":[{"pluginId":"tanaab@pirostore","installed":true,"version":"0.14.1"}]}'\n`,
    );
    await chmod(codex, 0o755);
    await linkPlugin(links, home, 'piroplugin', root);
    await stubPluginDependencies(bin, root);
    await writeFile(
      cli,
      `#!/bin/sh
if [ "$1" = status ]; then
  if [ -e ".installed" ]; then
    echo '{"ok":true,"inspection":{"installed":true,"enabled":true}}'
    exit 0
  fi
  echo '{"ok":false,"inspection":{"installed":false,"enabled":false}}'
  exit 1
fi
if [ "$1" = install ]; then
  echo install >> '${log}'
  touch ".installed"
  exit 0
fi
if [ "$1" = cache ] && [ "$2" = sync ]; then
  echo sync >> '${log}'
  if [ "$PWD" = '${await realpath(root)}' ]; then test -f '${cacheReady}' || exit 2; fi
  touch ".synced"
  exit 0
fi
if [ "$1" = cache ] && [ "$2" = check ]; then
  test -e ".synced"
  exit $?
fi
exit 2
`,
    );
    await chmod(cli, 0o755);
    // Canon consumes Codex Tools from Git and exposes the CLI through a package script.
    await symlink(cli, path.join(canon, 'source-cli'));
    await writeFile(
      path.join(canon, 'package.json'),
      JSON.stringify({
        scripts: {
          'codex-tools': './source-cli',
          'codex:sync': './source-cli cache sync',
        },
      }),
    );
    const originalPath = process.env.PATH;
    process.env.PATH = `${bin}:${originalPath}`;
    try {
      const meArgs = ['refresh', 'plugin', 'me', 'piroplugin'];
      const canonArgs = ['refresh', 'plugin', 'canon', 'tanaab', 'optional'];
      const reports = [];
      const options = { root, home, report: (code) => reports.push(code) };
      assert.equal(await runSetup(meArgs, options), 2);
      assert.deepEqual(reports.splice(0), ['prepared', 'cache-failed']);
      assert.equal(await runSetup(canonArgs, options), 0);
      assert.deepEqual(reports.splice(0), ['prepared', 'refreshed']);

      await writeFile(cacheReady, '');
      assert.equal(await runSetup(meArgs, options), 0);
      assert.deepEqual(reports.splice(0), ['prepared', 'refreshed']);
      assert.equal(await runSetup(meArgs, options), 0);
      assert.deepEqual(reports.splice(0), ['unchanged']);
      assert.equal(await readFile(log, 'utf8'), 'install\nsync\ninstall\nsync\ninstall\nsync\n');

      await rm(cli);
      assert.equal(await runSetup(meArgs, options), 2);
      assert.equal(await runSetup(canonArgs, options), 2);
      assert.deepEqual(reports, ['check-blocked', 'check-blocked']);
      assert.equal(await readFile(log, 'utf8'), 'install\nsync\ninstall\nsync\ninstall\nsync\n');
    } finally {
      process.env.PATH = originalPath;
      await rm(root, { recursive: true });
      await rm(home, { recursive: true });
    }
  });
});
