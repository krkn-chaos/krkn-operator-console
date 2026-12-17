import { describe, expect, it } from 'vitest';
import { buildRerunIntent } from './rerunIntent';
import type { JobConfigResponse, ScenarioRunState } from '../types/api';

describe('buildRerunIntent', () => {
  const baseConfig: JobConfigResponse = {
    targetRequestId: 'target', targetClusters: { provider: ['cluster'] },
    scenario: { name: 'pod-scenarios', private: false },
    kubeconfigPath: '/home/krkn/.kube/config', environment: {},
  };

  it('retains the pinned workspace and PVC identities for replay', () => {
    const workspace = { name: 'shared', workspaceUid: 'workspace-uid', claimUid: 'pvc-uid' };
    const config: JobConfigResponse = {
      targetRequestId: 'target', targetClusters: { provider: ['cluster'] },
      scenario: { name: 'pod-scenarios', private: false },
      kubeconfigPath: '/home/krkn/.kube/config', environment: {}, workspace, rollbackEnabled: true,
    };
    const run = { scenarioName: 'pod-scenarios' } as ScenarioRunState;

    expect(buildRerunIntent(config, run).workspace).toEqual(workspace);
    expect(buildRerunIntent(config, run).rollbackEnabled).toBe(true);
  });

  it.each([75, 0])('restores score settings from replay config with baseline %s', (baseline) => {
    const config = {
      ...baseConfig,
      resiliencyScoreEnabled: true,
      resiliencyScoreBaseline: baseline,
    } satisfies JobConfigResponse;

    expect(buildRerunIntent(config, { scenarioName: 'pod-scenarios' })).toMatchObject({
      resiliencyScoreEnabled: true,
      resiliencyScoreBaseline: baseline,
    });
  });

  it('uses run score settings when replay config omits them', () => {
    const run = { scenarioName: 'pod-scenarios', resiliencyScoreEnabled: true, resiliencyScoreBaseline: 0 };

    expect(buildRerunIntent(baseConfig, run)).toMatchObject({
      resiliencyScoreEnabled: true,
      resiliencyScoreBaseline: 0,
    });
  });

  it('uses explicit disabled scoring from config over stale run data', () => {
    const config = { ...baseConfig, resiliencyScoreEnabled: false } satisfies JobConfigResponse;
    const run = { scenarioName: 'pod-scenarios', resiliencyScoreEnabled: true, resiliencyScoreBaseline: 75 };

    const intent = buildRerunIntent(config, run);
    expect(intent).not.toHaveProperty('resiliencyScoreEnabled');
    expect(intent).not.toHaveProperty('resiliencyScoreBaseline');
  });

  it('carries managed-file references so replay can restore selections', () => {
    const config: JobConfigResponse = {
      targetRequestId: 'target', targetClusters: { provider: ['cluster'] },
      scenario: { name: 'pod-scenarios', private: false },
      kubeconfigPath: '/home/krkn/.kube/config', environment: {},
      fileReferences: [{ fileId: 'alerts-file', mountPath: '/home/krkn/alerts.yaml' }],
    };
    const run = { scenarioName: 'pod-scenarios' } as ScenarioRunState;

    expect(buildRerunIntent(config, run).fileReferences).toEqual([
      { fileId: 'alerts-file', mountPath: '/home/krkn/alerts.yaml' },
    ]);
  });

  it('omits managed-file references when the original run had none', () => {
    const config: JobConfigResponse = {
      targetRequestId: 'target', targetClusters: { provider: ['cluster'] },
      scenario: { name: 'pod-scenarios', private: false },
      kubeconfigPath: '/home/krkn/.kube/config', environment: {},
    };
    const run = { scenarioName: 'pod-scenarios' } as ScenarioRunState;

    expect(buildRerunIntent(config, run).fileReferences).toBeUndefined();
  });

  it('keeps the replayed run maxRetries instead of the wizard default', () => {
    const config: JobConfigResponse = {
      targetRequestId: 'target', targetClusters: { provider: ['cluster'] },
      scenario: { name: 'pod-scenarios', private: false },
      kubeconfigPath: '/home/krkn/.kube/config', environment: {}, maxRetries: 5,
    };
    const run = { scenarioName: 'pod-scenarios' } as ScenarioRunState;

    expect(buildRerunIntent(config, run).maxRetries).toBe(5);
  });

  it('leaves maxRetries unset for payloads from older backends', () => {
    const config: JobConfigResponse = {
      targetRequestId: 'target', targetClusters: { provider: ['cluster'] },
      scenario: { name: 'pod-scenarios', private: false },
      kubeconfigPath: '/home/krkn/.kube/config', environment: {},
    };
    const run = { scenarioName: 'pod-scenarios' } as ScenarioRunState;

    expect(buildRerunIntent(config, run).maxRetries).toBeUndefined();
  });
});
