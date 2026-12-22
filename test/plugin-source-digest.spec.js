import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import pluginSourceDigest from '../utils/plugin-source-digest.js';

describe('utils/plugin-source-digest', () => {
  it('tracks source content regardless of extension and ignores generated output', async () => {
    const source = await mkdtemp(path.join(os.tmpdir(), 'me-plugin-digest-'));
    try {
      await mkdir(path.join(source, 'dist'));
      const files = [
        'index.ts',
        'bun.lock',
        'SKILL.md',
        'guide.mtpl.txt',
        'asset.png',
        'schema.sql',
        'data.yaml',
      ];
      for (const file of files) await writeFile(path.join(source, file), 'initial');
      const listing = [...files, 'dist/index.js'].join('\0');
      const initial = await pluginSourceDigest(source, listing);
      assert.notEqual(await pluginSourceDigest(source, listing, 'new-commit'), initial);
      await writeFile(path.join(source, 'dist/index.js'), 'rebuilt');
      assert.equal(await pluginSourceDigest(source, listing), initial);
      for (const file of files) {
        await writeFile(path.join(source, file), 'changed');
        assert.notEqual(await pluginSourceDigest(source, listing), initial, file);
        await writeFile(path.join(source, file), 'initial');
      }
      assert.notEqual(await pluginSourceDigest(source, files.slice(1).join('\0')), initial);
    } finally {
      await rm(source, { recursive: true, force: true });
    }
  });
});
