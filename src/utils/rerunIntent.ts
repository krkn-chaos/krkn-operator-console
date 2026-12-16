import type { JobConfigResponse, RerunIntent, ScenarioRunState } from '../types/api';

/** Build the state handoff used when a scenario run is replayed from its saved configuration. */
export function buildRerunIntent(
  config: JobConfigResponse,
  run: Pick<ScenarioRunState, 'scenarioName' | 'registryName' | 'resiliencyScoreEnabled' | 'resiliencyScoreBaseline'>,
): RerunIntent {
  const clusters = Object.entries(config.targetClusters).flatMap(
    ([operatorName, clusterNames]) => clusterNames.map(clusterName => ({ operatorName, clusterName })),
  );
  const scoreEnabled = config.resiliencyScoreEnabled ?? run.resiliencyScoreEnabled;
  const scoreBaseline = config.resiliencyScoreBaseline ?? run.resiliencyScoreBaseline;

  return {
    scenario: config.scenario ?? {
      name: config.scenarioName ?? run.scenarioName,
      private: Boolean(run.registryName),
      ...(run.registryName ? { registryName: run.registryName } : {}),
    },
    clusters,
    environment: config.environment,
    kubeconfigPath: config.kubeconfigPath,
    ...(config.cloudCredentialRef ? { cloudCredentialRef: config.cloudCredentialRef } : {}),
    categories: config.categories,
    workspace: config.workspace,
    rollbackEnabled: config.rollbackEnabled,
    ...(scoreEnabled ? {
      resiliencyScoreEnabled: true,
      ...(scoreBaseline !== undefined ? { resiliencyScoreBaseline: scoreBaseline } : {}),
    } : {}),
    ...(config.fileReferences?.length ? { fileReferences: config.fileReferences } : {}),
    // Keep the replayed run's retry setting instead of resetting to the
    // wizard default; absent on payloads from older backends.
    maxRetries: config.maxRetries,
  };
}
