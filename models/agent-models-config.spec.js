import assert from 'node:assert/strict';

import agentModelsConfig from './agent-models-config.js';
import validateAgentModels from './validate-agent-models.js';

describe('models/agent-models-config', () => {
  it('should project only a default pair without mutation or task-time xhigh justification', () => {
    const models = { default: { model: 'openai/future-model', effort: 'xhigh' } };
    const before = structuredClone(models);
    assert.deepEqual(agentModelsConfig(models), {
      model: 'future-model',
      model_reasoning_effort: 'xhigh',
    });
    assert.deepEqual(models, before);
  });

  for (const [label, models] of [
    ['missing models', undefined],
    ['missing default', {}],
    [
      'incomplete tiers',
      {
        default: { model: 'openai/example', effort: 'high' },
        low: { model: 'openai/example', effort: 'medium' },
      },
    ],
    ['unknown profile', { default: { model: 'openai/example', effort: 'high' }, extra: {} }],
    ['unqualified model', { default: { model: 'example', effort: 'high' } }],
    ['malformed model', { default: { model: 'openai/model with spaces', effort: 'high' } }],
    ['unsupported automatic effort', { default: { model: 'openai/example', effort: 'ultra' } }],
    [
      'old configured reason',
      { default: { model: 'openai/example', effort: 'xhigh', reason: 'old schema' } },
    ],
  ]) {
    it(`should reject ${label}`, () => {
      assert.throws(() => validateAgentModels(models));
    });
  }

  it('should reject an unsupported Codex provider without substituting a model', () => {
    assert.throws(
      () => agentModelsConfig({ default: { model: 'other/model', effort: 'high' } }),
      /openai provider/,
    );
  });
});
