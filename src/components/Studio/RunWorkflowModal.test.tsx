import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RunWorkflowModal } from './RunWorkflowModal';
import { resolveAlertsMountPath } from '../../utils/resiliencyAlertsMountPath';
import { useStudioContext } from './StudioContext';
import { useNotifications } from '../../hooks';
import { graphRunsApi, operatorApi } from '../../services';
import type { StudioNode } from '../../types/api';

const signatureState = vi.hoisted(() => ({
  enabled: true as boolean | null,
  error: null as string | null,
  isLoading: false,
}));

vi.mock('./StudioContext', () => ({ useStudioContext: vi.fn() }));
vi.mock('../../hooks', () => ({ useNotifications: vi.fn() }));
vi.mock('../../hooks/useSignatureVerification', () => ({
  useSignatureVerification: () => ({ ...signatureState, updateSettings: vi.fn() }),
}));
vi.mock('../../services', () => ({
  graphRunsApi: { createGraphRun: vi.fn() },
  operatorApi: {
    deleteTargetRequest: vi.fn(),
    getScenarioDetail: vi.fn(),
    getScenarioGlobals: vi.fn(),
  },
}));
vi.mock('./studioAutosave', () => ({ clearAutosave: vi.fn() }));
vi.mock('../ClusterMultiSelector', () => ({
  ClusterMultiSelector: ({ onToggle, onProceed }: { onToggle: (cluster: unknown) => void; onProceed: () => void }) => (
    <>
      <button onClick={() => onToggle({ operatorName: 'operator', clusterName: 'cluster' })}>Select cluster</button>
      <button onClick={onProceed}>Submit clusters</button>
    </>
  ),
}));
vi.mock('../ResiliencyScoreModal', () => ({ ResiliencyScoreModal: () => null }));

const signedNode: StudioNode = {
  nodeId: 'node-1',
  status: 'configured' as const,
  position: { x: 0, y: 0 },
  config: {
    registryType: 'public' as const,
    registryConfig: {},
    scenarioName: 'signed-scenario',
    scenarioImage: 'quay.io/example:signed-scenario',
    signature_status: 'signed' as const,
    scenarioFormValues: {},
  },
};

const unsignedNode: StudioNode = {
  ...signedNode,
  config: {
    registryType: 'public',
    registryConfig: {},
    scenarioName: 'unsigned-scenario',
    scenarioImage: 'quay.io/example:unsigned-scenario',
    signature_status: 'unsigned',
    scenarioFormValues: {},
  },
};

const triggerNode: StudioNode = {
  nodeId: 'wait-node',
  nodeType: 'trigger',
  status: 'configured',
  position: { x: 0, y: 0 },
  config: {
    nodeType: 'trigger',
    registryType: 'public',
    registryConfig: {},
    scenarioName: 'trigger',
    scenarioImage: 'quay.io/krkn-chaos/krkn-hub-multiarch:trigger',
    scenarioFormValues: { TRIGGERS_CONDITIONS_JSON: '[]' },
  },
};

function renderModal(node = unsignedNode) {
  vi.mocked(useStudioContext).mockReturnValue({
    workflow: { nodes: [node], edges: [], nextNodeNumber: 2 },
    exportWorkflow: vi.fn().mockReturnValue({ graph: {}, metadata: {} }),
  } as unknown as ReturnType<typeof useStudioContext>);
  vi.mocked(useNotifications).mockReturnValue({ showSuccess: vi.fn(), showError: vi.fn() } as unknown as ReturnType<typeof useNotifications>);

  return render(
    <RunWorkflowModal
      isOpen
      onClose={vi.fn()}
      onSuccess={vi.fn()}
      targetFetchState={{
        status: 'ready',
        uuid: 'target-1',
        clusters: { operator: [{ 'cluster-name': 'cluster', 'cluster-api-url': 'https://cluster.example', online: true }] },
      }}
    />
  );
}

describe('RunWorkflowModal signature gates', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    signatureState.enabled = true;
    signatureState.error = null;
    signatureState.isLoading = false;
  });

  it('blocks workflows containing an unsigned node when verification is enabled', async () => {
    renderModal();
    await userEvent.click(screen.getByRole('button', { name: 'Select cluster' }));

    expect(screen.getByRole('button', { name: /Run Workflow on/ })).toBeDisabled();
    expect(screen.getByText('Workflow cannot run with unsigned images')).toBeInTheDocument();
    expect(screen.getByText('unsigned-scenario: select a signed image before running.')).toBeInTheDocument();
  });

  it('allows unsigned nodes with an explicit override warning when disabled', async () => {
    signatureState.enabled = false;
    renderModal();
    await userEvent.click(screen.getByRole('button', { name: 'Select cluster' }));

    expect(screen.getByRole('button', { name: /Run Workflow on/ })).not.toBeDisabled();
    expect(screen.getByText('Image signature verification override is active')).toBeInTheDocument();
    expect(screen.getByText('unsigned-scenario: image is not signed and will run because verification is overridden.')).toBeInTheDocument();
  });

  it('does not block a workflow whose configured node is signed', async () => {
    renderModal(signedNode);
    await userEvent.click(screen.getByRole('button', { name: 'Select cluster' }));

    expect(screen.getByRole('button', { name: /Run Workflow on/ })).not.toBeDisabled();
    expect(screen.queryByText('Workflow cannot run with unsigned images')).not.toBeInTheDocument();
  });

  it('does not block a trigger node with no per-node signature status', async () => {
    renderModal(triggerNode);
    await userEvent.click(screen.getByRole('button', { name: 'Select cluster' }));

    expect(screen.getByRole('button', { name: /Run Workflow on/ })).not.toBeDisabled();
    expect(screen.queryByText('Workflow cannot run with unsigned images')).not.toBeInTheDocument();
    expect(screen.queryByText('trigger: select a signed image before running.')).not.toBeInTheDocument();
  });
});

describe('RunWorkflowModal retry configuration', () => {
  const showError = vi.fn();
  const onClose = vi.fn();
  const onSuccess = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    signatureState.enabled = true;
    signatureState.error = null;
    signatureState.isLoading = false;
    vi.mocked(useStudioContext).mockReturnValue({
      workflow: { nodes: [], edges: [], nextNodeNumber: 1 },
      exportWorkflow: vi.fn(() => ({ graph: { node: { name: 'scenario' } }, metadata: {} })),
    } as unknown as ReturnType<typeof useStudioContext>);
    vi.mocked(useNotifications).mockReturnValue({ showSuccess: vi.fn(), showError } as unknown as ReturnType<typeof useNotifications>);
    vi.mocked(graphRunsApi.createGraphRun).mockResolvedValue({ name: 'graph-run-1' } as never);
  });

  const renderRetryModal = (isOpen = true) => render(
    <RunWorkflowModal
      isOpen={isOpen}
      onClose={onClose}
      onSuccess={onSuccess}
      targetFetchState={{ status: 'ready', uuid: 'target-1', clusters: { operator: [{ 'cluster-name': 'cluster-1', 'cluster-api-url': 'https://cluster' }] } }}
    />
  );

  it('blocks a graph node with rollback enabled but no workspace', async () => {
    const user = userEvent.setup();
    vi.mocked(useStudioContext).mockReturnValue({
      workflow: { nodes: [], edges: [], nextNodeNumber: 1 },
      exportWorkflow: vi.fn(() => ({ graph: { node: { name: 'scenario', rollbackEnabled: true } }, metadata: {} })),
    } as unknown as ReturnType<typeof useStudioContext>);
    renderRetryModal();
    await user.click(screen.getByRole('button', { name: 'Select cluster' }));
    await user.click(screen.getByRole('button', { name: /Run Workflow on 1 cluster/i }));
    expect(showError).toHaveBeenCalledWith('Cannot run workflow', 'Rollback requires a workspace for node node.');
    expect(graphRunsApi.createGraphRun).not.toHaveBeenCalled();
  });

  it('serializes a customized retry count', async () => {
    const user = userEvent.setup();
    renderRetryModal();
    await user.click(screen.getByRole('button', { name: 'Select cluster' }));
    const input = screen.getByRole('spinbutton', { name: /Maximum retries/i });
    await user.clear(input);
    await user.type(input, '7');
    await user.click(screen.getByRole('button', { name: /Run Workflow on 1 cluster/i }));

    await waitFor(() => {
      expect(graphRunsApi.createGraphRun).toHaveBeenCalledWith(expect.objectContaining({ maxRetries: 7 }), expect.anything());
    });
  });

  it('sends only currently visible selected categories with the GraphRun', async () => {
    const user = userEvent.setup();
    vi.mocked(useStudioContext).mockReturnValue({
      workflow: { nodes: [], edges: [], nextNodeNumber: 1 },
      exportWorkflow: vi.fn(() => ({ graph: { node: { name: 'scenario' } }, metadata: {} })),
      selectedCategories: ['network', 'hidden'],
      visibleCategories: [{ name: 'network', color: '#d40078', availableToAll: true }],
      categoryLoadStatus: 'ready',
    } as unknown as ReturnType<typeof useStudioContext>);
    renderRetryModal();
    await user.click(screen.getByRole('button', { name: 'Select cluster' }));
    await user.click(screen.getByRole('button', { name: /Run Workflow on 1 cluster/i }));

    await waitFor(() => {
      expect(graphRunsApi.createGraphRun).toHaveBeenCalledWith(
        expect.objectContaining({ categories: ['network'] }),
        expect.anything(),
      );
    });
  });

  it('sends selected categories even while the catalog is still loading', async () => {
    const user = userEvent.setup();
    vi.mocked(useStudioContext).mockReturnValue({
      workflow: { nodes: [], edges: [], nextNodeNumber: 1 },
      exportWorkflow: vi.fn(() => ({ graph: { node: { name: 'scenario' } }, metadata: {} })),
      selectedCategories: ['network'],
      visibleCategories: [],
      categoryLoadStatus: 'loading',
    } as unknown as ReturnType<typeof useStudioContext>);
    renderRetryModal();
    await user.click(screen.getByRole('button', { name: 'Select cluster' }));
    await user.click(screen.getByRole('button', { name: /Run Workflow on 1 cluster/i }));

    await waitFor(() => {
      expect(graphRunsApi.createGraphRun).toHaveBeenCalledWith(
        expect.objectContaining({ categories: ['network'] }),
        expect.anything(),
      );
    });
  });

  it('rejects fractional retries without submitting', async () => {
    const user = userEvent.setup();
    renderRetryModal();
    await user.click(screen.getByRole('button', { name: 'Select cluster' }));
    const input = screen.getByRole('spinbutton', { name: /Maximum retries/i });
    await user.clear(input);
    await user.type(input, '2.5');
    await user.click(screen.getByRole('button', { name: /Run Workflow on 1 cluster/i }));

    expect(showError).toHaveBeenCalledWith('Invalid retry count', 'Maximum retries must be a non-negative whole number');
    expect(graphRunsApi.createGraphRun).not.toHaveBeenCalled();
  });

  it('resets retries when closed and reopened', async () => {
    const user = userEvent.setup();
    const { rerender } = renderRetryModal();
    const input = screen.getByRole('spinbutton', { name: /Maximum retries/i });
    await user.clear(input);
    await user.type(input, '8');
    rerender(<RunWorkflowModal isOpen={false} onClose={onClose} onSuccess={onSuccess} targetFetchState={{ status: 'ready', uuid: 'target-1', clusters: {} }} />);
    rerender(<RunWorkflowModal isOpen onClose={onClose} onSuccess={onSuccess} targetFetchState={{ status: 'ready', uuid: 'target-1', clusters: { operator: [{ 'cluster-name': 'cluster-1', 'cluster-api-url': 'https://cluster' }] } }} />);
    expect(screen.getByRole('spinbutton', { name: /Maximum retries/i })).toHaveValue(3);
  });
});

describe('RunWorkflowModal resiliency alerts mount path', () => {
  const configuredNode = (nodeId: string, scenarioName: string): StudioNode => ({
    nodeId,
    status: 'configured',
    position: { x: 0, y: 0 },
    config: {
      registryType: 'public',
      registryConfig: {},
      scenarioName,
      scenarioImage: `quay.io/example:${scenarioName}`,
      signature_status: 'signed',
      scenarioFormValues: {},
    },
  });

  const alertsField = (mountPath: string) => ({
    name: 'alerts-path',
    variable: 'ALERTS_PATH',
    short_description: 'Alerts path',
    description: 'Alerts profile',
    type: 'file',
    default: 'config/alerts.yaml',
    mount_path: mountPath,
  });

  beforeEach(() => {
    vi.clearAllMocks();
    signatureState.enabled = true;
    signatureState.error = null;
    signatureState.isLoading = false;
    vi.mocked(operatorApi.getScenarioDetail).mockReset();
    vi.mocked(operatorApi.getScenarioGlobals).mockReset();
  });

  it('reads the ALERTS_PATH mount path from the scenario schema', async () => {
    vi.mocked(operatorApi.getScenarioDetail).mockResolvedValue({ fields: [alertsField('/home/krkn/alerts.yaml')] } as never);
    vi.mocked(operatorApi.getScenarioGlobals).mockResolvedValue({ fields: [] } as never);

    await expect(resolveAlertsMountPath([configuredNode('node-1', 'pod-scenarios')]))
      .resolves.toEqual({ mountPath: '/home/krkn/alerts.yaml' });
  });

  it('reads ALERTS_PATH from the scenario globals as well', async () => {
    vi.mocked(operatorApi.getScenarioDetail).mockResolvedValue({ fields: [] } as never);
    vi.mocked(operatorApi.getScenarioGlobals).mockResolvedValue({ fields: [alertsField('/home/krkn/global-alerts.yaml')] } as never);

    await expect(resolveAlertsMountPath([configuredNode('node-1', 'pod-scenarios')]))
      .resolves.toEqual({ mountPath: '/home/krkn/global-alerts.yaml' });
  });

  it('rejects when no scenario declares an ALERTS_PATH mount path', async () => {
    vi.mocked(operatorApi.getScenarioDetail).mockResolvedValue({ fields: [] } as never);
    vi.mocked(operatorApi.getScenarioGlobals).mockResolvedValue({ fields: [] } as never);

    const resolution = await resolveAlertsMountPath([configuredNode('node-1', 'pod-scenarios')]);
    expect(resolution).toHaveProperty('error');
    expect('error' in resolution && resolution.error).toMatch(/do not define an ALERTS_PATH mount path/);
  });

  it('rejects when scenarios disagree on the alerts mount path', async () => {
    vi.mocked(operatorApi.getScenarioDetail)
      .mockResolvedValueOnce({ fields: [alertsField('/home/krkn/alerts.yaml')] } as never)
      .mockResolvedValueOnce({ fields: [alertsField('/opt/alerts.yaml')] } as never);
    vi.mocked(operatorApi.getScenarioGlobals).mockResolvedValue({ fields: [] } as never);

    const resolution = await resolveAlertsMountPath([
      configuredNode('node-1', 'pod-scenarios'),
      configuredNode('node-2', 'network-scenarios'),
    ]);
    expect('error' in resolution && resolution.error).toMatch(/different paths/);
  });

  it('mounts the resiliency file and header at the schema path', async () => {
    const user = userEvent.setup();
    vi.mocked(useStudioContext).mockReturnValue({
      workflow: {
        nodes: [configuredNode('node-1', 'pod-scenarios')],
        edges: [],
        nextNodeNumber: 2,
        resiliencyScoreConfig: { baseline: 80, fileId: 'alerts-file' },
      },
      exportWorkflow: vi.fn(() => ({
        graph: { 'node-1': { scenario: { name: 'pod-scenarios', private: false } } },
        metadata: {},
      })),
    } as unknown as ReturnType<typeof useStudioContext>);
    const showError = vi.fn();
    vi.mocked(useNotifications).mockReturnValue({ showSuccess: vi.fn(), showError } as unknown as ReturnType<typeof useNotifications>);
    vi.mocked(graphRunsApi.createGraphRun).mockResolvedValue({ name: 'graph-run-1' } as never);
    vi.mocked(operatorApi.getScenarioDetail).mockResolvedValue({ fields: [alertsField('/home/krkn/alerts.yaml')] } as never);
    vi.mocked(operatorApi.getScenarioGlobals).mockResolvedValue({ fields: [] } as never);

    render(
      <RunWorkflowModal
        isOpen
        onClose={vi.fn()}
        onSuccess={vi.fn()}
        targetFetchState={{ status: 'ready', uuid: 'target-1', clusters: { operator: [{ 'cluster-name': 'cluster-1', 'cluster-api-url': 'https://cluster' }] } }}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Select cluster' }));
    await user.click(screen.getByRole('button', { name: /Run Workflow on 1 cluster/i }));

    await waitFor(() => expect(graphRunsApi.createGraphRun).toHaveBeenCalledWith(
      expect.objectContaining({
        graph: {
          'node-1': expect.objectContaining({
            volumes: { 'alerts-file': '/home/krkn/alerts.yaml' },
          }),
        },
      }),
      expect.objectContaining({
        'X-Resiliency-Score': 'true',
        'X-Resiliency-Mount-Path': '/home/krkn/alerts.yaml',
      }),
    ));
    expect(showError).not.toHaveBeenCalled();
  });

  it('blocks the run when the alerts mount path cannot be resolved', async () => {
    const user = userEvent.setup();
    vi.mocked(useStudioContext).mockReturnValue({
      workflow: {
        nodes: [configuredNode('node-1', 'pod-scenarios')],
        edges: [],
        nextNodeNumber: 2,
        resiliencyScoreConfig: { baseline: 80 },
      },
      exportWorkflow: vi.fn(() => ({
        graph: { 'node-1': { scenario: { name: 'pod-scenarios', private: false } } },
        metadata: {},
      })),
    } as unknown as ReturnType<typeof useStudioContext>);
    const showError = vi.fn();
    vi.mocked(useNotifications).mockReturnValue({ showSuccess: vi.fn(), showError } as unknown as ReturnType<typeof useNotifications>);
    vi.mocked(operatorApi.getScenarioDetail).mockResolvedValue({ fields: [] } as never);
    vi.mocked(operatorApi.getScenarioGlobals).mockResolvedValue({ fields: [] } as never);

    render(
      <RunWorkflowModal
        isOpen
        onClose={vi.fn()}
        onSuccess={vi.fn()}
        targetFetchState={{ status: 'ready', uuid: 'target-1', clusters: { operator: [{ 'cluster-name': 'cluster-1', 'cluster-api-url': 'https://cluster' }] } }}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Select cluster' }));
    await user.click(screen.getByRole('button', { name: /Run Workflow on 1 cluster/i }));

    await waitFor(() => expect(showError).toHaveBeenCalledWith(
      'Cannot run workflow',
      expect.stringMatching(/do not define an ALERTS_PATH mount path/),
    ));
    expect(graphRunsApi.createGraphRun).not.toHaveBeenCalled();
  });

  it('ignores a second Run click while the alerts path is still resolving', async () => {
    const user = userEvent.setup();
    let resolveDetail: ((value: unknown) => void) | undefined;
    vi.mocked(operatorApi.getScenarioDetail).mockImplementation(
      () => new Promise((resolve) => { resolveDetail = resolve; }) as never,
    );
    vi.mocked(operatorApi.getScenarioGlobals).mockResolvedValue({ fields: [] } as never);
    vi.mocked(graphRunsApi.createGraphRun).mockResolvedValue({ name: 'graph-run-1' } as never);
    vi.mocked(useStudioContext).mockReturnValue({
      workflow: {
        nodes: [configuredNode('node-1', 'pod-scenarios')],
        edges: [],
        nextNodeNumber: 2,
        resiliencyScoreConfig: { baseline: 80, fileId: 'alerts-file' },
      },
      exportWorkflow: vi.fn(() => ({
        graph: { 'node-1': { scenario: { name: 'pod-scenarios', private: false } } },
        metadata: {},
      })),
    } as unknown as ReturnType<typeof useStudioContext>);
    vi.mocked(useNotifications).mockReturnValue({ showSuccess: vi.fn(), showError: vi.fn() } as unknown as ReturnType<typeof useNotifications>);

    render(
      <RunWorkflowModal
        isOpen
        onClose={vi.fn()}
        onSuccess={vi.fn()}
        targetFetchState={{ status: 'ready', uuid: 'target-1', clusters: { operator: [{ 'cluster-name': 'cluster-1', 'cluster-api-url': 'https://cluster' }] } }}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Select cluster' }));
    const runButton = screen.getByRole('button', { name: /Run Workflow on 1 cluster/i });
    // Both clicks land before the first submission resolves its alerts path.
    fireEvent.click(runButton);
    fireEvent.click(runButton);

    // A concurrent submission would issue a second scenario lookup.
    await waitFor(() => expect(operatorApi.getScenarioDetail).toHaveBeenCalledTimes(1));

    resolveDetail?.({ fields: [alertsField('/home/krkn/alerts.yaml')] });

    await waitFor(() => expect(graphRunsApi.createGraphRun).toHaveBeenCalledTimes(1));
  });
});
