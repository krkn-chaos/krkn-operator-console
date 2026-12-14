import type { ClusterResourceName, ClusterResourcesResponse, ScenarioField, ScenarioFormValues, SelectedCluster } from '../types/api';

type ClusterRef = Pick<SelectedCluster, 'operatorName' | 'clusterName'>;

type Resource = ClusterResourceName;
type Selection = 'name' | 'label' | 'container' | 'pod_selector';
const LIST_CACHE_TTL_MS = 30_000;

export interface ClusterFieldOptionState {
  options: string[];
  status: 'idle' | 'loading' | 'ready' | 'error';
  error?: string;
  selectionMode?: 'single' | 'comma' | 'list' | 'bracket_list' | 'brace_map';
  clearable?: boolean;
}

export interface ClusterOptionSource {
  resource: Resource;
  selection: Selection;
  namespaced: boolean;
  namespacePattern?: boolean;
  selectionMode?: 'comma' | 'list' | 'bracket_list' | 'brace_map';
  namespaceVariable?: string;
  parentVariable?: string;
  validator?: string;
}

type KubeItem = ClusterResourcesResponse['items'][number];
type KubeList = ClusterResourcesResponse;

export type ClusterResourceReader = (
  cluster: ClusterRef, resource: Resource, namespace?: string, allNamespaces?: boolean,
) => Promise<KubeList>;

const resources: Record<string, Resource> = {
  namespace: 'namespaces', node: 'nodes', pod: 'pods', service: 'services',
  pvc: 'pvcs', vmi: 'vmi', service_account: 'serviceaccounts',
};
const namespacedResources = new Set<Resource>(['pods', 'services', 'pvcs', 'vmi', 'serviceaccounts']);

/**
 * Finds discovery resource and selection mode for a string field. Returns null
 * when field has no supported cluster lookup or is secret.
 *
 * @example
 * const field: ScenarioField = {
 *   name: 'pod-name', variable: 'POD_NAME', short_description: 'Pod name',
 *   description: '', type: 'string', required: false, cluster_object: { source: 'pod_name' },
 * };
 * const source = getClusterOptionSource('pod-scenarios', field, {});
 * if (source === null) throw new Error('POD_NAME has no discovery source');
 * console.log(source); // { resource: 'pods', selection: 'name', namespaced: true }
 */
export function getClusterOptionSource(
  scenarioName: string,
  field: ScenarioField,
  values: ScenarioFormValues,
): ClusterOptionSource | null {
  if (field.type !== 'string' || field.secret || !field.cluster_object) return null;

  const metadata = field.cluster_object;
  const marker = metadata.source;
  let kind: string;
  let selection: Selection;
  if (marker === 'pod_container_name') {
    kind = 'pod';
    selection = 'container';
  } else if (marker === 'service_pod_selector') {
    kind = 'service';
    selection = 'pod_selector';
  } else if (marker === 'object_name' || marker === 'object_label_selector') {
    kind = String(values[metadata.kind_variable ?? ''] ?? '').toLowerCase();
    selection = marker === 'object_name' ? 'name' : 'label';
  } else {
    const match = /^(namespace|node|pod|service|pvc|vmi|service_account)_(name|label_selector)(?:_exclude)?$/.exec(marker);
    if (!match) return null;
    kind = match[1];
    selection = match[2] === 'name' ? 'name' : 'label';
  }
  const resource = resources[kind];
  if (!resource) return null;
  if (field.validator) {
    try { new RegExp(field.validator); } catch { return null; }
  }
  const format = metadata.format;
  const namespaceVariable = metadata.namespace_variable ?? (namespacedResources.has(resource) ? 'NAMESPACE' : undefined);
  const namespacePattern = scenarioName === 'pod-scenarios'
    && namespaceVariable === 'NAMESPACE'
    && (marker === 'pod_label_selector' || marker === 'pod_label_selector_exclude');
  return {
    resource, selection, namespaced: namespacedResources.has(resource),
    ...(namespacePattern && { namespacePattern: true }),
    ...(format && format !== 'single' && { selectionMode: format }),
    ...(namespaceVariable && { namespaceVariable }),
    ...(metadata.parent_variable && { parentVariable: metadata.parent_variable }),
    ...(field.validator && { validator: field.validator }),
  };
}

export function clusterOptionQueryKey(
  uuid: string,
  clusters: ClusterRef[],
  source: ClusterOptionSource,
  namespaceExpression: string,
  podName: string,
): string {
  return JSON.stringify([
    uuid, clusters.map(({ operatorName, clusterName }) => [operatorName, clusterName]).sort(([aProvider, aName], [bProvider, bName]) =>
      aProvider.localeCompare(bProvider) || aName.localeCompare(bName)), source.resource, source.selection,
    source.namespaced ? namespaceExpression : '', source.namespacePattern ?? false,
    source.selection === 'container' ? podName : '',
    source.selectionMode ?? '', source.validator ?? '',
  ]);
}

function optionValues(items: KubeItem[], source: ClusterOptionSource, podName: string): string[] {
  if (source.selection === 'name') {
    return items.map((item) => item.metadata?.name).filter((name): name is string => Boolean(name));
  }
  if (source.selection === 'container') {
    const selectedPods = new Set(podName.replace(/^\s*\[/, '').replace(/\]\s*$/, '')
      .split(',').map((name) => name.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean));
    return items
      .filter((item) => selectedPods.size === 0 || selectedPods.has(item.metadata?.name ?? ''))
      .flatMap((item) => item.spec?.containers?.map((container) => container.name).filter((name): name is string => Boolean(name)) ?? []);
  }
  if (source.selection === 'pod_selector') {
    return items.flatMap((item) => Object.entries(item.spec?.selector ?? {}).map(([key, value]) => value ? `${key}=${value}` : key));
  }
  return items.flatMap((item) => Object.entries(item.metadata?.labels ?? {}).flatMap(([key, value]) => {
    if (source.selectionMode === 'brace_map') return value ? [`{${key}: ${value}}`] : [];
    if (source.resource === 'nodes' && value === '') return [key];
    return value ? [`${key}=${value}`] : [key];
  }));
}

function matchingNamespaces(names: string[], expression: string, matchFromStart = false): string[] {
  if (!expression || (!matchFromStart && expression === '*')) return names;
  if (!matchFromStart && names.includes(expression)) return [expression];
  try {
    const pattern = new RegExp(expression);
    return names.filter((name) => matchFromStart ? pattern.exec(name)?.index === 0 : pattern.test(name));
  } catch {
    throw new Error('Invalid namespace pattern; enter a namespace or valid regex.');
  }
}

/**
 * Lists matching resource names shared by every selected cluster. Namespace
 * expression can be exact name or regex. Cache successful lists for 30 seconds; refresh
 * bypasses cached results.
 * Rejects on command failure, invalid list response, or invalid namespace regex.
 *
 * @example
 * import { operatorApi } from '../services/operatorApi';
 *
 * const uuid = 'target-uuid';
 * const field: ScenarioField = {
 *   name: 'pod-name', variable: 'POD_NAME', short_description: 'Pod name',
 *   description: '', type: 'string', required: false, cluster_object: { source: 'pod_name' },
 * };
 * const source = getClusterOptionSource('pod-scenarios', field, {});
 * if (source === null) throw new Error('POD_NAME has no discovery source');
 * const clusterNames = ['workload'];
 * const clusters = clusterNames.map((clusterName) => ({ operatorName: 'krkn-operator', clusterName }));
 * const cache = new Map();
 * const options: string[] = await discoverClusterOptions({
 *   uuid, clusters, source, namespaceExpression: 'default',
 *   listResources: (cluster, resource, namespace, allNamespaces) => operatorApi.getClusterResources({
 *     uuid, clusterName: cluster.clusterName, operatorName: cluster.operatorName,
 *     resource, namespace, allNamespaces,
 *   }),
 *   cache,
 * });
 * console.log(options); // e.g. ['web-0', 'web-1']
 */
export async function discoverClusterOptions({
  uuid,
  clusters,
  source,
  namespaceExpression = '',
  podName = '',
  listResources,
  cache,
  refresh = false,
}: {
  uuid: string;
  clusters: ClusterRef[];
  source: ClusterOptionSource;
  namespaceExpression?: string;
  podName?: string;
  listResources: ClusterResourceReader;
  cache: Map<string, Promise<KubeList>>;
  refresh?: boolean;
}): Promise<string[]> {
  if (!uuid || clusters.length === 0) return [];

  const getList = (cluster: ClusterRef, resource: Resource, namespace?: string, allNamespaces = false): Promise<KubeList> => {
    const cacheKey = JSON.stringify([uuid, cluster.operatorName, cluster.clusterName, resource, namespace ?? '', allNamespaces]);
    const cached = cache.get(cacheKey);
    if (cached && !refresh) return cached;
    const request = listResources(cluster, resource, namespace, allNamespaces).then((list) => {
      if (!Array.isArray(list.items)) throw new Error(`Invalid ${resource} response from ${cluster.clusterName}`);
      return list;
    });
    cache.set(cacheKey, request);
    void request.then(
      () => setTimeout(() => {
        if (cache.get(cacheKey) === request) cache.delete(cacheKey);
      }, LIST_CACHE_TTL_MS),
      () => { if (cache.get(cacheKey) === request) cache.delete(cacheKey); },
    );
    return request;
  };

  const exactNamespace = !source.namespacePattern && /^[a-z0-9](?:[-a-z0-9]*[a-z0-9])?$/.test(namespaceExpression)
    ? namespaceExpression : null;
  let namespaces: string[] = [];
  if (source.namespaced) {
    if (exactNamespace) {
      namespaces = [exactNamespace];
    } else {
      const perClusterNamespaces = await Promise.all(clusters.map(async (cluster) =>
        new Set(optionValues((await getList(cluster, 'namespaces')).items,
          { resource: 'namespaces', selection: 'name', namespaced: false }, '')),
      ));
      const commonNamespaces = [...perClusterNamespaces[0]].filter((name) =>
        perClusterNamespaces.every((candidate) => candidate.has(name)),
      );
      namespaces = matchingNamespaces(commonNamespaces, namespaceExpression, source.namespacePattern);
    }
  }

  if (source.namespaced && namespaces.length === 0) return [];
  const namespaceSet = new Set(namespaces);
  const perClusterOptions = await Promise.all(clusters.map(async (cluster) => {
    const list = await getList(cluster, source.resource, source.namespaced ? exactNamespace ?? undefined : undefined,
      source.namespaced && !exactNamespace);
    const items = source.namespaced && !exactNamespace
      ? list.items.filter((item) => namespaceSet.has(item.metadata?.namespace ?? ''))
      : list.items;
    return new Set(optionValues(items, source, podName));
  }));
  const validator = source.validator ? new RegExp(source.validator) : null;
  return [...perClusterOptions[0]].filter((value) =>
    perClusterOptions.every((options) => options.has(value)) && (!validator || validator.test(value)),
  ).sort();
}
