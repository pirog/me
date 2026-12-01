import assert from 'node:assert/strict';
import { join } from 'node:path';

const workspaceDir = process.cwd();
const pluginDir = process.argv[2];
const { loadManifest } = await import(join(pluginDir, 'dist/manifest.js'));
const { default: liveWorkflowPolicy } = await import(
  join(pluginDir, 'agent/tasks/live-workflow-policy.ts')
);
const { admitReview } = await import(join(pluginDir, 'agent/tasks/review/review-admission.ts'));
const { default: resolvePullRequestRecipients } = await import(
  join(pluginDir, 'channels/github/pull-request-recipients.ts')
);

const loaded = await loadManifest({ workspaceDir });
assert.equal(loaded.status, 'loaded', JSON.stringify(loaded.diagnostics));
const { manifest } = loaded;
const policy = manifest.github.notifications;
const { issueAssignment, reviewRequest } = policy;
assert.equal(issueAssignment.mode, 'auto');

// Substitute provider identities without making a GitHub request or activating intake.
const user = (login) => ({ login, nodeId: `U_fixture_${login}`, type: 'User' });
issueAssignment.allowed = issueAssignment.allowed.map(({ login }) => user(login));
reviewRequest.allowed = reviewRequest.allowed.map(({ login }) => user(login));
const recipients = issueAssignment.pullRequest.recipients.map((recipient) =>
  'source' in recipient ? recipient : { ...recipient, ...user(recipient.login) },
);

const receiver = user('pirog');
const repository = {
  nodeId: 'R_fixture',
  databaseId: 1,
  owner: receiver,
  name: 'me',
  archived: false,
  disabled: false,
};
const actors = [
  { login: 'pirog', assigns: true, requestsReview: false },
  { login: 'tanaabot', assigns: true, requestsReview: false },
  { login: 'emoriwan', assigns: true, requestsReview: true },
  { login: '5acredflame', assigns: true, requestsReview: false },
  { login: 'smutlord', assigns: false, requestsReview: true },
  { login: 'unlisted', assigns: false, requestsReview: false },
];

for (const { login, assigns } of actors) {
  const assignment = { repository, assignment: { actor: user(login) } };
  assert.equal(
    liveWorkflowPolicy(manifest, 'codex', assignment),
    assigns ? undefined : 'assigner-not-approved',
    `issue assignment from ${login}`,
  );
}

assert.deepEqual(
  resolvePullRequestRecipients(recipients, user('emoriwan')).reviewers.map(({ login }) => login),
  ['5acredflame'],
);

const item = {
  itemType: 'pull-request',
  state: 'open',
  nodeId: 'PR_fixture',
  databaseId: 2,
  number: 3,
  pullRequest: {
    author: user('pr-author'),
    baseRepositoryNodeId: repository.nodeId,
    headSha: 'a'.repeat(40),
    baseRef: 'main',
    merged: false,
  },
};
const now = Date.parse('2026-12-01T12:00:00Z');
for (const { login, requestsReview } of actors) {
  const request = {
    event: 'review_requested',
    nodeId: `RRE_fixture_${login}`,
    databaseId: 4,
    createdAt: new Date(now).toISOString(),
    requester: user(login),
    reviewer: receiver,
  };
  const admit = () =>
    admitReview({
      scope: 'me-ci',
      workspaceDir,
      agentId: manifest.agent.id,
      identity: receiver,
      repository,
      item,
      policy,
      request,
      now,
    });
  if (requestsReview) {
    assert.equal(admit().origin.requester.login, login);
  } else {
    assert.throws(
      admit,
      { message: 'review-request-requester-unapproved' },
      `request from ${login}`,
    );
  }
}
