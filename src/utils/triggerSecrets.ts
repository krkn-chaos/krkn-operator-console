import type { StudioWorkflow } from '../types/api';

/**
 * Trigger input variables whose values are bearer tokens (HTTP and Prometheus
 * authentication). Workflows shared publicly must never persist values for
 * them: every reader of a public workflow receives the stored graph and
 * studio layout, so the tokens would be recoverable.
 *
 * Mirrors the operator's secretTriggerEnvVars (pkg/workflows/secret_trigger_values.go);
 * keep both lists in sync.
 */
export const SECRET_TRIGGER_FIELDS = ['TRIGGER_HTTP_BEARER_TOKEN', 'TRIGGER_PROM_TOKEN'] as const;

/**
 * Returns the first secret trigger field carrying a non-empty value anywhere
 * in the workflow, or null when no secret values are present.
 */
export function findSecretTriggerValue(workflow: StudioWorkflow): string | null {
  for (const node of workflow.nodes) {
    if (node.nodeType !== 'trigger') continue;
    const values = node.config?.scenarioFormValues;
    if (!values) continue;
    for (const field of SECRET_TRIGGER_FIELDS) {
      const value = values[field];
      if (value !== undefined && value !== null && String(value).trim() !== '') {
        return field;
      }
    }
  }
  return null;
}
