import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';

// Only create chats in the disposable home from the Codex Tests binding step.
const { CODEX_HOME, GITHUB_ACTIONS, RUNNER_TEMP } = process.env;
assert.equal(GITHUB_ACTIONS, 'true');
assert.equal(realpathSync(CODEX_HOME), path.join(realpathSync(RUNNER_TEMP), 'codex-home'));
const desktop = JSON.parse(readFileSync(0, 'utf8'));
const sections = desktop.nativeInventory.sections;

function call(operation) {
  const args = [
    path.join(CODEX_HOME, 'runtime.js'),
    'automations',
    operation,
    '--plugin-data',
    path.join(CODEX_HOME, 'data'),
  ];
  return JSON.parse(
    execFileSync(process.execPath, args, {
      input: JSON.stringify(desktop),
      encoding: 'utf8',
      timeout: 120_000,
    }),
  );
}

// The headless runner has an app server but no sidebar. Simulate only section
// creation and placement. Never send a turn or apply a scheduler action.
function preview() {
  let plan = call('plan');
  // Each chat can need a new section and a move, followed by one final sync.
  for (let remaining = plan.conversations.length * 2; remaining >= 0; remaining--) {
    desktop.digest = plan.digest;
    const result = call('threads-sync');
    delete desktop.digest;
    if (result.status === 'verified') {
      delete desktop.placementReceipt;
      plan = call('plan');
      assert.equal(plan.status, 'requires-native-app-sync');
      return Object.fromEntries(
        plan.actions
          .filter(({ expected }) => expected.kind === 'heartbeat' && expected.status === 'ACTIVE')
          .map(({ manifestId, expected }) => [manifestId, expected.rrule]),
      );
    }
    assert.equal(result.status, 'native-action');
    const { tool, arguments: args } = result.request;
    let sectionId = args.sectionId;
    if (tool === 'create_sidebar_section') {
      sectionId = `fixture-${sections.length}`;
      sections.push({ sectionId, name: args.name, itemKeys: [] });
    } else {
      assert.equal(tool, 'move_thread_to_sidebar_section');
      const section = sections.find((entry) => entry.sectionId === sectionId);
      section.itemKeys.push(`codex:thread:local:${args.threadId}`);
    }
    desktop.placementReceipt = { digest: result.digest, sectionId };
    plan = call('plan');
  }
  throw new Error('Codex did not finish placing the automation chats.');
}

process.stdout.write(JSON.stringify(preview()));
