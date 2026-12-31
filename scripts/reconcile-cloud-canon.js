import { homedir } from 'node:os';
import path from 'node:path';

import { reconcileCloudCanonSkills } from '../codex/codex-cloud-canon.js';

try {
  const args = process.argv.slice(2);
  const checkOnly = args.length === 1 && args[0] === '--check';
  if (args.length && !checkOnly)
    throw new Error('Usage: bun scripts/reconcile-cloud-canon.js [--check]');

  const result = await reconcileCloudCanonSkills(
    process.env.CODEX_HOME || path.join(homedir(), '.codex'),
    { checkOnly },
  );
  process.stdout.write(`${JSON.stringify(result)}\n`);
  if (result.status === 'unverified') {
    process.stderr.write(
      'The Cloud Canon config write may have landed. Verification is incomplete.\n' +
        `${result.reason}\n` +
        'Run bun scripts/reconcile-cloud-canon.js --check to read back the current exclusions without writing.\n',
    );
    process.exitCode = 2;
  } else if (result.status === 'needs-reconciliation') {
    process.exitCode = 1;
  }
} catch (error) {
  process.stderr.write(`Cloud Canon stopped before writing. ${error.message}\n`);
  process.exitCode = 1;
}
