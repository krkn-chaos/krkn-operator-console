import { describe, expect, it, vi } from 'vitest';
import { clusterOptionQueryKey, discoverClusterOptions, getClusterOptionSource } from './clusterParameterOptions';
import type { ClusterObjectMetadata, StringField } from '../types/api';
import scenarioGlobals from '../../misc/scenario_globals.json';
import nodeScenario from '../../misc/scenario_detail.json';

const field = (variable: string): StringField => ({
  name: variable.toLowerCase(), variable, short_description: variable,
  description: '', type: 'string', required: false,
});
const marked = (variable: string, source: string, metadata: Omit<ClusterObjectMetadata, 'source'> = {}, extra: Partial<StringField> = {}): StringField =>
  ({ ...field(variable), ...extra, cluster_object: { source, ...metadata } });

describe('cluster parameter options', () => {
  it('uses nested metadata for kind, namespace default, and bracket serialization', () => {
    const target: StringField = {
      ...field('OBJECT_NAME'),
      cluster_object: { source: 'object_name', kind_variable: 'OBJECT_TYPE', format: 'bracket_list' },
    };
    expect(getClusterOptionSource('time-scenarios', target, { OBJECT_TYPE: 'pod' })).toMatchObject({
      resource: 'pods', namespaceVariable: 'NAMESPACE', selectionMode: 'bracket_list',
    });
    expect(getClusterOptionSource('time-scenarios', target, { OBJECT_TYPE: 'node' })).toMatchObject({
      resource: 'nodes', selectionMode: 'bracket_list',
    });
  });

  it('suggests brace-wrapped pod labels that pass the application-outage validator', async () => {
    const source = getClusterOptionSource('application-outages', marked('POD_SELECTOR', 'pod_label_selector', {
      format: 'brace_map',
      namespace_variable: 'NAMESPACE',
    }, { validator: '\\{[a-zA-Z0-9-_]+\\: [a-zA-Z0-9-_]+\\}' }), { NAMESPACE: 'team-a' });

    const options = await discoverClusterOptions({
      uuid: 'target-1', clusters: [{ operatorName: 'operator-a', clusterName: 'shared' }],
      source: source!, namespaceExpression: 'team-a', cache: new Map(),
      listResources: async () => ({ items: [{ metadata: {
        name: 'pod-a', namespace: 'team-a',
        labels: { app: 'foo', 'app.kubernetes.io/name': 'frontend', empty: '' },
      } }] }),
    });

    expect(options).toEqual(['{app: foo}']);
  });

  it('separates brace-map and plain label suggestion states', () => {
    const plain = getClusterOptionSource('', marked('POD_LABEL', 'pod_label_selector'), {})!;
    const braceMap = getClusterOptionSource('', marked('POD_SELECTOR', 'pod_label_selector', {
      format: 'brace_map',
    }), {})!;
    const key = (source: typeof plain) => clusterOptionQueryKey(
      'target-1', [{ operatorName: 'operator-a', clusterName: 'shared' }], source, 'team-a', '',
    );

    expect(key(braceMap)).not.toBe(key(plain));
  });

  it.each([
    ['POD_LABEL', 'pod_label_selector'],
    ['EXCLUDE_LABEL', 'pod_label_selector_exclude'],
  ])('treats a plain pod-scenario namespace pattern as a prefix for %s', async (variable, marker) => {
    const source = getClusterOptionSource('pod-scenarios', marked(variable, marker, {
      namespace_variable: 'NAMESPACE',
    }), {})!;
    const pods = [
      { metadata: { name: 'team-pod', namespace: 'team', labels: { app: 'team' } } },
      { metadata: { name: 'team-prod-pod', namespace: 'team-prod', labels: { app: 'team-prod' } } },
      { metadata: { name: 'other-pod', namespace: 'other-team', labels: { app: 'other' } } },
    ];
    const listResources = vi.fn(async (_cluster, resource: string, namespace?: string, allNamespaces?: boolean) => ({
      items: resource === 'namespaces'
        ? ['team', 'team-prod', 'other-team'].map((name) => ({ metadata: { name } }))
        : pods.filter((pod) => allNamespaces || pod.metadata.namespace === namespace),
    }));
    const options = await discoverClusterOptions({
      uuid: 'target-1', clusters: [{ operatorName: 'operator-a', clusterName: 'shared' }],
      source, namespaceExpression: 'team', listResources, cache: new Map(),
    });

    expect(options).toEqual(['app=team', 'app=team-prod']);
    expect(listResources).toHaveBeenCalledWith(
      { operatorName: 'operator-a', clusterName: 'shared' }, 'pods', undefined, true,
    );
  });

  it('separates pod-scenario pattern lookups from exact namespace lookups', () => {
    const label = marked('POD_LABEL', 'pod_label_selector', {
      namespace_variable: 'NAMESPACE',
    });
    const pattern = getClusterOptionSource('pod-scenarios', label, {})!;
    const exact = getClusterOptionSource('pod-network-chaos', label, {})!;
    const key = (source: typeof pattern) => clusterOptionQueryKey(
      'target-1', [{ operatorName: 'operator-a', clusterName: 'shared' }], source, 'team', '',
    );

    expect(key(pattern)).not.toBe(key(exact));
  });

  it('uses field metadata for arbitrary variable names and ignores unmarked familiar names', () => {
    expect(getClusterOptionSource('network-chaos', {
      ...field('CUSTOM_TARGET'), cluster_object: { source: 'node_label_selector' },
    }, {})).toEqual({ resource: 'nodes', selection: 'label', namespaced: false });
    expect(getClusterOptionSource('node-scenarios', field('NODE_NAME'), {})).toBeNull();
  });

  it('reads structured pod items without terminal command output', async () => {
    const listResources = vi.fn(async (_cluster, resource: string, _namespace?: string, _allNamespaces?: boolean) => ({
      items: resource === 'namespaces'
        ? [{ metadata: { name: 'team-a' } }]
        : [{ metadata: { name: 'pod-a', namespace: 'team-a', labels: { app: 'web' } } }],
    }));
    const source = getClusterOptionSource('pod-scenarios', marked('POD_LABEL', 'pod_label_selector'), {});

    const options = await discoverClusterOptions({
      uuid: 'target-1', clusters: [{ operatorName: 'operator-a', clusterName: 'shared' }], source: source!,
      namespaceExpression: 'team-.*', listResources, cache: new Map(),
    });

    expect(options).toEqual(['app=web']);
    expect(listResources).toHaveBeenCalledWith({ operatorName: 'operator-a', clusterName: 'shared' }, 'pods', undefined, true);
  });

  it('uses same resource reader for node names', async () => {
    const listResources = vi.fn(async () => ({ items: [{ metadata: { name: 'worker-a' } }] }));
    const source = getClusterOptionSource('node-scenarios', marked('NODE_NAME', 'node_name'), {});

    const options = await discoverClusterOptions({
      uuid: 'target-1', clusters: [{ operatorName: 'operator-a', clusterName: 'shared' }], source: source!,
      listResources, cache: new Map(),
    });

    expect(options).toEqual(['worker-a']);
    expect(listResources).toHaveBeenCalledWith({ operatorName: 'operator-a', clusterName: 'shared' }, 'nodes', undefined, false);
  });

  it('uses only options available in every selected cluster', async () => {
    const listResources = vi.fn(async (cluster: { clusterName: string }, resource: string) => {
      const names = resource === 'namespaces'
        ? cluster.clusterName === 'first' ? ['default', 'shared'] : ['shared', 'other']
        : cluster.clusterName === 'first' ? ['pod-a', 'pod-shared'] : ['pod-shared', 'pod-b'];
      return {
        items: names.map((name) => ({ metadata: {
          name, ...(resource === 'namespaces' ? {} : { namespace: 'shared' }),
        } })),
      };
    });
    const source = getClusterOptionSource('pod-scenarios', marked('POD_NAME', 'pod_name'), {});
    expect(source).not.toBeNull();
    const options = await discoverClusterOptions({
      uuid: 'test-uuid', clusters: [{ operatorName: 'provider', clusterName: 'first' }, { operatorName: 'provider', clusterName: 'second' }], source: source!,
      namespaceExpression: '.*', listResources, cache: new Map(),
    });
    expect(options).toEqual(['pod-shared']);
    expect(listResources).toHaveBeenCalledWith({ operatorName: 'provider', clusterName: 'first' }, 'pods', undefined, true);
    expect(listResources).not.toHaveBeenCalledWith({ operatorName: 'provider', clusterName: 'first' }, 'pods', 'default', false);
  });

  it('keeps same-name clusters from different providers distinct', async () => {
    const listResources = vi.fn(async (cluster: { operatorName: string }) => ({
      items: ['shared', cluster.operatorName].map((name) => ({ metadata: { name } })),
    }));
    const clusters = [
      { operatorName: 'provider-a', clusterName: 'same' },
      { operatorName: 'provider-b', clusterName: 'same' },
    ];
    const source = getClusterOptionSource('pod-scenarios', marked('NAMESPACE', 'namespace_name'), {});
    const options = await discoverClusterOptions({
      uuid: 'test-uuid', clusters, source: source!, listResources, cache: new Map(),
    });

    expect(options).toEqual(['shared']);
    expect(listResources).toHaveBeenCalledTimes(2);
  });

  it('queries an exact namespace without listing all namespaces', async () => {
    const listResources = vi.fn(async () => ({
      items: [{ metadata: { name: 'pod-a' } }],
    }));
    const source = getClusterOptionSource('pod-scenarios', marked('POD_NAME', 'pod_name'), {});

    const options = await discoverClusterOptions({
      uuid: 'test-uuid', clusters: [{ operatorName: 'provider', clusterName: 'first' }], source: source!,
      namespaceExpression: 'team-a', listResources, cache: new Map(),
    });

    expect(options).toEqual(['pod-a']);
    expect(listResources).toHaveBeenCalledTimes(1);
    expect(listResources).toHaveBeenCalledWith({ operatorName: 'provider', clusterName: 'first' }, 'pods', 'team-a', false);
  });

  it('lists each resource once across namespaces matching a regex', async () => {
    const listResources = vi.fn(async (_cluster: { clusterName: string }, resource: string) => ({
      items: resource === 'namespaces'
        ? ['openshift-a', 'openshift-b', 'default'].map((name) => ({ metadata: { name } }))
        : [
          { metadata: { name: 'pod-a', namespace: 'openshift-a' } },
          { metadata: { name: 'pod-b', namespace: 'openshift-b' } },
          { metadata: { name: 'other', namespace: 'default' } },
        ],
    }));
    const source = getClusterOptionSource('pod-scenarios', marked('POD_NAME', 'pod_name'), {});

    const options = await discoverClusterOptions({
      uuid: 'test-uuid', clusters: [{ operatorName: 'provider', clusterName: 'first' }], source: source!,
      namespaceExpression: 'openshift-.*', listResources, cache: new Map(),
    });

    expect(options).toEqual(['pod-a', 'pod-b']);
    expect(listResources).toHaveBeenCalledTimes(2);
    expect(listResources).toHaveBeenCalledWith({ operatorName: 'provider', clusterName: 'first' }, 'pods', undefined, true);
  });

  it('reuses resolved lists across namespace expressions until TTL and bypasses them on refresh', async () => {
    vi.useFakeTimers();
    try {
      const listResources = vi.fn(async (_cluster: { clusterName: string }, resource: string) => ({
        items: resource === 'namespaces'
          ? ['team-a', 'team-b'].map((name) => ({ metadata: { name } }))
          : [
            { metadata: { name: 'pod-a', namespace: 'team-a' } },
            { metadata: { name: 'pod-b', namespace: 'team-b' } },
          ],
      }));
    const source = getClusterOptionSource('pod-scenarios', marked('POD_NAME', 'pod_name'), {});
      const cache = new Map();
      const discover = (namespaceExpression: string, refresh = false) => discoverClusterOptions({
        uuid: 'test-uuid', clusters: [{ operatorName: 'provider', clusterName: 'first' }], source: source!,
        namespaceExpression, listResources, cache, refresh,
      });

      expect(await discover('team-a.*')).toEqual(['pod-a']);
      expect(await discover('team-b.*')).toEqual(['pod-b']);
      expect(listResources).toHaveBeenCalledTimes(2);

      expect(await discover('team-a.*', true)).toEqual(['pod-a']);
      expect(listResources).toHaveBeenCalledTimes(4);

      await vi.advanceTimersByTimeAsync(30_001);
      expect(await discover('team-b.*')).toEqual(['pod-b']);
      expect(listResources).toHaveBeenCalledTimes(6);
    } finally {
      vi.useRealTimers();
    }
  });

  it('uses comma selection for node-scenarios NODE_NAME and keeps plural field modes', () => {
    const nodeNameField = nodeScenario.fields.find((entry) => entry.variable === 'NODE_NAME');
    expect(nodeNameField).toBeDefined();
    expect(getClusterOptionSource(nodeScenario.name, { ...nodeNameField!, type: 'string', cluster_object: { source: 'node_name', format: 'comma' } }, {})).toMatchObject({
      resource: 'nodes', selectionMode: 'comma',
    });
    expect(getClusterOptionSource('node-scenarios', marked('NODE_NAMES', 'node_name', { format: 'list' }), {})).toMatchObject({
      selectionMode: 'list',
    });
    expect(getClusterOptionSource('pod-scenarios', marked('POD_NAMES', 'pod_name', { format: 'comma' }), {})).toMatchObject({
      selectionMode: 'comma',
    });
  });

  it('maps node selectors to nodes without a namespace dependency', () => {
    const source = getClusterOptionSource('node-scenarios', marked('LABEL_SELECTOR', 'node_label_selector'), {});
    expect(source).toEqual({ resource: 'nodes', selection: 'label', namespaced: false });
  });

  it('omits discovered labels rejected by field validator', async () => {
    const source = getClusterOptionSource('', marked('NODE_SELECTOR', 'node_label_selector', {}, {
      validator: '^$|^.+\\=.+$',
    }), {});
    const result = await discoverClusterOptions({
      uuid: 'target', clusters: [{ operatorName: 'provider', clusterName: 'first' }],
      source: source!, cache: new Map(),
      listResources: async () => ({ items: [{ metadata: {
        name: 'worker', labels: { 'node-role.kubernetes.io/worker': '', app: 'web' },
      } }] }),
    });
    expect(result).toEqual(['app=web']);
  });

  it.each(['vmi-outage', 'kubevirt-outage'])('discovers KubeVirt names from global metadata for %s', (scenario) => {
    const kubeVirtNameField = scenarioGlobals.fields.find((entry) => entry.variable === 'KUBE_VIRT_NAME');
    expect(kubeVirtNameField).toBeDefined();

    expect(getClusterOptionSource(scenario, marked(kubeVirtNameField!.variable, 'vmi_name', {
      namespace_variable: 'KUBE_VIRT_NAMESPACE',
    }), {})).toEqual({
      resource: 'vmi', selection: 'name', namespaced: true, namespaceVariable: 'KUBE_VIRT_NAMESPACE',
    });
  });

  it('uses list selections for pod and node OBJECT_NAME in time-scenarios', () => {
    expect(getClusterOptionSource('time-scenarios', marked('OBJECT_NAME', 'object_name', { kind_variable: 'OBJECT_TYPE', format: 'list' }), { OBJECT_TYPE: 'pod' })).toMatchObject({
      resource: 'pods', selectionMode: 'list',
    });
    expect(getClusterOptionSource('time-scenarios', marked('OBJECT_NAME', 'object_name', { kind_variable: 'OBJECT_TYPE', format: 'list' }), { OBJECT_TYPE: 'node' })).toMatchObject({
      resource: 'nodes', selectionMode: 'list',
    });
  });

  it('limits container names to pods listed by a parent field', async () => {
    const source = getClusterOptionSource('', marked('CONTAINER', 'pod_container_name', {
      parent_variable: 'OBJECT_NAME',
    }), {});
    const listResources = vi.fn(async () => ({ items: [
      { metadata: { name: 'pod-a' }, spec: { containers: [{ name: 'app-a' }] } },
      { metadata: { name: 'pod-b' }, spec: { containers: [{ name: 'app-b' }] } },
      { metadata: { name: 'pod-c' }, spec: { containers: [{ name: 'app-c' }] } },
    ] }));
    const result = await discoverClusterOptions({
      uuid: 'target', clusters: [{ operatorName: 'provider', clusterName: 'first' }],
      source: source!, namespaceExpression: 'team-a', podName: '[pod-a,pod-b]',
      listResources, cache: new Map(),
    });
    expect(result).toEqual(['app-a', 'app-b']);
  });

  it('reads service selectors from typed metadata', async () => {
    const source = getClusterOptionSource('', marked('TARGET', 'service_pod_selector'), {});
    const result = await discoverClusterOptions({
      uuid: 'target', clusters: [{ operatorName: 'provider', clusterName: 'first' }],
      source: source!, namespaceExpression: 'team-a', cache: new Map(),
      listResources: async () => ({ items: [{ metadata: { name: 'frontend' }, spec: { selector: { app: 'web' } } }] }),
    });
    expect(result).toEqual(['app=web']);
  });

  it('leaves ambiguous selectors editable without unrelated suggestions', () => {
    expect(getClusterOptionSource('service-disruption-scenarios', field('LABEL_SELECTOR'), {})).toBeNull();
    expect(getClusterOptionSource('time-scenarios', marked('OBJECT_NAME', 'object_name', { kind_variable: 'OBJECT_TYPE' }), { OBJECT_TYPE: 'deployment' })).toBeNull();
  });
});
