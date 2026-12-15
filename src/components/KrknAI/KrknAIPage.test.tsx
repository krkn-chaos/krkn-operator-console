import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { parseDocument } from 'yaml';
import { KrknAIConfigValidationError } from '../../services/krknAiApi';
import type {
  KrknAIRunResource,
  KrknAIRunSummary,
  KrknAIScenarioDetail,
  KrknAIScenarioIndexResponse,
  KrknAIScenarioIndexRow,
} from '../../services/krknAiApi';
import { operatorApi } from '../../services/operatorApi';
import { validateConfigDraft, createEditableConfigDraft, updateConfigDocument } from './configModel';
import { KrknAIPage } from './KrknAIPage';
import { RunDetail } from './RunDetail';
import { ClusterComponentsEditor } from './ClusterComponentsEditor';
import type { ClusterComponents } from './types';

const mocks = vi.hoisted(() => ({
  ai: {
    listRuns: vi.fn(),
    getRun: vi.fn(),
    getRunSummary: vi.fn(),
    getScenarioIndex: vi.fn(),
    getScenario: vi.fn(),
    getRunFile: vi.fn(),
    discover: vi.fn(),
    validateConfig: vi.fn(),
    createConfig: vi.fn(),
    createRun: vi.fn(),
    deleteRun: vi.fn(),
    cancelRun: vi.fn(),
  },
  operator: {
    createTargetRequest: vi.fn(),
    getTargetStatus: vi.fn(),
    getClusters: vi.fn(),
    executeTerminalCommand: vi.fn(),
    getAvailableFiles: vi.fn(),
    getFile: vi.fn(),
  },
  registries: {
    getAvailableRegistries: vi.fn(),
  },
  useWebSocket: vi.fn((_connectionId: string, _url: string, _message?: unknown, _options?: unknown) => ({ connectionState: 'connected' as const })),
}));

vi.mock('../../services/krknAiApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/krknAiApi')>();
  return { ...actual, krknAiApi: mocks.ai };
});
vi.mock('../../services/operatorApi', () => ({ operatorApi: mocks.operator }));
vi.mock('../../services/registriesApi', () => ({ registriesApi: mocks.registries }));
vi.mock('../../hooks/useWebSocket', () => ({ useWebSocket: mocks.useWebSocket }));
const mockRunResources = new Map<string, KrknAIRunResource>();

const DISCOVERED_YAML = `# Preserve this discovery comment.
kubeconfig_file_path: /input/kubeconfig
site_extension:
  preserve: discovery-value
fitness_function:
  query: up
  items: []
scenario:
  pod-scenarios:
    enable: false
  container-scenarios:
    enable: true
baseline:
  enable: true
  duration: 120
genetic:
  generations: 2
  population_size: 2
  composition_rate: 0
health_checks:
  applications: []
cluster_components:
  namespaces:
    - name: shop
      pods:
        - name: web
          labels:
            app: web
          containers:
            - name: web
              disabled: false
      services:
        - name: web
          ports:
            - name: http
              port: 8080
              target_port: 8080
      pvcs:
        - name: data
          capacity: 5Gi
          storage_class: fast
      vmis:
        - name: guest
          labels:
            app: vm
  nodes:
    - name: worker-a
      labels:
        node-role: worker
      free_cpu: 4
      schedulable: true
output:
  result_name_fmt: scenario_%s.yaml
  graph_name_fmt: scenario_%s.png
  log_name_fmt: scenario_%s.log
`;

const PREVIOUS_CONFIG_FILE = {
  fileId: 'previous-config-id',
  fileName: 'saved-ai-config',
  filePurpose: 'krkn-ai-config',
  availableToAll: false,
};

const originalHiddenDescriptor = Object.getOwnPropertyDescriptor(document, 'hidden');

function makeRun(name: string, phase = 'Running'): KrknAIRunResource {
  const run: KrknAIRunResource = {
    apiVersion: 'krkn.dev/v1alpha1',
    kind: 'KrknAIRun',
    metadata: {
      name,
      uid: `uid-${name}`,
      creationTimestamp: '2026-09-01T12:00:00Z',
    },
    spec: {
      targetRequestId: 'target-request-1',
      targetClusters: { 'krkn-operator': ['staging'] },
      configMapName: 'saved-ai-config',
      configMapKey: 'krkn-ai.yaml',
    },
    status: {
      phase,
      orchestratorPodName: `orchestrator-${name}`,
      failureReason: '',
    },
  };
  mockRunResources.set(name, run);
  return run;
}

function makeSummary(name: string, phase = 'Running', values: Partial<KrknAIRunSummary> = {}): KrknAIRunSummary {
  return {
    name,
    phase,
    createdAt: '2026-09-01T12:00:00Z',
    cluster: 'staging',
    orchestratorPodName: `orchestrator-${name}`,
    failureReason: '',
    artifactStatus: phase === 'Succeeded' ? 'succeeded' : 'in_progress',
    currentGeneration: phase === 'Succeeded' ? null : 0,
    completedGenerations: 0,
    completedScenarios: 0,
    configuredGenerations: 2,
    populationSize: 2,
    bestFitness: null,
    averageFitness: null,
    baselineFitness: null,
    fitnessProgression: [],
    ...values,
  };
}

function makeIndex(rows: KrknAIScenarioIndexRow[] = [], page = 1): KrknAIScenarioIndexResponse {
  return {
    scenarios: rows,
    pagination: { page, limit: 500, total: rows.length, totalPages: rows.length > 0 ? 1 : 0 },
  };
}

function makeScenarioRow(overrides: Partial<KrknAIScenarioIndexRow> = {}): KrknAIScenarioIndexRow {
  return {
    generation: 0,
    scenarioId: '9',
    scenarioType: 'pod-scenarios',
    outcome: 'succeeded',
    durationSeconds: 12,
    fitnessScore: 3,
    fitnessState: 'provisional',
    childRunName: 'child-run-9',
    phase: 'Running',
    jobId: 'real-job-9',
    podName: 'scenario-pod-9',
    ...overrides,
  };
}

function makeScenarioDetail(score: number, fitnessState: KrknAIScenarioDetail['fitnessState'] = 'provisional'): KrknAIScenarioDetail {
  return {
    generation: 0,
    scenarioId: '9',
    scenarioType: 'pod-scenarios',
    parameters: [{ name: 'namespace', value: 'shop' }],
    command: 'krkn --scenario pod-scenarios',
    origin: 'initial',
    parentIds: [],
    durationSeconds: 12,
    returnCode: 0,
    fitnessResult: {
      fitnessScore: score,
      scores: [{ id: 1, rawScore: score, normalizedScore: fitnessState === 'final' ? 1 : null, query: 'up{job="krkn"}', queryType: 'point' }],
      healthCheckFailureScore: 0.25,
      healthCheckResponseTimeScore: 0.5,
      krknFailureScore: 0.75,
    },
    healthChecks: [
      { application: 'shop', timestamp: '2026-09-01T12:00:02Z', elapsedSeconds: 2, responseTimeSeconds: 0.12, statusCode: 200, success: true },
      { application: 'shop', timestamp: '2026-09-01T12:00:05Z', elapsedSeconds: 5, responseTimeSeconds: 0.2, statusCode: 503, success: false, error: 'unhealthy' },
    ],
    logPath: 'logs/scenario_9.log',
    fitnessState,
  };
}

async function flushReact(): Promise<void> {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
  });
}

async function advance(ms: number): Promise<void> {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
  await flushReact();
}

function setDocumentHidden(hidden: boolean): void {
  act(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: hidden });
    document.dispatchEvent(new Event('visibilitychange'));
  });
}

async function openWizardToConfiguration(user: UserEvent, name: string): Promise<void> {
  await user.click(screen.getByRole('button', { name: 'Create run' }));
  await user.type(screen.getByRole('textbox', { name: 'Run name' }), name);
  const namespace = await screen.findByRole('checkbox', { name: 'shop' });
  expect(namespace).not.toBeChecked();
  expect(screen.getByRole('button', { name: 'Discover components' })).toBeDisabled();
  await user.click(namespace);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Discover components' })).toBeEnabled());
  await user.click(screen.getByRole('button', { name: 'Discover components' }));
  await waitFor(() => expect(screen.getByRole('button', { name: /Review YAML/ })).toBeInTheDocument());
}

async function openWizardToPreview(user: UserEvent, name: string): Promise<void> {
  await openWizardToConfiguration(user, name);
  await user.click(screen.getByRole('button', { name: /Review YAML/ }));
}

async function openWizardToPreviousRuns(user: UserEvent, name: string): Promise<void> {
  await user.click(screen.getByRole('button', { name: 'Create run' }));
  await user.type(screen.getByRole('textbox', { name: 'Run name' }), name);
  await user.selectOptions(screen.getByRole('combobox', { name: 'Configuration source' }), 'previous');
  await flushReact();
}

describe('Krkn-AI real run lifecycle', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mockRunResources.clear();
    mocks.ai.listRuns.mockResolvedValue([]);
    mocks.ai.getRun.mockImplementation(async (name: string) => mockRunResources.get(name) ?? makeRun(name));
    mocks.ai.getRunSummary.mockImplementation(async (name: string) => makeSummary(name));
    mocks.ai.getScenarioIndex.mockResolvedValue(makeIndex());
    mocks.ai.getScenario.mockResolvedValue(makeScenarioDetail(3));
    mocks.ai.getRunFile.mockResolvedValue('');
    mocks.ai.discover.mockResolvedValue({ configYaml: DISCOVERED_YAML, warnings: [] });
    mocks.ai.validateConfig.mockResolvedValue({ valid: true });
    mocks.ai.createConfig.mockResolvedValue({ configId: 'saved-config-uuid' });
    mocks.ai.createRun.mockImplementation(async (request: { name: string }) => makeRun(request.name, 'Pending'));
    mocks.ai.deleteRun.mockResolvedValue(undefined);
    mocks.ai.cancelRun.mockResolvedValue(undefined);
    mocks.registries.getAvailableRegistries.mockResolvedValue([
      { name: 'private-registry-a', registryUrl: 'registry-a.example.test', scenarioRepository: 'chaos/scenarios' },
      { name: 'private-registry-b', registryUrl: 'registry-b.example.test', scenarioRepository: 'chaos/scenarios' },
    ]);
    mocks.operator.createTargetRequest.mockResolvedValue({ uuid: 'target-request-1' });
    mocks.operator.getTargetStatus.mockResolvedValue(200);
    mocks.operator.getClusters.mockResolvedValue({
      status: 'Completed',
      targetData: {
        'krkn-operator': [
          { 'cluster-name': 'staging', 'cluster-api-url': 'https://api.staging.example.test' },
          { 'cluster-name': 'staging-west', 'cluster-api-url': 'https://api.west.example.test' },
        ],
        'krkn-operator-acm': [
          { 'cluster-name': 'prod', 'cluster-api-url': 'https://api.prod.example.test' },
        ],
      },
    });
    mocks.operator.executeTerminalCommand.mockImplementation(async ({ cluster_id }: { cluster_id: string }) => {
      const names = cluster_id === 'prod' ? ['prod.cluster', 'kube-system'] : ['default', 'shop'];
      return {
        stdout: JSON.stringify({ items: names.map((name) => ({ metadata: { name } })) }),
        stderr: '',
        exitCode: 0,
      };
    });
    mocks.operator.getAvailableFiles.mockResolvedValue({ files: [] });
    mocks.operator.getFile.mockResolvedValue({ fileId: 'config-file', fileName: 'saved-ai-config', content: DISCOVERED_YAML, availableToAll: false });
    mocks.useWebSocket.mockReturnValue({ connectionState: 'connected' });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
    if (originalHiddenDescriptor) Object.defineProperty(document, 'hidden', originalHiddenDescriptor);
    else Reflect.deleteProperty(document, 'hidden');
  });

  it('shows the required run-name error only after the field is touched', async () => {
    const user = userEvent.setup();
    render(<KrknAIPage />);
    await flushReact();
    await user.click(screen.getByRole('button', { name: 'Create run' }));

    const runName = screen.getByRole('textbox', { name: 'Run name' });
    expect(screen.queryByText('Run name is required.')).not.toBeInTheDocument();
    fireEvent.blur(runName);
    expect(screen.getByRole('alert')).toHaveTextContent('Run name is required.');
  });

  it('reveals a missing run name when discovery is attempted with a namespace selected', async () => {
    const user = userEvent.setup();
    render(<KrknAIPage />);
    await flushReact();
    await user.click(screen.getByRole('button', { name: 'Create run' }));
    const namespace = await screen.findByRole('checkbox', { name: 'shop' });
    await user.click(namespace);
    const discover = screen.getByRole('button', { name: 'Discover components' });
    await waitFor(() => expect(discover).toBeEnabled());

    await user.click(discover);
    expect(screen.getByRole('alert')).toHaveTextContent('Run name is required.');
    expect(mocks.ai.discover).not.toHaveBeenCalled();
  });

  it('shows an operator failure even when no result summary is committed', async () => {
    const run = makeRun('failed-before-artifacts', 'Failed');
    run.status.failureReason = 'Image verification failed: no signatures found.';
    mocks.ai.getRunSummary.mockRejectedValue(Object.assign(new Error('No committed summary'), { status: 404 }));
    render(<RunDetail run={run} onBack={vi.fn()} />);
    await flushReact();

    expect(screen.getByText('Image verification failed: no signatures found.')).toBeInTheDocument();
  });

  it('deletes a Krkn-AI run through the existing API and removes it from the list', async () => {
    const user = userEvent.setup();
    const run = makeRun('delete-confirm-run', 'Succeeded');
    mocks.ai.listRuns.mockResolvedValueOnce([run]).mockResolvedValue([]);
    render(<KrknAIPage />);
    await flushReact();

    await user.click(await screen.findByRole('button', { name: 'Actions for run delete-confirm-run' }));
    await user.click(screen.getByRole('menuitem', { name: 'Delete' }));
    const dialog = within(screen.getByRole('dialog'));
    await user.click(dialog.getByRole('button', { name: 'Delete run' }));

    await waitFor(() => expect(mocks.ai.deleteRun).toHaveBeenCalledWith('delete-confirm-run'));
    await waitFor(() => expect(screen.queryByRole('row', { name: /Open run delete-confirm-run/ })).not.toBeInTheDocument());
  });

  it('searches the server index for matches outside the currently loaded page', async () => {
    const run = makeRun('server-search-run');
    const firstPageRow = makeScenarioRow({ scenarioId: 'first-page-only' });
    const laterPageMatch = makeScenarioRow({ scenarioId: 'later-page-match' });
    mocks.ai.getScenarioIndex.mockImplementation(async (_name: string, filters: { page?: number; search?: string }) => {
      if (filters.search === 'later-page-match' || filters.page === 2) {
        return {
          scenarios: [laterPageMatch],
          pagination: {
            page: filters.page ?? 1,
            limit: 1,
            total: filters.search ? 1 : 2,
            totalPages: filters.search ? 1 : 2,
          },
        };
      }
      return {
        scenarios: [firstPageRow],
        pagination: { page: filters.page ?? 1, limit: 1, total: 2, totalPages: 2 },
      };
    });
    render(<RunDetail run={run} onBack={vi.fn()} />);
    await flushReact();
    expect(screen.getByRole('row', { name: /first-page-only/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await flushReact();
    expect(screen.getByRole('row', { name: /later-page-match/ })).toBeInTheDocument();

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search scenarios' }), {
      target: { value: 'later-page-match' },
    });
    await waitFor(() => expect(screen.getByRole('row', { name: /later-page-match/ })).toBeInTheDocument());
    expect(screen.getByText(/page 1 of 1/i)).toBeInTheDocument();
    expect(screen.queryByRole('row', { name: /first-page-only/ })).not.toBeInTheDocument();
  });


  it('offers generation filters from run metadata beyond the loaded scenario page', async () => {
    const run = makeRun('generation-filter-run');
    const firstGeneration = makeScenarioRow({ generation: 0, scenarioId: 'generation-zero' });
    const thirdGeneration = makeScenarioRow({ generation: 2, scenarioId: 'generation-two' });
    mocks.ai.getRunSummary.mockResolvedValue(makeSummary(run.metadata.name, 'Running', {
      configuredGenerations: 3,
      currentGeneration: 0,
      completedGenerations: 0,
    }));
    mocks.ai.getScenarioIndex.mockImplementation(async (_name: string, filters: { generation?: number }) =>
      makeIndex(filters.generation === 2 ? [thirdGeneration] : [firstGeneration]));

    render(<RunDetail run={run} onBack={vi.fn()} />);
    await flushReact();
    const generationFilter = screen.getByRole('combobox', { name: 'Generation' });
    expect(within(generationFilter).getByRole('option', { name: 'Generation 3' })).toBeInTheDocument();
    fireEvent.change(generationFilter, { target: { value: '2' } });

    await waitFor(() => expect(screen.getByRole('row', { name: /generation-two/ })).toBeInTheDocument());
    expect(screen.queryByRole('row', { name: /generation-zero/ })).not.toBeInTheDocument();
  });

  it('keeps active-run page snapshots isolated when navigating between pages', async () => {
    vi.useFakeTimers();
    const run = makeRun('isolated-pages-run');
    const pageOne = makeScenarioRow({ scenarioId: 'page-one' });
    const pageTwo = makeScenarioRow({ scenarioId: 'page-two' });
    const refreshedPageTwo = makeScenarioRow({ scenarioId: 'page-two', phase: 'Succeeded', outcome: 'succeeded' });
    let pageTwoRequests = 0;
    mocks.ai.getScenarioIndex.mockImplementation(async (_name: string, filters: { page?: number }) => {
      const requestedPage = filters.page ?? 1;
      const rows = requestedPage === 2
        ? [pageTwoRequests++ === 0 ? pageTwo : refreshedPageTwo]
        : [pageOne];
      return {
        scenarios: rows,
        pagination: { page: requestedPage, limit: 1, total: 2, totalPages: 2 },
      };
    });
    render(<RunDetail run={run} onBack={vi.fn()} />);
    await flushReact();
    expect(screen.getByRole('row', { name: /page-one/ })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await flushReact();
    expect(screen.getByRole('row', { name: /page-two/ })).toBeInTheDocument();
    expect(screen.queryByRole('row', { name: /page-one/ })).not.toBeInTheDocument();

    await advance(10_000);
    expect(screen.getByRole('row', { name: /page-two/ })).toHaveTextContent('Succeeded');
    expect(screen.getByRole('table', { name: 'Scenario executions' }).querySelectorAll('tbody tr')).toHaveLength(1);
    expect(screen.queryByRole('row', { name: /page-one/ })).not.toBeInTheDocument();
    expect(mocks.ai.getScenarioIndex).toHaveBeenLastCalledWith(
      'isolated-pages-run',
      expect.objectContaining({ page: 2 }),
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });
  it('renders run rows and completed summaries while another summary is still loading', async () => {
    const slowRun = makeRun('slow-summary-run', 'Succeeded');
    const fastRun = makeRun('fast-summary-run', 'Succeeded');
    let resolveSlow!: (summary: KrknAIRunSummary) => void;
    const slowSummary = new Promise<KrknAIRunSummary>((resolve) => { resolveSlow = resolve; });
    mocks.ai.listRuns.mockResolvedValue([slowRun, fastRun]);
    mocks.ai.getRunSummary.mockImplementation((name: string) => name === slowRun.metadata.name
      ? slowSummary
      : Promise.resolve(makeSummary(name, 'Succeeded', { bestFitness: 42 })));
    render(<KrknAIPage />);
    await flushReact();

    expect(screen.getByRole('row', { name: /Open run slow-summary-run/ })).toBeInTheDocument();
    expect(screen.getByRole('row', { name: /Open run fast-summary-run/ })).toHaveTextContent('42');
    await act(async () => resolveSlow(makeSummary(slowRun.metadata.name, 'Succeeded', { bestFitness: 75 })));
    expect(screen.getByRole('row', { name: /Open run slow-summary-run/ })).toHaveTextContent('75');
  });

  it('shows a completed summary while the scenario page is still loading', async () => {
    let resolveIndex!: (index: KrknAIScenarioIndexResponse) => void;
    mocks.ai.getRunSummary.mockResolvedValue(makeSummary('slow-index-run', 'Succeeded', { bestFitness: 75 }));
    mocks.ai.getScenarioIndex.mockReturnValue(new Promise<KrknAIScenarioIndexResponse>((resolve) => { resolveIndex = resolve; }));
    render(<RunDetail run={makeRun('slow-index-run', 'Succeeded')} onBack={vi.fn()} />);
    await flushReact();

    expect(screen.getByText('75')).toBeInTheDocument();
    expect(screen.getByText('Loading scenario executions…')).toBeInTheDocument();
    await act(async () => resolveIndex(makeIndex([makeScenarioRow()])));
    expect(screen.getByRole('row', { name: /Open generation 1 scenario 9 details/ })).toBeInTheDocument();
  });



  it('bounds the live orchestrator log while keeping the newest entries and explaining archive access', async () => {
    const run = makeRun('complete-log-run', 'Running');
    mocks.ai.getRunSummary.mockResolvedValue(makeSummary(run.metadata.name, 'Running'));
    render(<RunDetail run={run} onBack={vi.fn()} />);
    await flushReact();
    const subscription = mocks.useWebSocket.mock.calls.find(
      ([connectionId]) => connectionId === 'krkn-ai-orchestrator-complete-log-run',
    );
    const receiveLog = subscription?.[2] as (message: string) => void;
    await act(async () => {
      for (let index = 0; index < 2_001; index += 1) receiveLog(`line-${index}`);
    });

    const logOutput = screen.getByLabelText('Orchestrator log output');
    expect(logOutput.children).toHaveLength(2_000);
    expect(within(logOutput).queryByText('line-0')).not.toBeInTheDocument();
    expect(within(logOutput).getByText('line-1')).toBeInTheDocument();
    expect(within(logOutput).getByText('line-2000')).toBeInTheDocument();
    expect(screen.getByText(/Showing recent log entries/)).toHaveTextContent('archived run.log');
  });

  it('bounds the live log text even when individual entries are large', async () => {
    const run = makeRun('large-log-run');
    render(<RunDetail run={run} onBack={vi.fn()} />);
    await flushReact();
    const receiveLog = mocks.useWebSocket.mock.calls.find(
      ([connectionId]) => connectionId === 'krkn-ai-orchestrator-large-log-run',
    )?.[2] as (message: string) => void;
    await act(async () => {
      for (const marker of ['old-entry', 'middle-entry', 'new-entry']) receiveLog(marker + 'x'.repeat(250_000));
    });
    const text = screen.getByLabelText('Orchestrator log output').textContent ?? '';
    expect(text).not.toContain('old-entry');
    expect(text).toContain('middle-entry');
    expect(text).toContain('new-entry');
    expect(text.length).toBeLessThanOrEqual(512 * 1024);
  });

  it.each(['Succeeded', 'Failed'])('recovers a terminal %s list summary after a transient failure', async (phase) => {
    vi.useFakeTimers();
    const run = makeRun('terminal-summary-retry', phase);
    mocks.ai.listRuns.mockResolvedValue([run]);
    mocks.ai.getRunSummary
      .mockRejectedValueOnce(Object.assign(new Error('artifact_updating'), { status: 503 }))
      .mockResolvedValue(makeSummary(run.metadata.name, phase, { bestFitness: 42 }));
    render(<KrknAIPage />);
    await flushReact();
    expect(screen.getByText('Updating committed results…')).toBeInTheDocument();
    await advance(10_000);
    expect(screen.getByRole('row', { name: /Open run terminal-summary-retry/ })).toHaveTextContent('42');
    expect(screen.queryByText('Updating committed results…')).not.toBeInTheDocument();
    await advance(60_000);
    expect(mocks.ai.getRunSummary).toHaveBeenCalledTimes(2);
  });

  it.each([
    { phase: 'Succeeded', endpoint: 'summary' },
    { phase: 'Failed', endpoint: 'scenarios' },
  ])('recovers $endpoint results after becoming $phase without losing the previous snapshot', async ({ phase, endpoint }) => {
    vi.useFakeTimers();
    const running = makeRun('terminal-detail-retry');
    const terminal = { ...running, status: { ...running.status, phase } };
    mocks.ai.getRun.mockResolvedValueOnce(running).mockResolvedValue(terminal);
    mocks.ai.getRunSummary.mockResolvedValue(makeSummary(running.metadata.name, phase, { bestFitness: 75 }));
    mocks.ai.getRunSummary.mockResolvedValueOnce(makeSummary(running.metadata.name, 'Running', { bestFitness: 12 }));
    mocks.ai.getScenarioIndex.mockResolvedValue(makeIndex([makeScenarioRow()]));
    if (endpoint === 'summary') {
      mocks.ai.getRunSummary.mockRejectedValueOnce(Object.assign(new Error('artifact_updating'), { status: 503 }));
    } else {
      mocks.ai.getScenarioIndex.mockResolvedValueOnce(makeIndex([makeScenarioRow()]))
        .mockRejectedValueOnce(Object.assign(new Error('artifact_updating'), { status: 503 }));
    }
    render(<RunDetail run={running} onBack={vi.fn()} />);
    await flushReact();
    expect(screen.getByText('12')).toBeInTheDocument();
    await advance(10_000);
    expect(screen.getByText('Results are updating')).toBeInTheDocument();
    expect(screen.getByRole('row', { name: /Open generation 1 scenario 9 details/ })).toBeInTheDocument();
    if (endpoint === 'summary') expect(screen.getByText('12')).toBeInTheDocument();
    await advance(10_000);
    expect(screen.queryByText('Results are updating')).not.toBeInTheDocument();
    expect(screen.getByText('75')).toBeInTheDocument();
    await advance(60_000);
    expect(mocks.ai.getRun).toHaveBeenCalledTimes(3);
  });

  it('backs off terminal failures, pauses automatic retries, and recovers through Retry results', async () => {
    vi.useFakeTimers();
    const run = makeRun('exhausted-results', 'Succeeded');
    mocks.ai.getRunSummary.mockRejectedValue(Object.assign(new Error('artifact_updating'), { status: 503 }));
    render(<RunDetail run={run} onBack={vi.fn()} />);
    await flushReact();
    await advance(10_000);
    await advance(20_000);
    await advance(40_000);
    expect(screen.getByText('Automatic result retries paused')).toBeInTheDocument();
    await advance(120_000);
    expect(mocks.ai.getRunSummary).toHaveBeenCalledTimes(4);
    mocks.ai.getRunSummary.mockResolvedValue(makeSummary(run.metadata.name, 'Succeeded', { bestFitness: 77 }));
    fireEvent.click(screen.getByRole('button', { name: 'Retry results' }));
    await flushReact();
    expect(screen.getByText('77')).toBeInTheDocument();
    expect(screen.queryByText('Automatic result retries paused')).not.toBeInTheDocument();
  });

  it('connects orchestrator logs from current run status when summaries remain unavailable', async () => {
    vi.useFakeTimers();
    const pending = makeRun('late-orchestrator', 'Pending');
    pending.status.orchestratorPodName = '';
    mocks.ai.getRun.mockResolvedValueOnce(pending).mockResolvedValue({
      ...pending, status: { phase: 'Running', orchestratorPodName: 'new-orchestrator-pod' },
    });
    mocks.ai.getRunSummary.mockRejectedValue(Object.assign(new Error('service unavailable'), { status: 503 }));
    render(<RunDetail run={pending} onBack={vi.fn()} />);
    await flushReact();
    expect(screen.getByText('Waiting for the operator to record the orchestrator Pod name.')).toBeInTheDocument();
    await advance(10_000);
    expect(screen.getByText('new-orchestrator-pod')).toBeInTheDocument();
    expect(mocks.useWebSocket).toHaveBeenCalledWith(
      'krkn-ai-orchestrator-late-orchestrator', expect.any(String), expect.any(Function),
      expect.objectContaining({ disabled: false }),
    );
  });

  it('limits concurrent summaries while showing completed results before the whole queue finishes', async () => {
    const runs = Array.from({ length: 5 }, (_, index) => makeRun(`summary-queue-${index}`, 'Succeeded'));
    const pending = new Map<string, (summary: KrknAIRunSummary) => void>();
    mocks.ai.listRuns.mockResolvedValue(runs);
    mocks.ai.getRunSummary.mockImplementation((name: string) => new Promise<KrknAIRunSummary>((resolve) => pending.set(name, resolve)));
    render(<KrknAIPage />);
    await flushReact();
    expect(pending.size).toBe(4);
    expect(pending.has('summary-queue-4')).toBe(false);
    await act(async () => pending.get('summary-queue-0')!(makeSummary('summary-queue-0', 'Succeeded', { bestFitness: 42 })));
    await flushReact();
    expect(screen.getByRole('row', { name: /Open run summary-queue-0/ })).toHaveTextContent('42');
    expect(pending.has('summary-queue-4')).toBe(true);
    await act(async () => {
      for (const [name, resolve] of pending) resolve(makeSummary(name, 'Succeeded', { bestFitness: 42 }));
    });
  });

  it('hides the results ZIP action while the run is active', async () => {
    const run = makeRun('active-download-run', 'Running');
    mocks.ai.getRunSummary.mockResolvedValue(makeSummary(run.metadata.name, 'Running'));
    render(<RunDetail run={run} onBack={vi.fn()} />);
    await flushReact();

    expect(screen.queryByRole('button', { name: /results for run active-download-run/ })).not.toBeInTheDocument();
  });

  it('renders run metadata before summary completion and defers selected scenario details', async () => {
    let resolveSummary!: (summary: KrknAIRunSummary) => void;
    let resolveDetail!: (detail: KrknAIScenarioDetail) => void;
    mocks.ai.getRunSummary.mockReturnValue(new Promise<KrknAIRunSummary>((resolve) => { resolveSummary = resolve; }));
    mocks.ai.getScenario.mockReturnValue(new Promise<KrknAIScenarioDetail>((resolve) => { resolveDetail = resolve; }));
    mocks.ai.getScenarioIndex.mockResolvedValue(makeIndex([makeScenarioRow({ fitnessScore: 75, fitnessState: 'final', phase: 'Succeeded' })]));
    render(<RunDetail run={makeRun('loading-run')} onBack={vi.fn()} />);
    expect(screen.getByLabelText('Loading run results')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'loading-run' })).toBeInTheDocument();
    expect(screen.getByRole('table', { name: 'Scenario executions' })).toBeInTheDocument();
    await flushReact();
    fireEvent.click(screen.getByRole('row', { name: /Open generation 1 scenario 9 details/ }));
    await flushReact();
    const dialogElement = screen.getByRole('dialog');
    const dialog = within(dialogElement);
    const identityItems = Array.from(dialogElement.querySelectorAll<HTMLDivElement>('.krkn-ai-scenario-detail__identity-item'));
    expect(identityItems.map((item) => [
      item.querySelector('dt')?.textContent,
      item.querySelector('dd')?.textContent,
    ])).toEqual([
      ['Scenario run:', 'child-run-9'],
      ['Job ID:', 'real-job-9'],
      ['Pod:', 'scenario-pod-9'],
    ]);
    expect(dialog.getByRole('tab', { name: 'Logs' })).toBeInTheDocument();
    expect(dialog.getByRole('tab', { name: 'Logs' })).toHaveAttribute('aria-selected', 'true');
    expect(dialog.getByText('Succeeded')).toBeInTheDocument();
    expect(dialog.queryByRole('tab', { name: 'Overview' })).not.toBeInTheDocument();
    expect(dialog.queryByRole('tab', { name: 'Fitness' })).not.toBeInTheDocument();
    expect(dialog.queryByRole('tab', { name: 'Health checks' })).not.toBeInTheDocument();
    expect(dialog.queryByRole('button', { name: 'Refresh scenario details' })).not.toBeInTheDocument();
    expect(dialog.queryByText(/scenario result is not committed yet/i)).not.toBeInTheDocument();
    await act(async () => resolveSummary(makeSummary('loading-run', 'Succeeded', { completedGenerations: 1 })));
    await act(async () => resolveDetail(makeScenarioDetail(75, 'final')));
    expect(dialog.getByRole('tab', { name: 'Logs' })).toBeInTheDocument();
    expect(dialog.getByRole('tab', { name: 'Overview' })).toBeInTheDocument();
    expect(dialog.getByRole('tab', { name: 'Fitness' })).toBeInTheDocument();
    expect(dialog.getByRole('tab', { name: 'Health checks' })).toBeInTheDocument();
    expect(dialog.getAllByRole('tab').map((tab) => tab.textContent)).toEqual(['Overview', 'Logs', 'Fitness', 'Health checks']);
    expect(dialog.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true');
    expect(dialog.queryByRole('button', { name: 'Refresh scenario details' })).not.toBeInTheDocument();
    expect(dialog.queryByText('Fitness final')).not.toBeInTheDocument();
    expect(dialog.queryByText('Fitness state')).not.toBeInTheDocument();
    fireEvent.click(dialog.getByRole('tab', { name: 'Fitness' }));
    expect(dialog.getByText('75 / 100')).toBeInTheDocument();
    expect(dialog.queryByRole('status')).not.toBeInTheDocument();
  });

  it('discovers clusters automatically, lets users pick one, and reuses its target for discovery/config/run', async () => {
    const user = userEvent.setup();
    mocks.operator.getTargetStatus.mockResolvedValueOnce(202).mockResolvedValueOnce(200);
    mocks.ai.createRun.mockResolvedValue(makeRun('real-run-1', 'Pending'));
    render(<KrknAIPage />);
    await flushReact();
    expect(operatorApi.createTargetRequest).toBe(mocks.operator.createTargetRequest);
    expect(mocks.operator.createTargetRequest).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Create run' }));
    await user.type(screen.getByRole('textbox', { name: 'Run name' }), 'real-run-1');
    expect(screen.getByRole('button', { name: 'Cancel' }).closest('.krkn-ai-actions')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Request authorized clusters' })).not.toBeInTheDocument();
    await waitFor(() => expect(mocks.operator.createTargetRequest).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(mocks.operator.getTargetStatus).toHaveBeenCalledTimes(1));
    expect(mocks.operator.getClusters).not.toHaveBeenCalled();
    await waitFor(() => expect(mocks.operator.getTargetStatus).toHaveBeenCalledTimes(2), { timeout: 5_000 });
    await waitFor(() => expect(mocks.operator.getClusters).toHaveBeenCalledTimes(1));
    const stagingNamespace = await screen.findByRole('checkbox', { name: 'shop' });
    expect(mocks.operator.executeTerminalCommand).toHaveBeenLastCalledWith({
      cluster_id: 'staging',
      operator_name: 'krkn-operator',
      uuid: 'target-request-1',
      command: 'kubectl get namespaces -o json',
    });
    expect(stagingNamespace).not.toBeChecked();
    expect(screen.getByRole('button', { name: 'Discover components' })).toBeDisabled();
    await user.click(stagingNamespace);

    const clusterSelect = screen.getByRole('combobox', { name: 'Cluster' });
    expect(screen.queryByRole('combobox', { name: 'Provider' })).not.toBeInTheDocument();
    expect(clusterSelect).toHaveDisplayValue('staging (krkn-operator)');
    await user.selectOptions(clusterSelect, screen.getByRole('option', { name: 'prod (krkn-operator-acm)' }));
    const prodNamespace = await screen.findByRole('checkbox', { name: 'prod.cluster' });
    expect(mocks.operator.executeTerminalCommand).toHaveBeenLastCalledWith({
      cluster_id: 'prod',
      operator_name: 'krkn-operator-acm',
      uuid: 'target-request-1',
      command: 'kubectl get namespaces -o json',
    });
    const kubeSystemNamespace = screen.getByRole('checkbox', { name: 'kube-system' });
    expect(prodNamespace).not.toBeChecked();
    expect(screen.queryByRole('checkbox', { name: 'shop' })).not.toBeInTheDocument();
    await user.click(prodNamespace);
    await user.click(kubeSystemNamespace);
    await user.click(screen.getByRole('button', { name: 'Discover components' }));
    await waitFor(() => expect(screen.getByRole('button', { name: /Review YAML/ })).toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Cancel' }).closest('.krkn-ai-actions')).toBeInTheDocument();
    expect(screen.getAllByRole('checkbox')).toHaveLength(14);

    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const dangerous = screen.getByRole('checkbox', { name: 'Service disruption' });
    await user.click(dangerous);
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(dangerous).not.toBeChecked();
    confirm.mockReturnValue(true);
    await user.click(dangerous);
    expect(dangerous).toBeChecked();
    expect(mocks.ai.discover).toHaveBeenCalledWith(expect.objectContaining({
      targetRequestId: 'target-request-1',
      targetClusters: { 'krkn-operator-acm': ['prod'] },
      namespacePattern: 'prod\\.cluster,kube-system',
    }), expect.objectContaining({ signal: expect.any(AbortSignal) }));
    const discoveryRequest = mocks.ai.discover.mock.calls[0][0] as Record<string, unknown>;
    expect(discoveryRequest.namespacePattern).toBe('prod\\.cluster,kube-system');
    expect(discoveryRequest).not.toHaveProperty('podLabelPattern');
    expect(discoveryRequest).not.toHaveProperty('nodeLabelPattern');

    await user.click(screen.getByRole('button', { name: /Review YAML/ }));
    const yamlEditor = screen.getByRole('textbox', { name: 'Krkn AI configuration YAML' });
    expect(screen.getByRole('button', { name: 'Cancel' }).closest('.krkn-ai-actions')).toBeInTheDocument();
    const yamlText = (yamlEditor as HTMLTextAreaElement).value;
    expect(yamlText).toContain('# Preserve this discovery comment.');
    expect(yamlText).toContain('preserve: discovery-value');
    expect(yamlText).toContain('port: 8080');
    expect(yamlText).toContain('capacity: 5Gi');
    expect(yamlText).toContain('name: guest');
    expect(yamlText).toContain('schedulable: true');
    expect(yamlText).toContain('kubeconfig_file_path: /input/kubeconfig');
    expect(yamlText).toContain('allow_dangerous_scenarios: true');

    await user.click(screen.getByRole('button', { name: 'Validate and save config' }));
    await waitFor(() => expect(mocks.ai.createConfig).toHaveBeenCalledTimes(1));
    expect(mocks.ai.validateConfig).toHaveBeenCalledWith(expect.stringContaining('site_extension:'), expect.objectContaining({ signal: expect.any(AbortSignal) }));
    expect(mocks.ai.createConfig).toHaveBeenCalledWith(expect.objectContaining({
      name: expect.stringMatching(/^ai-real-run-1-[a-f0-9]{8}$/),
      targetRequestId: 'target-request-1',
      targetClusters: { 'krkn-operator-acm': ['prod'] },
    }), expect.objectContaining({ signal: expect.any(AbortSignal) }));
    expect(screen.getByText('saved-config-uuid')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Start run' }));
    await waitFor(() => expect(mocks.ai.createRun).toHaveBeenCalledTimes(1));
    expect(mocks.ai.createRun).toHaveBeenCalledWith(expect.objectContaining({
      name: 'real-run-1',
      configId: 'saved-config-uuid',
      targetRequestId: 'target-request-1',
      targetClusters: { 'krkn-operator-acm': ['prod'] },
    }), expect.objectContaining({ signal: expect.any(AbortSignal) }));
    expect(await screen.findByRole('heading', { name: 'real-run-1' })).toBeInTheDocument();
  }, 15_000);

  it('locks namespace selection and prevents repeat discovery while generation is pending', async () => {
    const user = userEvent.setup();
    let resolveDiscovery!: (response: { configYaml: string; warnings: string[] }) => void;
    mocks.ai.discover.mockReturnValue(new Promise((resolve) => { resolveDiscovery = resolve; }));
    render(<KrknAIPage />);
    await flushReact();
    await user.click(screen.getByRole('button', { name: 'Create run' }));
    await user.type(screen.getByRole('textbox', { name: 'Run name' }), 'pending-discovery');
    const namespace = await screen.findByRole('checkbox', { name: 'shop' });
    await user.click(namespace);
    const discover = screen.getByRole('button', { name: 'Discover components' });
    await waitFor(() => expect(discover).toBeEnabled());

    await user.click(discover);

    expect(mocks.ai.discover).toHaveBeenCalledTimes(1);
    expect(namespace).toBeDisabled();
    const generating = screen.getByRole('button', { name: /Discovering/ });
    expect(generating).toBeDisabled();
    await user.click(namespace);
    await user.click(generating);

    await act(async () => {
      resolveDiscovery({ configYaml: DISCOVERED_YAML, warnings: [] });
    });
    expect(await screen.findByRole('button', { name: /Review YAML/ })).toBeInTheDocument();
  });

  it('shows the component-discovery deadline as a retryable failure', async () => {
    const user = userEvent.setup();
    const timeoutMessage = 'Component discovery timed out after 390 seconds. Check cluster/operator availability, then retry discovery.';
    mocks.ai.discover.mockRejectedValueOnce(new Error(timeoutMessage));
    render(<KrknAIPage />);
    await flushReact();
    await user.click(screen.getByRole('button', { name: 'Create run' }));
    await user.type(screen.getByRole('textbox', { name: 'Run name' }), 'timed-out-discovery');
    await user.click(await screen.findByRole('checkbox', { name: 'shop' }));
    const discover = screen.getByRole('button', { name: 'Discover components' });
    await waitFor(() => expect(discover).toBeEnabled());
    await user.click(discover);

    expect(await screen.findByText(timeoutMessage)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Krkn AI discovery failed/ })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'shop' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Discover components' })).toBeEnabled();
  });

  it('ignores discovery errors caused by caller cancellation', async () => {
    const user = userEvent.setup();
    mocks.ai.discover.mockImplementation((_request: unknown, options: { signal: AbortSignal }) => new Promise((_resolve, reject) => {
      options.signal.addEventListener('abort', () => reject(new DOMException('Discovery cancelled', 'AbortError')), { once: true });
    }));
    render(<KrknAIPage />);
    await flushReact();
    await user.click(screen.getByRole('button', { name: 'Create run' }));
    const runName = screen.getByRole('textbox', { name: 'Run name' });
    await user.type(runName, 'cancelled-discovery');
    await user.click(await screen.findByRole('checkbox', { name: 'shop' }));
    const discover = screen.getByRole('button', { name: 'Discover components' });
    await waitFor(() => expect(discover).toBeEnabled());
    await user.click(discover);
    expect(screen.getByRole('checkbox', { name: 'shop' })).toBeDisabled();

    await user.type(runName, '-edited');

    const discoverySignal = mocks.ai.discover.mock.calls[0][1].signal;
    expect(discoverySignal.aborted).toBe(true);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'shop' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Discover components' })).toBeEnabled();
  });

  it.each(['discovery', 'previous'])(
    'keeps composition YAML-only for a %s configuration',
    async (source) => {
      const user = userEvent.setup();
      const configYaml = DISCOVERED_YAML.replace('composition_rate: 0', 'composition_rate: 0.3');
      mocks.ai.discover.mockResolvedValue({ configYaml, warnings: [] });
      const previous = makeRun('nonzero-composition-source', 'Succeeded');
      mocks.ai.listRuns.mockResolvedValue([previous]);
      mocks.operator.getAvailableFiles.mockResolvedValue({ files: [PREVIOUS_CONFIG_FILE] });
      mocks.operator.getFile.mockResolvedValue({ ...PREVIOUS_CONFIG_FILE, content: configYaml });
      render(<KrknAIPage />);
      await flushReact();
      if (source === 'previous') {
        await openWizardToPreviousRuns(user, 'zero-composition-run');
        await user.selectOptions(screen.getByRole('combobox', { name: 'Previous run' }), previous.metadata.uid);
        await user.click(screen.getByRole('button', { name: 'Use selected configuration' }));
        await screen.findByRole('heading', { name: 'Configure the exploration' });
      } else {
        await openWizardToConfiguration(user, 'zero-composition-run');
      }
      await user.click(screen.getByRole('button', { name: /Genetic algorithm/ }));
      expect(screen.queryByRole('spinbutton', { name: 'Composition rate' })).not.toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: /Review YAML/ }));
      const initialYaml = (screen.getByRole('textbox', { name: 'Krkn AI configuration YAML' }) as HTMLTextAreaElement).value;
      expect(parseDocument(initialYaml).toJS().genetic.composition_rate).toBe(0);

      fireEvent.change(screen.getByRole('textbox', { name: 'Krkn AI configuration YAML' }), {
        target: { value: initialYaml.replace('composition_rate: 0', 'composition_rate: 0.2') },
      });
      await user.click(screen.getByRole('button', { name: /Genetic algorithm/ }));
      await user.click(screen.getByRole('button', { name: /Review YAML/ }));
      await user.click(screen.getByRole('button', { name: 'Validate and save config' }));
      await screen.findByText('saved-config-uuid');
      expect(parseDocument(mocks.ai.createConfig.mock.calls[0][0].configYaml).toJS().genetic.composition_rate).toBe(0.2);
    },
  );

  it('filters previous configurations by both provider and cluster, and clears selection when the target changes', async () => {
    const user = userEvent.setup();
    const matching = makeRun('staging-history', 'Succeeded');
    const otherProvider = makeRun('same-name-other-provider', 'Succeeded');
    otherProvider.spec.targetClusters = { 'krkn-operator-acm': ['staging'] };
    const otherCluster = makeRun('west-history', 'Succeeded');
    otherCluster.spec.targetClusters = { 'krkn-operator': ['staging-west'] };
    const multipleClusters = makeRun('multi-cluster-history', 'Failed');
    multipleClusters.spec.targetClusters = { 'krkn-operator': ['staging-west', 'staging'] };
    const noConfig = makeRun('missing-config-history', 'Succeeded');
    noConfig.spec.configMapName = undefined;
    mocks.ai.listRuns.mockResolvedValue([matching, otherProvider, otherCluster, multipleClusters, noConfig]);
    render(<KrknAIPage />);
    await flushReact();
    await openWizardToPreviousRuns(user, 'reuse-filter-run');

    const previousRun = screen.getByRole('combobox', { name: 'Previous run' });
    expect(within(previousRun).getByRole('option', { name: 'staging-history (Succeeded)' })).toBeInTheDocument();
    expect(within(previousRun).getByRole('option', { name: 'multi-cluster-history (Failed)' })).toBeInTheDocument();
    expect(within(previousRun).queryByRole('option', { name: /same-name-other-provider/ })).not.toBeInTheDocument();
    expect(within(previousRun).queryByRole('option', { name: /west-history/ })).not.toBeInTheDocument();
    expect(within(previousRun).queryByRole('option', { name: /missing-config-history/ })).not.toBeInTheDocument();
    await user.selectOptions(previousRun, matching.metadata.uid);
    expect(screen.getByRole('button', { name: 'Use selected configuration' })).toBeEnabled();

    await user.selectOptions(screen.getByRole('combobox', { name: 'Cluster' }), JSON.stringify(['krkn-operator', 'staging-west']));

    expect(previousRun).toHaveValue('');
    expect(within(previousRun).getByRole('option', { name: 'west-history (Succeeded)' })).toBeInTheDocument();
    expect(within(previousRun).queryByRole('option', { name: 'staging-history (Succeeded)' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Use selected configuration' })).toBeDisabled();
    expect(mocks.ai.discover).not.toHaveBeenCalled();
  });

  it('edits a previous configuration and persists a new config before launching without discovery', async () => {
    const user = userEvent.setup();
    const previous = makeRun('source-run', 'Succeeded');
    mocks.ai.listRuns.mockResolvedValue([previous]);
    mocks.operator.getAvailableFiles.mockResolvedValue({ files: [PREVIOUS_CONFIG_FILE] });
    mocks.ai.createConfig.mockResolvedValue({ configId: 'new-copied-config-id' });
    render(<KrknAIPage />);
    await flushReact();
    await openWizardToPreviousRuns(user, 'copied-config-run');
    expect(screen.queryByRole('checkbox', { name: 'shop' })).not.toBeInTheDocument();
    await user.selectOptions(screen.getByRole('combobox', { name: 'Previous run' }), previous.metadata.uid);
    await user.click(screen.getByRole('button', { name: 'Use selected configuration' }));

    expect(await screen.findByRole('heading', { name: 'Configure the exploration' })).toBeInTheDocument();
    expect(screen.getByText('Configuration copied from source-run')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Genetic algorithm/ }));
    expect(screen.getByRole('spinbutton', { name: 'Generations' })).toHaveValue(2);
    await user.clear(screen.getByRole('spinbutton', { name: 'Generations' }));
    await user.type(screen.getByRole('spinbutton', { name: 'Generations' }), '5');
    await user.click(screen.getByRole('button', { name: /Review YAML/ }));
    await user.click(screen.getByRole('button', { name: 'Validate and save config' }));

    expect(await screen.findByText('new-copied-config-id')).toBeInTheDocument();
    const savedRequest = mocks.ai.createConfig.mock.calls[0][0];
    const savedYaml = parseDocument(savedRequest.configYaml).toJS();
    expect(savedRequest.name).toMatch(/^ai-copied-config-run-[a-f0-9]{8}$/);
    expect(savedRequest.targetClusters).toEqual({ 'krkn-operator': ['staging'] });
    expect(savedYaml.genetic.generations).toBe(5);
    expect(savedYaml.genetic.composition_rate).toBe(0);
    expect(savedYaml.site_extension).toEqual({ preserve: 'discovery-value' });
    expect(savedYaml.cluster_components.namespaces[0].name).toBe('shop');
    expect(savedRequest.configYaml).toContain('# Preserve this discovery comment.');
    await user.click(screen.getByRole('button', { name: 'Start run' }));
    expect(await screen.findByRole('heading', { name: 'copied-config-run' })).toBeInTheDocument();
    expect(mocks.ai.createRun.mock.calls[0][0].configId).toBe('new-copied-config-id');
    expect(mocks.ai.discover).not.toHaveBeenCalled();
  });

  it('ignores a late saved-config response after the target cluster changes', async () => {
    const user = userEvent.setup();
    const previous = makeRun('slow-source-run', 'Succeeded');
    mocks.ai.listRuns.mockResolvedValue([previous]);
    mocks.operator.getAvailableFiles.mockResolvedValue({ files: [PREVIOUS_CONFIG_FILE] });
    let resolveFile!: (file: { fileId: string; fileName: string; content: string; availableToAll: boolean }) => void;
    mocks.operator.getFile.mockReturnValueOnce(new Promise((resolve) => { resolveFile = resolve; }));
    render(<KrknAIPage />);
    await flushReact();
    await openWizardToPreviousRuns(user, 'late-config-run');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Previous run' }), previous.metadata.uid);
    await user.click(screen.getByRole('button', { name: 'Use selected configuration' }));
    await screen.findByRole('progressbar');

    await user.selectOptions(screen.getByRole('combobox', { name: 'Cluster' }), JSON.stringify(['krkn-operator-acm', 'prod']));
    await act(async () => resolveFile({ ...PREVIOUS_CONFIG_FILE, content: DISCOVERED_YAML }));

    expect(screen.queryByRole('heading', { name: 'Configure the exploration' })).not.toBeInTheDocument();
    expect(screen.getByText('No previous runs with a saved configuration on this cluster')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Previous run' })).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Use selected configuration' })).toBeDisabled();
    expect(mocks.ai.discover).not.toHaveBeenCalled();
  });

  it.each(['missing', 'forbidden', 'invalid-yaml'])(
    'keeps a %s saved configuration on the target step without falling back to discovery',
    async (failure) => {
      const user = userEvent.setup();
      const previous = makeRun('unavailable-source-run', 'Succeeded');
      mocks.ai.listRuns.mockResolvedValue([previous]);
      mocks.operator.getAvailableFiles.mockResolvedValue({ files: failure === 'missing' ? [] : [PREVIOUS_CONFIG_FILE] });
      if (failure === 'forbidden') {
        mocks.operator.getFile.mockRejectedValueOnce(Object.assign(new Error('Forbidden'), { status: 403, statusText: 'Forbidden' }));
      } else if (failure === 'invalid-yaml') {
        mocks.operator.getFile.mockResolvedValueOnce({ ...PREVIOUS_CONFIG_FILE, content: '[]' });
      }
      render(<KrknAIPage />);
      await flushReact();
      await openWizardToPreviousRuns(user, 'unavailable-config-run');
      await user.selectOptions(screen.getByRole('combobox', { name: 'Previous run' }), previous.metadata.uid);
      await user.click(screen.getByRole('button', { name: 'Use selected configuration' }));

      expect(await screen.findByText('Previous run configuration unavailable')).toBeInTheDocument();
      expect(screen.queryByRole('heading', { name: 'Configure the exploration' })).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Use selected configuration' })).toBeEnabled();
      expect(mocks.ai.discover).not.toHaveBeenCalled();
      expect(mocks.ai.createConfig).not.toHaveBeenCalled();
    },
  );

  it('lets users retry previous-run listing failures without blocking fresh discovery', async () => {
    const user = userEvent.setup();
    const previous = makeRun('retry-source-run', 'Succeeded');
    mocks.ai.listRuns
      .mockResolvedValueOnce([previous])
      .mockRejectedValueOnce(new Error('Previous runs are temporarily unavailable'))
      .mockResolvedValue([previous]);
    render(<KrknAIPage />);
    await flushReact();
    await openWizardToPreviousRuns(user, 'retry-config-run');
    expect(screen.getByRole('button', { name: 'Use selected configuration' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Retry previous runs' }));
    expect(await screen.findByRole('option', { name: 'retry-source-run (Succeeded)' })).toBeInTheDocument();

    await user.selectOptions(screen.getByRole('combobox', { name: 'Configuration source' }), 'discovery');
    const namespace = await screen.findByRole('checkbox', { name: 'shop' });
    await user.click(namespace);
    await user.click(screen.getByRole('button', { name: 'Discover components' }));
    expect(await screen.findByRole('heading', { name: 'Configure the exploration' })).toBeInTheDocument();
  });

  it('keeps genetic settings grouped and uses the fitness item list', async () => {
    const user = userEvent.setup();
    render(<KrknAIPage />);
    await flushReact();
    await openWizardToConfiguration(user, 'genetic-controls-run');

    await user.click(screen.getByRole('button', { name: /Genetic algorithm/ }));
    expect(screen.getByRole('heading', { name: 'Search budget' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Variation rates' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Parent selection' })).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Algorithm' })).not.toBeInTheDocument();
    expect(screen.queryByRole('spinbutton', { name: 'Population injection rate' })).not.toBeInTheDocument();
    expect(screen.queryByRole('spinbutton', { name: 'Population injection size' })).not.toBeInTheDocument();
    expect(screen.queryByText('Control the search breadth')).not.toBeInTheDocument();
    expect(screen.getByRole('spinbutton', { name: 'Tournament size' })).toBeInTheDocument();

    await user.selectOptions(screen.getByRole('combobox', { name: 'Selection strategy' }), 'roulette');
    expect(screen.queryByRole('spinbutton', { name: 'Tournament size' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Fitness functions/ }));
    expect(screen.queryByRole('textbox', { name: 'Fitness query' })).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Fitness query type' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Health checks/ }));
    expect(screen.getByRole('checkbox', { name: 'Stop the health-check watcher on failure' })).toBeInTheDocument();
  });

  it('opens scenario details from the accessible row action', async () => {
    const user = userEvent.setup();
    const run = makeRun('baseline-run', 'Succeeded');
    const baseline = makeScenarioRow({
      generation: 0,
      scenarioId: 'baseline',
      scenarioType: 'baseline',
      outcome: 'succeeded',
      fitnessScore: 12,
      fitnessState: 'final',
      durationSeconds: 120,
      childRunName: 'baseline-child-run',
      jobId: 'baseline-job',
      phase: 'Succeeded',
    });
    const generatedScenario = makeScenarioRow({
      generation: 0,
      scenarioId: '9',
      scenarioType: 'pod-delete',
      fitnessScore: 8,
      phase: 'Succeeded',
    });
    mocks.ai.listRuns.mockResolvedValue([run]);
    mocks.ai.getRunSummary.mockResolvedValue(makeSummary(run.metadata.name, 'Succeeded', {
      currentGeneration: null,
      completedGenerations: 1,
      baselineFitness: 12,
      artifactStatus: 'succeeded',
    }));
    mocks.ai.getScenarioIndex.mockImplementation(async (_name: string, filters: { sort?: string }) => makeIndex(
      filters.sort === 'scenarioId' ? [generatedScenario, baseline] : [baseline, generatedScenario],
    ));
    mocks.ai.getScenario.mockResolvedValue(makeScenarioDetail(12, 'final'));
    render(<KrknAIPage />);
    await flushReact();
    const expectedRunTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })
      .format(new Date(run.metadata.creationTimestamp));
    expect(screen.getByText(expectedRunTime)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('row', { name: /Open run baseline-run/ }));
    await flushReact();
    expect(screen.getByRole('heading', { name: 'Run', level: 2 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Progress', level: 2 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Fitness', level: 2 })).toBeInTheDocument();
    expect(screen.getByText(expectedRunTime)).toBeInTheDocument();
    const scenarioTable = screen.getByRole('table', { name: 'Scenario executions' });
    const visibleScenarioIds = () => Array.from(
      scenarioTable.querySelectorAll('tbody tr'),
      (row) => row.getAttribute('aria-label'),
    );
    expect(visibleScenarioIds()).toEqual([
      'Open baseline scenario details',
      'Open generation 1 scenario 9 details',
    ]);
    fireEvent.click(screen.getByRole('button', { name: /Scenario ID/ }));
    await waitFor(() => expect(visibleScenarioIds()).toEqual([
      'Open generation 1 scenario 9 details',
      'Open baseline scenario details',
    ]));
    expect(screen.getByRole('cell', { name: 'Baseline' })).toBeInTheDocument();
    const viewBaselineButton = within(scenarioTable).getByRole('button', { name: 'View details for baseline scenario baseline' });
    await user.hover(viewBaselineButton);
    expect(await screen.findByRole('tooltip')).toHaveTextContent('View details for baseline scenario baseline');

    await user.click(viewBaselineButton);
    await flushReact();
    const scenarioDialog = within(screen.getByRole('dialog'));
    expect(scenarioDialog.getAllByRole('tab').map((tab) => tab.textContent)).toEqual(['Overview', 'Logs', 'Fitness', 'Health checks']);
    expect(scenarioDialog.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('dialog').querySelector('.krkn-ai-scenario-detail__status')).toHaveTextContent('Succeeded');
    expect(scenarioDialog.queryByRole('button', { name: 'Refresh scenario details' })).not.toBeInTheDocument();
    expect(scenarioDialog.queryByText('Fitness final')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'Fitness' }));
    expect(screen.getByText('12 / 100')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Raw score' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Normalized score' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'PromQL query' })).toBeInTheDocument();
    const fitnessTable = screen.getByRole('table', { name: 'Measured fitness components' });
    expect(fitnessTable.textContent).toContain('up{job="krkn"}');
    expect(screen.getByRole('cell', { name: 'point' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'Overview' }));
    expect(screen.getByText('Run type')).toBeInTheDocument();
    expect(screen.getByText('baseline-child-run')).toBeInTheDocument();
  });

  it('explains a failed scenario fitness score of -1', async () => {
    const user = userEvent.setup();
    const run = makeRun('failed-scenario-run', 'Succeeded');
    const failedScenario = makeScenarioRow({
      outcome: 'failed',
      phase: 'Failed',
      fitnessScore: -1,
      fitnessState: 'final',
    });
    mocks.ai.getRunSummary.mockResolvedValue(makeSummary(run.metadata.name, 'Succeeded', {
      currentGeneration: null,
      completedGenerations: 1,
    }));
    mocks.ai.getScenarioIndex.mockResolvedValue(makeIndex([failedScenario]));

    render(<RunDetail run={run} onBack={vi.fn()} />);
    await flushReact();
    const scenarioTable = screen.getByRole('table', { name: 'Scenario executions' });
    const row = within(scenarioTable).getByRole('row', { name: /Open generation 1 scenario 9 details/ });
    const failureIndicator = within(row).getByRole('img', { name: 'Scenario failed to run' });
    expect(failureIndicator).toBeInTheDocument();
    expect(within(row).queryByText('-1')).not.toBeInTheDocument();

    await user.hover(failureIndicator);
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'A -1 score means the Krkn scenario did not run. Possible causes include unavailable target pods or an invalid scenario configuration.',
    );
  });

  it('reveals scenario replay in the table and open modal only when the parent run finishes', async () => {
    vi.useFakeTimers();
    const run = makeRun('replay-transition-run');
    const completedRun = { ...run, status: { ...run.status, phase: 'Succeeded' } };
    mocks.ai.getRun.mockResolvedValueOnce(run).mockResolvedValue(completedRun);
    mocks.ai.getRunSummary
      .mockResolvedValueOnce(makeSummary(run.metadata.name))
      .mockResolvedValue(makeSummary(run.metadata.name, 'Succeeded'));
    mocks.ai.getScenarioIndex.mockResolvedValue(makeIndex([makeScenarioRow({ phase: 'Succeeded' })]));
    render(<RunDetail run={run} onBack={vi.fn()} onReplayScenario={vi.fn()} />);
    await flushReact();

    expect(screen.queryByRole('button', { name: /Replay/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'View details for generation 1 scenario 9' }));
    await flushReact();
    expect(within(screen.getByRole('dialog')).queryByRole('button', { name: /Replay/ })).not.toBeInTheDocument();

    await advance(10_000);

    expect(within(screen.getByRole('dialog'))
      .getByRole('button', { name: 'Replay generation 1 scenario 9' })).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Close' }));
    expect(within(screen.getByRole('table', { name: 'Scenario executions' }))
      .getByRole('button', { name: 'Replay generation 1 scenario 9' })).toBeInTheDocument();
  });

  it.each(['Succeeded', 'Failed', 'Cancelled'])(
    'offers replay for finished children of a %s run, but not missing or active children',
    async (phase) => {
      const run = makeRun('replay-terminal-run', phase);
      mocks.ai.getRunSummary.mockResolvedValue(makeSummary(run.metadata.name, phase));
      mocks.ai.getScenarioIndex.mockResolvedValue(makeIndex([
        makeScenarioRow({ scenarioId: 'success', phase: 'Succeeded', jobId: undefined }),
        makeScenarioRow({ scenarioId: 'failure', phase: 'Failed', outcome: 'failed' }),
        makeScenarioRow({ scenarioId: 'missing', phase: 'Succeeded', childRunName: undefined }),
        makeScenarioRow({ scenarioId: 'active', phase: 'Running' }),
      ]));
      render(<RunDetail run={run} onBack={vi.fn()} onReplayScenario={vi.fn()} />);
      await flushReact();

      expect(screen.getByRole('button', { name: 'Replay generation 1 scenario success' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Replay generation 1 scenario failure' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Replay generation 1 scenario missing' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Replay generation 1 scenario active' })).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'View details for generation 1 scenario missing' }));
      await flushReact();
      expect(within(screen.getByRole('dialog')).queryByRole('button', { name: /Replay/ })).not.toBeInTheDocument();
    },
  );

  it('passes server validation errors through and never launches an invalid config', async () => {
    const user = userEvent.setup();
    mocks.ai.validateConfig.mockRejectedValue(new KrknAIConfigValidationError([
      { path: 'genetic.population_size', message: 'Invalid value' },
    ]));
    render(<KrknAIPage />);
    await flushReact();
    await openWizardToPreview(user, 'invalid-run');

    await user.click(screen.getByRole('button', { name: 'Validate and save config' }));
    expect(await screen.findByText('genetic.population_size: Invalid value')).toBeInTheDocument();
    expect(mocks.ai.createConfig).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Start run' })).not.toBeInTheDocument();
  });


  it('loads the run config through the permission-filtered file ID', async () => {
    const run = makeRun('config-review-run', 'Running');
    mocks.ai.listRuns.mockResolvedValue([run]);
    mocks.operator.getAvailableFiles.mockResolvedValue({
      files: [{
        fileId: 'run-config-file-id',
        fileName: run.spec.configMapName!,
        filePurpose: 'krkn-ai-config',
        availableToAll: false,
      }],
    });
    mocks.operator.getFile.mockResolvedValue({
      fileId: 'run-config-file-id',
      fileName: run.spec.configMapName!,
      content: DISCOVERED_YAML,
      availableToAll: false,
    });

    render(<KrknAIPage />);
    await flushReact();
    fireEvent.click(screen.getByRole('row', { name: /Open run config-review-run/ }));
    await waitFor(() => expect(mocks.operator.getFile).toHaveBeenCalledWith(
      'run-config-file-id',
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    ));
    fireEvent.click(screen.getByText('View krkn-ai.yaml used for this run'));
    expect(await screen.findByText(/Preserve this discovery comment/)).toBeInTheDocument();
    expect(mocks.operator.getAvailableFiles).toHaveBeenCalledWith(
      'krkn-ai-config',
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it('keeps config authorization failures distinct from retriable file-service errors', async () => {
    const run = makeRun('config-retry-run', 'Running');
    mocks.ai.listRuns.mockResolvedValue([run]);
    mocks.operator.getAvailableFiles
      .mockRejectedValueOnce(Object.assign(new Error('temporary file service outage'), { status: 503, statusText: 'Service Unavailable' }))
      .mockResolvedValueOnce({
        files: [{
          fileId: 'retry-config-id',
          fileName: run.spec.configMapName!,
          filePurpose: 'krkn-ai-config',
          availableToAll: false,
        }],
      });
    mocks.operator.getFile.mockResolvedValue({
      fileId: 'retry-config-id',
      fileName: run.spec.configMapName!,
      content: DISCOVERED_YAML,
      availableToAll: false,
    });

    render(<KrknAIPage />);
    await flushReact();
    fireEvent.click(screen.getByRole('row', { name: /Open run config-retry-run/ }));
    fireEvent.click(await screen.findByText('View krkn-ai.yaml used for this run'));
    const retry = await screen.findByRole('button', { name: 'Retry configuration load' });
    fireEvent.click(retry);
    expect(await screen.findByText(/Preserve this discovery comment/)).toBeInTheDocument();

    cleanup();
    mocks.ai.listRuns.mockResolvedValue([run]);
    mocks.operator.getAvailableFiles.mockRejectedValueOnce(
      Object.assign(new Error('Forbidden'), { status: 403, statusText: 'Forbidden' }),
    );
    render(<KrknAIPage />);
    await flushReact();
    fireEvent.click(screen.getByRole('row', { name: /Open run config-retry-run/ }));
    fireEvent.click(await screen.findByText('View krkn-ai.yaml used for this run'));
    expect(await screen.findByText('This configuration is not available to your account, or is no longer available.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Retry configuration load' })).not.toBeInTheDocument();
  });

  it('keeps cancellation results and continues polling until cleanup and artifact finalization settle', async () => {
    vi.useFakeTimers();
    const running = makeRun('cancel-poll-run', 'Running');
    const cancelling = { ...running, status: { ...running.status, phase: 'Cancelling' } };
    const cancelled = {
      ...running,
      status: {
        ...running.status,
        phase: 'Cancelled',
        conditions: [
          { type: 'CleanupComplete', status: 'False' as const },
          { type: 'ArtifactsFinalized', status: 'False' as const },
        ],
      },
    };
    const cleanupDone = {
      ...cancelled,
      status: {
        ...cancelled.status,
        conditions: [
          { type: 'CleanupComplete', status: 'True' as const },
          { type: 'ArtifactsFinalized', status: 'False' as const },
        ],
      },
    };
    const settled = {
      ...cleanupDone,
      status: {
        ...cleanupDone.status,
        conditions: [
          { type: 'CleanupComplete', status: 'True' as const },
          { type: 'ArtifactsFinalized', status: 'True' as const },
        ],
      },
    };
    const retainedScenario = makeScenarioRow({ phase: 'Succeeded', fitnessState: 'final', fitnessScore: 0 });
    mocks.ai.listRuns.mockResolvedValue([running]);
    mocks.ai.getRun
      .mockResolvedValueOnce(running)
      .mockResolvedValueOnce(cancelling)
      .mockResolvedValueOnce(cancelled)
      .mockResolvedValueOnce(cleanupDone)
      .mockResolvedValueOnce(settled);
    mocks.ai.getRunSummary
      .mockResolvedValueOnce(makeSummary(running.metadata.name, 'Running'))
      .mockRejectedValueOnce(Object.assign(new Error('results are not committed'), { status: 404 }))
      .mockResolvedValueOnce(makeSummary(running.metadata.name, 'Cancelled', { artifactStatus: 'in_progress', resultsFinalized: false, resultsCompleteness: 'partial' }))
      .mockResolvedValueOnce(makeSummary(running.metadata.name, 'Cancelled', { artifactStatus: 'in_progress', resultsFinalized: false, resultsCompleteness: 'partial' }))
      .mockResolvedValueOnce(makeSummary(running.metadata.name, 'Cancelled', { artifactStatus: 'cancelled', resultsFinalized: true, resultsCompleteness: 'partial' }));
    mocks.ai.getScenarioIndex
      .mockResolvedValueOnce(makeIndex([retainedScenario]))
      .mockRejectedValueOnce(Object.assign(new Error('index is not committed'), { status: 404 }))
      .mockResolvedValueOnce(makeIndex())
      .mockResolvedValue(makeIndex([retainedScenario]));

    render(<KrknAIPage />);
    await flushReact();
    fireEvent.click(screen.getByRole('row', { name: /Open run cancel-poll-run/ }));
    await flushReact();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel run' }));
    const dialog = within(screen.getByRole('dialog', { name: 'Cancel Krkn-AI run?' }));
    expect(mocks.ai.cancelRun).not.toHaveBeenCalled();
    fireEvent.click(dialog.getByRole('button', { name: 'Cancel run' }));
    await flushReact();

    expect(mocks.ai.cancelRun).toHaveBeenCalledWith('cancel-poll-run');
    expect(mocks.ai.deleteRun).not.toHaveBeenCalled();
    expect(screen.getByText('Cancellation requested')).toBeInTheDocument();
    expect(screen.getByRole('row', { name: /Open generation 1 scenario 9 details/ })).toBeInTheDocument();

    await advance(10_000);
    await flushReact();
    await advance(10_000);
    await flushReact();
    expect(screen.getByRole('heading', { name: 'cancel-poll-run' })).toBeInTheDocument();
    expect(screen.getByRole('row', { name: /Open generation 1 scenario 9 details/ })).toBeInTheDocument();

    await advance(10_000);
    await flushReact();
    expect(within(screen.getByRole('region', { name: 'Run' })).getByText('Status', { selector: 'dt' }).nextElementSibling).toHaveTextContent('Cancelled');
    await advance(10_000);
    await flushReact();
    expect(mocks.ai.getRun).toHaveBeenCalledTimes(5);
    await advance(20_000);
    expect(mocks.ai.getRun).toHaveBeenCalledTimes(5);
    expect(screen.getByRole('heading', { name: 'cancel-poll-run' })).toBeInTheDocument();
  });

  it('keeps the last successful summary and retries transient artifact updates', async () => {
    vi.useFakeTimers();
    const run = makeRun('retry-run', 'Running');
    mocks.ai.listRuns.mockResolvedValue([run]);
    mocks.ai.getRunSummary
      .mockResolvedValueOnce(makeSummary(run.metadata.name, 'Running', { bestFitness: 2.5, completedScenarios: 1 }))
      .mockRejectedValueOnce(Object.assign(new Error('artifact_updating'), { status: 503, statusText: 'Service Unavailable' }))
      .mockResolvedValueOnce(makeSummary(run.metadata.name, 'Running', { bestFitness: 4.5, completedScenarios: 2 }));
    render(<KrknAIPage />);
    await flushReact();
    const row = screen.getByRole('row', { name: /Open run retry-run/ });
    expect(row).toHaveTextContent('2.5');

    await advance(10_000);
    expect(row).toHaveTextContent('2.5');
    expect(screen.getByText('Updating committed results…')).toBeInTheDocument();
    await advance(10_000);
    expect(screen.getByRole('row', { name: /Open run retry-run/ })).toHaveTextContent('4.5');
    expect(screen.queryByText('Updating committed results…')).not.toBeInTheDocument();
  });

  it('does not overlap ten-second refreshes and stops after the run becomes terminal', async () => {
    vi.useFakeTimers();
    const running = makeRun('terminal-run', 'Running');
    const succeeded = makeRun('terminal-run', 'Succeeded');
    let resolveSecondList!: (runs: KrknAIRunResource[]) => void;
    const secondList = new Promise<KrknAIRunResource[]>((resolve) => { resolveSecondList = resolve; });
    mocks.ai.listRuns.mockResolvedValueOnce([running]).mockReturnValueOnce(secondList);
    mocks.ai.getRunSummary
      .mockResolvedValueOnce(makeSummary('terminal-run', 'Running'))
      .mockResolvedValueOnce(makeSummary('terminal-run', 'Succeeded', { artifactStatus: 'succeeded' }));
    render(<KrknAIPage />);
    await flushReact();

    await advance(10_000);
    expect(mocks.ai.listRuns).toHaveBeenCalledTimes(2);
    await advance(30_000);
    expect(mocks.ai.listRuns).toHaveBeenCalledTimes(2);
    await act(async () => { resolveSecondList([succeeded]); });
    await flushReact();
    expect(screen.getByRole('row', { name: /Open run terminal-run/ })).toHaveTextContent('Succeeded');
    await advance(30_000);
    expect(mocks.ai.listRuns).toHaveBeenCalledTimes(2);
    expect(mocks.ai.getRunSummary).toHaveBeenCalledTimes(2);
  });

  it('manual refresh discovers terminal runs without restarting a stopped timer', async () => {
    vi.useFakeTimers();
    const externalRun = makeRun('external-run', 'Succeeded');
    render(<KrknAIPage />);
    await flushReact();
    await advance(20_000);
    expect(mocks.ai.listRuns).toHaveBeenCalledTimes(1);

    mocks.ai.listRuns.mockResolvedValueOnce([externalRun]);
    mocks.ai.getRunSummary.mockResolvedValueOnce(makeSummary('external-run', 'Succeeded', { artifactStatus: 'succeeded' }));
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    await flushReact();
    expect(screen.getByRole('row', { name: /Open run external-run/ })).toBeInTheDocument();
    expect(mocks.ai.listRuns).toHaveBeenCalledTimes(2);

    await advance(20_000);
    expect(mocks.ai.listRuns).toHaveBeenCalledTimes(2);
  });

  it('pauses list polling while hidden and resumes once when visible', async () => {
    vi.useFakeTimers();
    const run = makeRun('visibility-run', 'Running');
    mocks.ai.listRuns.mockResolvedValue([run]);
    render(<KrknAIPage />);
    await flushReact();

    setDocumentHidden(true);
    await advance(20_000);
    expect(mocks.ai.listRuns).toHaveBeenCalledTimes(1);
    setDocumentHidden(false);
    await flushReact();
    expect(mocks.ai.listRuns).toHaveBeenCalledTimes(2);

    cleanup();
    await advance(20_000);
    expect(mocks.ai.listRuns).toHaveBeenCalledTimes(2);
  });

  it('labels interrupted-generation fitness as cancelled without hiding raw scores or prior zero scores', async () => {
    const run = makeRun('cancelled-fitness-run', 'Cancelled');
    run.status.conditions = [
      { type: 'CleanupComplete', status: 'True' },
      { type: 'ArtifactsFinalized', status: 'True' },
    ];
    const completedScenario = makeScenarioRow({
      generation: 0,
      scenarioId: 'completed-zero',
      fitnessScore: 0,
      fitnessState: 'final',
      phase: 'Succeeded',
    });
    const interruptedScenario = makeScenarioRow({
      generation: 1,
      scenarioId: 'interrupted',
      outcome: 'succeeded',
      fitnessScore: null,
      fitnessState: 'cancelled',
      phase: 'Succeeded',
    });
    mocks.ai.getRunSummary.mockResolvedValue(makeSummary(run.metadata.name, 'Cancelled', {
      artifactStatus: 'cancelled',
      currentGeneration: null,
      completedGenerations: 1,
      cancelledGeneration: 1,
      resultsFinalized: true,
      resultsCompleteness: 'partial',
      fitnessProgression: [
        { generation: 0, best: 0, average: 0 },
        { generation: 1, best: 99, average: 98 },
      ],
    }));
    mocks.ai.getScenarioIndex.mockResolvedValue(makeIndex([completedScenario, interruptedScenario]));
    mocks.ai.getScenario.mockResolvedValue({
      ...makeScenarioDetail(0, 'cancelled'),
      generation: 1,
      scenarioId: 'interrupted',
      outcome: 'succeeded',
    });

    render(<RunDetail run={run} onBack={vi.fn()} />);
    await flushReact();

    const scenarioTable = screen.getByRole('table', { name: 'Scenario executions' });
    const completedRow = within(scenarioTable).getByRole('row', { name: /Open generation 1 scenario completed-zero details/ });
    expect(within(completedRow).getByText('0')).toBeInTheDocument();
    const interruptedRow = within(scenarioTable).getByRole('row', { name: /Open generation 2 scenario interrupted details/ });
    expect(screen.getByRole('img', { name: /Measured best and average fitness for cancelled-fitness-run across 1 completed generations/ })).toBeInTheDocument();

    fireEvent.click(within(interruptedRow).getByRole('button', { name: 'View details for generation 2 scenario interrupted' }));
    await flushReact();
    const dialog = within(screen.getByRole('dialog'));
    expect(screen.getByRole('dialog').querySelector('.krkn-ai-scenario-detail__status')).toHaveTextContent('Succeeded');
    fireEvent.click(dialog.getByRole('tab', { name: 'Fitness' }));
    const scores = within(dialog.getByRole('table', { name: 'Measured fitness components' }));
    const scoreRow = within(scores.getAllByRole('row')[1]);
    expect(scoreRow.getAllByRole('cell')[2]).toHaveTextContent('0');
    expect(scoreRow.getAllByRole('cell')[3]).toHaveTextContent('Cancelled');
    expect(dialog.getByText('Total normalized fitness').parentElement).toHaveTextContent('Cancelled');
  });

  it('withholds scenario totals and normalization until the generation finalizes, while keeping both log streams available', async () => {
    vi.useFakeTimers();
    const run = makeRun('measured-run', 'Running');
    const provisional = makeScenarioRow({ fitnessScore: 3, fitnessState: 'provisional', phase: 'Succeeded' });
    const finalized = makeScenarioRow({ fitnessScore: 75, fitnessState: 'final', phase: 'Succeeded' });
    mocks.ai.listRuns.mockResolvedValue([run]);
    mocks.ai.getRunSummary
      .mockResolvedValueOnce(makeSummary('measured-run', 'Running'))
      .mockResolvedValueOnce(makeSummary('measured-run', 'Running'))
      .mockResolvedValueOnce(makeSummary('measured-run', 'Running'))
      .mockResolvedValueOnce(makeSummary('measured-run', 'Succeeded', {
        currentGeneration: null,
        completedGenerations: 1,
        bestFitness: 75,
        baselineFitness: 12,
        artifactStatus: 'succeeded',
      }));
    mocks.ai.getScenarioIndex.mockResolvedValueOnce(makeIndex([provisional])).mockResolvedValue(makeIndex([finalized]));
    mocks.ai.getScenario
      .mockResolvedValueOnce(makeScenarioDetail(3, 'final'))
      .mockRejectedValueOnce(Object.assign(new Error('artifact_updating'), { status: 503, statusText: 'Service Unavailable' }))
      .mockResolvedValueOnce(makeScenarioDetail(75, 'final'));
    render(<KrknAIPage />);
    await flushReact();
    fireEvent.click(screen.getByRole('row', { name: /Open run measured-run/ }));
    await flushReact();

    fireEvent.click(screen.getByRole('row', { name: /Open generation 1 scenario 9 details/ }));
    await flushReact();
    const scenarioDialog = within(screen.getByRole('dialog'));
    fireEvent.click(screen.getByRole('tab', { name: 'Fitness' }));
    const fitnessStatus = screen.getByRole('status', { name: 'Calculating generation fitness; calculation waits for generation completion.' });
    expect(fitnessStatus).toBeInTheDocument();
    expect(screen.queryByText(/Calculating this generation/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Calculating generation fitness/)).not.toBeInTheDocument();
    expect(screen.queryByText('3 / 100')).not.toBeInTheDocument();
    const fitnessComponents = screen.getByRole('table', { name: 'Measured fitness components' });
    expect(within(fitnessComponents).getByRole('cell', { name: '3' })).toBeInTheDocument();
    const normalizationStatus = within(fitnessComponents).getByRole('status', { name: 'Calculating normalized score; calculation waits for generation completion.' });
    expect(normalizationStatus).toBeInTheDocument();
    expect(within(fitnessComponents).queryByText(/Normalization is pending/)).not.toBeInTheDocument();
    expect(screen.getByRole('dialog').querySelector('.krkn-ai-scenario-detail__status')).toHaveTextContent('Succeeded');
    expect(scenarioDialog.queryByText(/Fitness (provisional|final)/)).not.toBeInTheDocument();
    expect(scenarioDialog.queryByText('Fitness state')).not.toBeInTheDocument();
    const openedPaths = [...new Set(mocks.useWebSocket.mock.calls.map((call) => new URL(String(call[1])).pathname))];
    expect(openedPaths).toHaveLength(2);
    expect(openedPaths).toContain('/api/v2/ws/krkn-ai/runs/measured-run/logs');
    expect(openedPaths).toContain('/api/v2/ws/scenarios/run/child-run-9/jobs/real-job-9/logs');

    await advance(10_000);
    expect(screen.getByText('Result upload is updating. Showing the last committed scenario result.')).toBeInTheDocument();
    expect(screen.getByRole('status', { name: 'Calculating generation fitness; calculation waits for generation completion.' })).toBeInTheDocument();
    expect(screen.queryByText('3 / 100')).not.toBeInTheDocument();
    mocks.ai.getRun.mockResolvedValue({ ...run, status: { ...run.status, phase: 'Succeeded' } });
    await advance(10_000);
    expect(screen.getByText('75 / 100')).toBeInTheDocument();
    expect(scenarioDialog.queryByText(/Fitness (provisional|final)/)).not.toBeInTheDocument();
    await advance(20_000);
    expect(mocks.ai.getRunSummary).toHaveBeenCalledTimes(4);
    expect(mocks.ai.getScenarioIndex).toHaveBeenCalledTimes(3);
    expect(mocks.ai.getScenario).toHaveBeenCalledTimes(3);
  });

  function preparePendingFitnessRun(): void {
    const run = makeRun('pending-fitness-run', 'Running');
    const provisional = makeScenarioRow({ fitnessScore: 3, fitnessState: 'provisional', phase: 'Succeeded' });
    mocks.ai.listRuns.mockResolvedValue([run]);
    mocks.ai.getRunSummary.mockResolvedValue(makeSummary(run.metadata.name, 'Running'));
    mocks.ai.getScenarioIndex.mockResolvedValue(makeIndex([provisional]));
    mocks.ai.getScenario.mockResolvedValue(makeScenarioDetail(3, 'provisional'));
  }

  async function openPendingFitnessRun() {
    render(<KrknAIPage />);
    await flushReact();
    fireEvent.click(screen.getByRole('row', { name: /Open run pending-fitness-run/ }));
    await flushReact();

    const scenarioTable = screen.getByRole('table', { name: 'Scenario executions' });
    return within(scenarioTable).getByRole('row', { name: /Open generation 1 scenario 9 details/ });
  }

  it('explains pending fitness and normalized score on hover', async () => {
    const user = userEvent.setup();
    preparePendingFitnessRun();
    const scenarioRow = await openPendingFitnessRun();
    const generationExplanation = 'Calculating generation fitness; calculation waits for generation completion.';
    const generationStatus = within(scenarioRow).getByRole('status', { name: generationExplanation });
    expect(screen.queryByText(/Calculating generation fitness/)).not.toBeInTheDocument();
    const generationTrigger = generationStatus.querySelector('span[tabindex="0"]');
    expect(generationTrigger).toBeTruthy();
    await user.hover(generationTrigger as HTMLElement);
    expect(await screen.findByText(generationExplanation)).toBeInTheDocument();
    await user.unhover(generationTrigger as HTMLElement);
    await waitFor(() => expect(screen.queryByText(generationExplanation)).not.toBeInTheDocument());

    fireEvent.click(scenarioRow);
    await flushReact();
    fireEvent.click(screen.getByRole('tab', { name: 'Fitness' }));
    const fitnessComponents = screen.getByRole('table', { name: 'Measured fitness components' });
    const normalizationExplanation = 'Calculating normalized score; calculation waits for generation completion.';
    const normalizationStatus = within(fitnessComponents).getByRole('status', { name: normalizationExplanation });
    expect(within(fitnessComponents).queryByText(/Normalization is pending/)).not.toBeInTheDocument();
    await user.hover(normalizationStatus.querySelector('span[tabindex="0"]') as HTMLElement);
    expect(await screen.findByText(normalizationExplanation)).toBeInTheDocument();
  });

  it('explains fitness component column headers on hover', async () => {
    const user = userEvent.setup();
    preparePendingFitnessRun();
    const scenarioRow = await openPendingFitnessRun();
    fireEvent.click(scenarioRow);
    await flushReact();
    fireEvent.click(screen.getByRole('tab', { name: 'Fitness' }));
    const fitnessComponents = screen.getByRole('table', { name: 'Measured fitness components' });
    const headerTooltips = [
      ['PromQL query', 'Prometheus query used to measure this fitness component.'],
      ['Query type', 'How the query is evaluated, such as a point or range query.'],
      ['Raw score', 'Score produced by the query before normalization.'],
      ['Normalized score', "This is the fitness component's normalized value on a 0–1 scale."],
    ];
    for (const [header, tooltip] of headerTooltips) {
      await user.hover(within(fitnessComponents).getByText(header));
      expect(await screen.findByText(tooltip)).toBeInTheDocument();
    }
  }, 15_000);

  it('shows terminal incomplete fitness as not finalized without a calculation spinner', async () => {
    const run = makeRun('failed-incomplete-run', 'Failed');
    const row = makeScenarioRow({
      outcome: 'failed',
      fitnessScore: null,
      fitnessState: 'unfinalized',
      phase: 'Failed',
      childRunName: undefined,
      jobId: undefined,
      podName: undefined,
    });
    mocks.ai.listRuns.mockResolvedValue([run]);
    mocks.ai.getRunSummary.mockResolvedValue(makeSummary(run.metadata.name, 'Failed', {
      currentGeneration: 0,
      completedGenerations: 0,
      artifactStatus: 'failed',
    }));
    mocks.ai.getScenarioIndex.mockResolvedValue(makeIndex([row]));
    mocks.ai.getScenario.mockResolvedValue(makeScenarioDetail(7, 'unfinalized'));

    render(<KrknAIPage />);
    await flushReact();
    fireEvent.click(screen.getByRole('row', { name: /Open run failed-incomplete-run/ }));
    await flushReact();
    fireEvent.click(screen.getByRole('row', { name: /Open generation 1 scenario 9 details/ }));
    await flushReact();
    fireEvent.click(screen.getByRole('tab', { name: 'Fitness' }));

    expect(screen.getByText('Not finalized', { selector: 'strong' })).toBeInTheDocument();
    const scores = screen.getByRole('table', { name: 'Measured fitness components' });
    expect(within(scores).getByRole('cell', { name: '7' })).toBeInTheDocument();
    expect(within(scores).getByRole('cell', { name: 'Not finalized' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Calculating fitness')).not.toBeInTheDocument();
  });

  it('retries an in-progress scenario detail 404 after visibility returns and retains indexed rows', async () => {
    vi.useFakeTimers();
    const run = makeRun('late-artifact-run', 'Running');
    const row = makeScenarioRow({ fitnessScore: 4 });
    mocks.ai.listRuns.mockResolvedValue([run]);
    mocks.ai.getRunSummary
      .mockResolvedValueOnce(makeSummary(run.metadata.name, 'Running'))
      .mockRejectedValueOnce(Object.assign(new Error('run cache miss'), { status: 404, statusText: 'Not Found' }));
    mocks.ai.getScenarioIndex
      .mockResolvedValueOnce(makeIndex([row]))
      .mockResolvedValueOnce(makeIndex([]));
    mocks.ai.getScenario
      .mockRejectedValueOnce(Object.assign(new Error('scenario artifact not uploaded'), { status: 404, statusText: 'Not Found' }))
      .mockResolvedValue(makeScenarioDetail(9));

    render(<KrknAIPage />);
    await flushReact();
    fireEvent.click(screen.getByRole('row', { name: /Open run late-artifact-run/ }));
    await flushReact();
    fireEvent.click(screen.getByRole('row', { name: /Open generation 1 scenario 9 details/ }));
    await flushReact();
    const retryButton = screen.getByRole('button', { name: 'Refresh scenario details' });
    expect(retryButton).toBeInTheDocument();
    fireEvent.mouseEnter(retryButton);
    await advance(500);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Refresh scenario details');
    fireEvent.mouseLeave(retryButton);
    await advance(500);
    expect(screen.getByRole('tab', { name: 'Logs' })).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Overview' })).not.toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Fitness' })).not.toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Health checks' })).not.toBeInTheDocument();
    expect(screen.queryByText(/scenario result is not committed yet/i)).not.toBeInTheDocument();

    setDocumentHidden(true);
    await advance(20_000);
    expect(mocks.ai.getRunSummary).toHaveBeenCalledTimes(2);
    expect(mocks.ai.getScenarioIndex).toHaveBeenCalledTimes(1);

    setDocumentHidden(false);
    await flushReact();
    expect(screen.getByRole('tab', { name: 'Logs' })).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Fitness' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.getByRole('row', { name: /Open generation 1 scenario 9 details/ })).toBeInTheDocument();
    expect(mocks.ai.getRunSummary).toHaveBeenCalledTimes(3);
    expect(mocks.ai.getScenarioIndex).toHaveBeenCalledTimes(2);
    expect(mocks.ai.getScenario).toHaveBeenCalledTimes(2);
  });

  it('uses Krkn-AI model defaults and migrates a legacy fitness query into an item', () => {
    const { document, draft } = createEditableConfigDraft('fitness_function:\n  query: up\n  type: range\n');
    expect(draft.genetic).toMatchObject({
      generations: '20',
      populationSize: '10',
      mutationRate: '0.7',
      scenarioMutationRate: '0.6',
      crossoverRate: '0.6',
      compositionRate: '0',
      selectionStrategy: 'tournament',
      tournamentSize: '6',
      populationInjectionRate: '0',
      populationInjectionSize: '2',
    });
    expect(draft.fitnessItems).toEqual([
      expect.objectContaining({ query: 'up', type: 'range', weight: '1' }),
    ]);

    const saved = parseDocument(updateConfigDocument(document, draft)).toJS() as Record<string, unknown>;
    expect(saved.algorithm).toBe('genetic');
    const savedGenetic = saved.genetic as Record<string, unknown>;
    expect(savedGenetic.generations).toBe(20);
    expect(savedGenetic.population_size).toBe(10);
    const savedFitness = saved.fitness_function as {
      query?: unknown;
      type?: unknown;
      items: Array<Record<string, unknown>>;
    };
    expect(savedFitness.query).toBeUndefined();
    expect(savedFitness.type).toBeUndefined();
    expect(savedFitness.items).toHaveLength(1);
    expect(savedFitness.items[0]).toMatchObject({ query: 'up', type: 'range', weight: 1 });
  });

  it('omits discovered output overrides so hidden filename options cannot block model defaults', () => {
    const { document, draft } = createEditableConfigDraft(DISCOVERED_YAML);
    document.setIn(['output', 'result_name_fmt'], 'invalid-hidden-filename');
    expect(validateConfigDraft(draft)).toEqual({});
    const saved = parseDocument(updateConfigDocument(document, draft)).toJS() as Record<string, unknown>;
    expect(saved.output).toBeUndefined();
    expect(saved.site_extension).toEqual({ preserve: 'discovery-value' });
  });

  it('accepts real health URLs and unrestricted nonnegative weights but rejects invalid local bounds', () => {
    const { draft } = createEditableConfigDraft(DISCOVERED_YAML);
    const validDraft = {
      ...draft,
      genetic: {
        ...draft.genetic,
        populationSize: '2',
        selectionStrategy: 'roulette',
        compositionRate: '0',
        duration: '',
      },
      fitnessItems: [{ key: 1, id: '9', title: 'custom', query: 'up', type: 'point' as const, weight: '12' }],
      healthChecks: [{ key: 1, name: 'service', url: 'https://10.1.2.3/ready', statusCode: '200', timeout: '4', interval: '2' }],
    };
    expect(validateConfigDraft(validDraft)).toEqual({});
    const invalidDraft = {
      ...validDraft,
      genetic: { ...validDraft.genetic, populationSize: '1', compositionRate: '1.1' },
      fitnessItems: [{ ...validDraft.fitnessItems[0], weight: '-1' }],
    };
    expect(validateConfigDraft(invalidDraft)).toMatchObject({
      populationSize: expect.any(String),
      'genetic.compositionRate': expect.any(String),
      'fitnessItem.1.weight': expect.any(String),
    });
  });

  it.each(['0', '0.3', '1'])('accepts and saves composition rate %s as a probability', (rate) => {
    const { document, draft } = createEditableConfigDraft(DISCOVERED_YAML);
    draft.genetic.compositionRate = rate;
    expect(validateConfigDraft(draft)['genetic.compositionRate']).toBeUndefined();
    const saved = parseDocument(updateConfigDocument(document, draft)).toJS();
    expect(saved.genetic.composition_rate).toBe(Number(rate));
  });

  it.each(['-0.01', '1.01', '', 'NaN', 'Infinity', 'invalid'])(
    'rejects composition rate %s outside the finite 0–1 range',
    (rate) => {
      const { draft } = createEditableConfigDraft(DISCOVERED_YAML);
      draft.genetic.compositionRate = rate;
      expect(validateConfigDraft(draft)['genetic.compositionRate']).toEqual(expect.any(String));
    },
  );

  it('shows discovered VMIs with individual selection and saves the disabled state', async () => {
    const user = userEvent.setup();
    const editable = createEditableConfigDraft(DISCOVERED_YAML);
    const onChange = vi.fn((_next: ClusterComponents) => undefined);
    render(<ClusterComponentsEditor components={editable.draft.clusterComponents} onChange={onChange} />);

    const vmi = screen.getByRole('checkbox', { name: 'VMI guest in namespace shop' });
    expect(vmi).toBeChecked();
    await user.click(vmi);

    const updated = onChange.mock.calls[0][0];
    expect(updated.namespaces[0].vmis?.[0].disabled).toBe(true);
    expect(updated.namespaces[0].disabled).toBe(false);
    const savedYaml = updateConfigDocument(editable.document, { ...editable.draft, clusterComponents: updated });
    expect(createEditableConfigDraft(savedYaml).draft.clusterComponents.namespaces[0].vmis?.[0].disabled).toBe(true);
  });

  it('hides VMI controls when a namespace has no discovered VMIs', () => {
    const components: ClusterComponents = {
      namespaces: [{ name: 'shop', disabled: false, pods: [], services: [], pvcs: [] }],
      nodes: [],
    };
    render(<ClusterComponentsEditor components={components} onChange={vi.fn()} />);

    expect(screen.queryByRole('group', { name: 'Virtual machine instances (VMIs)' })).not.toBeInTheDocument();
  });

  it('bulk-toggles namespaces and propagates individual namespace disables to descendants', async () => {
    const user = userEvent.setup();
    const components: ClusterComponents = {
      namespaces: [{
        name: 'shop',
        disabled: false,
        pods: [{ name: 'web', disabled: false, labels: {}, containers: [{ name: 'web', disabled: false }] }],
        services: [{ name: 'web', disabled: false }],
        pvcs: [{ name: 'data', disabled: false }],
        vmis: [{ name: 'guest', disabled: false }],
      }],
      nodes: [{ name: 'worker-a', disabled: false }],
    };
    const onChange = vi.fn((_next: ClusterComponents) => undefined);
    render(<ClusterComponentsEditor components={components} onChange={onChange} />);
    const namespaceCheckbox = screen.getByRole('checkbox', { name: 'shop' });
    const accordion = namespaceCheckbox.closest('details');
    expect(accordion?.open).toBe(true);

    await user.click(namespaceCheckbox);
    expect(accordion?.open).toBe(true);
    const disabledNamespace = onChange.mock.calls[0][0].namespaces[0];
    expect(disabledNamespace.disabled).toBe(true);
    expect(disabledNamespace.pods[0].disabled).toBe(true);
    expect(disabledNamespace.pods[0].containers[0].disabled).toBe(true);
    expect(disabledNamespace.services[0].disabled).toBe(true);
    expect(disabledNamespace.pvcs[0].disabled).toBe(true);
    expect(disabledNamespace.vmis?.[0].disabled).toBe(true);

    const editable = createEditableConfigDraft(DISCOVERED_YAML);
    const serialized = updateConfigDocument(editable.document, {
      ...editable.draft,
      clusterComponents: { ...editable.draft.clusterComponents, namespaces: [disabledNamespace] },
    });
    expect(createEditableConfigDraft(serialized).draft.clusterComponents.namespaces[0].vmis?.[0].disabled).toBe(true);

    onChange.mockClear();
    await user.click(screen.getByRole('button', { name: 'Disable all namespaces' }));
    const allDisabled = onChange.mock.calls[0][0].namespaces[0];
    expect(allDisabled.disabled).toBe(true);
    expect(allDisabled.pods[0].containers[0].disabled).toBe(true);
    expect(onChange.mock.calls[0][0].nodes[0].disabled).toBe(false);

    onChange.mockClear();
    await user.click(screen.getByRole('button', { name: 'Select all namespaces' }));
    const allEnabled = onChange.mock.calls[0][0].namespaces[0];
    expect(allEnabled.disabled).toBe(false);
    expect(allEnabled.pods[0].disabled).toBe(false);
    expect(allEnabled.pods[0].containers[0].disabled).toBe(false);
    expect(allEnabled.services[0].disabled).toBe(false);
    expect(allEnabled.pvcs[0].disabled).toBe(false);
    expect(allEnabled.vmis?.[0].disabled).toBe(false);
  });
  it('keeps private registry metadata out of YAML and carries registry selection through launch', async () => {
    const user = userEvent.setup();
    render(<KrknAIPage />);
    await flushReact();
    await user.click(screen.getByRole('button', { name: 'Create run' }));
    await user.type(screen.getByRole('textbox', { name: 'Run name' }), 'private-ai-run');
    await user.click(await screen.findByRole('checkbox', { name: 'shop' }));
    await user.click(screen.getByRole('radio', { name: 'Private Registry' }));

    expect(screen.getByRole('button', { name: 'Discover components' })).toBeDisabled();
    expect(screen.getByText('Select a private registry before continuing.')).toBeInTheDocument();
    await user.selectOptions(await screen.findByRole('combobox', { name: 'Select private registry' }), 'private-registry-a');
    await user.click(screen.getByRole('button', { name: 'Discover components' }));
    await waitFor(() => expect(screen.getByRole('button', { name: /Review YAML/ })).toBeInTheDocument());
    expect(mocks.ai.discover).toHaveBeenCalledWith(
      expect.objectContaining({ registryName: 'private-registry-a' }),
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );

    await user.click(screen.getByRole('button', { name: /Review YAML/ }));
    const yaml = (screen.getByRole('textbox', { name: 'Krkn AI configuration YAML' }) as HTMLTextAreaElement).value;
    expect(yaml).not.toContain('private-registry-a');
    await user.click(screen.getByRole('button', { name: 'Validate and save config' }));
    await waitFor(() => expect(mocks.ai.createConfig).toHaveBeenCalledTimes(1));
    expect(mocks.ai.validateConfig).toHaveBeenCalledWith(
      expect.stringContaining('site_extension:'),
      expect.objectContaining({
        registryName: 'private-registry-a',
        signal: expect.any(AbortSignal),
      }),
    );
    expect(mocks.ai.createConfig.mock.calls[0][0]).not.toHaveProperty('registryName');
    expect(await screen.findByText('private-registry-a')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Start run' }));
    await waitFor(() => expect(mocks.ai.createRun).toHaveBeenCalledTimes(1));
    expect(mocks.ai.createRun).toHaveBeenCalledWith(
      expect.objectContaining({ registryName: 'private-registry-a' }),
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it('aborts private discovery and clears its result when the registry changes', async () => {
    const user = userEvent.setup();
    let resolveFirst!: (value: { configYaml: string; warnings: string[] }) => void;
    // CI uses Node 20, which does not support Promise.withResolvers().
    const firstDiscovery = new Promise<{ configYaml: string; warnings: string[] }>((resolve) => { resolveFirst = resolve; });
    mocks.ai.discover
      .mockReturnValueOnce(firstDiscovery)
      .mockResolvedValueOnce({ configYaml: DISCOVERED_YAML, warnings: [] });
    render(<KrknAIPage />);
    await flushReact();
    await user.click(screen.getByRole('button', { name: 'Create run' }));
    await user.type(screen.getByRole('textbox', { name: 'Run name' }), 'registry-switch-run');
    await user.click(screen.getByRole('radio', { name: 'Private Registry' }));
    const registrySelect = await screen.findByRole('combobox', { name: 'Select private registry' });
    await user.selectOptions(registrySelect, 'private-registry-a');
    await user.click(await screen.findByRole('checkbox', { name: 'shop' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Discover components' })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: 'Discover components' }));
    await waitFor(() => expect(mocks.ai.discover).toHaveBeenCalledTimes(1));

    await user.selectOptions(registrySelect, 'private-registry-b');
    expect(mocks.ai.discover.mock.calls[0][1].signal.aborted).toBe(true);
    await act(async () => resolveFirst({ configYaml: DISCOVERED_YAML, warnings: [] }));
    expect(screen.queryByRole('button', { name: /Review YAML/ })).not.toBeInTheDocument();

    await waitFor(() => expect(screen.getByRole('button', { name: 'Discover components' })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: 'Discover components' }));
    await waitFor(() => expect(screen.getByRole('button', { name: /Review YAML/ })).toBeInTheDocument());
    expect(mocks.ai.discover.mock.calls[1][0]).toEqual(expect.objectContaining({ registryName: 'private-registry-b' }));
  });

  it('restores private registry context from a previous run', async () => {
    const user = userEvent.setup();
    const previousRun = makeRun('source-private-run', 'Succeeded');
    previousRun.spec.registryName = 'private-registry-a';
    mocks.ai.listRuns.mockResolvedValue([previousRun]);
    mocks.operator.getAvailableFiles.mockResolvedValue({ files: [{ ...PREVIOUS_CONFIG_FILE, fileName: 'saved-ai-config' }] });
    render(<KrknAIPage />);
    await flushReact();
    await openWizardToPreviousRuns(user, 'reused-private-run');
    const previousRunSelect = screen.getByRole('combobox', { name: 'Previous run' });
    await user.selectOptions(previousRunSelect, previousRun.metadata.uid);

    expect(screen.getByRole('radio', { name: 'Private Registry' })).toBeChecked();
    expect(screen.getByRole('combobox', { name: 'Select private registry' })).toHaveValue('private-registry-a');
    await user.click(screen.getByRole('button', { name: 'Use selected configuration' }));
    await waitFor(() => expect(screen.getByRole('button', { name: /Review YAML/ })).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: /Review YAML/ }));
    await user.click(screen.getByRole('button', { name: 'Validate and save config' }));
    await waitFor(() => expect(mocks.ai.createConfig).toHaveBeenCalledTimes(1));
    await user.click(screen.getByRole('button', { name: 'Start run' }));
    await waitFor(() => expect(mocks.ai.createRun).toHaveBeenCalledTimes(1));
    expect(mocks.ai.validateConfig).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({
      registryName: 'private-registry-a',
    }));
    expect(mocks.ai.createRun.mock.calls[0][0]).toEqual(expect.objectContaining({
      registryName: 'private-registry-a',
    }));
  });

  it('keeps public discovery available when private registry lookup fails', async () => {
    const user = userEvent.setup();
    mocks.registries.getAvailableRegistries.mockRejectedValueOnce(new Error('registry lookup unavailable'));
    render(<KrknAIPage />);
    await flushReact();
    await user.click(screen.getByRole('button', { name: 'Create run' }));
    await user.type(screen.getByRole('textbox', { name: 'Run name' }), 'public-after-registry-error');
    await user.click(await screen.findByRole('checkbox', { name: 'shop' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Discover components' })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: 'Discover components' }));

    await waitFor(() => expect(screen.getByRole('button', { name: /Review YAML/ })).toBeInTheDocument());
    const publicDiscoveryRequest = mocks.ai.discover.mock.calls[0][0];
    expect(publicDiscoveryRequest).not.toHaveProperty('registryName');
  });
  it('preserves the parent private registry when replaying a Krkn-AI child scenario', async () => {
    const run = makeRun('private-child-parent', 'Succeeded');
    run.spec.registryName = 'private-registry-a';
    const onReplayScenario = vi.fn();
    mocks.ai.getRun.mockResolvedValue(run);
    mocks.ai.getRunSummary.mockResolvedValue(makeSummary(run.metadata.name, 'Succeeded'));
    mocks.ai.getScenarioIndex.mockResolvedValue(makeIndex([makeScenarioRow({ phase: 'Succeeded', fitnessState: 'final' })]));
    render(<RunDetail run={run} onBack={vi.fn()} onReplayScenario={onReplayScenario} />);

    await userEvent.setup().click(await screen.findByRole('button', { name: 'Replay generation 1 scenario 9' }));

    expect(onReplayScenario).toHaveBeenCalledWith(expect.objectContaining({
      childRunName: 'child-run-9',
      registryName: 'private-registry-a',
    }));
  });
  it('blocks an empty scenario selection and shows image warnings in Scenarios', async () => {
    const user = userEvent.setup();
    const config = parseDocument(DISCOVERED_YAML);
    config.setIn(['scenario', 'container-scenarios', 'enable'], false);
    const warning = "Disabled pod_scenarios: private registry is missing scenario image 'pod-scenarios'.";
    mocks.ai.discover.mockResolvedValue({ configYaml: config.toString(), warnings: [warning] });
    render(<KrknAIPage />);
    await flushReact();
    await openWizardToConfiguration(user, 'empty-selection');

    expect(screen.getByText(warning)).toBeInTheDocument();
    expect(screen.getByText('Enable at least one runnable scenario.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Review YAML/ }));
    expect(screen.getByRole('button', { name: 'Validate and save config' })).toBeDisabled();
    expect(mocks.ai.validateConfig).not.toHaveBeenCalled();
    expect(mocks.ai.createConfig).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Start run' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Scenarios/ }));
    await user.click(screen.getByRole('checkbox', { name: 'Container scenarios' }));
    expect(screen.queryByText('Enable at least one runnable scenario.')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Review YAML/ }));
    expect(screen.getByRole('button', { name: 'Validate and save config' })).toBeEnabled();
    await user.click(screen.getByRole('button', { name: 'Validate and save config' }));
    expect(await screen.findByRole('button', { name: 'Start run' })).toBeEnabled();
    expect(mocks.ai.createRun).not.toHaveBeenCalled();
  });

  it.each([
    'No runnable scenarios are available for the selected registry and cluster components.',
    'Required private Krkn-AI runtime image is missing.',
  ])('keeps discovery failures from advancing to execution: %s', async (message) => {
    const user = userEvent.setup();
    mocks.ai.discover.mockRejectedValue(new Error(message));
    render(<KrknAIPage />);
    await flushReact();
    await user.click(screen.getByRole('button', { name: 'Create run' }));
    await user.type(screen.getByRole('textbox', { name: 'Run name' }), 'precheck');
    await user.click(await screen.findByRole('checkbox', { name: 'shop' }));
    await user.click(screen.getByRole('button', { name: 'Discover components' }));
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Configure the exploration' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Start run' })).not.toBeInTheDocument();
    expect(mocks.ai.createConfig).not.toHaveBeenCalled();
    expect(mocks.ai.createRun).not.toHaveBeenCalled();
  });
});
