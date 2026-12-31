import { createHash } from 'node:crypto';
import { lstat, readFile, readlink } from 'node:fs/promises';
import path from 'node:path';

/** Fingerprint plugin inputs, including files that are copied without compiling. */
export default async function pluginSourceDigest(source, listing, revision = '') {
  const files = listing
    .split('\0')
    .filter((file) => file && !/^(dist|node_modules)\//.test(file))
    .sort();
  const digest = createHash('sha256').update(revision);
  for (const file of files) {
    const absolute = path.join(source, file);
    const stat = await lstat(absolute);
    const bytes = stat.isSymbolicLink()
      ? Buffer.from(await readlink(absolute))
      : await readFile(absolute);
    digest.update(JSON.stringify([file, stat.mode, bytes.length]));
    digest.update(bytes);
  }
  return digest.digest('hex');
}
