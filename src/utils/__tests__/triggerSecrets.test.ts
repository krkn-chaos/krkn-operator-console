import { describe, it, expect } from 'vitest';
import { findSecretTriggerValue, SECRET_TRIGGER_FIELDS } from '../triggerSecrets';
import type { StudioWorkflow } from '../../types/api';

function workflowWithTriggerNode(values: Record<string, string> | undefined): StudioWorkflow {
  return {
    nodes: [
      {
        nodeId: 'wait-for-trigger',
        status: 'configured',
        nodeType: 'trigger',
        position: { x: 100, y: 200 },
        ...(values !== undefined
          ? {
              config: {
                registryType: 'public',
                registryConfig: {},
                scenarioName: 'trigger',
                scenarioImage: 'quay.io/krkn-chaos/krkn-hub-multiarch:trigger',
                scenarioFormValues: values,
              },
            }
          : {}),
      },
    ],
    edges: [],
    nextNodeNumber: 2,
  } as StudioWorkflow;
}

describe('findSecretTriggerValue', () => {
  it('detects HTTP bearer tokens in trigger nodes', () => {
    expect(findSecretTriggerValue(workflowWithTriggerNode({ TRIGGER_HTTP_BEARER_TOKEN: 'secret-token' })))
      .toBe('TRIGGER_HTTP_BEARER_TOKEN');
  });

  it('detects Prometheus tokens in trigger nodes', () => {
    expect(findSecretTriggerValue(workflowWithTriggerNode({ TRIGGER_PROM_TOKEN: 'secret-token' })))
      .toBe('TRIGGER_PROM_TOKEN');
  });

  it('ignores non-secret trigger values', () => {
    expect(findSecretTriggerValue(workflowWithTriggerNode({ TRIGGER_COMMAND: 'oc get ns' }))).toBeNull();
  });

  it('ignores empty and whitespace-only secret values', () => {
    expect(findSecretTriggerValue(workflowWithTriggerNode({ TRIGGER_PROM_TOKEN: '   ' }))).toBeNull();
    expect(findSecretTriggerValue(workflowWithTriggerNode({ TRIGGER_HTTP_BEARER_TOKEN: '' }))).toBeNull();
  });

  it('ignores unconfigured nodes and non-trigger nodes', () => {
    expect(findSecretTriggerValue(workflowWithTriggerNode(undefined))).toBeNull();

    const scenarioWorkflow = {
      nodes: [
        {
          nodeId: 'node-1',
          status: 'configured',
          config: {
            scenarioFormValues: { TRIGGER_PROM_TOKEN: 'secret-token' },
          },
        },
      ],
      edges: [],
      nextNodeNumber: 2,
    } as unknown as StudioWorkflow;
    expect(findSecretTriggerValue(scenarioWorkflow)).toBeNull();
  });

  it('tracks the operator-side secret variable list', () => {
    // Keep in sync with pkg/workflows/secret_trigger_values.go.
    expect(SECRET_TRIGGER_FIELDS).toEqual(['TRIGGER_HTTP_BEARER_TOKEN', 'TRIGGER_PROM_TOKEN']);
  });
});
