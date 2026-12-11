import { useCallback, useEffect, useRef, useState } from 'react';
import { operatorApi } from '../services/operatorApi';
import type { ScenarioField, ScenarioFormValues, SelectedCluster } from '../types/api';
import { isApiError } from '../utils/apiClient';
import { clusterOptionQueryKey, discoverClusterOptions, getClusterOptionSource, type ClusterFieldOptionState } from '../utils/clusterParameterOptions';

interface ClusterParameterOptionsArgs {
  uuid: string | null;
  clusters: SelectedCluster[];
  scenarioName: string;
  scenarioFields: ScenarioField[];
  globalFields: ScenarioField[];
  scenarioValues: ScenarioFormValues | null;
  globalValues: ScenarioFormValues | null;
  active: boolean;
}

export function useClusterParameterOptions({
  uuid, clusters, scenarioName, scenarioFields, globalFields,
  scenarioValues, globalValues, active,
}: ClusterParameterOptionsArgs) {
  const [queryStates, setQueryStates] = useState<Record<string, ClusterFieldOptionState>>({});
  const pending = useRef(new Map<string, Promise<void>>());
  const listCache = useRef<Parameters<typeof discoverClusterOptions>[0]['cache']>(new Map());
  const fieldValue = useCallback((variable: string): string => {
    const scenarioField = scenarioFields.find((field) => field.variable === variable);
    const globalField = globalFields.find((field) => field.variable === variable);
    if (scenarioField) return String(scenarioValues?.[variable] ?? scenarioField.default ?? '');
    if (globalField) return String(globalValues?.[variable] ?? globalField.default ?? '');
    return String(scenarioValues?.[variable] ?? globalValues?.[variable] ?? '');
  }, [scenarioFields, globalFields, scenarioValues, globalValues]);

  const podLabelValues = (marker: string) => [...scenarioFields, ...globalFields]
    .filter((field) => field.cluster_object?.source === marker)
    .map((field) => fieldValue(field.variable).trim()).filter(Boolean);
  const includedPodLabels = podLabelValues('pod_label_selector');
  const excludedPodLabels = podLabelValues('pod_label_selector_exclude');
  const hasPodLabelConflict = excludedPodLabels.some((label) => includedPodLabels.includes(label));

  const getQuery = useCallback((variable: string, global: boolean) => {
    const field = (global ? globalFields : scenarioFields).find((candidate) => candidate.variable === variable);
    if (!field) return null;
    const values = { ...globalValues, ...scenarioValues };
    if (field.cluster_object?.kind_variable) {
      values[field.cluster_object.kind_variable] = fieldValue(field.cluster_object.kind_variable);
    }
    const source = getClusterOptionSource(scenarioName, field, values);
    if (!source) return null;
    let namespaceExpression = source.namespaceVariable ? fieldValue(source.namespaceVariable) : '';
    if (scenarioName === 'vmi-outage' && variable === 'GUEST_PING_POD') {
      namespaceExpression = namespaceExpression.trim() || fieldValue('NAMESPACE').trim();
      if (!namespaceExpression) return null;
    }
    const podName = source.parentVariable ? fieldValue(source.parentVariable) : '';
    return {
      source,
      key: clusterOptionQueryKey(uuid ?? '', clusters, source, namespaceExpression, podName),
      namespaceExpression,
      podName,
    };
  }, [uuid, clusters, scenarioName, scenarioFields, globalFields, scenarioValues, globalValues, fieldValue]);

  const getFieldStates = (fields: ScenarioField[], global: boolean): Record<string, ClusterFieldOptionState> => {
    const result: Record<string, ClusterFieldOptionState> = {};
    for (const field of fields) {
      const query = getQuery(field.variable, global);
      if (!query) continue;
      const state = queryStates[query.key] ?? { options: [], status: 'idle' as const };
      const podLabel = query.source.resource === 'pods' && query.source.selection === 'label';
      const omitted = field.cluster_object?.source === 'pod_label_selector_exclude' ? includedPodLabels
        : field.cluster_object?.source === 'pod_label_selector' ? excludedPodLabels : [];
      result[field.variable] = {
        ...state,
        options: state.options.filter((option) => !omitted.includes(option)),
        clearable: podLabel,
        selectionMode: query.source.selectionMode ?? 'single',
      };
    }
    return result;
  };

  const loadOptions = useCallback((variable: string, global = false, automatic = false) => {
    if (!uuid || clusters.length === 0) return;
    const query = getQuery(variable, global);
    if (!query || pending.current.has(query.key)) return;
    if (automatic && queryStates[query.key]) return;

    setQueryStates((previous) => ({
      ...previous, [query.key]: { options: previous[query.key]?.options ?? [], status: 'loading' },
    }));
    const request = discoverClusterOptions({
      uuid, clusters, source: query.source, namespaceExpression: query.namespaceExpression, podName: query.podName,
      cache: listCache.current, refresh: !automatic && Boolean(queryStates[query.key]),
      listResources: (cluster, resource, namespace, allNamespaces) => operatorApi.getClusterResources({
        clusterName: cluster.clusterName, operatorName: cluster.operatorName, uuid,
        resource, namespace, allNamespaces,
      }),
    }).then((options) => {
      setQueryStates((previous) => ({ ...previous, [query.key]: { options, status: 'ready' } }));
    }).catch((error: unknown) => {
      const status = isApiError(error) ? error.status : 0;
      setQueryStates((previous) => ({ ...previous, [query.key]: {
        options: [], status: 'error',
        error: status === 403
          ? 'Permission denied while loading cluster options.'
          : status === 404
            ? 'Target or provider unavailable.'
            : status === 502 || status === 504
              ? 'Cluster resource lookup failed while loading options.'
              : 'Unable to load cluster options.',
      } }));
    }).finally(() => pending.current.delete(query.key));
    pending.current.set(query.key, request);
  }, [uuid, clusters, getQuery, queryStates]);

  useEffect(() => {
    if (!active || !uuid || clusters.length === 0) return;
    const fields = [
      ...scenarioFields.map((field) => ({ field, global: false })),
      ...globalFields.map((field) => ({ field, global: true })),
    ];
    const timer = window.setTimeout(() => {
      for (const { field, global } of fields) {
        const source = getQuery(field.variable, global)?.source;
        if (!source || source.namespaced) continue;
        loadOptions(field.variable, global, true);
      }
    }, 200);
    return () => window.clearTimeout(timer);
  }, [active, uuid, clusters, scenarioFields, globalFields, getQuery, loadOptions]);

  return {
    scenarioOptions: getFieldStates(scenarioFields, false),
    globalOptions: getFieldStates(globalFields, true),
    hasPodLabelConflict,
    loadOptions,
  };
}
