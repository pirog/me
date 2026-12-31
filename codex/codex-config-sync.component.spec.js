import assert from 'node:assert/strict';
import {
  appendFile,
  chmod,
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  stat,
  symlink,
  writeFile,
} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  checkCodexConfig,
  GENERATED_MARKER,
  syncCodexConfig,
  validatePortableSharedConfig,
} from './codex-config-sync.js';
import { loadAgentModels } from '../models/agent-models.js';
import agentModelsConfig from '../models/agent-models-config.js';
import { deepMerge } from './deep-merge.js';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const temporaryRoots = [];

async function tempConfigPaths() {
  const root = await mkdtemp(path.join(os.tmpdir(), 'codex-config-sync-'));
  temporaryRoots.push(root);
  const codexDir = path.join(root, '.codex');
  await mkdir(codexDir, { recursive: true });
  return {
    codexDir,
    localPath: path.join(codexDir, 'config.local.toml'),
    outputPath: path.join(codexDir, 'config.toml'),
    root,
    sharedPath: path.join(codexDir, 'config.shared.toml'),
  };
}

describe('codex/codex-config-sync', () => {
  afterEach(async () => {
    await Promise.all(
      temporaryRoots.splice(0).map((root) => rm(root, { recursive: true, force: true })),
    );
  });

  for (const code of ['EACCES', 'EPERM', 'EIO', 'ENOTDIR']) {
    it(`should preserve all config files when metadata access fails with ${code}`, async () => {
      for (const key of ['sharedPath', 'localPath', 'outputPath']) {
        const paths = await tempConfigPaths();
        const originals = {
          sharedPath: 'personality = "pragmatic"\n',
          localPath: 'model = "local-model"\n',
          outputPath: `# ${GENERATED_MARKER}\nmodel = "previous-model"\n`,
        };
        for (const [name, content] of Object.entries(originals))
          await writeFile(paths[name], content);
        const failure = Object.assign(new Error('metadata probe failed'), { code });
        await assert.rejects(
          syncCodexConfig({
            ...paths,
            statPath: async (targetPath) => {
              if (targetPath === paths[key]) throw failure;
              return lstat(targetPath);
            },
          }),
          (error) => error === failure,
        );
        for (const [name, content] of Object.entries(originals)) {
          assert.equal(await readFile(paths[name], 'utf8'), content);
        }
      }
    });
  }

  it('should round-trip the repo-owned shared Codex config', async () => {
    const sharedConfigPath = path.join(REPO_ROOT, 'dotfiles', 'ai', '.codex', 'config.shared.toml');
    const sharedContent = await readFile(sharedConfigPath, 'utf8');
    const sharedConfig = globalThis.Bun.TOML.parse(sharedContent);
    const paths = await tempConfigPaths();
    await writeFile(paths.sharedPath, sharedContent);

    const agentModels = await loadAgentModels();
    await syncCodexConfig({ ...paths, agentModels });

    const generatedConfig = globalThis.Bun.TOML.parse(await readFile(paths.outputPath, 'utf8'));
    assert.equal(sharedConfig.model, undefined);
    assert.deepEqual(generatedConfig, deepMerge(sharedConfig, agentModelsConfig(agentModels)));
  });

  it('should generate config from shared settings only', async () => {
    const paths = await tempConfigPaths();
    await writeFile(paths.sharedPath, 'personality = "pragmatic"\n\n[features]\nmemories = true\n');

    const result = await syncCodexConfig(paths);
    const content = await readFile(paths.outputPath, 'utf8');

    assert.equal(result.migratedLocal, false);
    assert.match(content, new RegExp(`^# ${GENERATED_MARKER}`));
    assert.match(content, /personality = "pragmatic"/);
    assert.match(content, /\[features\]\nmemories = true/);
  });

  it('should inspect generated content and permissions without writing', async () => {
    const paths = await tempConfigPaths();
    await writeFile(paths.sharedPath, 'personality = "pragmatic"\n');

    assert.equal(await checkCodexConfig(paths), false);
    await syncCodexConfig(paths);
    assert.equal(await checkCodexConfig(paths), true);

    await writeFile(paths.sharedPath, 'personality = "revised"\n');
    assert.equal(await checkCodexConfig(paths), false);
    assert.match(await readFile(paths.outputPath, 'utf8'), /personality = "pragmatic"/);

    await syncCodexConfig(paths);
    await chmod(paths.outputPath, 0o644);
    assert.equal(await checkCodexConfig(paths), false);
  });

  it('should accept and preserve native Codex plugin entries while syncing required settings', async () => {
    const paths = await tempConfigPaths();
    await writeFile(
      paths.sharedPath,
      'personality = "pragmatic"\n\n[features]\nfast_mode = false\n',
    );
    await syncCodexConfig(paths);
    await appendFile(
      paths.outputPath,
      '\n[marketplaces.pirostore]\nsource = "local"\n\n[plugins."piroplugin@pirostore"]\nenabled = true\n',
    );

    assert.equal(await checkCodexConfig(paths), true);

    await writeFile(paths.sharedPath, 'personality = "revised"\n\n[features]\nfast_mode = false\n');
    assert.equal(await checkCodexConfig(paths), false);

    await syncCodexConfig(paths);
    const installed = globalThis.Bun.TOML.parse(await readFile(paths.outputPath, 'utf8'));
    assert.equal(installed.personality, 'revised');
    assert.equal(installed.features.fast_mode, false);
    assert.deepEqual(installed.marketplaces.pirostore, { source: 'local' });
    assert.deepEqual(installed.plugins['piroplugin@pirostore'], { enabled: true });
    assert.equal(await checkCodexConfig(paths), true);
  });

  it('should block setup repair when installed config is a symlink', async () => {
    const paths = await tempConfigPaths();
    const target = path.join(paths.root, 'other.toml');
    await writeFile(paths.sharedPath, 'personality = "pragmatic"\n');
    await writeFile(target, `# ${GENERATED_MARKER}\npersonality = "other"\n`);
    await symlink(target, paths.outputPath);

    await assert.rejects(checkCodexConfig(paths), /symbolic link/);
    await assert.rejects(syncCodexConfig(paths), /symbolic link/);
    assert.match(await readFile(target, 'utf8'), /personality = "other"/);
  });

  it('should merge non-overlapping keys from shared and local tables', async () => {
    const paths = await tempConfigPaths();
    await writeFile(
      paths.sharedPath,
      'personality = "pragmatic"\n\n[features]\nmemories = true\nmulti_agent = true\n',
    );
    await writeFile(paths.localPath, '[features]\ncomputer_use = true\n');

    await syncCodexConfig(paths);

    assert.equal(
      await readFile(paths.outputPath, 'utf8'),
      [
        `# ${GENERATED_MARKER}`,
        '# Do not edit this file directly. Edit .agent-system/agent.yaml, config.shared.toml or config.local.toml instead.',
        '',
        'personality = "pragmatic"',
        '',
        '[features]',
        'computer_use = true',
        'memories = true',
        'multi_agent = true',
        '',
      ].join('\n'),
    );
  });

  it('should reject exact shared and local key collisions', async () => {
    const paths = await tempConfigPaths();
    await writeFile(
      paths.sharedPath,
      'personality = "pragmatic"\n\n[features]\nmulti_agent = true\n',
    );
    await writeFile(
      paths.localPath,
      'personality = "friendly"\n\n[features]\nmulti_agent = false\n',
    );

    await assert.rejects(
      syncCodexConfig(paths),
      /config\.local\.toml must not override settings from .*config\.shared\.toml[\s\S]*personality[\s\S]*features\.multi_agent/,
    );
  });

  for (const source of ['localPath', 'outputPath']) {
    const origin = source === 'localPath' ? 'local settings' : 'an unmanaged config';
    it(`should keep Cloud exclusions last on the first sync from ${origin}`, async () => {
      const paths = await tempConfigPaths();
      const skill = path.join(
        paths.codexDir,
        'plugins/cache/created-by-me-remote/tanaab/1.0.0/skills/review/SKILL.md',
      );
      await writeFile(paths.sharedPath, 'personality = "pragmatic"\n');
      await writeFile(
        paths[source],
        `[[skills.config]]
path = ${JSON.stringify(skill)}
enabled = false
[[skills.config]]
name = "unrelated"
enabled = true
[[skills.config]]
name = "tanaab:review"
enabled = true
`,
      );

      await syncCodexConfig(paths);
      const first = await readFile(paths.outputPath, 'utf8');
      assert.equal(await checkCodexConfig(paths), true);
      assert.deepEqual(globalThis.Bun.TOML.parse(first).skills.config, [
        { name: 'unrelated', enabled: true },
        { name: 'tanaab:review', enabled: true },
        { path: skill, enabled: false },
      ]);
      await syncCodexConfig(paths);
      assert.equal(await readFile(paths.outputPath, 'utf8'), first);
    });
  }

  it('should migrate unmanaged config.toml to local config on first run', async () => {
    const paths = await tempConfigPaths();
    await writeFile(paths.sharedPath, 'personality = "pragmatic"\n');
    await writeFile(paths.outputPath, 'model = "local-machine"\n');

    const result = await syncCodexConfig(paths);

    assert.equal(result.migratedLocal, true);
    assert.equal(await readFile(paths.localPath, 'utf8'), 'model = "local-machine"\n');
    assert.match(await readFile(paths.outputPath, 'utf8'), /model = "local-machine"/);
  });

  it('should overwrite generated config.toml', async () => {
    const paths = await tempConfigPaths();
    await writeFile(paths.sharedPath, 'personality = "pragmatic"\n');
    await writeFile(paths.outputPath, `# ${GENERATED_MARKER}\npersonality = "old"\n`);

    await syncCodexConfig(paths);

    assert.match(await readFile(paths.outputPath, 'utf8'), /personality = "pragmatic"/);
  });

  it('should reject unmanaged output when local config already exists', async () => {
    const paths = await tempConfigPaths();
    await writeFile(paths.sharedPath, 'personality = "pragmatic"\n');
    await writeFile(paths.localPath, 'model = "local"\n');
    await writeFile(paths.outputPath, 'model = "unmanaged"\n');

    await assert.rejects(
      syncCodexConfig(paths),
      /is not generated and .*config\.local\.toml already exists/,
    );
  });

  it('should reject missing shared config', async () => {
    const paths = await tempConfigPaths();

    await assert.rejects(syncCodexConfig(paths), /Missing required Codex config fragment/);
  });

  it('should preserve config files when a fragment contains malformed TOML', async () => {
    for (const key of ['sharedPath', 'localPath']) {
      const paths = await tempConfigPaths();
      const originals = {
        sharedPath: 'personality = "pragmatic"\n',
        localPath: 'model = "local-model"\n',
        outputPath: `# ${GENERATED_MARKER}\npersonality = "previous"\n`,
      };
      originals[key] = 'model = "unterminated\n';
      for (const [name, content] of Object.entries(originals)) {
        await writeFile(paths[name], content);
      }
      for (const operation of [checkCodexConfig, syncCodexConfig]) {
        await assert.rejects(
          operation(paths),
          (error) => error.message.includes(paths[key]) && error.cause instanceof Error,
        );
      }
      for (const [name, content] of Object.entries(originals)) {
        assert.equal(await readFile(paths[name], 'utf8'), content);
      }
    }
  });

  it('should reject forbidden machine-specific shared keys and local paths', () => {
    assert.throws(
      () =>
        validatePortableSharedConfig(
          {
            auth: 'token',
            features: {
              plugin_path: '/Users/pirog/plugin',
            },
            marketplaces: ['pirostore'],
            notify: ['osascript'],
            projects: {
              '/Users/pirog/tanaab/me': {
                trust_level: 'trusted',
              },
            },
          },
          'shared.toml',
        ),
      /shared\.toml must contain only portable global Codex settings[\s\S]*auth is machine-specific[\s\S]*plugin_path is machine-specific[\s\S]*plugin_path contains a local path[\s\S]*marketplaces is machine-specific[\s\S]*notify is machine-specific[\s\S]*projects is machine-specific[\s\S]*\/Users\/pirog\/tanaab\/me uses a local path key/,
    );
  });

  it('should write generated config with private file mode', async () => {
    const paths = await tempConfigPaths();
    await writeFile(paths.sharedPath, 'personality = "pragmatic"\n');

    await syncCodexConfig(paths);

    assert.equal((await stat(paths.outputPath)).mode & 0o777, 0o600);
  });

  it('should reject duplicate manifest and shared ownership before writing output', async () => {
    const paths = await tempConfigPaths();
    const agentModels = await loadAgentModels();
    await writeFile(paths.sharedPath, 'model = "duplicate"\n');
    await assert.rejects(syncCodexConfig({ ...paths, agentModels }), /agent.yaml/);
    await assert.rejects(stat(paths.outputPath), { code: 'ENOENT' });
    await writeFile(paths.sharedPath, 'service_tier = "default"\n');
    await writeFile(paths.localPath, 'service_tier = "fast"\n');
    await assert.rejects(syncCodexConfig({ ...paths, agentModels }), /service_tier/);
    await assert.rejects(stat(paths.outputPath), { code: 'ENOENT' });
  });

  it('should converge on identical output across repeated manifest syncs', async () => {
    const paths = await tempConfigPaths();
    const agentModels = await loadAgentModels();
    await writeFile(paths.sharedPath, 'personality = "pragmatic"\n');
    await syncCodexConfig({ ...paths, agentModels });
    const first = await readFile(paths.outputPath, 'utf8');
    await syncCodexConfig({ ...paths, agentModels });
    assert.equal(await readFile(paths.outputPath, 'utf8'), first);
  });
});
