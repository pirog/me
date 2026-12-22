import { spawn } from 'node:child_process';
import { constants as fsConstants } from 'node:fs';
import {
  access,
  lstat,
  mkdir,
  readFile,
  readdir,
  realpath,
  stat,
  symlink,
  writeFile,
} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { loadAgentModels } from './agent-models.js';
import { checkCodexConfig, syncCodexConfig } from './codex-config-sync.js';
import codexConfigPaths from '../utils/codex-config-paths.js';
import isExpectedPluginOrigin from '../utils/is-expected-plugin-origin.js';
import pluginSourceDigest from '../utils/plugin-source-digest.js';
import stripStowSimulationNoise from '../utils/strip-stow-simulation-noise.js';

const LOCAL_MARKETPLACE = 'pirostore';
const DEFAULT_ROOT = fileURLToPath(new URL('../', import.meta.url));
const AGENTBOX_HEALTH = '/opt/tanaab/agentbox/bin/health.sh';
const AGENTBOX_PLIST = '/Library/LaunchDaemons/dev.tanaab.agentbox.health.plist';

class BlockedError extends Error {}

async function exists(target) {
  try {
    await lstat(target);
    return true;
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
}

async function realDirectory(target) {
  try {
    return (await lstat(target)).isDirectory();
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
}

async function run(command, args = [], options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: options.cwd,
      env: options.env ?? process.env,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8').on('data', (chunk) => (stdout += chunk));
    child.stderr.setEncoding('utf8').on('data', (chunk) => (stderr += chunk));
    child.on('error', reject);
    child.on('close', (code) => resolve({ code, stdout, stderr }));
  });
}

function safeFailureReason(result) {
  const output = `${result.stderr}\n${result.stdout}`;
  const knownReasons = [
    [/\b(?:ENOTFOUND|getaddrinfo|DNS lookup failed)\b/i, 'network host could not be resolved'],
    [/\b(?:ECONNREFUSED|ETIMEDOUT|network is unreachable)\b/i, 'network connection failed'],
    [/\b(?:401|403|unauthorized|authentication required)\b/i, 'authentication was rejected'],
    [
      /\b(?:404|package .* not found|no matching package)\b/i,
      'requested package or resource was not found',
    ],
    [/\b(?:EACCES|EPERM|permission denied)\b/i, 'access was denied'],
    [
      /\b(?:lockfile.*(?:out of date|mismatch)|frozen lockfile)\b/i,
      'dependency lockfile is not satisfied',
    ],
    [/\b(?:no such file or directory|ENOENT)\b/i, 'a required file or executable is missing'],
  ];
  return (
    knownReasons.find(([pattern]) => pattern.test(output))?.[1] ??
    `process exited with status ${result.code}`
  );
}

async function required(command, args, options, operation = 'setup command') {
  const result = await run(command, args, options);
  if (result.code !== 0) {
    if (process.env.RUNNER_DEBUG === '1') {
      process.stderr.write(
        `debug: setup operation=${operation} reason=${safeFailureReason(result)}\n`,
      );
    }
    throw new BlockedError(`${command} failed (${result.code}).`);
  }
  return result.stdout.trim();
}

async function brewEnvironment() {
  const skips = new Set((process.env.HOMEBREW_BUNDLE_CASK_SKIP ?? '').split(/\s+/).filter(Boolean));
  let agentboxHost;
  try {
    await access(AGENTBOX_HEALTH, fsConstants.X_OK);
    agentboxHost = (await stat(AGENTBOX_PLIST)).isFile();
  } catch {
    agentboxHost = false;
  }
  if (agentboxHost) {
    skips.add('1password');
    skips.add('tailscale-app');
  } else if ((await run('brew', ['list', '--formula', 'tailscale'])).code === 0) {
    skips.add('tailscale-app');
  }
  return { ...process.env, HOMEBREW_BUNDLE_CASK_SKIP: [...skips].join(' ') };
}

async function homebrewBunVersion() {
  const bunPrefix = await required('brew', ['--prefix', 'oven-sh/bun/bun']);
  const executable = await realpath(path.join(bunPrefix, 'bin', 'bun'));
  return required(executable, ['--version']);
}

function brewfileDrift(reason) {
  if (process.env.RUNNER_DEBUG === '1') {
    process.stderr.write(`debug: setup operation=dependencies.check reason=${reason}\n`);
  }
  return false;
}

async function checkHomebrewBun(root) {
  const manifest = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
  const supported = manifest.engines?.bun;
  if (typeof supported !== 'string' || !supported.trim())
    throw new BlockedError('package.json must declare engines.bun.');
  const actual = await homebrewBunVersion();
  return (
    globalThis.Bun.semver.satisfies(actual, supported) ||
    brewfileDrift(`homebrew bun ${actual} does not satisfy engines.bun ${supported}`)
  );
}

async function checkBrewfile({ root }) {
  const brewfile = path.join(root, 'Brewfile');
  if (!(await exists(brewfile))) throw new BlockedError('Brewfile is missing.');
  const env = await brewEnvironment();
  const bundle = await run('brew', ['bundle', 'check', '--file', brewfile, '--no-upgrade'], {
    env: { ...env, HOMEBREW_NO_AUTO_UPDATE: '1' },
  });
  if (bundle.code !== 0) return brewfileDrift('brew bundle inventory is not satisfied');
  for (const command of ['brew', 'bun', 'curl', 'git', 'stow', 'zsh']) {
    if ((await run('/usr/bin/which', [command])).code !== 0)
      return brewfileDrift(`required executable ${command} is unavailable`);
  }

  if (!(await checkHomebrewBun(root))) return false;

  const nodePrefix = await required('brew', ['--prefix', 'node@26']);
  const node = await required(path.join(nodePrefix, 'bin', 'node'), ['--version']);
  return /^v26\./.test(node) || brewfileDrift('homebrew node version is not 26');
}

async function applyBrewfile({ root }) {
  const env = await brewEnvironment();
  await required(
    'brew',
    ['bundle', 'install', '--file', path.join(root, 'Brewfile'), '--no-upgrade'],
    {
      env,
    },
    'dependencies.install',
  );
  if (!(await checkHomebrewBun(root))) {
    await required('brew', ['upgrade', 'oven-sh/bun/bun']);
  }
}

async function dotfilePackages(root) {
  return (await readdir(path.join(root, 'dotfiles'), { withFileTypes: true }))
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

function stowArgs({ root, home }, packages) {
  return [
    '--restow',
    '--no-folding',
    '--dir',
    path.join(root, 'dotfiles'),
    '--target',
    home,
    ...packages,
  ];
}

async function checkDotfiles({ root, home }) {
  for (const relative of ['.codex', '.codex/plugins']) {
    if (!(await realDirectory(path.join(home, relative)))) return false;
  }
  const result = await run('stow', [
    '--simulate',
    '--verbose=1',
    ...stowArgs({ root, home }, await dotfilePackages(root)),
  ]);
  if (result.code !== 0) throw new BlockedError('Stow could not simulate the dotfile layout.');
  return stripStowSimulationNoise(`${result.stdout}\n${result.stderr}`) === '';
}

async function prepareCodexDirectories(home) {
  for (const relative of ['.codex', '.codex/plugins']) {
    const target = path.join(home, relative);
    if (await exists(target)) {
      if (!(await realDirectory(target))) {
        throw new BlockedError(`Codex state path is not a real directory: ${target}`);
      }
    } else {
      await mkdir(target);
    }
  }
}

async function applyDotfiles({ root, home }) {
  await prepareCodexDirectories(home);
  await required('stow', stowArgs({ root, home }, await dotfilePackages(root)));
}

async function checkConfig({ root, home }) {
  return checkCodexConfig({
    ...codexConfigPaths(home),
    agentModels: await loadAgentModels(root),
  });
}

async function applyConfig({ root, home }) {
  await syncCodexConfig({
    ...codexConfigPaths(home),
    agentModels: await loadAgentModels(root),
  });
}

function pluginPaths({ root, home, repo, name }) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(repo) || !/^[a-z0-9][a-z0-9-]*$/.test(name)) {
    throw new BlockedError('Invalid source plugin declaration.');
  }
  return {
    source: repo === 'me' ? root : path.join(home, 'tanaab', repo),
    link: path.join(root, 'dotfiles', 'ai', '.codex', 'plugins', name),
    homeLink: path.join(home, '.codex', 'plugins', name),
  };
}

async function pluginLinkPresent(link, source, report) {
  let entry;
  try {
    entry = await lstat(link);
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
  if (entry.isSymbolicLink()) {
    try {
      if ((await realpath(link)) === (await realpath(source))) return true;
    } catch (error) {
      if (!['ENOENT', 'ENOTDIR', 'ELOOP'].includes(error.code)) throw error;
    }
  }
  report('link-blocked');
  throw new BlockedError(`Plugin link is occupied or points elsewhere: ${link}`);
}

async function verifiedPluginSource(source, repo) {
  if (repo === 'me') return;
  const origin = await required('git', ['-C', source, 'config', '--get', 'remote.origin.url']);
  if (!isExpectedPluginOrigin(origin, repo)) {
    throw new BlockedError(`Unexpected origin for ${repo}.`);
  }
}

async function buildDigest(source) {
  const listing = await required('git', [
    '-C',
    source,
    'ls-files',
    '--cached',
    '--others',
    '--exclude-standard',
    '-z',
  ]);
  const revision = await required('git', ['-C', source, 'rev-parse', 'HEAD']);
  return pluginSourceDigest(source, listing, revision);
}

async function buildCurrent(source) {
  const output = path.join(source, 'dist', '.codex-plugin', 'plugin.json');
  const stamp = path.join(source, 'node_modules', '.cache', 'me-setup-build.sha256');
  if (!(await exists(output)) || !(await exists(stamp))) return false;
  return (await readFile(stamp, 'utf8')).trim() === (await buildDigest(source));
}

async function installedLocalPlugin(name, source) {
  const output = await required(
    'codex',
    ['plugin', 'list', '--json', `--marketplace=${LOCAL_MARKETPLACE}`],
    { cwd: source },
  );
  let installed;
  try {
    installed = JSON.parse(output).installed;
  } catch {
    throw new BlockedError('Codex returned invalid plugin inventory.');
  }
  if (!Array.isArray(installed) || installed.some((row) => typeof row?.pluginId !== 'string')) {
    throw new BlockedError('Codex returned invalid plugin inventory.');
  }
  const matches = installed.filter((row) => row.pluginId === `${name}@${LOCAL_MARKETPLACE}`);
  if (matches.length > 1 || (matches.length && typeof matches[0].installed !== 'boolean')) {
    throw new BlockedError(`Codex could not verify the installation of ${name}.`);
  }
  return matches[0]?.installed === true;
}

async function checkPlugin({ root, home, repo, name, optional, build, report }) {
  const { source, link, homeLink } = pluginPaths({ root, home, repo, name });
  if (!(await exists(source))) {
    if (optional && !(await exists(link))) {
      report('absent');
      return 'absent';
    }
    throw new BlockedError(`Plugin source checkout is missing: ${source}`);
  }
  await verifiedPluginSource(source, repo);
  const cli = path.join(root, 'node_modules', '.bin', 'codex-tools');
  if (!(await exists(cli))) return false;
  if (build && !(await buildCurrent(source))) {
    if (optional && !(await installedLocalPlugin(name, source))) {
      report('absent');
      return 'absent';
    }
    return false;
  }
  const cacheArgs = ['--marketplace', LOCAL_MARKETPLACE, '--json'];
  const status = build
    ? await run('bun', ['run', 'codex:check', ...cacheArgs], { cwd: source })
    : await run(cli, ['status', '--repo-root', source, ...cacheArgs], { cwd: source });
  let inspection;
  try {
    inspection = JSON.parse(status.stdout);
  } catch {
    throw new BlockedError(`Codex Tools returned invalid status for ${name}.`);
  }
  if (
    optional &&
    inspection.inspection?.installed === false &&
    !(await installedLocalPlugin(name, source))
  ) {
    report('absent');
    return 'absent';
  }
  if (
    !(await pluginLinkPresent(link, source, report)) ||
    !(await pluginLinkPresent(homeLink, source, report))
  ) {
    report('link-needed');
    return false;
  }
  if (status.code !== 0) return false;
  if (
    !inspection.ok ||
    !inspection.inspection?.installed ||
    inspection.inspection.enabled !== true
  ) {
    return false;
  }
  if (build) return true;
  const cache = await run(cli, ['cache', 'check', '--repo-root', source, ...cacheArgs], {
    cwd: source,
  });
  return cache.code === 0;
}

async function pluginPhase(report, failure, work) {
  try {
    await work();
  } catch (error) {
    report(failure);
    throw error;
  }
}

async function applyPlugin({ root, home, repo, name, optional, build, report }) {
  const { source, link, homeLink } = pluginPaths({ root, home, repo, name });
  if (!(await exists(source))) {
    if (optional && !(await exists(link))) return;
    throw new BlockedError(`Plugin source checkout is missing: ${source}`);
  }
  await verifiedPluginSource(source, repo);
  const payload = build ? path.join(source, 'dist') : source;
  if (!(await pluginLinkPresent(link, source, report))) {
    await pluginPhase(report, 'link-failed', async () => {
      await mkdir(path.dirname(link), { recursive: true });
      await symlink(path.relative(path.dirname(link), source), link);
    });
  }
  if (!(await pluginLinkPresent(homeLink, source, report))) {
    await pluginPhase(report, 'link-failed', async () => {
      await prepareCodexDirectories(home);
      await required('stow', stowArgs({ root, home }, ['ai']), { cwd: root }, 'plugin.link-sync');
      if (!(await pluginLinkPresent(homeLink, source, report))) {
        throw new BlockedError(`Stow did not link the plugin into the home directory: ${homeLink}`);
      }
    });
  }

  await pluginPhase(report, 'prepare-failed', async () => {
    if (build) {
      if (await buildCurrent(source)) return;
      const before = await buildDigest(source);
      await required('bun', ['run', 'sync'], { cwd: source }, 'plugin.sync');
      if (!(await exists(path.join(payload, '.codex-plugin', 'plugin.json'))))
        throw new BlockedError('Build did not produce a Codex plugin.');
      if (before !== (await buildDigest(source)))
        throw new BlockedError('Plugin inputs changed during build. Run setup again.');
      const stamp = path.join(source, 'node_modules', '.cache', 'me-setup-build.sha256');
      await mkdir(path.dirname(stamp), { recursive: true });
      await writeFile(stamp, `${before}\n`, { mode: 0o600 });
    } else {
      await required(
        'bun',
        ['install', '--frozen-lockfile', '--ignore-scripts'],
        { cwd: source },
        'plugin.dependencies-install',
      );
    }
  });
  report('prepared');
  // Install selects the source version before cache reconciliation.
  await pluginPhase(report, 'install-failed', () =>
    required(
      'bun',
      build
        ? ['run', 'codex:install', '--marketplace', LOCAL_MARKETPLACE]
        : ['run', 'codex-tools', 'install', source, '--marketplace', LOCAL_MARKETPLACE],
      { cwd: source },
      'plugin.install',
    ),
  );
  await pluginPhase(report, 'cache-failed', () =>
    required(
      'bun',
      ['run', 'codex:sync', '--marketplace', LOCAL_MARKETPLACE],
      { cwd: source },
      'plugin.cache-sync',
    ),
  );
}

async function refreshPlugin(context) {
  const cli = path.join(context.root, 'node_modules', '.bin', 'codex-tools');
  if (!(await exists(cli))) {
    context.report('check-blocked');
    throw new BlockedError('Me’s Codex Tools executable is missing.');
  }
  const before = await checkPlugin(context);
  if (before === 'absent') return 0;
  if (before) {
    context.report('unchanged');
    return 0;
  }
  await applyPlugin(context);
  if ((await checkPlugin(context)) !== true) {
    context.report('verify-failed');
    return 2;
  }
  context.report('refreshed');
  return 0;
}

/** Run one setup operation. Exit 1 means drift; 2 means blocked or failed. */
export async function runSetup(argv, options = {}) {
  const [mode, step, ...extra] = argv;
  const context = { root: options.root ?? DEFAULT_ROOT, home: options.home ?? os.homedir() };
  const operations = {
    brewfile: [checkBrewfile, applyBrewfile],
    dotfiles: [checkDotfiles, applyDotfiles],
    config: [checkConfig, applyConfig],
    plugin: [checkPlugin, applyPlugin],
  };
  if (!Object.hasOwn(operations, step)) return 2;
  if (!['check', 'apply'].includes(mode) && !(mode === 'refresh' && step === 'plugin')) return 2;
  if (step === 'plugin') {
    const [repo, name, ...flags] = extra;
    if (!repo || !name || flags.some((flag) => !['optional', 'build'].includes(flag))) return 2;
    Object.assign(context, {
      repo,
      name,
      optional: flags.includes('optional'),
      build: flags.includes('build'),
      report: options.report ?? (() => {}),
    });
  } else if (extra.length > 0) return 2;

  try {
    if (mode === 'refresh') return await refreshPlugin(context);
    if (mode === 'apply') {
      await operations[step][1](context);
      return 0;
    }
    return (await operations[step][0](context)) ? 0 : 1;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`${step}: ${message}\n`);
    return 2;
  }
}
