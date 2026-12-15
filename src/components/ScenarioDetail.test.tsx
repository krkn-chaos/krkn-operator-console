import { useState } from 'react';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ScenarioDetail } from './ScenarioDetail';
import { AppContext } from '../context/AppContext';
import { operatorApi } from '../services/operatorApi';
import { elasticsearchApi } from '../services/elasticsearchApi';
import { cloudCredentialsApi } from '../services/cloudCredentialsApi';
import { workspacesApi } from '../services/workspacesApi';
import type { AppAction, AppState } from '../types/api';

const roleState = vi.hoisted(() => ({ isAdmin: true }));
vi.mock('../hooks/useRole', () => ({ useRole: () => ({ isAdmin: roleState.isAdmin }) }));
import type {
  ScenarioDetail as ScenarioDetailType,
  ScenarioGlobals,
  ScenariosRequest,
  CreateScenarioRunResponse,
  ScenarioRunStatusResponse,
  ActiveRunsResponse,
  StringField,
  ClusterResourceName,
  ClusterResourcesRequest,
} from '../types/api';

vi.mock('../services/operatorApi');
vi.mock('../services/elasticsearchApi');
vi.mock('../services/cloudCredentialsApi');
vi.mock('../services/workspacesApi');
vi.mock('../services/signatureVerificationApi', () => ({
  signatureVerificationApi: {
    getSettings: vi.fn().mockResolvedValue({ enabled: true }),
    updateSettings: vi.fn(),
  },
}));

describe('ScenarioDetail', () => {
  const mockDispatch = vi.fn();

  const mockScenarioDetail: ScenarioDetailType = {
    name: 'pod-scenarios',
    title: 'Pod Scenarios',
    description: 'Kill random pods in a namespace',
    digest: 'sha256:abc123def456',
    fields: [
      {
        name: 'namespace',
        variable: 'NAMESPACE',
        cluster_object: { source: 'namespace_name' },
        short_description: 'Target namespace',
        title: 'Target namespace',
        description: 'Namespace where pods will be killed',
        type: 'string',
        required: true,
      },
      {
        name: 'kill_count',
        variable: 'KILL_COUNT',
        short_description: 'Number of pods to kill',
        title: 'Kill count',
        description: 'Number of pods to kill',
        type: 'number',
        required: false,
        default: '1',
      },
      {
        name: 'enable_alerts',
        variable: 'ENABLE_ALERTS',
        short_description: 'Enable alerting',
        title: 'Enable alerts',
        description: 'Enable alerting for this scenario',
        type: 'boolean',
        required: false,
        default: 'false',
      },
    ],
  };

  const guestPingDetail: ScenarioDetailType = {
    ...mockScenarioDetail,
    name: 'vmi-outage',
    fields: [
      {
        name: 'namespace', variable: 'NAMESPACE', cluster_object: { source: 'namespace_name' },
        short_description: 'VMI namespace', description: 'VMI namespace', type: 'string', required: true, default: 'default'
      },
      {
        name: 'guest-ping-namespace', variable: 'GUEST_PING_NAMESPACE', cluster_object: { source: 'namespace_name' },
        short_description: 'Guest ping helper namespace', description: 'Helper namespace', type: 'string', required: false, default: ''
      },
      {
        name: 'guest-ping-pod', variable: 'GUEST_PING_POD', cluster_object: { source: 'pod_name', namespace_variable: 'GUEST_PING_NAMESPACE' },
        short_description: 'Guest ping helper pod', description: 'Helper pod', type: 'string', required: false, default: ''
      },
    ],
  };

  const mockScenarioGlobals: ScenarioGlobals = {
    name: 'globals',
    title: 'Global Parameters',
    description: 'Common parameters',
    fields: [
      {
        name: 'prometheus_url',
        variable: 'KRAKEN_PROMETHEUS_URL',
        short_description: 'Prometheus URL',
        title: 'Prometheus URL',
        description: 'URL of the Prometheus server',
        type: 'string',
        required: false,
        default: '',
      },
    ],
  };

  const baseState: AppState = {
    phase: 'configuring_scenario',
    uuid: 'test-uuid-123',
    selectedClusters: [
      { operatorName: 'krkn-operator', clusterName: 'cluster1', clusterApiUrl: 'https://api.cluster1.example.com:6443' },
    ],
    scenarioDetail: mockScenarioDetail,
    scenarioFormValues: {
      NAMESPACE: 'default',
    },
    scenarioGlobals: null,
    globalFormValues: null,
    globalTouchedFields: null,
    isRerunFlow: false,
    scenarios: null,
    selectedScenarios: null,
    selectedScenario: null,
    registryType: 'public',
    registryConfig: null,
    scenarioRuns: [],
    graphRuns: [],
    expandedGraphRunIds: new Set(),
    clusters: null,
    error: null,
    pollAttempts: 0,
    scenarioRunsRefreshTrigger: 0,
    pollingRunNames: new Set(),
    expandedRunIds: new Set(),
    expandedClusterJobs: new Set(),
    loadingRunDetails: new Set(),
    providers: null,
    providerConfigUuid: null,
    providerConfigStatus: 'idle',
    providerConfigData: null,
    rerunIntent: null,
    rerunCategories: [],
    startInPreview: false,
    rerunScenario: null,
    rerunKubeconfigPath: null,
    rerunCloudCredentialRef: null,
    rerunWorkspace: null,
    rerunRollbackEnabled: false,
    notifications: [],
  };

  const resourceRequest = (resource: ClusterResourceName, overrides: Partial<ClusterResourcesRequest> = {}): ClusterResourcesRequest => ({
    uuid: 'test-uuid-123', clusterName: 'cluster1', operatorName: 'krkn-operator',
    resource, namespace: undefined, allNamespaces: false, ...overrides,
  });

  const renderWithContext = (state: Partial<AppState> = {}, registryConfig: ScenariosRequest | null = null, scenarioName = 'pod-scenarios') => {
    const fullState = { ...baseState, ...state };

    return render(
      <MemoryRouter>
        <AppContext.Provider value={{ state: fullState, dispatch: mockDispatch }}>
          <ScenarioDetail scenarioName={scenarioName} registryConfig={registryConfig} />
        </AppContext.Provider>
      </MemoryRouter>
    );
  };

  const waitForSignatureVerification = async () => {
    await waitFor(() => {
      expect(
        screen.queryByRole('dialog', { name: 'Image signature verification in progress' }),
      ).not.toBeInTheDocument();
    });
  };

  beforeEach(() => {
    vi.clearAllMocks();
    roleState.isAdmin = true;
    vi.mocked(operatorApi.getClusters).mockResolvedValue({
      status: 'ready',
      targetData: {
        'krkn-operator': [{
          'cluster-name': 'cluster1',
          'cluster-api-url': 'https://api.cluster1.example.com:6443',
          'cluster-status': 'healthy',
          online: true,
        }],
      },
    });
    vi.mocked(operatorApi.getScenarios).mockResolvedValue({ scenarios: [] });
    vi.mocked(operatorApi.getAvailableFiles).mockResolvedValue({ files: [] });
    vi.mocked(operatorApi.getCategories).mockResolvedValue({ categories: [], total: 0 });
    vi.mocked(elasticsearchApi.listConfigs).mockResolvedValue([]);
    vi.mocked(cloudCredentialsApi.listAvailable).mockResolvedValue([]);
    vi.mocked(workspacesApi.listAvailable).mockResolvedValue([]);
    vi.mocked(operatorApi.getClusterResources).mockResolvedValue({ items: [] });
  });

  it('writes a namespace-scoped application-outage pod selector in brace-map format', async () => {
    const user = userEvent.setup();
    const detail: ScenarioDetailType = {
      ...mockScenarioDetail,
      name: 'application-outages',
      fields: [
        {
          name: 'namespace', variable: 'NAMESPACE', cluster_object: { source: 'namespace_name' },
          short_description: 'Namespace', description: 'Target namespace', type: 'string', required: true
        },
        {
          name: 'pod-selector', variable: 'POD_SELECTOR', cluster_object: { source: 'pod_label_selector', format: 'brace_map', namespace_variable: 'NAMESPACE' },
          short_description: 'Pod selector', description: 'Pods to target', type: 'string', required: true,
          validator: '\\{[a-zA-Z0-9-_]+\\: [a-zA-Z0-9-_]+\\}'
        },
      ],
    };
    vi.mocked(operatorApi.getClusterResources).mockImplementation(async ({ resource }) => ({
      items: resource === 'namespaces'
        ? [{ metadata: { name: 'team-a' } }]
        : [{ metadata: { name: 'web-0', namespace: 'team-a', labels: { app: 'foo' } } }],
    }));
    function Form() {
      const [state, setState] = useState<AppState>({
        ...baseState, scenarioDetail: detail,
        scenarioFormValues: { NAMESPACE: 'team-a', POD_SELECTOR: '' },
      });
      const dispatch = (action: AppAction) => {
        if (action.type === 'UPDATE_SCENARIO_FORM') {
          setState((previous) => ({ ...previous, scenarioFormValues: action.payload.formValues }));
        }
      };
      return <AppContext.Provider value={{ state, dispatch }}>
        <ScenarioDetail scenarioName="application-outages" registryConfig={null} />
      </AppContext.Provider>;
    }
    render(<Form />);

    await user.click(screen.getByRole('button', { name: 'Show Pod selector options' }));
    await user.click(await screen.findByText('{app: foo}'));

    expect(operatorApi.getClusterResources).toHaveBeenCalledWith(resourceRequest('pods', { namespace: 'team-a' }));
    expect(screen.getByRole('combobox', { name: 'Pod selector' })).toHaveValue('{app: foo}');
  });

  it('loads namespace suggestions from selected cluster when dropdown opens', async () => {
    const user = userEvent.setup();
    vi.mocked(operatorApi.getClusterResources).mockResolvedValue({
      items: [{ metadata: { name: 'default' } }, { metadata: { name: 'openshift-etcd' } }],
    });

    renderWithContext();
    await user.click(screen.getByRole('button', { name: 'Show Target namespace options' }));

    await waitFor(() => expect(operatorApi.getClusterResources).toHaveBeenCalledWith(resourceRequest('namespaces')));
    expect(await screen.findByText('openshift-etcd')).toBeInTheDocument();
    expect(operatorApi.executeTerminalCommand).not.toHaveBeenCalled();
    expect(operatorApi.getNodes).not.toHaveBeenCalled();
  });

  it('prefetches namespace and node suggestions before either select opens', async () => {
    vi.mocked(operatorApi.getClusterResources).mockImplementation(async ({ resource }) => ({
      items: [{ metadata: { name: resource === 'namespaces' ? 'default' : 'worker-1' } }],
    }));
    const nodeName: StringField = {
      name: 'node-name', variable: 'NODE_NAME', cluster_object: { source: 'node_name' }, short_description: 'Node name',
      description: 'Node to target', type: 'string', required: true, default: '',
    };
    renderWithContext({ scenarioDetail: { ...mockScenarioDetail, fields: [mockScenarioDetail.fields[0], nodeName] } });

    await waitFor(() => expect(operatorApi.getClusterResources).toHaveBeenCalledWith(resourceRequest('namespaces')));
    await waitFor(() => expect(operatorApi.getClusterResources).toHaveBeenCalledWith(resourceRequest('nodes')));
  });

  it('waits until open to list namespaced options for a namespace expression', async () => {
    const user = userEvent.setup();
    vi.mocked(operatorApi.getClusterResources).mockImplementation(async ({ resource }) => ({
      items: resource === 'namespaces'
        ? [{ metadata: { name: 'team-a' } }]
        : [{ metadata: { name: 'pod-a', namespace: 'team-a' } }],
    }));
    const podName: StringField = {
      name: 'pod-name', variable: 'POD_NAME', cluster_object: { source: 'pod_name', namespace_variable: 'NAMESPACE' }, short_description: 'Pod name',
      description: 'Pod to target', type: 'string', required: true, default: '',
    };
    renderWithContext({
      scenarioDetail: { ...mockScenarioDetail, fields: [mockScenarioDetail.fields[0], podName] },
      scenarioFormValues: { NAMESPACE: 'team-.*', POD_NAME: '' },
    });

    await new Promise((resolve) => setTimeout(resolve, 350));
    expect(operatorApi.getClusterResources).toHaveBeenCalledWith(resourceRequest('namespaces'));
    expect(operatorApi.getClusterResources).not.toHaveBeenCalledWith(resourceRequest('pods', { allNamespaces: true }));

    await user.click(screen.getByRole('button', { name: 'Show Pod name options' }));
    expect(await screen.findByText('pod-a')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Refresh Pod name options' }));
    await waitFor(() => expect(vi.mocked(operatorApi.getClusterResources).mock.calls.filter(
      ([request]) => request.resource === 'pods' && request.allNamespaces,
    )).toHaveLength(2));
  });

  it('opens prefetched node options without another request and retains them during refresh', async () => {
    const user = userEvent.setup();
    const getResources = vi.mocked(operatorApi.getClusterResources);
    let resolvePrefetch!: (result: { items: Array<{ metadata: { name: string } }> }) => void;
    getResources.mockImplementationOnce(() => new Promise((resolve) => { resolvePrefetch = resolve; }));
    const nodeName: StringField = {
      name: 'node-name', variable: 'NODE_NAME', cluster_object: { source: 'node_name' }, short_description: 'Node name',
      description: 'Node to target', type: 'string', required: true, default: '',
    };
    renderWithContext({
      scenarioDetail: { ...mockScenarioDetail, name: 'node-scenarios', fields: [nodeName] },
      scenarioFormValues: { NODE_NAME: '' },
    }, null, 'node-scenarios');

    await waitFor(() => expect(getResources).toHaveBeenCalledTimes(1));
    await act(async () => resolvePrefetch({ items: [{ metadata: { name: 'worker-1' } }] }));
    await user.click(screen.getByRole('button', { name: 'Show Node name options' }));
    expect(screen.getByText('worker-1')).toBeInTheDocument();
    expect(getResources).toHaveBeenCalledTimes(1);

    let resolveRefresh!: (result: { items: Array<{ metadata: { name: string } }> }) => void;
    getResources.mockImplementationOnce(() => new Promise((resolve) => { resolveRefresh = resolve; }));
    await user.click(screen.getByRole('button', { name: 'Refresh Node name options' }));
    await waitFor(() => expect(getResources).toHaveBeenCalledTimes(2));
    expect(screen.getByText('worker-1')).toBeInTheDocument();
    expect(screen.getByText('Refreshing cluster options…')).toBeInTheDocument();
    await act(async () => resolveRefresh({ items: [{ metadata: { name: 'worker-2' } }] }));
    expect(await screen.findByText('worker-2')).toBeInTheDocument();
  });

  it('routes discovery to each selected provider when cluster names match', async () => {
    vi.mocked(operatorApi.getClusterResources).mockImplementation(async ({ resource }) => ({
      items: [{ metadata: { name: resource === 'nodes' ? 'worker-1' : 'shared' } }],
    }));
    const nodeName: StringField = {
      name: 'node-name', variable: 'NODE_NAME', cluster_object: { source: 'node_name' }, short_description: 'Node name',
      description: 'Node to target', type: 'string', required: true, default: '',
    };
    renderWithContext({
      selectedClusters: [
        { operatorName: 'provider-a', clusterName: 'shared', clusterApiUrl: 'https://a' },
        { operatorName: 'provider-b', clusterName: 'shared', clusterApiUrl: 'https://b' },
      ],
      scenarioDetail: { ...mockScenarioDetail, fields: [mockScenarioDetail.fields[0], nodeName] },
    });

    for (const operatorName of ['provider-a', 'provider-b']) {
      await waitFor(() => expect(operatorApi.getClusterResources).toHaveBeenCalledWith(resourceRequest('nodes', { clusterName: 'shared', operatorName })));
      await waitFor(() => expect(operatorApi.getClusterResources).toHaveBeenCalledWith(resourceRequest('namespaces', { clusterName: 'shared', operatorName })));
    }
  });

  it('refreshes pod suggestions when selected namespace changes', async () => {
    const user = userEvent.setup();
    vi.mocked(operatorApi.getClusterResources).mockImplementation(async ({ resource, namespace }) => ({
      items: resource === 'namespaces'
        ? [{ metadata: { name: 'team-a' } }, { metadata: { name: 'team-b' } }]
        : [{ metadata: { name: namespace === 'team-a' ? 'pod-a' : 'pod-b' } }],
    }));
    const podName: StringField = {
      name: 'pod-name', variable: 'POD_NAME', cluster_object: { source: 'pod_name', namespace_variable: 'NAMESPACE' }, short_description: 'Pod name',
      description: 'Pod to target', type: 'string', required: true, default: '',
    };
    const detail = { ...mockScenarioDetail, fields: [mockScenarioDetail.fields[0], podName] };
    const state = { ...baseState, scenarioDetail: detail, scenarioFormValues: { NAMESPACE: 'team-a' } };
    const { rerender } = render(
      <AppContext.Provider value={{ state, dispatch: mockDispatch }}>
        <ScenarioDetail scenarioName="pod-scenarios" registryConfig={null} />
      </AppContext.Provider>,
    );

    const podNameToggle = screen.getByRole('button', { name: 'Show Pod name options' });
    await user.click(podNameToggle);
    await waitFor(() => expect(operatorApi.getClusterResources).toHaveBeenCalledWith(resourceRequest('pods', { namespace: 'team-a' })));
    await user.click(podNameToggle);

    rerender(
      <AppContext.Provider value={{ state: { ...state, scenarioFormValues: { NAMESPACE: 'team-b' } }, dispatch: mockDispatch }}>
        <ScenarioDetail scenarioName="pod-scenarios" registryConfig={null} />
      </AppContext.Provider>,
    );
    await user.click(podNameToggle);
    await waitFor(() => expect(operatorApi.getClusterResources).toHaveBeenCalledWith(resourceRequest('pods', { namespace: 'team-b' })));

    expect(await screen.findByText('pod-b')).toBeInTheDocument();
    expect(screen.queryByText('pod-a')).not.toBeInTheDocument();
  });

  it('uses declared namespace variable for a newly marked pod field', async () => {
    const user = userEvent.setup();
    vi.mocked(operatorApi.getClusterResources).mockResolvedValue({ items: [{ metadata: { name: 'pod-a', namespace: 'team-a' } }] });
    renderWithContext({
      scenarioDetail: {
        ...mockScenarioDetail, fields: [
          { ...mockScenarioDetail.fields[0], variable: 'TARGET_NAMESPACE', cluster_object: { source: 'namespace_name' } },
          {
            name: 'target-pod', variable: 'TARGET_POD', short_description: 'Target pod',
            description: '', type: 'string', required: true, cluster_object: { source: 'pod_name', namespace_variable: 'TARGET_NAMESPACE' }
          },
        ]
      },
      scenarioFormValues: { TARGET_NAMESPACE: 'team-a', TARGET_POD: '' },
    });

    await user.click(screen.getByRole('button', { name: 'Show Target pod options' }));
    await waitFor(() => expect(operatorApi.getClusterResources).toHaveBeenCalledWith(
      resourceRequest('pods', { namespace: 'team-a' }),
    ));
  });

  it.each([
    ['empty', '', 'vmi-ns'],
    ['whitespace', '   ', 'vmi-ns'],
    ['explicit', 'helper-ns', 'helper-ns'],
  ])('looks up guest-ping pods in the effective namespace when helper namespace is %s', async (_case, helperNamespace, expectedNamespace) => {
    const user = userEvent.setup();
    vi.mocked(operatorApi.getClusterResources).mockImplementation(async ({ resource, namespace }) => ({
      items: resource === 'namespaces'
        ? [{ metadata: { name: 'vmi-ns' } }, { metadata: { name: 'helper-ns' } }]
        : [{ metadata: { name: 'probe-pod', namespace: namespace ?? 'vmi-ns' } }],
    }));
    renderWithContext({
      scenarioDetail: guestPingDetail,
      scenarioFormValues: { NAMESPACE: 'vmi-ns', GUEST_PING_NAMESPACE: helperNamespace, GUEST_PING_POD: '' },
    }, null, 'vmi-outage');

    await user.click(screen.getByRole('button', { name: /Optional Parameters/i }));
    await user.click(screen.getByRole('button', { name: 'Show Guest ping helper pod options' }));
    await waitFor(() => expect(vi.mocked(operatorApi.getClusterResources).mock.calls.some(
      ([request]) => request.resource === 'pods',
    )).toBe(true));
    expect(vi.mocked(operatorApi.getClusterResources).mock.calls
      .filter(([request]) => request.resource === 'pods')
      .map(([request]) => request)).toEqual([resourceRequest('pods', { namespace: expectedNamespace })]);
  });

  it('replaces helper-pod suggestions when the explicit helper namespace is cleared', async () => {
    const user = userEvent.setup();
    vi.mocked(operatorApi.getClusterResources).mockImplementation(async ({ resource, namespace }) => ({
      items: resource === 'namespaces'
        ? [{ metadata: { name: 'vmi-ns' } }, { metadata: { name: 'helper-ns' } }]
        : [
          { metadata: { name: 'vmi-pod', namespace: 'vmi-ns' } },
          { metadata: { name: 'helper-pod', namespace: 'helper-ns' } },
        ].filter((pod) => !namespace || pod.metadata.namespace === namespace),
    }));
    const state = {
      ...baseState, scenarioDetail: guestPingDetail,
      scenarioFormValues: { NAMESPACE: 'vmi-ns', GUEST_PING_NAMESPACE: 'helper-ns', GUEST_PING_POD: '' },
    };
    const { rerender } = render(
      <AppContext.Provider value={{ state, dispatch: mockDispatch }}>
        <ScenarioDetail scenarioName="vmi-outage" registryConfig={null} />
      </AppContext.Provider>,
    );
    await user.click(screen.getByRole('button', { name: /Optional Parameters/i }));
    const toggle = screen.getByRole('button', { name: 'Show Guest ping helper pod options' });
    await user.click(toggle);
    expect(await screen.findByText('helper-pod')).toBeInTheDocument();
    await user.click(toggle);

    rerender(
      <AppContext.Provider value={{
        state: {
          ...state, scenarioFormValues: {
            NAMESPACE: 'vmi-ns', GUEST_PING_NAMESPACE: '', GUEST_PING_POD: '',
          }
        }, dispatch: mockDispatch
      }}>
        <ScenarioDetail scenarioName="vmi-outage" registryConfig={null} />
      </AppContext.Provider>,
    );
    await user.click(toggle);
    expect(await screen.findByText('vmi-pod')).toBeInTheDocument();
    const podRequests = () => vi.mocked(operatorApi.getClusterResources).mock.calls
      .filter(([request]) => request.resource === 'pods')
      .map(([request]) => request);
    await waitFor(() => expect(podRequests()).toHaveLength(2));
    expect(podRequests()[1]).toEqual(resourceRequest('pods', { namespace: 'vmi-ns' }));
    expect(screen.queryByText('helper-pod')).not.toBeInTheDocument();
  });

  it('does not offer guest-ping pods when neither namespace is set', async () => {
    const user = userEvent.setup();
    renderWithContext({
      scenarioDetail: guestPingDetail,
      scenarioFormValues: { NAMESPACE: '', GUEST_PING_NAMESPACE: '', GUEST_PING_POD: '' },
    }, null, 'vmi-outage');

    await user.click(screen.getByRole('button', { name: /Optional Parameters/i }));
    expect(screen.queryByRole('button', { name: 'Show Guest ping helper pod options' })).not.toBeInTheDocument();
    expect(vi.mocked(operatorApi.getClusterResources).mock.calls.some(
      ([request]) => request.resource === 'pods',
    )).toBe(false);
  });

  it.each([
    ['POD_LABEL', 'POD_LABEL', 'Exclude label'],
    ['LABEL_SELECTOR', 'LABEL_SELECTOR', 'Exclude label'],
    ['POD_LABEL', 'EXCLUDE_LABEL', 'Pod label'],
  ])('filters conflicting pod labels for %s with %s selected', async (includeVariable, selectedVariable, targetLabel) => {
    const user = userEvent.setup();
    vi.mocked(operatorApi.getClusterResources).mockImplementation(async ({ resource }) => ({
      items: resource === 'namespaces'
        ? [{ metadata: { name: 'default' } }]
        : [{ metadata: { name: 'pod-1', namespace: 'default', labels: { app: 'demo', protected: 'true' } } }],
    }));
    const podLabel: StringField = {
      name: 'pod-label', variable: includeVariable, cluster_object: { source: 'pod_label_selector', namespace_variable: 'NAMESPACE' }, short_description: 'Pod label',
      description: '', type: 'string', required: true,
    };
    const excludeLabel: StringField = {
      name: 'exclude-label', variable: 'EXCLUDE_LABEL', cluster_object: { source: 'pod_label_selector_exclude', namespace_variable: 'NAMESPACE' }, short_description: 'Exclude label',
      description: '', type: 'string', required: true,
    };
    renderWithContext({
      scenarioDetail: { ...mockScenarioDetail, fields: [mockScenarioDetail.fields[0], podLabel, excludeLabel] },
      scenarioFormValues: { NAMESPACE: 'default', [selectedVariable]: 'app=demo' },
    });

    await user.click(screen.getByRole('button', { name: `Show ${targetLabel} options` }));
    expect(await screen.findByText('protected=true')).toBeInTheDocument();
    expect(screen.queryByText('app=demo')).not.toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: selectedVariable === 'EXCLUDE_LABEL' ? 'Exclude label' : 'Pod label' })).toHaveValue('app=demo');
  });

  it('blocks equal pod include and exclude labels entered as custom values', async () => {
    const user = userEvent.setup();
    const podLabel: StringField = {
      name: 'pod-label', variable: 'POD_LABEL', cluster_object: { source: 'pod_label_selector', namespace_variable: 'NAMESPACE' }, short_description: 'Pod label',
      description: '', type: 'string', required: true,
    };
    const excludeLabel: StringField = {
      name: 'exclude-label', variable: 'EXCLUDE_LABEL', cluster_object: { source: 'pod_label_selector_exclude', namespace_variable: 'NAMESPACE' }, short_description: 'Exclude label',
      description: '', type: 'string', required: false,
    };
    renderWithContext({
      scenarioDetail: { ...mockScenarioDetail, fields: [mockScenarioDetail.fields[0], podLabel, excludeLabel] },
      scenarioFormValues: { NAMESPACE: 'default', POD_LABEL: 'app=demo', EXCLUDE_LABEL: 'app=demo' },
    });

    await user.click(screen.getByRole('button', { name: /Preview Configuration/i }));
    expect(screen.getByText('Pod include and exclude labels must differ.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Preview Configuration/i })).toBeInTheDocument();
  });

  it('blocks equal pod labels when opening directly in preview', async () => {
    const user = userEvent.setup();
    renderWithContext({
      startInPreview: true,
      scenarioDetail: {
        ...mockScenarioDetail, fields: [
          mockScenarioDetail.fields[0],
          { name: 'pod-label', variable: 'POD_LABEL', cluster_object: { source: 'pod_label_selector', namespace_variable: 'NAMESPACE' }, short_description: 'Pod label', description: '', type: 'string', required: true },
          { name: 'exclude-label', variable: 'EXCLUDE_LABEL', cluster_object: { source: 'pod_label_selector_exclude', namespace_variable: 'NAMESPACE' }, short_description: 'Exclude label', description: '', type: 'string', required: false },
        ]
      },
      scenarioFormValues: { NAMESPACE: 'default', POD_LABEL: 'app=demo', EXCLUDE_LABEL: 'app=demo' },
    });

    await user.click(screen.getByRole('button', { name: /Run Scenarios/i }));
    expect(operatorApi.runScenario).not.toHaveBeenCalled();
    expect(screen.getByText('Pod include and exclude labels must differ.')).toBeInTheDocument();
  });

  it('lets users clear and exchange pod include and exclude labels', async () => {
    const user = userEvent.setup();
    vi.mocked(operatorApi.getClusterResources).mockImplementation(async ({ resource }) => ({
      items: resource === 'namespaces'
        ? [{ metadata: { name: 'default' } }]
        : [{ metadata: { name: 'pod-1', namespace: 'default', labels: { app: 'demo', protected: 'true' } } }],
    }));
    const detail: ScenarioDetailType = {
      ...mockScenarioDetail, fields: [
        mockScenarioDetail.fields[0],
        { name: 'pod-label', variable: 'POD_LABEL', cluster_object: { source: 'pod_label_selector', namespace_variable: 'NAMESPACE' }, short_description: 'Pod label', description: '', type: 'string', required: true },
        { name: 'exclude-label', variable: 'EXCLUDE_LABEL', cluster_object: { source: 'pod_label_selector_exclude', namespace_variable: 'NAMESPACE' }, short_description: 'Exclude label', description: '', type: 'string', required: false },
      ]
    };
    function Form() {
      const [state, setState] = useState<AppState>({
        ...baseState,
        scenarioDetail: detail,
        scenarioFormValues: { NAMESPACE: 'default', POD_LABEL: 'app=demo', EXCLUDE_LABEL: 'protected=true' },
      });
      const dispatch = (action: AppAction) => {
        if (action.type === 'UPDATE_SCENARIO_FORM') {
          setState((previous) => ({ ...previous, scenarioFormValues: action.payload.formValues }));
        }
      };
      return <AppContext.Provider value={{ state, dispatch }}>
        <ScenarioDetail scenarioName="pod-scenarios" registryConfig={null} />
      </AppContext.Provider>;
    }
    render(<Form />);
    await user.click(screen.getByRole('button', { name: /Optional Parameters/i }));
    await user.click(screen.getByRole('button', { name: 'Clear Pod label' }));
    expect(screen.getByRole('combobox', { name: 'Pod label' })).toHaveValue('');
    await user.click(screen.getByRole('button', { name: 'Show Exclude label options' }));
    await user.click(await screen.findByText('app=demo'));
    expect(screen.getByRole('combobox', { name: 'Exclude label' })).toHaveValue('app=demo');

    await user.click(screen.getByRole('button', { name: 'Show Pod label options' }));
    expect(screen.queryByText('app=demo')).not.toBeInTheDocument();
    await user.click(await screen.findByText('protected=true'));
    expect(screen.getByRole('combobox', { name: 'Pod label' })).toHaveValue('protected=true');
  });

  it.each([
    ['POD_LABEL', 'pod_label_selector', 'Pod label'],
    ['EXCLUDE_LABEL', 'pod_label_selector_exclude', 'Exclude label'],
  ])('offers %s only from namespaces matching the current regex', async (variable, marker, label) => {
    const user = userEvent.setup();
    const calls: ClusterResourcesRequest[] = [];
    vi.mocked(operatorApi.getClusterResources).mockImplementation(async (request) => {
      calls.push(request);
      const items = request.resource === 'namespaces'
        ? [
          { metadata: { name: 'openshift-etcd' } },
          { metadata: { name: 'openshift-monitoring' } },
          { metadata: { name: 'default' } },
          { metadata: { name: 'other-openshift-etcd' } },
        ]
        : request.resource === 'pods' && request.allNamespaces
          ? [
            { metadata: { name: 'etcd-0', namespace: 'openshift-etcd', labels: { app: 'etcd' } } },
            { metadata: { name: 'prometheus-0', namespace: 'openshift-monitoring', labels: { app: 'prometheus' } } },
            { metadata: { name: 'other', namespace: 'default', labels: { app: 'other' } } },
            { metadata: { name: 'outsider', namespace: 'other-openshift-etcd', labels: { app: 'outsider' } } },
          ] : [];
      return { items };
    });
    const podLabel: StringField = {
      name: 'pod-label', variable, cluster_object: { source: marker, namespace_variable: 'NAMESPACE' }, short_description: label,
      description: 'Label of pods to target', type: 'string', required: true, default: '',
    };
    renderWithContext({
      scenarioDetail: { ...mockScenarioDetail, fields: [mockScenarioDetail.fields[0], podLabel] },
      scenarioFormValues: { NAMESPACE: 'openshift-.*', [variable]: '' },
    });

    await user.click(screen.getByRole('button', { name: `Show ${label} options` }));
    expect(await screen.findByText('app=etcd')).toBeInTheDocument();
    expect(screen.getByText('app=prometheus')).toBeInTheDocument();
    expect(screen.queryByText('app=other')).not.toBeInTheDocument();
    expect(screen.queryByText('app=outsider')).not.toBeInTheDocument();
    expect(calls).toContainEqual(resourceRequest('pods', { allNamespaces: true }));
    expect(calls.some((call) => call.resource === 'pods' && Boolean(call.namespace))).toBe(false);
    expect(screen.getByRole('combobox', { name: 'Target namespace' })).toHaveValue('openshift-.*');
  });

  it('loads node names through cluster resource endpoint', async () => {
    const user = userEvent.setup();
    vi.mocked(operatorApi.getClusterResources).mockResolvedValue({ items: [{ metadata: { name: 'worker-1' } }] });
    const nodeName: StringField = {
      name: 'node-name', variable: 'NODE_NAME', cluster_object: { source: 'node_name' }, short_description: 'Node name',
      description: 'Node to target', type: 'string', required: true, default: '',
    };
    renderWithContext({
      scenarioDetail: { ...mockScenarioDetail, name: 'node-scenarios', fields: [nodeName] },
      scenarioFormValues: { NODE_NAME: '' },
    }, null, 'node-scenarios');

    await user.click(screen.getByRole('button', { name: 'Show Node name options' }));
    expect(await screen.findByText('worker-1')).toBeInTheDocument();
    expect(operatorApi.getClusterResources).toHaveBeenCalledWith(resourceRequest('nodes'));
    expect(operatorApi.getNodes).not.toHaveBeenCalled();
    expect(operatorApi.executeTerminalCommand).not.toHaveBeenCalled();
  });

  it('offers cluster options in optional and global parameter sections', async () => {
    const user = userEvent.setup();
    vi.mocked(operatorApi.getClusterResources).mockImplementation(async ({ resource }) => ({
      items: [{ metadata: { name: resource === 'namespaces' ? 'default' : resource === 'nodes' ? 'worker-1' : 'api-0' } }],
    }));
    renderWithContext({
      scenarioDetail: {
        ...mockScenarioDetail, fields: [
          mockScenarioDetail.fields[0],
          { name: 'pod-name', variable: 'POD_NAME', cluster_object: { source: 'pod_name', namespace_variable: 'NAMESPACE' }, short_description: 'Pod name', description: '', type: 'string', required: false },
        ]
      },
      scenarioGlobals: {
        ...mockScenarioGlobals, fields: [
          { name: 'virt-node', variable: 'KUBE_VIRT_NODE_NAME', cluster_object: { source: 'node_name' }, short_description: 'Virtualization node', description: '', type: 'string', required: false },
        ]
      },
    });

    await user.click(screen.getByText('Optional Parameters'));
    await user.click(screen.getByRole('button', { name: 'Show Pod name options' }));
    expect(await screen.findByText('api-0')).toBeInTheDocument();
    await user.click(screen.getByText('Global Parameters'));
    await user.click(screen.getByRole('button', { name: 'Show Virtualization node options' }));
    expect(await screen.findByText('worker-1')).toBeInTheDocument();
  });

  it('uses scenario namespace for pods when global virtualization namespace also has a value', async () => {
    const user = userEvent.setup();
    vi.mocked(operatorApi.getClusterResources).mockImplementation(async ({ resource }) => ({
      items: resource === 'namespaces'
        ? [{ metadata: { name: 'workloads' } }, { metadata: { name: 'virtualization' } }]
        : [{ metadata: { name: 'api-0' } }],
    }));
    renderWithContext({
      scenarioDetail: {
        ...mockScenarioDetail, fields: [
          mockScenarioDetail.fields[0],
          { name: 'pod-name', variable: 'POD_NAME', cluster_object: { source: 'pod_name', namespace_variable: 'NAMESPACE' }, short_description: 'Pod name', description: '', type: 'string', required: true },
        ]
      },
      scenarioFormValues: { NAMESPACE: 'workloads', KUBE_VIRT_NAMESPACE: 'virtualization' },
      globalFormValues: { KUBE_VIRT_NAMESPACE: 'virtualization' },
    });

    await user.click(screen.getByRole('button', { name: 'Show Pod name options' }));
    await screen.findByText('api-0');
    expect(operatorApi.getClusterResources).toHaveBeenCalledWith(resourceRequest('pods', { namespace: 'workloads' }));
  });

  it('explains discovery permission failures and allows retry', async () => {
    const user = userEvent.setup();
    vi.mocked(operatorApi.getClusterResources)
      .mockRejectedValueOnce(Object.assign(new Error('Denied'), { status: 403, statusText: 'Forbidden' }))
      .mockResolvedValueOnce({ items: [{ metadata: { name: 'default' } }] });
    renderWithContext();
    await user.click(screen.getByRole('button', { name: 'Show Target namespace options' }));
    expect(await screen.findByText('Permission denied while loading cluster options.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('default')).toBeInTheDocument();
  });

  it.each([
    [404, 'Target or provider unavailable.'],
    [502, 'Cluster resource lookup failed while loading options.'],
    [504, 'Cluster resource lookup failed while loading options.'],
    [429, 'Unable to load cluster options.'],
  ])('shows safe cluster option error for HTTP %s', async (status, expected) => {
    const user = userEvent.setup();
    vi.mocked(operatorApi.getClusterResources).mockRejectedValueOnce(Object.assign(new Error('private provider detail'), { status, statusText: 'Failure' }));
    renderWithContext();

    await user.click(screen.getByRole('button', { name: 'Show Target namespace options' }));
    expect(await screen.findByText(expected)).toBeInTheDocument();
    expect(screen.queryByText('private provider detail')).not.toBeInTheDocument();
  });

  describe('Signature verification loading', () => {
    it('keeps the loading status focusable while verification is pending', async () => {
      let resolveScenarios!: (response: { scenarios: { name: string; signature_status: 'signed' }[] }) => void;
      vi.mocked(operatorApi.getScenarios).mockImplementationOnce(
        () => new Promise((resolve) => { resolveScenarios = resolve; }),
      );

      renderWithContext({
        rerunScenario: { name: 'pod-scenarios', private: false },
        scenarios: null,
      });

      const loadingStatus = await screen.findByRole('status', { hidden: true });
      expect(loadingStatus).toHaveAttribute('tabindex', '0');

      resolveScenarios({
        scenarios: [{ name: 'pod-scenarios', signature_status: 'signed' }],
      });
      await waitForSignatureVerification();
    });
  });

  describe('Component Loading', () => {
    it('should show loading spinner when scenario detail is null', () => {
      renderWithContext({ scenarioDetail: null });

      expect(screen.getByText('Loading scenario details...')).toBeInTheDocument();
    });

    it('should fetch scenario detail on mount', async () => {
      vi.mocked(operatorApi.getScenarioDetail).mockResolvedValueOnce(mockScenarioDetail);

      renderWithContext({ scenarioDetail: null });

      await waitFor(() => {
        expect(operatorApi.getScenarioDetail).toHaveBeenCalledWith('pod-scenarios', {});
      });

      expect(mockDispatch).toHaveBeenCalledWith({ type: 'SCENARIO_DETAIL_LOADING' });

      await waitFor(() => {
        expect(mockDispatch).toHaveBeenCalledWith({
          type: 'SCENARIO_DETAIL_SUCCESS',
          payload: { scenarioDetail: mockScenarioDetail },
        });
      });
    });

    it('should fetch scenario detail with private registry config', async () => {
      vi.mocked(operatorApi.getScenarioDetail).mockResolvedValueOnce(mockScenarioDetail);

      const registryConfig: ScenariosRequest = {
        registryName: 'corp-registry',
      };

      renderWithContext({ scenarioDetail: null }, registryConfig);

      await waitFor(() => {
        expect(operatorApi.getScenarioDetail).toHaveBeenCalledWith(
          'pod-scenarios',
          registryConfig
        );
      });
    });

    it('should handle error when fetching scenario detail', async () => {
      const errorMessage = 'Failed to fetch scenario detail';
      vi.mocked(operatorApi.getScenarioDetail).mockRejectedValueOnce(new Error(errorMessage));

      renderWithContext({ scenarioDetail: null });

      await waitFor(() => {
        expect(mockDispatch).toHaveBeenCalledWith({
          type: 'SCENARIO_DETAIL_ERROR',
          payload: {
            message: errorMessage,
            type: 'api_error',
          },
        });
      });
    });
  });

  describe('Scenario Header Display', () => {
    it('should render scenario title', () => {
      renderWithContext();

      expect(screen.getByText('Pod Scenarios')).toBeInTheDocument();
    });

    it('should render scenario description', () => {
      renderWithContext();

      expect(screen.getByText('Kill random pods in a namespace')).toBeInTheDocument();
    });

    it('should render scenario digest', () => {
      renderWithContext();

      expect(screen.getByText(/Digest:/i)).toBeInTheDocument();
      expect(screen.getByText(/sha256:abc123def456/i)).toBeInTheDocument();
    });

    it('copies the complete digest and announces success', async () => {
      const user = userEvent.setup();
      const writeText = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText },
      });
      renderWithContext();

      await user.click(screen.getByRole('button', { name: /copy full digest/i }));

      expect(writeText).toHaveBeenCalledWith('sha256:abc123def456');
      expect(await screen.findByRole('status')).toHaveTextContent('Digest copied.');
    });

    it('resets copy feedback while a repeat digest copy is pending', async () => {
      const user = userEvent.setup();
      let resolveSecondCopy: (() => void) | undefined;
      const writeText = vi.fn()
        .mockResolvedValueOnce(undefined)
        .mockImplementationOnce(() => new Promise<void>((resolve) => {
          resolveSecondCopy = resolve;
        }));
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText },
      });
      renderWithContext();

      const copyButton = screen.getByRole('button', { name: /copy full digest/i });
      await user.click(copyButton);
      expect(await screen.findByRole('status')).toHaveTextContent('Digest copied.');

      await user.click(copyButton);
      await waitFor(() => expect(writeText).toHaveBeenCalledTimes(2));
      expect(screen.queryByRole('status')).not.toBeInTheDocument();

      expect(resolveSecondCopy).toBeDefined();
      resolveSecondCopy?.();
      expect(await screen.findByRole('status')).toHaveTextContent('Digest copied.');
    });

    it('shows an accessible error and the full digest when copying fails', async () => {
      const user = userEvent.setup();
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: vi.fn().mockRejectedValue(new Error('permission denied')) },
      });
      renderWithContext();

      await user.click(screen.getByRole('button', { name: /copy full digest/i }));

      expect(await screen.findByRole('alert')).toHaveTextContent('Could not copy the digest.');
      expect(screen.getByRole('alert')).toHaveTextContent('sha256:abc123def456');
    });

    it('should render back button', () => {
      renderWithContext({ scenarios: [{ name: 'test-scenario' }] });

      expect(screen.getByRole('button', { name: /Back to Scenarios List/i })).toBeInTheDocument();
    });
  });

  describe('Cancel Button', () => {
    it('should render a cancel button and ask for confirmation', async () => {
      const user = userEvent.setup();
      renderWithContext();

      await user.click(screen.getByRole('button', { name: /^Cancel$/i }));

      expect(screen.getByText(/cancel scenario configuration/i)).toBeInTheDocument();
      expect(screen.getByText(/are you sure you want to cancel/i)).toBeInTheDocument();
    });

    it('dispatches CANCEL_WORKFLOW when cancellation is confirmed', async () => {
      const user = userEvent.setup();
      renderWithContext();

      await user.click(screen.getByRole('button', { name: /^Cancel$/i }));
      await user.click(screen.getByRole('button', { name: /yes, cancel/i }));

      expect(mockDispatch).toHaveBeenCalledWith({ type: 'CANCEL_WORKFLOW' });
    });

    it('dismisses the confirmation without leaving the page', async () => {
      const user = userEvent.setup();
      renderWithContext();

      await user.click(screen.getByRole('button', { name: /^Cancel$/i }));
      await user.click(screen.getByRole('button', { name: /no, continue editing/i }));

      expect(screen.queryByText(/cancel scenario configuration/i)).not.toBeInTheDocument();
      expect(mockDispatch).not.toHaveBeenCalledWith({ type: 'CANCEL_WORKFLOW' });
    });
  });

  describe('Required Fields Section', () => {
    it('should render required parameters section', () => {
      renderWithContext();

      expect(screen.getByText('Required Parameters')).toBeInTheDocument();
    });

    it('should display required fields only in required section', () => {
      renderWithContext();

      // Required Parameters section should be present
      expect(screen.getByText('Required Parameters')).toBeInTheDocument();
    });

    it('should update form values when required fields change', async () => {
      renderWithContext();

      // The DynamicFormBuilder will render the input field
      // This test verifies the component structure
      expect(screen.getByText('Required Parameters')).toBeInTheDocument();
    });

    it('shows an empty state when the scenario has no required parameters', () => {
      const scenarioWithoutRequiredFields: ScenarioDetailType = {
        ...mockScenarioDetail,
        fields: [mockScenarioDetail.fields[1]],
      };
      renderWithContext({ scenarioDetail: scenarioWithoutRequiredFields, scenarioFormValues: {} });

      expect(screen.getByText('No required parameters')).toBeInTheDocument();
      expect(screen.getByText(/can be previewed and run without filling this section/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Optional Parameters/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Preview Configuration/i })).toBeInTheDocument();
    });
  });

  describe('Optional Fields Section', () => {
    it('should render optional parameters toggle', () => {
      renderWithContext();

      expect(screen.getByRole('button', { name: /Optional Parameters/i })).toBeInTheDocument();
    });

    it('should expand optional fields when toggle clicked', async () => {
      const user = userEvent.setup();
      renderWithContext();

      const toggle = screen.getByRole('button', { name: /Optional Parameters/i });
      await user.click(toggle);

      expect(toggle).toHaveAttribute('aria-expanded', 'true');
    });

    it('should hide optional fields by default', () => {
      renderWithContext();

      const toggle = screen.getByRole('button', { name: /Optional Parameters/i });
      expect(toggle).toHaveAttribute('aria-expanded', 'false');
    });
  });

  describe('Global Parameters Section', () => {
    it('shows required and optional global cards with their fields', async () => {
      const user = userEvent.setup();
      renderWithContext({
        scenarioGlobals: {
          ...mockScenarioGlobals,
          fields: [
            { ...mockScenarioGlobals.fields[0], required: true },
            {
              name: 'optional-global', variable: 'OPTIONAL_GLOBAL', short_description: 'Optional global',
              description: 'Optional global', type: 'string', required: false,
            },
          ],
        }
      });

      await user.click(screen.getByRole('button', { name: /Global Parameters/i }));
      expect(screen.getByText('Required Global Parameters')).toBeInTheDocument();
      expect(screen.getByText('Optional Global Parameters')).toBeInTheDocument();
      expect(screen.getByRole('textbox', { name: 'Prometheus URL' })).toBeInTheDocument();
      expect(screen.getByRole('textbox', { name: 'Optional global' })).toBeInTheDocument();
    });

    it('should render global parameters toggle', () => {
      renderWithContext();

      expect(screen.getByRole('button', { name: /Global Parameters/i })).toBeInTheDocument();
    });

    it('should fetch global parameters when toggle expanded', async () => {
      const user = userEvent.setup();
      vi.mocked(operatorApi.getScenarioGlobals).mockResolvedValueOnce(mockScenarioGlobals);

      renderWithContext();

      const toggle = screen.getByRole('button', { name: /Global Parameters/i });
      await user.click(toggle);

      await waitFor(() => {
        expect(operatorApi.getScenarioGlobals).toHaveBeenCalledWith('pod-scenarios', {});
      });

      await waitFor(() => {
        expect(mockDispatch).toHaveBeenCalledWith({
          type: 'SCENARIO_GLOBALS_SUCCESS',
          payload: { scenarioGlobals: mockScenarioGlobals },
        });
      });
    });

    it('should show loading spinner while fetching globals', async () => {
      const user = userEvent.setup();
      let resolveGlobals!: (value: ScenarioGlobals) => void;
      vi.mocked(operatorApi.getScenarioGlobals).mockImplementation(
        () => new Promise(resolve => { resolveGlobals = resolve; })
      );

      renderWithContext();

      const toggle = screen.getByRole('button', { name: /Global Parameters/i });
      await user.click(toggle);

      await waitFor(() => {
        expect(screen.getByText('Loading global parameters...')).toBeInTheDocument();
      });

      resolveGlobals(mockScenarioGlobals);

      await waitFor(() => {
        expect(mockDispatch).toHaveBeenCalledWith({
          type: 'SCENARIO_GLOBALS_SUCCESS',
          payload: { scenarioGlobals: mockScenarioGlobals },
        });
      });
    });

    it('should handle error when fetching globals', async () => {
      const user = userEvent.setup();
      const errorMessage = 'Failed to fetch globals';
      vi.mocked(operatorApi.getScenarioGlobals).mockRejectedValueOnce(new Error(errorMessage));

      renderWithContext();

      const toggle = screen.getByRole('button', { name: /Global Parameters/i });
      await user.click(toggle);

      await waitFor(() => {
        expect(mockDispatch).toHaveBeenCalledWith({
          type: 'SCENARIO_GLOBALS_ERROR',
          payload: {
            message: errorMessage,
            type: 'api_error',
          },
        });
      });
    });

    it('should not fetch globals again if already loaded', async () => {
      const user = userEvent.setup();
      renderWithContext({ scenarioGlobals: mockScenarioGlobals });

      const toggle = screen.getByRole('button', { name: /Global Parameters/i });
      await user.click(toggle);

      // Should not call API again
      expect(operatorApi.getScenarioGlobals).not.toHaveBeenCalled();
    });
  });

  describe('Form Validation', () => {
    it('should enable preview button when required fields filled', () => {
      renderWithContext({
        scenarioFormValues: {
          NAMESPACE: 'default',
        },
      });

      const previewButton = screen.getByRole('button', { name: /Preview Configuration/i });
      expect(previewButton).toBeInTheDocument();
    });

    it('should show validation errors when preview clicked with missing fields', async () => {
      const user = userEvent.setup();
      renderWithContext({
        scenarioFormValues: {},
      });

      const previewButton = screen.getByRole('button', { name: /Preview Configuration/i });
      await user.click(previewButton);

      await waitFor(() => {
        expect(screen.getByText(/Form validation errors/i)).toBeInTheDocument();
        expect(screen.getByText(/Target namespace is required/i)).toBeInTheDocument();
      });
    });
  });

  describe('Configuration Preview', () => {
    it('should show preview when preview button clicked with valid form', async () => {
      const user = userEvent.setup();
      renderWithContext({
        scenarioFormValues: {
          NAMESPACE: 'default',
        },
      });

      const previewButton = screen.getByRole('button', { name: /Preview Configuration/i });
      await user.click(previewButton);

      expect(screen.getByText('Configuration Preview')).toBeInTheDocument();
      expect(screen.getByText('Scenario Parameters')).toBeInTheDocument();
    });

    it('should display scenario parameters in preview table', async () => {
      const user = userEvent.setup();
      renderWithContext({
        scenarioFormValues: {
          NAMESPACE: 'default',
        },
      });

      const previewButton = screen.getByRole('button', { name: /Preview Configuration/i });
      await user.click(previewButton);

      expect(screen.getByText('NAMESPACE')).toBeInTheDocument();
      expect(screen.getByText('default')).toBeInTheDocument();
    });

    it('should show edit button in preview mode', async () => {
      const user = userEvent.setup();
      renderWithContext({
        scenarioFormValues: {
          NAMESPACE: 'default',
        },
      });

      const previewButton = screen.getByRole('button', { name: /Preview Configuration/i });
      await user.click(previewButton);

      expect(screen.getByRole('button', { name: /Edit Configuration/i })).toBeInTheDocument();
    });

    it('should return to form when edit button clicked', async () => {
      const user = userEvent.setup();
      renderWithContext({
        scenarioFormValues: {
          NAMESPACE: 'default',
        },
      });

      const previewButton = screen.getByRole('button', { name: /Preview Configuration/i });
      await user.click(previewButton);

      const editButton = screen.getByRole('button', { name: /Edit Configuration/i });
      await user.click(editButton);

      expect(screen.getByText('Required Parameters')).toBeInTheDocument();
      expect(screen.queryByText('Configuration Preview')).not.toBeInTheDocument();
    });

    it('should mask secret fields in preview', async () => {
      const user = userEvent.setup();
      const detailWithSecret: ScenarioDetailType = {
        ...mockScenarioDetail,
        fields: [
          {
            name: 'api_key',
            variable: 'API_KEY',
            short_description: 'API Key',
            title: 'API Key',
            description: 'Secret API key for authentication',
            type: 'string',
            required: true,
            secret: true,
          },
        ],
      };

      renderWithContext({
        scenarioDetail: detailWithSecret,
        scenarioFormValues: {
          API_KEY: 'super-secret-key',
        },
      });

      const previewButton = screen.getByRole('button', { name: /Preview Configuration/i });
      await user.click(previewButton);

      expect(screen.getByText('••••••••')).toBeInTheDocument();
      expect(screen.queryByText('super-secret-key')).not.toBeInTheDocument();
    });

    it('should show default values when field is empty', async () => {
      const user = userEvent.setup();
      renderWithContext({
        scenarioFormValues: {
          NAMESPACE: 'default',
        },
      });

      const previewButton = screen.getByRole('button', { name: /Preview Configuration/i });
      await user.click(previewButton);

      // KILL_COUNT should show default value '1'
      expect(screen.getByText('1')).toBeInTheDocument();
    });

    it('should mask cloud-injected fields in preview when credential is applied', async () => {
      const user = userEvent.setup();
      const detailWithCloudFields: ScenarioDetailType = {
        ...mockScenarioDetail,
        fields: [
          ...mockScenarioDetail.fields,
          {
            name: 'ibmc-url',
            variable: 'IBMC_URL',
            short_description: 'IBM Cloud URL [*IBM Cloud only*]',
            title: 'IBM Cloud URL',
            description: 'IBM Cloud URL',
            type: 'string',
            required: false,
            default: '',
          },
          {
            name: 'ibmc-api-key',
            variable: 'IBMC_APIKEY',
            short_description: 'IBM Cloud API key [*IBM Cloud only*]',
            title: 'IBM Cloud API key',
            description: 'IBM Cloud API Key',
            type: 'string',
            required: false,
            default: '',
            secret: true,
          },
        ],
      };

      vi.mocked(cloudCredentialsApi.listAvailable).mockResolvedValue([
        { name: 'ibm1', provider: 'ibmcloud', description: 'IBM test cred' },
      ]);

      renderWithContext({
        scenarioDetail: detailWithCloudFields,
        scenarioFormValues: {
          NAMESPACE: 'default',
        },
      });

      await waitFor(() => {
        expect(screen.getByText('Load Cloud Credential')).toBeInTheDocument();
      });

      const credSelect = screen.getByRole('combobox', { name: /Load from saved credential/i });
      await user.selectOptions(credSelect, 'ibm1');

      const previewButton = screen.getByRole('button', { name: /Preview Configuration/i });
      await user.click(previewButton);

      const maskedValues = screen.getAllByText('••••••••');
      expect(maskedValues.length).toBeGreaterThanOrEqual(2);
      expect(screen.queryByText('(empty)')).not.toBeInTheDocument();
    });
  });

  describe('Running Scenario', () => {
    const mockCreateResponse: CreateScenarioRunResponse = {
      scenarioRunName: 'test-run-123',
      targetClusters: {
        'krkn-operator': ['cluster1'],
      },
      totalTargets: 1,
    };

    const mockStatusResponse: ScenarioRunStatusResponse = {
      scenarioRunName: 'test-run-123',
      phase: 'Running',
      totalTargets: 1,
      successfulJobs: 0,
      failedJobs: 0,
      runningJobs: 1,
      clusterJobs: [
        {
          providerName: 'krkn-operator',
          clusterName: 'cluster1',
          jobId: 'job-123',
          podName: 'krkn-job-pod-123',
          phase: 'Running',
          message: '',
        },
      ],
    };

    const mockActiveRuns: ActiveRunsResponse = {
      totalActiveRuns: 0,
      totalClusters: 0,
      clusterRuns: {},
    };

    it('refreshes health and removes a cluster that became unhealthy before submission', async () => {
      const user = userEvent.setup();
      vi.mocked(operatorApi.getClusters).mockResolvedValueOnce({
        status: 'ready',
        targetData: {
          'krkn-operator': [{
            'cluster-name': 'cluster1',
            'cluster-api-url': 'https://api.cluster1.example.com:6443',
            'cluster-status': 'unhealthy',
            online: true,
          }],
        },
      });
      renderWithContext({ scenarioFormValues: { NAMESPACE: 'default' } });

      await user.click(screen.getByRole('button', { name: /Preview Configuration/i }));
      await user.click(screen.getByRole('button', { name: /Run Scenarios/i }));

      expect(await screen.findByText(/Cluster availability changed before submission/)).toBeInTheDocument();
      expect(operatorApi.getClusters).toHaveBeenCalledWith('test-uuid-123');
      expect(mockDispatch).toHaveBeenCalledWith({
        type: 'TOGGLE_CLUSTER',
        payload: { cluster: expect.objectContaining({ operatorName: 'krkn-operator', clusterName: 'cluster1' }) },
      });
      expect(operatorApi.getActiveRuns).not.toHaveBeenCalled();
      expect(operatorApi.runScenario).not.toHaveBeenCalled();
    });

    it('does not submit when cluster health cannot be refreshed', async () => {
      const user = userEvent.setup();
      vi.mocked(operatorApi.getClusters).mockRejectedValueOnce(new Error('discovery unavailable'));
      renderWithContext({ scenarioFormValues: { NAMESPACE: 'default' } });

      await user.click(screen.getByRole('button', { name: /Preview Configuration/i }));
      await user.click(screen.getByRole('button', { name: /Run Scenarios/i }));

      expect(await screen.findByText(/Could not verify cluster availability before running: discovery unavailable/)).toBeInTheDocument();
      expect(operatorApi.getActiveRuns).not.toHaveBeenCalled();
      expect(operatorApi.runScenario).not.toHaveBeenCalled();
    });

    it('runs without a workspace when the workspace catalog is empty', async () => {
      const user = userEvent.setup();
      vi.mocked(operatorApi.runScenario).mockResolvedValueOnce(mockCreateResponse);
      vi.mocked(operatorApi.getScenarioRunStatus).mockResolvedValueOnce(mockStatusResponse);
      vi.mocked(operatorApi.getActiveRuns).mockResolvedValueOnce(mockActiveRuns);

      renderWithContext({
        scenarioFormValues: {
          NAMESPACE: 'default',
        },
      });

      const previewButton = screen.getByRole('button', { name: /Preview Configuration/i });
      await user.click(previewButton);

      const runButton = screen.getByRole('button', { name: /Run Scenarios/i });
      await user.click(runButton);

      await waitFor(() => {
        expect(operatorApi.getActiveRuns).toHaveBeenCalled();
      });

      await waitFor(() => {
        expect(operatorApi.runScenario).toHaveBeenCalledWith(
          expect.objectContaining({ workspace: undefined, rollbackEnabled: false }),
        );
      });
    });

    it('links to the settings workspaces tab when rollback is enabled without a workspace', async () => {
      const user = userEvent.setup();
      renderWithContext({ scenarioFormValues: { NAMESPACE: 'default' } });

      await user.click(screen.getByRole('checkbox', { name: 'Enable rollback' }));

      const link = screen.getByRole('link', { name: /Settings/ });
      expect(link).toHaveAttribute('href', '/app?page=settings&tab=workspaces');
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    });

    it('shows no settings link for non-admins enabling rollback without a workspace', async () => {
      roleState.isAdmin = false;
      const user = userEvent.setup();
      renderWithContext({ scenarioFormValues: { NAMESPACE: 'default' } });

      await user.click(screen.getByRole('checkbox', { name: 'Enable rollback' }));

      expect(screen.getByText(/Ask an administrator to create a workspace/)).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: /Settings/ })).not.toBeInTheDocument();
    });

    it('runs without rollback when workspace discovery fails before preview', async () => {
      const user = userEvent.setup();
      vi.mocked(workspacesApi.listAvailable).mockRejectedValueOnce(new Error('workspace catalog unavailable'));
      vi.mocked(operatorApi.runScenario).mockResolvedValueOnce(mockCreateResponse);
      vi.mocked(operatorApi.getScenarioRunStatus).mockResolvedValueOnce(mockStatusResponse);
      vi.mocked(operatorApi.getActiveRuns).mockResolvedValueOnce(mockActiveRuns);
      renderWithContext({ scenarioFormValues: { NAMESPACE: 'default' } });

      await user.click(screen.getByRole('button', { name: /Preview Configuration/i }));
      expect(await screen.findByText('Configuration Preview')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: /Run Scenarios/i }));

      await waitFor(() => {
        expect(operatorApi.runScenario).toHaveBeenCalledWith(
          expect.objectContaining({ workspace: undefined, rollbackEnabled: false }),
        );
      });
    });

    it('confirms preview when workspaces exist but rollback is disabled', async () => {
      const user = userEvent.setup();
      vi.mocked(workspacesApi.listAvailable).mockResolvedValue([{ name: 'shared', available: true, availableToAll: true }]);
      renderWithContext({ scenarioFormValues: { NAMESPACE: 'default' } });

      await user.click(screen.getByRole('button', { name: /Preview Configuration/i }));
      const confirmation = await screen.findByRole('dialog', { name: 'Rollback is not enabled' });
      expect(confirmation).toHaveTextContent('Workspaces are available, but rollback is not enabled.');
      await user.click(within(confirmation).getByRole('button', { name: 'Cancel' }));
      expect(screen.getByRole('button', { name: /Preview Configuration/i })).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /Preview Configuration/i }));
      await user.click(within(screen.getByRole('dialog', { name: 'Rollback is not enabled' })).getByRole('button', { name: 'Continue' }));
      expect(screen.getByText('Configuration Preview')).toBeInTheDocument();
    });

    it('explains why retries are disabled when rollback is enabled', async () => {
      const user = userEvent.setup();
      renderWithContext({ scenarioFormValues: { NAMESPACE: 'default' } });
      await user.click(screen.getByLabelText('Enable rollback'));
      expect(screen.getByText(/A retry can change the cluster again and leave another set of rollback files/)).toBeInTheDocument();
      expect(screen.getByText('Why retries are disabled').closest('.pf-v5-c-alert')).toHaveClass('pf-m-info');
    });

    it('requires a workspace when rollback is enabled', async () => {
      const user = userEvent.setup();
      renderWithContext({ scenarioFormValues: { NAMESPACE: 'default' }, rerunRollbackEnabled: true });
      await user.click(screen.getByRole('button', { name: /Preview Configuration/i }));
      await user.click(screen.getByRole('button', { name: /Run Scenarios/i }));
      expect(await screen.findByText(/Enable rollback requires a workspace/)).toBeInTheDocument();
      expect(operatorApi.runScenario).not.toHaveBeenCalled();
    });

    it('keeps workspace selection independent from rollback', async () => {
      const user = userEvent.setup();
      const workspace = { name: 'shared', workspaceUid: 'wrapper-uid', claimUid: 'pvc-uid' };
      vi.mocked(operatorApi.runScenario).mockResolvedValue(mockCreateResponse);
      vi.mocked(operatorApi.getActiveRuns).mockResolvedValue(mockActiveRuns);
      renderWithContext({ scenarioFormValues: { NAMESPACE: 'default' }, rerunWorkspace: workspace });
      await user.click(screen.getByRole('button', { name: /Preview Configuration/i }));
      await user.click(screen.getByRole('button', { name: /Run Scenarios/i }));
      await waitFor(() => expect(operatorApi.runScenario).toHaveBeenCalledWith(
        expect.objectContaining({ workspace, rollbackEnabled: false }),
      ));
    });

    it('sends rollback enabled with the selected workspace', async () => {
      const user = userEvent.setup();
      const workspace = { name: 'shared', workspaceUid: 'wrapper-uid', claimUid: 'pvc-uid' };
      vi.mocked(operatorApi.runScenario).mockResolvedValue(mockCreateResponse);
      vi.mocked(operatorApi.getActiveRuns).mockResolvedValue(mockActiveRuns);
      renderWithContext({ scenarioFormValues: { NAMESPACE: 'default' }, rerunWorkspace: workspace, rerunRollbackEnabled: true });
      await user.click(screen.getByRole('button', { name: /Preview Configuration/i }));
      await user.click(screen.getByRole('button', { name: /Run Scenarios/i }));
      await waitFor(() => expect(operatorApi.runScenario).toHaveBeenCalledWith(
        expect.objectContaining({ workspace, rollbackEnabled: true, maxRetries: 0 }),
      ));
    });

    it('hydrates workspace and rollback after replay details arrive', async () => {
      const user = userEvent.setup();
      const workspace = { name: 'shared', workspaceUid: 'wrapper-uid', claimUid: 'pvc-uid' };
      vi.mocked(operatorApi.runScenario).mockResolvedValue(mockCreateResponse);
      vi.mocked(operatorApi.getActiveRuns).mockResolvedValue(mockActiveRuns);
      const view = renderWithContext({ phase: 'loading_scenario_detail', scenarioDetail: null });
      view.rerender(
        <AppContext.Provider value={{ state: { ...baseState, rerunWorkspace: workspace, rerunRollbackEnabled: true }, dispatch: mockDispatch }}>
          <ScenarioDetail scenarioName="pod-scenarios" registryConfig={null} />
        </AppContext.Provider>,
      );
      await user.click(screen.getByRole('button', { name: /Preview Configuration/i }));
      await user.click(screen.getByRole('button', { name: /Run Scenarios/i }));
      await waitFor(() => expect(operatorApi.runScenario).toHaveBeenCalledWith(
        expect.objectContaining({ workspace, rollbackEnabled: true }),
      ));
    });

    it('preserves the declared mount path for a touched global file parameter', async () => {
      const user = userEvent.setup();
      const resiliencyFile = new File(['slo: {}'], 'resiliency.yaml', { type: 'application/yaml' });
      const globalFileMountPath = '/home/krkn/resiliency-file.yaml';
      vi.mocked(operatorApi.runScenario).mockResolvedValueOnce(mockCreateResponse);
      vi.mocked(operatorApi.getScenarioRunStatus).mockResolvedValueOnce(mockStatusResponse);
      vi.mocked(operatorApi.getActiveRuns).mockResolvedValueOnce(mockActiveRuns);

      renderWithContext({
        scenarioFormValues: { NAMESPACE: 'default' },
        scenarioGlobals: {
          ...mockScenarioGlobals,
          fields: [{
            name: 'resiliency-file',
            variable: 'RESILIENCY_FILE',
            short_description: 'Resiliency score metrics file',
            description: 'SLO definitions for resiliency scoring',
            type: 'file',
            mount_path: globalFileMountPath,
          }],
        },
        globalFormValues: { RESILIENCY_FILE: resiliencyFile },
        globalTouchedFields: { RESILIENCY_FILE: true },
      });

      await user.click(screen.getByRole('button', { name: /Preview Configuration/i }));
      await user.click(screen.getByRole('button', { name: /Run Scenarios/i }));

      await waitFor(() => {
        expect(operatorApi.runScenario).toHaveBeenCalledWith(
          expect.objectContaining({
            files: [{
              name: 'resiliency.yaml',
              content: expect.any(String),
              mountPath: globalFileMountPath,
            }],
          }),
        );
      });
    });

    it('allows a scenario without required parameters to preview and run', async () => {
      const user = userEvent.setup();
      const scenarioWithoutRequiredFields: ScenarioDetailType = {
        ...mockScenarioDetail,
        fields: [mockScenarioDetail.fields[1]],
      };
      vi.mocked(operatorApi.runScenario).mockResolvedValueOnce(mockCreateResponse);
      vi.mocked(operatorApi.getScenarioRunStatus).mockResolvedValueOnce(mockStatusResponse);
      vi.mocked(operatorApi.getActiveRuns).mockResolvedValueOnce(mockActiveRuns);

      renderWithContext({
        scenarioDetail: scenarioWithoutRequiredFields,
        scenarioFormValues: {},
      });

      await user.click(screen.getByRole('button', { name: /Preview Configuration/i }));
      expect(screen.getByText('Configuration Preview')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: /Run Scenarios/i }));

      await waitFor(() => {
        expect(operatorApi.runScenario).toHaveBeenCalled();
      });
    });

    it('sends selected visible categories with a new scenario run', async () => {
      const user = userEvent.setup();
      vi.mocked(operatorApi.getCategories).mockResolvedValueOnce({
        categories: [
          { name: 'network', color: '#d40078', availableToAll: true },
          { name: 'reliability', color: '#ff9900', availableToAll: true },
        ],
        total: 2,
      });
      vi.mocked(operatorApi.runScenario).mockResolvedValueOnce(mockCreateResponse);
      vi.mocked(operatorApi.getScenarioRunStatus).mockResolvedValueOnce(mockStatusResponse);
      vi.mocked(operatorApi.getActiveRuns).mockResolvedValueOnce(mockActiveRuns);

      renderWithContext({ scenarioFormValues: { NAMESPACE: 'default' } });
      await user.click(await screen.findByRole('button', { name: /assign categories to this run/i }));
      await user.click(screen.getByRole('checkbox', { name: 'network' }));
      await user.click(screen.getByRole('button', { name: /Preview Configuration/i }));
      await user.click(screen.getByRole('button', { name: /Run Scenarios/i }));

      await waitFor(() => {
        expect(operatorApi.runScenario).toHaveBeenCalledWith(
          expect.objectContaining({ categories: ['network'] }),
        );
      });
    });

    it('restores only currently visible categories when replaying a scenario run', async () => {
      const user = userEvent.setup();
      vi.mocked(operatorApi.getCategories).mockResolvedValueOnce({
        categories: [{ name: 'network', color: '#d40078', availableToAll: true }],
        total: 1,
      });
      vi.mocked(operatorApi.runScenario).mockResolvedValueOnce(mockCreateResponse);
      vi.mocked(operatorApi.getScenarioRunStatus).mockResolvedValueOnce(mockStatusResponse);
      vi.mocked(operatorApi.getActiveRuns).mockResolvedValueOnce(mockActiveRuns);

      renderWithContext({
        scenarioFormValues: { NAMESPACE: 'default' },
        scenarios: [{ name: 'pod-scenarios', signature_status: 'signed' }],
        rerunScenario: { name: 'pod-scenarios', private: false },
        rerunCategories: ['network', 'no-longer-visible'],
      });

      await waitForSignatureVerification();
      const toggle = await screen.findByRole('button', { name: /assign categories to this run/i });
      await waitFor(() => expect(toggle).toHaveTextContent('1 category selected'));
      await user.click(toggle);
      expect(screen.getByRole('checkbox', { name: 'network' })).toBeChecked();
      expect(screen.queryByRole('checkbox', { name: 'no-longer-visible' })).not.toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /Preview Configuration/i }));
      await user.click(screen.getByRole('button', { name: /Run Scenarios/i }));
      await waitFor(() => {
        expect(operatorApi.runScenario).toHaveBeenCalledWith(
          expect.objectContaining({ categories: ['network'] }),
        );
      });
    });

    it('keeps replay categories when the category catalog fails to load', async () => {
      const user = userEvent.setup();
      vi.mocked(operatorApi.getCategories).mockRejectedValueOnce(new Error('temporary failure'));
      vi.mocked(operatorApi.runScenario).mockResolvedValueOnce(mockCreateResponse);
      vi.mocked(operatorApi.getScenarioRunStatus).mockResolvedValueOnce(mockStatusResponse);
      vi.mocked(operatorApi.getActiveRuns).mockResolvedValueOnce(mockActiveRuns);

      renderWithContext({
        scenarioFormValues: { NAMESPACE: 'default' },
        scenarios: [{ name: 'pod-scenarios', signature_status: 'signed' }],
        rerunScenario: { name: 'pod-scenarios', private: false },
        rerunCategories: ['network'],
      });

      await waitForSignatureVerification();
      await waitFor(() => expect(screen.getByText('Categories could not be loaded')).toBeInTheDocument());
      await user.click(screen.getByRole('button', { name: /Preview Configuration/i }));
      await user.click(screen.getByRole('button', { name: /Run Scenarios/i }));

      await waitFor(() => {
        expect(operatorApi.runScenario).toHaveBeenCalledWith(
          expect.objectContaining({ categories: ['network'] }),
        );
      });
    });

    it('should serialize a customized maximum retry count', async () => {
      const user = userEvent.setup();
      vi.mocked(operatorApi.runScenario).mockResolvedValueOnce(mockCreateResponse);
      vi.mocked(operatorApi.getScenarioRunStatus).mockResolvedValueOnce(mockStatusResponse);
      vi.mocked(operatorApi.getActiveRuns).mockResolvedValueOnce(mockActiveRuns);

      renderWithContext({ scenarioFormValues: { NAMESPACE: 'default' } });
      await user.click(screen.getByRole('button', { name: /Preview Configuration/i }));

      const retriesInput = screen.getByRole('spinbutton', { name: /Maximum retries/i });
      await user.clear(retriesInput);
      await user.type(retriesInput, '5');
      await user.click(screen.getByRole('button', { name: /Run Scenarios/i }));

      await waitFor(() => {
        expect(operatorApi.runScenario).toHaveBeenCalledWith(expect.objectContaining({ maxRetries: 5 }));
      });
    });

    it('rejects fractional maximum retries before submitting', async () => {
      const user = userEvent.setup();
      renderWithContext({ scenarioFormValues: { NAMESPACE: 'default' } });
      await user.click(screen.getByRole('button', { name: /Preview Configuration/i }));

      const retriesInput = screen.getByRole('spinbutton', { name: /Maximum retries/i });
      await user.clear(retriesInput);
      await user.type(retriesInput, '1.5');
      await user.click(screen.getByRole('button', { name: /Run Scenarios/i }));

      expect(await screen.findByText('Maximum retries must be a non-negative whole number.')).toBeInTheDocument();
      expect(operatorApi.runScenario).not.toHaveBeenCalled();
    });

    it('includes retry-exhausted jobs in the immediate failure summary', async () => {
      const user = userEvent.setup();
      vi.mocked(operatorApi.runScenario).mockResolvedValueOnce(mockCreateResponse);
      vi.mocked(operatorApi.getScenarioRunStatus).mockResolvedValueOnce({
        ...mockStatusResponse,
        failedJobs: 1,
        clusterJobs: [{
          providerName: 'krkn-operator',
          clusterName: 'cluster1',
          jobId: 'job-123',
          podName: 'pod-123',
          phase: 'MaxRetriesExceeded',
          message: 'retry limit reached',
        }],
      });
      vi.mocked(operatorApi.getActiveRuns).mockResolvedValueOnce(mockActiveRuns);

      renderWithContext({ scenarioFormValues: { NAMESPACE: 'default' } });
      await user.click(screen.getByRole('button', { name: /Preview Configuration/i }));
      await user.click(screen.getByRole('button', { name: /Run Scenarios/i }));

      await waitFor(() => {
        expect(screen.getByText(/retry limit reached/)).toBeInTheDocument();
      });
    });

    it('should run scenario when Enter is pressed in a parameter field', async () => {
      const user = userEvent.setup();
      vi.mocked(operatorApi.runScenario).mockResolvedValueOnce(mockCreateResponse);
      vi.mocked(operatorApi.getScenarioRunStatus).mockResolvedValueOnce(mockStatusResponse);
      vi.mocked(operatorApi.getActiveRuns).mockResolvedValueOnce(mockActiveRuns);

      renderWithContext({
        scenarioFormValues: {
          NAMESPACE: 'default',
        },
      });

      await user.click(screen.getByRole('button', { name: /Optional Parameters/i }));
      const killCountInput = screen.getByRole('spinbutton', { name: /Number of pods to kill/i });
      await user.click(killCountInput);
      await user.keyboard('{Enter}');

      await waitFor(() => {
        expect(operatorApi.runScenario).toHaveBeenCalledTimes(1);
      });
    });

    it('should ignore repeated Enter while a scenario submission is pending', async () => {
      const user = userEvent.setup();
      let resolveActiveRuns!: (response: ActiveRunsResponse) => void;
      vi.mocked(operatorApi.getActiveRuns).mockImplementation(
        () => new Promise((resolve) => { resolveActiveRuns = resolve; })
      );
      vi.mocked(operatorApi.runScenario).mockResolvedValueOnce(mockCreateResponse);
      vi.mocked(operatorApi.getScenarioRunStatus).mockResolvedValueOnce(mockStatusResponse);

      renderWithContext({ scenarioFormValues: { NAMESPACE: 'default' } });

      await user.click(screen.getByRole('button', { name: /Optional Parameters/i }));
      const killCountInput = screen.getByRole('spinbutton', { name: /Number of pods to kill/i });
      await user.click(killCountInput);
      await user.keyboard('{Enter}');
      await waitFor(() => expect(operatorApi.getActiveRuns).toHaveBeenCalledTimes(1));

      await user.keyboard('{Enter}');

      expect(operatorApi.getActiveRuns).toHaveBeenCalledTimes(1);
      resolveActiveRuns(mockActiveRuns);
      await waitFor(() => expect(operatorApi.runScenario).toHaveBeenCalledTimes(1));
    });

    it('should not run scenario when Shift+Enter is pressed in a parameter field', async () => {
      const user = userEvent.setup();

      renderWithContext({
        scenarioFormValues: {
          NAMESPACE: 'default',
        },
      });

      const namespaceInput = screen.getByRole('combobox', { name: /Target namespace/i });
      await user.click(namespaceInput);
      await user.keyboard('{Shift>}{Enter}{/Shift}');

      expect(operatorApi.runScenario).not.toHaveBeenCalled();
    });

    it('should not run scenario for non-Enter keys in a parameter field', async () => {
      const user = userEvent.setup();

      renderWithContext({
        scenarioFormValues: {
          NAMESPACE: 'default',
        },
      });

      const namespaceInput = screen.getByRole('combobox', { name: /Target namespace/i });
      await user.click(namespaceInput);
      await user.keyboard('a');

      expect(operatorApi.runScenario).not.toHaveBeenCalled();
    });

    it('should run scenario when Enter is pressed on a select field', async () => {
      const user = userEvent.setup();
      const detailWithEnum: ScenarioDetailType = {
        ...mockScenarioDetail,
        fields: [
          {
            name: 'mode',
            variable: 'MODE',
            short_description: 'Mode',
            title: 'Mode',
            description: 'Scenario mode',
            type: 'enum',
            required: true,
            allowed_values: 'safe,fast',
            separator: ',',
          },
        ],
      };
      vi.mocked(operatorApi.runScenario).mockResolvedValueOnce(mockCreateResponse);
      vi.mocked(operatorApi.getScenarioRunStatus).mockResolvedValueOnce(mockStatusResponse);
      vi.mocked(operatorApi.getActiveRuns).mockResolvedValueOnce(mockActiveRuns);

      renderWithContext({
        scenarioDetail: detailWithEnum,
        scenarioFormValues: { MODE: 'safe' },
      });

      const modeSelect = screen.getByRole('combobox');
      await user.click(modeSelect);
      await user.keyboard('{Enter}');

      await waitFor(() => {
        expect(operatorApi.runScenario).toHaveBeenCalledTimes(1);
      });
    });

    it('should not run scenario when Enter is pressed in preview mode', async () => {
      const user = userEvent.setup();

      renderWithContext({
        startInPreview: true,
        scenarioFormValues: {
          NAMESPACE: 'default',
        },
      });

      const runNameInput = screen.getByPlaceholderText('e.g. nightly-pod-disruption-test');
      await user.click(runNameInput);
      await user.keyboard('{Enter}');

      expect(operatorApi.runScenario).not.toHaveBeenCalled();
    });

    it('should validate required fields before running from Enter', async () => {
      const user = userEvent.setup();

      renderWithContext({ scenarioFormValues: {} });

      await user.click(screen.getByRole('button', { name: /Optional Parameters/i }));
      const killCountInput = screen.getByRole('spinbutton', { name: /Number of pods to kill/i });
      await user.click(killCountInput);
      await user.keyboard('{Enter}');

      expect(operatorApi.runScenario).not.toHaveBeenCalled();
      expect(screen.getByText(/Target namespace is required/i)).toBeInTheDocument();
    });

    it('should validate pattern-constrained fields before running from Enter', async () => {
      const user = userEvent.setup();
      const detailWithValidator: ScenarioDetailType = {
        ...mockScenarioDetail,
        fields: [
          {
            ...(mockScenarioDetail.fields[0] as StringField),
            validator: '^[a-z]+$',
            validation_message: 'Use lowercase letters only',
          },
          mockScenarioDetail.fields[1],
        ],
      };

      renderWithContext({
        scenarioDetail: detailWithValidator,
        scenarioFormValues: { NAMESPACE: 'INVALID_VALUE' },
      });

      await user.click(screen.getByRole('button', { name: /Optional Parameters/i }));
      const killCountInput = screen.getByRole('spinbutton', { name: /Number of pods to kill/i });
      await user.click(killCountInput);
      await user.keyboard('{Enter}');

      expect(operatorApi.runScenario).not.toHaveBeenCalled();
      expect(screen.getAllByText(/Use lowercase letters only/i).length).toBeGreaterThan(0);
    });

    it('should block Enter while a managed file input is pending', async () => {
      const user = userEvent.setup();
      vi.mocked(operatorApi.getAvailableFiles).mockResolvedValue({
        files: [
          { fileId: 'file-1', fileName: 'metrics.yaml', description: 'Metrics config', availableToAll: true },
        ],
      });

      renderWithContext({ scenarioFormValues: { NAMESPACE: 'default' } });

      await waitFor(() => expect(operatorApi.getAvailableFiles).toHaveBeenCalled());
      await user.click(await screen.findByText('Select a file'));
      await user.click(await screen.findByText('metrics.yaml'));

      await user.click(screen.getByRole('button', { name: /Optional Parameters/i }));
      const killCountInput = screen.getByRole('spinbutton', { name: /Number of pods to kill/i });
      await user.click(killCountInput);
      await user.keyboard('{Enter}');

      expect(operatorApi.runScenario).not.toHaveBeenCalled();
      expect(screen.getByText('Pending file not added')).toBeInTheDocument();
    });

    it('should build correct scenario run request with public registry', async () => {
      const user = userEvent.setup();
      vi.mocked(operatorApi.runScenario).mockResolvedValueOnce(mockCreateResponse);
      vi.mocked(operatorApi.getScenarioRunStatus).mockResolvedValueOnce(mockStatusResponse);
      vi.mocked(operatorApi.getActiveRuns).mockResolvedValueOnce(mockActiveRuns);

      renderWithContext({
        scenarioFormValues: {
          NAMESPACE: 'default',
          KILL_COUNT: '5',
        },
      });

      const previewButton = screen.getByRole('button', { name: /Preview Configuration/i });
      await user.click(previewButton);

      const runButton = screen.getByRole('button', { name: /Run Scenarios/i });
      await user.click(runButton);

      await waitFor(() => {
        expect(operatorApi.runScenario).toHaveBeenCalledWith(
          expect.objectContaining({
            targetRequestId: 'test-uuid-123',
            targetClusters: {
              'krkn-operator': ['cluster1'],
            },
            scenario: { name: 'pod-scenarios', private: false },
            environment: expect.objectContaining({
              NAMESPACE: 'default',
              KILL_COUNT: '5',
            }),
          })
        );
      });
    });


    it('requires a baseline and submits score settings when scoring is enabled', async () => {
      const user = userEvent.setup();
      vi.mocked(operatorApi.runScenario).mockResolvedValueOnce(mockCreateResponse);
      vi.mocked(operatorApi.getScenarioRunStatus).mockResolvedValueOnce(mockStatusResponse);
      vi.mocked(operatorApi.getActiveRuns).mockResolvedValueOnce(mockActiveRuns);

      renderWithContext({
        scenarioFormValues: {
          NAMESPACE: 'default',
        },
      });

      await user.click(screen.getByRole('button', { name: /Preview Configuration/i }));

      const resiliencySwitch = screen.getByRole('checkbox');
      expect(resiliencySwitch).not.toBeChecked();
      await user.click(resiliencySwitch);
      expect(resiliencySwitch).toBeChecked();

      const baselineInput = screen.getByRole('spinbutton', { name: /baseline score/i });
      await user.click(screen.getByRole('button', { name: /Run Scenarios/i }));
      expect(screen.getByText('Baseline score is required')).toBeInTheDocument();
      expect(operatorApi.runScenario).not.toHaveBeenCalled();
      await user.type(baselineInput, '80.5');

      await user.click(screen.getByRole('button', { name: /Run Scenarios/i }));

      await waitFor(() => {
        expect(operatorApi.runScenario).toHaveBeenCalledWith(
          expect.objectContaining({ resiliencyScoreEnabled: true, resiliencyScoreBaseline: 80.5 })
        );
      });
      expect(mockDispatch).toHaveBeenCalledWith(expect.objectContaining({
        type: 'ADD_SCENARIO_RUN',
        payload: expect.objectContaining({ run: expect.objectContaining({ resiliencyScoreBaseline: 80.5 }) }),
      }));
    });

    it('restores score switch and baseline when rerunning a scored scenario', async () => {
      const user = userEvent.setup();
      vi.mocked(operatorApi.runScenario).mockResolvedValueOnce(mockCreateResponse);
      vi.mocked(operatorApi.getScenarioRunStatus).mockResolvedValueOnce(mockStatusResponse);
      vi.mocked(operatorApi.getActiveRuns).mockResolvedValueOnce(mockActiveRuns);

      renderWithContext({
        startInPreview: true,
        scenarios: [{ name: 'pod-scenarios', signature_status: 'signed' }],
        rerunScenario: { name: 'pod-scenarios', private: false },
        rerunResiliencyScoreEnabled: true,
        rerunResiliencyScoreBaseline: 75,
      } as Partial<AppState>);

      await waitForSignatureVerification();
      expect(screen.getByRole('checkbox')).toBeChecked();
      expect(screen.getByRole('spinbutton', { name: /baseline score/i })).toHaveValue(75);

      await user.click(screen.getByRole('button', { name: /Run Scenarios/i }));
      await waitFor(() => expect(operatorApi.runScenario).toHaveBeenCalledWith(
        expect.objectContaining({ resiliencyScoreEnabled: true, resiliencyScoreBaseline: 75 }),
      ));
    });

    it('starts a non-rerun scenario with scoring disabled despite stale rerun settings', async () => {
      const user = userEvent.setup();
      renderWithContext({
        rerunScenario: null,
        rerunResiliencyScoreEnabled: true,
        rerunResiliencyScoreBaseline: 75,
      });

      await user.click(screen.getByRole('button', { name: /Preview Configuration/i }));
      const scoreSwitch = screen.getByRole('checkbox');
      expect(scoreSwitch).not.toBeChecked();
      await user.click(scoreSwitch);
      expect((screen.getByRole('spinbutton', { name: /baseline score/i }) as HTMLInputElement).value).toBe('');
    });

    it('restores score settings after replay configuration loads into mounted form', async () => {
      const initialState = {
        ...baseState,
        startInPreview: true,
        scenarios: [{ name: 'pod-scenarios', signature_status: 'signed' as const }],
      };
      const { rerender } = renderWithContext(initialState);
      expect(screen.getByRole('checkbox')).not.toBeChecked();

      rerender(
        <AppContext.Provider value={{
          state: {
            ...initialState,
            rerunScenario: { name: 'pod-scenarios', private: false },
            rerunResiliencyScoreEnabled: true,
            rerunResiliencyScoreBaseline: 75,
          },
          dispatch: mockDispatch,
        }}>
          <ScenarioDetail scenarioName="pod-scenarios" registryConfig={null} />
        </AppContext.Provider>,
      );

      await waitFor(() => expect(screen.getByRole('checkbox')).toBeChecked());
      expect(screen.getByRole('spinbutton', { name: /baseline score/i })).toHaveValue(75);
    });

    it('clears mounted score settings when a rerun ends', async () => {
      const user = userEvent.setup();
      const rerunState = {
        ...baseState,
        startInPreview: true,
        scenarios: [{ name: 'pod-scenarios', signature_status: 'signed' as const }],
        rerunScenario: { name: 'pod-scenarios', private: false },
        rerunResiliencyScoreEnabled: true,
        rerunResiliencyScoreBaseline: 75,
      };
      const { rerender } = renderWithContext(rerunState);
      await waitForSignatureVerification();
      expect(screen.getByRole('checkbox')).toBeChecked();

      rerender(
        <AppContext.Provider value={{
          state: {
            ...rerunState,
            rerunScenario: null,
            rerunResiliencyScoreEnabled: undefined,
            rerunResiliencyScoreBaseline: undefined,
          },
          dispatch: mockDispatch,
        }}>
          <ScenarioDetail scenarioName="pod-scenarios" registryConfig={null} />
        </AppContext.Provider>,
      );

      await waitFor(() => expect(screen.getByRole('checkbox')).not.toBeChecked());
      await user.click(screen.getByRole('checkbox'));
      expect((screen.getByRole('spinbutton', { name: /baseline score/i }) as HTMLInputElement).value).toBe('');
    });

    it('rejects a negative baseline before submitting', async () => {
      const user = userEvent.setup();
      renderWithContext();
      await user.click(screen.getByRole('button', { name: /Preview Configuration/i }));
      await user.click(screen.getByRole('checkbox'));
      await user.type(screen.getByRole('spinbutton', { name: /baseline score/i }), '-1');
      await user.click(screen.getByRole('button', { name: /Run Scenarios/i }));

      expect(screen.getByText('Baseline score must be a non-negative number')).toBeInTheDocument();
      expect(operatorApi.runScenario).not.toHaveBeenCalled();
    });

    it('submits zero baseline', async () => {
      const user = userEvent.setup();
      vi.mocked(operatorApi.runScenario).mockResolvedValueOnce(mockCreateResponse);
      vi.mocked(operatorApi.getScenarioRunStatus).mockResolvedValueOnce(mockStatusResponse);
      vi.mocked(operatorApi.getActiveRuns).mockResolvedValueOnce(mockActiveRuns);
      renderWithContext();
      await user.click(screen.getByRole('button', { name: /Preview Configuration/i }));
      await user.click(screen.getByRole('checkbox'));
      await user.type(screen.getByRole('spinbutton', { name: /baseline score/i }), '0');
      await user.click(screen.getByRole('button', { name: /Run Scenarios/i }));
      await waitFor(() => expect(operatorApi.runScenario).toHaveBeenCalledWith(
        expect.objectContaining({ resiliencyScoreBaseline: 0 }),
      ));
    });

    it('omits baseline after scoring is disabled', async () => {
      const user = userEvent.setup();
      vi.mocked(operatorApi.runScenario).mockResolvedValueOnce(mockCreateResponse);
      vi.mocked(operatorApi.getScenarioRunStatus).mockResolvedValueOnce(mockStatusResponse);
      vi.mocked(operatorApi.getActiveRuns).mockResolvedValueOnce(mockActiveRuns);
      renderWithContext();
      await user.click(screen.getByRole('button', { name: /Preview Configuration/i }));
      const scoreSwitch = screen.getByRole('checkbox');
      await user.click(scoreSwitch);
      await user.type(screen.getByRole('spinbutton', { name: /baseline score/i }), '80');
      await user.click(scoreSwitch);
      expect(screen.queryByRole('spinbutton', { name: /baseline score/i })).not.toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: /Run Scenarios/i }));
      await waitFor(() => expect(operatorApi.runScenario).toHaveBeenCalled());
      expect(JSON.stringify(vi.mocked(operatorApi.runScenario).mock.calls[0][0])).not.toContain('resiliencyScoreBaseline');
    });

    it('should build correct scenario image for private registry', async () => {
      const user = userEvent.setup();
      vi.mocked(operatorApi.runScenario).mockResolvedValueOnce(mockCreateResponse);
      vi.mocked(operatorApi.getScenarioRunStatus).mockResolvedValueOnce(mockStatusResponse);
      vi.mocked(operatorApi.getActiveRuns).mockResolvedValueOnce(mockActiveRuns);

      const registryConfig: ScenariosRequest = {
        registryName: 'corp-registry',
      };

      renderWithContext(
        {
          scenarioFormValues: {
            NAMESPACE: 'default',
          },
          registryType: 'private',
          registryConfig,
        },
        registryConfig
      );

      const previewButton = screen.getByRole('button', { name: /Preview Configuration/i });
      await user.click(previewButton);

      const runButton = screen.getByRole('button', { name: /Run Scenarios/i });
      await user.click(runButton);

      await waitFor(() => {
        expect(operatorApi.runScenario).toHaveBeenCalledWith(
          expect.objectContaining({
            scenario: { name: 'pod-scenarios', private: true, registryName: 'corp-registry' },
          })
        );
      });
    });

    it('should preserve the scenario reference when rerunning', async () => {
      const user = userEvent.setup();
      vi.mocked(operatorApi.runScenario).mockResolvedValueOnce(mockCreateResponse);
      vi.mocked(operatorApi.getScenarioRunStatus).mockResolvedValueOnce(mockStatusResponse);
      vi.mocked(operatorApi.getActiveRuns).mockResolvedValueOnce(mockActiveRuns);

      renderWithContext({
        rerunScenario: { name: 'pod-scenarios', private: true, registryName: 'rerun-registry' },
        scenarios: [{ name: 'pod-scenarios', signature_status: 'signed' }],
        scenarioFormValues: { NAMESPACE: 'default' },
      });

      await waitForSignatureVerification();
      await user.click(screen.getByRole('button', { name: /Preview Configuration/i }));
      await user.click(screen.getByRole('button', { name: /Run Scenarios/i }));

      await waitFor(() => {
        expect(operatorApi.runScenario).toHaveBeenCalledWith(
          expect.objectContaining({
            scenario: { name: 'pod-scenarios', private: true, registryName: 'rerun-registry' },
          })
        );
      });
    });

    it('allows a signed rerun when the scenario list was not loaded', async () => {
      const user = userEvent.setup();
      vi.mocked(operatorApi.getScenarios).mockResolvedValueOnce({
        scenarios: [{ name: 'pod-scenarios', signature_status: 'signed' }],
      });
      vi.mocked(operatorApi.runScenario).mockResolvedValueOnce(mockCreateResponse);
      vi.mocked(operatorApi.getScenarioRunStatus).mockResolvedValueOnce(mockStatusResponse);
      vi.mocked(operatorApi.getActiveRuns).mockResolvedValueOnce(mockActiveRuns);

      renderWithContext({
        rerunScenario: { name: 'pod-scenarios', private: false },
        scenarios: null,
        scenarioFormValues: { NAMESPACE: 'default' },
      });

      await waitForSignatureVerification();
      await user.click(screen.getByRole('button', { name: /Preview Configuration/i }));
      await user.click(screen.getByRole('button', { name: /Run Scenarios/i }));

      await waitFor(() => {
        expect(operatorApi.getScenarios).toHaveBeenCalledWith({});
        expect(operatorApi.runScenario).toHaveBeenCalled();
      });
    });

    it('resubmits the saved cloud credential when replaying a signed scenario', async () => {
      const user = userEvent.setup();
      vi.mocked(cloudCredentialsApi.listAvailable).mockResolvedValueOnce([
        { name: 'aws-ci', provider: 'aws', description: 'AWS test credential' },
      ]);
      vi.mocked(operatorApi.getScenarios).mockResolvedValueOnce({
        scenarios: [{ name: 'pod-scenarios', signature_status: 'signed' }],
      });
      vi.mocked(operatorApi.runScenario).mockResolvedValueOnce(mockCreateResponse);
      vi.mocked(operatorApi.getScenarioRunStatus).mockResolvedValueOnce(mockStatusResponse);
      vi.mocked(operatorApi.getActiveRuns).mockResolvedValueOnce(mockActiveRuns);

      renderWithContext({
        rerunScenario: { name: 'pod-scenarios', private: false },
        rerunCloudCredentialRef: 'aws-ci',
        scenarios: null,
        scenarioFormValues: { NAMESPACE: 'default' },
      });

      await waitForSignatureVerification();
      await user.click(screen.getByRole('button', { name: /Preview Configuration/i }));
      await user.click(screen.getByRole('button', { name: /Run Scenarios/i }));

      await waitFor(() => {
        expect(operatorApi.runScenario).toHaveBeenCalledWith(
          expect.objectContaining({ cloudCredentialRef: 'aws-ci' }),
        );
      });
    });

    it('blocks an unsigned rerun when the scenario list was not loaded', async () => {
      const user = userEvent.setup();
      vi.mocked(operatorApi.getScenarios).mockResolvedValueOnce({
        scenarios: [{ name: 'pod-scenarios', signature_status: 'unsigned' }],
      });
      vi.mocked(operatorApi.runScenario).mockResolvedValueOnce(mockCreateResponse);

      renderWithContext({
        rerunScenario: { name: 'pod-scenarios', private: false },
        scenarios: null,
        scenarioFormValues: { NAMESPACE: 'default' },
      });

      await waitForSignatureVerification();
      await user.click(screen.getByRole('button', { name: /Preview Configuration/i }));
      await user.click(screen.getByRole('button', { name: /Run Scenarios/i }));

      await waitFor(() => {
        expect(screen.getByText('This scenario cannot run because its image signature is not verified.')).toBeInTheDocument();
      });
      expect(operatorApi.runScenario).not.toHaveBeenCalled();
    });

    it('should dispatch scenario run created action', async () => {
      const user = userEvent.setup();
      vi.mocked(operatorApi.runScenario).mockResolvedValueOnce(mockCreateResponse);
      vi.mocked(operatorApi.getScenarioRunStatus).mockResolvedValueOnce(mockStatusResponse);
      vi.mocked(operatorApi.getActiveRuns).mockResolvedValueOnce(mockActiveRuns);

      renderWithContext({
        scenarioFormValues: {
          NAMESPACE: 'default',
        },
      });

      const previewButton = screen.getByRole('button', { name: /Preview Configuration/i });
      await user.click(previewButton);

      const runButton = screen.getByRole('button', { name: /Run Scenarios/i });
      await user.click(runButton);

      await waitFor(() => {
        expect(mockDispatch).toHaveBeenCalledWith(
          expect.objectContaining({
            type: 'SCENARIO_RUN_CREATED',
          })
        );
      });
    });
  });

  describe('Cluster Conflict Warning', () => {
    const mockCreateResponse: CreateScenarioRunResponse = {
      scenarioRunName: 'test-run-123',
      targetClusters: {
        'krkn-operator': ['cluster1'],
      },
      totalTargets: 1,
    };

    const mockStatusResponse: ScenarioRunStatusResponse = {
      scenarioRunName: 'test-run-123',
      phase: 'Running',
      totalTargets: 1,
      successfulJobs: 0,
      failedJobs: 0,
      runningJobs: 1,
      clusterJobs: [],
    };

    it('should show cluster conflict warning when cluster has active runs', async () => {
      const user = userEvent.setup();
      const mockActiveRunsWithConflict: ActiveRunsResponse = {
        totalActiveRuns: 1,
        totalClusters: 1,
        clusterRuns: {
          'cluster1': ['existing-run-1'],
        },
      };

      vi.mocked(operatorApi.getActiveRuns).mockResolvedValueOnce(mockActiveRunsWithConflict);

      renderWithContext({
        scenarioFormValues: {
          NAMESPACE: 'default',
        },
      });

      const previewButton = screen.getByRole('button', { name: /Preview Configuration/i });
      await user.click(previewButton);

      const runButton = screen.getByRole('button', { name: /Run Scenarios/i });
      await user.click(runButton);

      await waitFor(() => {
        expect(screen.getByText(/cluster1/i)).toBeInTheDocument();
      });

      // Should not proceed with run yet
      expect(operatorApi.runScenario).not.toHaveBeenCalled();
    });

    it('should proceed with run when no conflicts exist', async () => {
      const user = userEvent.setup();
      const mockActiveRunsNoConflict: ActiveRunsResponse = {
        totalActiveRuns: 0,
        totalClusters: 0,
        clusterRuns: {},
      };

      vi.mocked(operatorApi.runScenario).mockResolvedValueOnce(mockCreateResponse);
      vi.mocked(operatorApi.getScenarioRunStatus).mockResolvedValueOnce(mockStatusResponse);
      vi.mocked(operatorApi.getActiveRuns).mockResolvedValueOnce(mockActiveRunsNoConflict);

      renderWithContext({
        scenarioFormValues: {
          NAMESPACE: 'default',
        },
      });

      const previewButton = screen.getByRole('button', { name: /Preview Configuration/i });
      await user.click(previewButton);

      const runButton = screen.getByRole('button', { name: /Run Scenarios/i });
      await user.click(runButton);

      await waitFor(() => {
        expect(operatorApi.runScenario).toHaveBeenCalled();
      });
    });

    it('should send customRunName from the submitted request, not component state, when confirming a conflict', async () => {
      const user = userEvent.setup();
      const mockActiveRunsWithConflict: ActiveRunsResponse = {
        totalActiveRuns: 1,
        totalClusters: 1,
        clusterRuns: { cluster1: ['existing-run-1'] },
      };

      vi.mocked(operatorApi.getActiveRuns).mockResolvedValueOnce(mockActiveRunsWithConflict);
      vi.mocked(operatorApi.runScenario).mockResolvedValueOnce(mockCreateResponse);
      vi.mocked(operatorApi.getScenarioRunStatus).mockResolvedValueOnce(mockStatusResponse);

      renderWithContext({ scenarioFormValues: { NAMESPACE: 'default' } });

      // Advance to preview, then type a custom run name before running
      await user.click(screen.getByRole('button', { name: /Preview Configuration/i }));
      const runNameInput = screen.getByPlaceholderText('e.g. nightly-pod-disruption-test');
      await user.type(runNameInput, 'original-run-label');

      await user.click(screen.getByRole('button', { name: /Run Scenarios/i }));

      // Conflict modal appears; confirm to proceed
      await waitFor(() => expect(screen.getByRole('button', { name: /Continue/i })).toBeInTheDocument());
      await user.click(screen.getByRole('button', { name: /Continue/i }));

      await waitFor(() => {
        expect(operatorApi.runScenario).toHaveBeenCalledWith(
          expect.objectContaining({ customRunName: 'original-run-label' })
        );
      });
    });

    it('should store customRunName from the submitted request in the new run state', async () => {
      const user = userEvent.setup();
      const mockActiveRunsNoConflict: ActiveRunsResponse = {
        totalActiveRuns: 0,
        totalClusters: 0,
        clusterRuns: {},
      };
      // Status response does not echo back customRunName (simulates a delayed/incomplete response)
      const statusWithoutCustomName: ScenarioRunStatusResponse = { ...mockStatusResponse, customRunName: undefined };

      vi.mocked(operatorApi.runScenario).mockResolvedValueOnce(mockCreateResponse);
      vi.mocked(operatorApi.getScenarioRunStatus).mockResolvedValueOnce(statusWithoutCustomName);
      vi.mocked(operatorApi.getActiveRuns).mockResolvedValueOnce(mockActiveRunsNoConflict);

      renderWithContext({ scenarioFormValues: { NAMESPACE: 'default' } });

      await user.click(screen.getByRole('button', { name: /Preview Configuration/i }));
      const runNameInput = screen.getByPlaceholderText('e.g. nightly-pod-disruption-test');
      await user.type(runNameInput, 'my-run-label');

      await user.click(screen.getByRole('button', { name: /Run Scenarios/i }));

      await waitFor(() => {
        expect(mockDispatch).toHaveBeenCalledWith(
          expect.objectContaining({
            type: 'ADD_SCENARIO_RUN',
            payload: expect.objectContaining({
              run: expect.objectContaining({ customRunName: 'my-run-label' }),
            }),
          })
        );
      });
    });
  });

  describe('Back Navigation', () => {
    it('should dispatch go back action when back button clicked', async () => {
      const user = userEvent.setup();
      renderWithContext({ scenarios: [{ name: 'test-scenario' }] });

      const backButton = screen.getByRole('button', { name: /Back to Scenarios List/i });
      await user.click(backButton);

      expect(mockDispatch).toHaveBeenCalledWith({ type: 'GO_BACK' });
    });

    it('should render the job list back button in replay flow', async () => {
      const user = userEvent.setup();
      renderWithContext({
        isRerunFlow: true,
        scenarios: [{ name: 'stale-scenario' }],
      });

      const backButton = screen.getByRole('button', { name: /Back to Job List/i });
      await user.click(backButton);

      expect(mockDispatch).toHaveBeenCalledWith({ type: 'GO_BACK' });
    });

    it('keeps the scenario-list label when the scenario cache is empty outside replay', () => {
      renderWithContext({ isRerunFlow: false, scenarios: null });

      expect(screen.getByRole('button', { name: /Back to Scenarios List/i })).toBeInTheDocument();
    });
  });

  describe('Global Parameters in Preview', () => {
    it('should show touched global parameters in preview', async () => {
      const user = userEvent.setup();
      renderWithContext({
        scenarioFormValues: {
          NAMESPACE: 'default',
        },
        scenarioGlobals: mockScenarioGlobals,
        globalFormValues: {
          KRAKEN_PROMETHEUS_URL: 'http://prometheus:9090',
        },
        globalTouchedFields: {
          KRAKEN_PROMETHEUS_URL: true,
        },
      });

      // Enable global parameters first
      const globalParamsToggle = screen.getByRole('button', { name: /Global Parameters/i });
      await user.click(globalParamsToggle);

      const previewButton = screen.getByRole('button', { name: /Preview Configuration/i });
      await user.click(previewButton);

      await waitFor(() => {
        expect(screen.getByText(/Global Parameters/)).toBeInTheDocument();
      });
      expect(screen.getByText('KRAKEN_PROMETHEUS_URL')).toBeInTheDocument();
      expect(screen.getByText('http://prometheus:9090')).toBeInTheDocument();
    });

    it('should not show untouched global parameters in preview', async () => {
      const user = userEvent.setup();
      renderWithContext({
        scenarioFormValues: {
          NAMESPACE: 'default',
        },
        scenarioGlobals: mockScenarioGlobals,
        globalFormValues: {
          KRAKEN_PROMETHEUS_URL: '',
        },
        globalTouchedFields: {
          KRAKEN_PROMETHEUS_URL: false,
        },
      });

      const previewButton = screen.getByRole('button', { name: /Preview Configuration/i });
      await user.click(previewButton);

      expect(screen.queryByText('Global Parameters (Modified)')).not.toBeInTheDocument();
    });
  });

  describe('File References in Run Request', () => {
    const mockCreateResponse: CreateScenarioRunResponse = {
      scenarioRunName: 'test-run-456',
      targetClusters: { 'krkn-operator': ['cluster1'] },
      totalTargets: 1,
    };

    const mockStatusResponse: ScenarioRunStatusResponse = {
      scenarioRunName: 'test-run-456',
      phase: 'Running',
      totalTargets: 1,
      successfulJobs: 0,
      failedJobs: 0,
      runningJobs: 1,
      clusterJobs: [],
    };

    const mockActiveRuns: ActiveRunsResponse = {
      totalActiveRuns: 0,
      totalClusters: 0,
      clusterRuns: {},
    };

    it('should include fileReferences in run request when files are added', async () => {
      const user = userEvent.setup();

      vi.mocked(operatorApi.getAvailableFiles).mockResolvedValue({
        files: [
          { fileId: 'file-1', fileName: 'metrics.yaml', description: 'Metrics config', availableToAll: true },
        ],
      });
      vi.mocked(operatorApi.runScenario).mockResolvedValueOnce(mockCreateResponse);
      vi.mocked(operatorApi.getScenarioRunStatus).mockResolvedValueOnce(mockStatusResponse);
      vi.mocked(operatorApi.getActiveRuns).mockResolvedValueOnce(mockActiveRuns);

      renderWithContext({
        scenarioFormValues: { NAMESPACE: 'default' },
      });

      // Wait for FileSelector to load available files
      await waitFor(() => {
        expect(operatorApi.getAvailableFiles).toHaveBeenCalled();
      });

      // Open the file select dropdown and choose a file
      const fileToggle = await screen.findByText('Select a file');
      await user.click(fileToggle);
      const fileOption = await screen.findByText('metrics.yaml');
      await user.click(fileOption);

      // Type mount path
      const mountInput = screen.getByPlaceholderText('/path/to/mount/file.yaml');
      await user.type(mountInput, '/etc/krkn/metrics.yaml');

      // Click Add
      await user.click(screen.getByRole('button', { name: /Add/i }));

      // Preview
      await user.click(screen.getByRole('button', { name: /Preview Configuration/i }));
      expect(screen.getByText('Configuration Preview')).toBeInTheDocument();

      // Run
      await user.click(screen.getByRole('button', { name: /Run Scenarios/i }));

      await waitFor(() => {
        expect(operatorApi.runScenario).toHaveBeenCalledWith(
          expect.objectContaining({
            fileReferences: [{ fileId: 'file-1', mountPath: '/etc/krkn/metrics.yaml' }],
          })
        );
      });
    });

    it('should not include fileReferences when no files are added', async () => {
      const user = userEvent.setup();

      vi.mocked(operatorApi.runScenario).mockResolvedValueOnce(mockCreateResponse);
      vi.mocked(operatorApi.getScenarioRunStatus).mockResolvedValueOnce(mockStatusResponse);
      vi.mocked(operatorApi.getActiveRuns).mockResolvedValueOnce(mockActiveRuns);

      renderWithContext({
        scenarioFormValues: { NAMESPACE: 'default' },
      });

      await user.click(screen.getByRole('button', { name: /Preview Configuration/i }));
      await user.click(screen.getByRole('button', { name: /Run Scenarios/i }));

      await waitFor(() => {
        expect(operatorApi.runScenario).toHaveBeenCalledWith(
          expect.objectContaining({
            fileReferences: undefined,
          })
        );
      });
    });
  });

  describe('Pending File Warning Modal', () => {
    it('should show modal when preview clicked with pending file input', async () => {
      const user = userEvent.setup();

      vi.mocked(operatorApi.getAvailableFiles).mockResolvedValue({
        files: [
          { fileId: 'file-1', fileName: 'metrics.yaml', description: 'Metrics config', availableToAll: true },
        ],
      });

      renderWithContext({
        scenarioFormValues: { NAMESPACE: 'default' },
      });

      await waitFor(() => {
        expect(operatorApi.getAvailableFiles).toHaveBeenCalled();
      });

      // Select a file but do NOT click Add
      const fileToggle = await screen.findByText('Select a file');
      await user.click(fileToggle);
      const fileOption = await screen.findByText('metrics.yaml');
      await user.click(fileOption);

      // Click Preview — modal should appear
      await user.click(screen.getByRole('button', { name: /Preview Configuration/i }));

      expect(screen.getByText('Pending file not added')).toBeInTheDocument();
      expect(screen.getByText(/haven't clicked/)).toBeInTheDocument();
    });

    it('should show modal when only mount path is typed without selecting a file', async () => {
      const user = userEvent.setup();

      renderWithContext({
        scenarioFormValues: { NAMESPACE: 'default' },
      });

      // Type only mount path, no file selected
      const mountInput = screen.getByPlaceholderText('/path/to/mount/file.yaml');
      await user.type(mountInput, '/etc/krkn/config.yaml');

      // Click Preview — modal should appear
      await user.click(screen.getByRole('button', { name: /Preview Configuration/i }));

      expect(screen.getByText('Pending file not added')).toBeInTheDocument();
    });

    it('should return to form when "Go back" is clicked', async () => {
      const user = userEvent.setup();

      vi.mocked(operatorApi.getAvailableFiles).mockResolvedValue({
        files: [
          { fileId: 'file-1', fileName: 'metrics.yaml', description: 'Metrics config', availableToAll: true },
        ],
      });

      renderWithContext({
        scenarioFormValues: { NAMESPACE: 'default' },
      });

      await waitFor(() => {
        expect(operatorApi.getAvailableFiles).toHaveBeenCalled();
      });

      const fileToggle = await screen.findByText('Select a file');
      await user.click(fileToggle);
      await user.click(await screen.findByText('metrics.yaml'));

      await user.click(screen.getByRole('button', { name: /Preview Configuration/i }));
      expect(screen.getByText('Pending file not added')).toBeInTheDocument();

      // Click "Go back"
      await user.click(screen.getByRole('button', { name: /Go back/i }));

      // Modal should close, preview should NOT appear
      expect(screen.queryByText('Pending file not added')).not.toBeInTheDocument();
      expect(screen.queryByText('Configuration Preview')).not.toBeInTheDocument();
      expect(screen.getByText('Required Parameters')).toBeInTheDocument();
    });

    it('should proceed to preview when "Continue without adding" is clicked', async () => {
      const user = userEvent.setup();

      vi.mocked(operatorApi.getAvailableFiles).mockResolvedValue({
        files: [
          { fileId: 'file-1', fileName: 'metrics.yaml', description: 'Metrics config', availableToAll: true },
        ],
      });

      renderWithContext({
        scenarioFormValues: { NAMESPACE: 'default' },
      });

      await waitFor(() => {
        expect(operatorApi.getAvailableFiles).toHaveBeenCalled();
      });

      const fileToggle = await screen.findByText('Select a file');
      await user.click(fileToggle);
      await user.click(await screen.findByText('metrics.yaml'));

      await user.click(screen.getByRole('button', { name: /Preview Configuration/i }));
      expect(screen.getByText('Pending file not added')).toBeInTheDocument();

      // Click "Continue without adding"
      await user.click(screen.getByRole('button', { name: /Continue without adding/i }));

      // Should proceed to preview
      expect(screen.queryByText('Pending file not added')).not.toBeInTheDocument();
      expect(screen.getByText('Configuration Preview')).toBeInTheDocument();
    });
  });

  describe('Grouped Scenario Fields', () => {
    const groupedScenarioDetail: ScenarioDetailType = {
      name: 'grouped-scenario',
      title: 'Grouped Scenario',
      description: 'A scenario with grouped fields',
      digest: 'sha256:grouped123',
      fields: [
        {
          name: 'namespace',
          variable: 'NAMESPACE',
          short_description: 'Target namespace',
          title: 'Target namespace',
          description: 'Namespace where pods will be killed',
          type: 'string',
          required: true,
        },
        {
          name: 'advanced_group',
          variable: 'ADVANCED_GROUP',
          short_description: 'Advanced Settings',
          title: 'Advanced Settings',
          description: 'Group header for advanced settings',
          type: 'group',
          required: false,
        },
        {
          name: 'timeout',
          variable: 'TIMEOUT',
          short_description: 'Timeout seconds',
          title: 'Timeout',
          description: 'Max timeout',
          type: 'number',
          required: false,
          default: '60',
          group: 'ADVANCED_GROUP',
        },
      ],
    };

    it('should not show group headers in Preview table', async () => {
      const user = userEvent.setup();
      renderWithContext({
        scenarioDetail: groupedScenarioDetail,
        scenarioFormValues: { NAMESPACE: 'default' },
      });

      const previewButton = screen.getByRole('button', { name: /Preview Configuration/i });
      await user.click(previewButton);

      expect(screen.getByText('NAMESPACE')).toBeInTheDocument();
      expect(screen.getByText('TIMEOUT')).toBeInTheDocument();
      expect(screen.queryByText('ADVANCED_GROUP')).not.toBeInTheDocument();
    });

    it('should not include group headers in run request environment', async () => {
      const user = userEvent.setup();
      vi.mocked(operatorApi.runScenario).mockResolvedValueOnce({
        scenarioRunName: 'test-run',
        targetClusters: { 'krkn-operator': ['cluster1'] },
        totalTargets: 1,
      });
      vi.mocked(operatorApi.getScenarioRunStatus).mockResolvedValueOnce({
        scenarioRunName: 'test-run',
        phase: 'Running',
        totalTargets: 1,
        successfulJobs: 0,
        failedJobs: 0,
        runningJobs: 1,
        clusterJobs: [],
      });
      vi.mocked(operatorApi.getActiveRuns).mockResolvedValueOnce({
        totalActiveRuns: 0,
        totalClusters: 0,
        clusterRuns: {},
      });

      renderWithContext({
        scenarioDetail: groupedScenarioDetail,
        scenarioFormValues: { NAMESPACE: 'test-ns' },
      });

      const previewButton = screen.getByRole('button', { name: /Preview Configuration/i });
      await user.click(previewButton);

      const runButton = screen.getByRole('button', { name: /Run Scenarios/i });
      await user.click(runButton);

      await waitFor(() => {
        expect(operatorApi.runScenario).toHaveBeenCalledWith(
          expect.objectContaining({
            environment: expect.not.objectContaining({
              ADVANCED_GROUP: expect.anything(),
            }),
          })
        );
      });

      await waitFor(() => {
        const callArgs = vi.mocked(operatorApi.runScenario).mock.calls[0][0];
        expect(callArgs.environment).toHaveProperty('NAMESPACE', 'test-ns');
        expect(callArgs.environment).toHaveProperty('TIMEOUT', '60');
        expect(callArgs.environment).not.toHaveProperty('ADVANCED_GROUP');
      });
    });

    it('should suppress optional parameters section when fields are grouped', () => {
      renderWithContext({
        scenarioDetail: groupedScenarioDetail,
        scenarioFormValues: { NAMESPACE: 'default' },
      });

      // When hasGroupedScenarioFields is true, optional section is suppressed
      expect(screen.queryByRole('button', { name: /Optional Parameters/i })).not.toBeInTheDocument();
    });

    it('should not run when Enter is pressed in a grouped-field search input', async () => {
      const user = userEvent.setup();

      renderWithContext({
        scenarioDetail: groupedScenarioDetail,
        scenarioFormValues: { NAMESPACE: 'default' },
      });

      const searchInput = screen.getByPlaceholderText('Filter fields...');
      await user.click(searchInput);
      await user.keyboard('{Enter}');

      expect(operatorApi.runScenario).not.toHaveBeenCalled();
    });
  });
});
