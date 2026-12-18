/**
 * Resolve where a workflow's resiliency alerts file must be mounted.
 *
 * Kept out of RunWorkflowModal so the component module exports only components
 * (react-refresh) and the resolution can be unit tested on its own.
 */

import { operatorApi } from '../services';
import type { ScenariosRequest, ScenarioField, StudioNode } from '../types/api';

/** Scenario variable whose file field defines where the alerts file is mounted. */
const ALERTS_PATH_VARIABLE = 'ALERTS_PATH';

export type AlertsMountPathResolution = { mountPath: string } | { error: string };

/**
 * Resolve the container path the resiliency alerts file must be mounted at.
 *
 * The workflow-level resiliency file supersedes any per-node alerts selection:
 * the scenario schema's ALERTS_PATH file field defines where the alerts file
 * lives (its mount_path), the same path managed-file selections use. Every
 * scenario in the workflow must agree on it, because a graph run carries one
 * resiliency mount path and the controller matches it against node volumes to
 * decide where RESILIENCY_FILE points.
 *
 * @example
 * ```ts
 * const resolution = await resolveAlertsMountPath(workflow.nodes);
 * if ('error' in resolution) showError('Cannot run workflow', resolution.error);
 * else headers['X-Resiliency-Mount-Path'] = resolution.mountPath;
 * ```
 */
export async function resolveAlertsMountPath(nodes: StudioNode[]): Promise<AlertsMountPathResolution> {
  const scenarios = new Map<string, { name: string; request: ScenariosRequest }>();
  for (const node of nodes) {
    const config = node.config;
    if (node.status !== 'configured' || !config) continue;
    if (node.nodeType === 'trigger' || config.nodeType === 'trigger') continue;
    if (!config.scenarioName) continue;
    const key = `${config.registryType}|${config.registryConfig?.registryName ?? ''}|${config.scenarioName}`;
    if (!scenarios.has(key)) {
      scenarios.set(key, { name: config.scenarioName, request: config.registryConfig ?? {} });
    }
  }

  // Mount path -> scenarios that declare it, so a mismatch can name both sides.
  const paths = new Map<string, string[]>();
  for (const { name, request } of scenarios.values()) {
    let fields: ScenarioField[];
    try {
      const [detail, globals] = await Promise.all([
        operatorApi.getScenarioDetail(name, request),
        // Globals are optional metadata; the scenario detail alone can suffice.
        operatorApi.getScenarioGlobals(name, request).catch(() => null),
      ]);
      fields = [...(detail.fields ?? []), ...(globals?.fields ?? [])];
    } catch (error) {
      return {
        error: `Could not load scenario "${name}" to resolve the alerts file mount path: ${error instanceof Error ? error.message : 'unknown error'}`,
      };
    }

    const alertsField = fields.find(
      (field) => field.variable?.toUpperCase() === ALERTS_PATH_VARIABLE && Boolean(field.mount_path),
    );
    const mountPath = alertsField?.mount_path;
    if (mountPath) {
      paths.set(mountPath, [...(paths.get(mountPath) ?? []), name]);
    }
  }

  if (paths.size === 0) {
    return {
      error: 'The selected scenarios do not define an ALERTS_PATH mount path, so the resiliency alerts file cannot be mounted.',
    };
  }
  if (paths.size > 1) {
    const details = [...paths.entries()].map(([path, names]) => `${names.join(', ')} -> ${path}`).join('; ');
    return {
      error: `Scenarios mount ALERTS_PATH at different paths (${details}). Resiliency scoring requires one alerts mount path for the whole workflow.`,
    };
  }
  return { mountPath: [...paths.keys()][0] };
}
