import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import App from './App';
import { AppProvider } from './context/AppContext';
import { operatorApi } from './services/operatorApi';
import { studioLeaveGuard } from './components/Studio/studioLeaveGuard';
import { buildRerunIntent } from './utils/rerunIntent';
import type { JobConfigResponse, ScenarioRunState } from './types/api';

/**
 * App-level test for Elasticsearch navigation.
 *
 * The reducer transition (NAVIGATE_TO_ELASTICSEARCH_DATA -> elasticsearch_data)
 * is covered directly in AppContext.test.tsx. This test exercises the parts the
 * reducer test cannot reach: the real AppSidebar callback wiring, App's
 * handleNavigateToElasticsearchData guarded dispatch, and the render switch that
 * mounts ElasticsearchDataView for the elasticsearch_data phase.
 *
 * Everything below App/AppSidebar is stubbed so the test stays focused on the
 * navigation path rather than child-component internals or network I/O.
 */

const appMocks = vi.hoisted(() => ({
  krknAI: {
    getStatus: vi.fn().mockResolvedValue({ enabled: true }),
  },
}));

// Search params App should read on load; tests override per case.
const routerState = vi.hoisted(() => ({ searchParams: new URLSearchParams() }));

// Poller hooks perform network I/O on mount; stub them out.
vi.mock('./hooks', async () => ({
  useTargetPoller: (await import('./hooks/useTargetPoller')).useTargetPoller,
  useNotifications: () => ({ showSuccess: vi.fn(), showError: vi.fn() }),
}));
vi.mock('./hooks/useScenarioRunsPoller', () => ({
  useScenarioRunsPoller: () => ({ fetchRunDetails: vi.fn() }),
}));
vi.mock('./hooks/useGraphRunsPoller', () => ({
  useGraphRunsPoller: vi.fn(),
}));
vi.mock('./hooks/useRole', () => ({
  useRole: () => ({ isAdmin: true }),
}));

vi.mock('./context/AuthContext', () => ({
  useAuth: () => ({
    state: { user: { userId: 'u1', name: 'Ada', surname: 'Lovelace' } },
    logout: vi.fn(),
  }),
}));

vi.mock('react-router-dom', () => ({
  useNavigate: () => vi.fn(),
  useSearchParams: () => [routerState.searchParams],
}));

// handleCreateJob calls operatorApi.createTargetRequest via its proceed callback.
vi.mock('./services/operatorApi', () => ({
  operatorApi: {
    createTargetRequest: vi.fn(),
    deleteTargetRequest: vi.fn().mockResolvedValue(undefined),
    getClusters: vi.fn(),
    getScenarioRunReplayConfig: vi.fn(),
    getTargetStatus: vi.fn().mockResolvedValue(202),
  },
}));
vi.mock('./services/krknAiApi', () => ({ krknAiApi: appMocks.krknAI }));

// Stub every child component App pulls from the barrel so the render switch is
// observable without mounting real pages (which do their own network I/O).
vi.mock('./components', () => ({
  LoadingScreen: ({ onCancel }: { onCancel?: () => void }) => (
    <div>
      LoadingScreen
      {onCancel && <button onClick={onCancel}>Back to Job List</button>}
    </div>
  ),
  ErrorDisplay: () => <div>ErrorDisplay</div>,
  ClusterMultiSelector: ({ onProceed }: { onProceed: () => void }) => (
    <div>
      ClusterMultiSelector
      <button onClick={onProceed}>Proceed with replay</button>
    </div>
  ),
  RegistrySelector: () => <div>RegistrySelector</div>,
  ScenariosList: () => <div>ScenariosList</div>,
  JobsList: ({ onRerunScenario }: { onRerunScenario: (run: ScenarioRunState) => void }) => (
    <button
      onClick={() =>
        onRerunScenario({ scenarioRunName: 'run-1', scenarioName: 'pod-scenarios' } as ScenarioRunState)
      }
    >
      rerun-run-1
    </button>
  ),
  Settings: () => <div>Settings</div>,
  TerminalContent: () => <div>TerminalContent</div>,
  Studio: () => <div>Studio</div>,
  ElasticsearchDataView: () => <div data-testid="elasticsearch-data-view">ElasticsearchDataView</div>,
}));
vi.mock('./components/KrknAI/KrknAIPage', () => ({
  KrknAIPage: ({ onReplayScenario }: { onReplayScenario: (scenario: { childRunName: string; scenarioType: string }) => void }) => (
    <div data-testid="krkn-ai-page">
      KrknAIPage
      <button onClick={() => onReplayScenario({ childRunName: 'ai-child-run', scenarioType: 'pod-scenarios' })}>Replay AI child</button>
    </div>
  ),
}));
vi.mock('./components/FileManagement', () => ({ FileManagementPage: () => <div>FileManagementPage</div> }));
vi.mock('./components/ResiliencyHistory', () => ({
  ResiliencyHistoryPage: () => <div data-testid="resiliency-history-page">ResiliencyHistoryPage</div>,
}));
vi.mock('./components/ScenarioDetail', () => ({
  ScenarioDetail: ({ onCancelReplayLoading }: { onCancelReplayLoading: () => void }) => (
    <button onClick={onCancelReplayLoading}>Back from scenario loading</button>
  ),
}));
vi.mock('./components/UserForm', () => ({ UserForm: () => <div>UserForm</div> }));
vi.mock('./components/ChangePasswordForm', () => ({ ChangePasswordForm: () => <div>ChangePasswordForm</div> }));

function renderApp() {
  return render(
    <AppProvider>
      <App />
    </AppProvider>,
  );
}

describe('App entry deep links', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    routerState.searchParams = new URLSearchParams();
    // App reads theme from localStorage on mount; jsdom does not expose it here.
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
      clear: () => store.clear(),
    });
  });

  it('opens Settings when loaded with ?page=settings', async () => {
    routerState.searchParams = new URLSearchParams('page=settings&tab=workspaces');
    renderApp();

    // The entry effect dispatches NAVIGATE_TO_SETTINGS, which mounts the
    // (stubbed) Settings page instead of the jobs list. The sidebar also
    // shows a Settings label, so scope the query to the page content div.
    await waitFor(() => expect(screen.getByText('Settings', { selector: 'div' })).toBeInTheDocument());
    expect(screen.queryByText('rerun-run-1')).not.toBeInTheDocument();
  });

  it('stays on the jobs list without a page parameter', () => {
    renderApp();

    expect(screen.getByText('rerun-run-1')).toBeInTheDocument();
    expect(screen.queryByText('Settings', { selector: 'div' })).not.toBeInTheDocument();
  });
});

describe('App Elasticsearch navigation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // App reads theme from localStorage on mount; jsdom does not expose it here.
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
      clear: () => store.clear(),
    });
  });

  it('renders ElasticsearchDataView after clicking the sidebar Elasticsearch item', async () => {
    const user = userEvent.setup();
    renderApp();

    // Default phase does not show the Elasticsearch page.
    expect(screen.queryByTestId('elasticsearch-data-view')).not.toBeInTheDocument();

    // Click the real sidebar item, exercising the callback wiring + guarded dispatch.
    await user.click(screen.getByText('ES Data'));

    await waitFor(() => {
      expect(screen.getByTestId('elasticsearch-data-view')).toBeInTheDocument();
    });
  });
});

describe('scenario replay handoff', () => {
  it('carries score settings into the scenario intent', () => {
    const config: JobConfigResponse = {
      targetRequestId: 'target-1',
      targetClusters: { operator: ['cluster-1'] },
      scenario: { name: 'pod-scenarios', private: false },
      kubeconfigPath: '/tmp/kubeconfig',
      environment: {},
    };
    const run = {
      scenarioRunName: 'run-1',
      scenarioName: 'pod-scenarios',
      resiliencyScoreEnabled: true,
      resiliencyScoreBaseline: 75,
    } as ScenarioRunState;

    expect(buildRerunIntent(config, run)).toMatchObject({
      resiliencyScoreEnabled: true,
      resiliencyScoreBaseline: 75,
    });
  });

  it('carries categories from the replay response into the scenario intent', () => {
    const config: JobConfigResponse = {
      targetRequestId: 'target-1',
      targetClusters: { operator: ['cluster-1'] },
      scenario: { name: 'pod-scenarios', private: false },
      kubeconfigPath: '/tmp/kubeconfig',
      environment: { NAMESPACE: 'default' },
      cloudCredentialRef: 'aws-ci',
      categories: ['network', 'reliability'],
    };
    const run = { scenarioRunName: 'run-1', scenarioName: 'pod-scenarios' } as ScenarioRunState;

    expect(buildRerunIntent(config, run)).toEqual({
      scenario: { name: 'pod-scenarios', private: false },
      clusters: [{ operatorName: 'operator', clusterName: 'cluster-1' }],
      environment: { NAMESPACE: 'default' },
      kubeconfigPath: '/tmp/kubeconfig',
      cloudCredentialRef: 'aws-ci',
      categories: ['network', 'reliability'],
    });
  });
});

describe('App scenario re-run and Krkn AI navigation', () => {
  const config: JobConfigResponse = {
    targetRequestId: 'target-1',
    targetClusters: { operator: ['cluster-1'] },
    scenario: { name: 'pod-scenarios', private: false },
    kubeconfigPath: '/tmp/kubeconfig',
    environment: { NAMESPACE: 'default' },
    cloudCredentialRef: 'aws-ci',
    categories: ['network', 'reliability'],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
      removeItem: (key: string) => void store.delete(key),
      clear: () => store.clear(),
    });
  });

  it('renders the Krkn AI page from the sidebar destination when enabled', async () => {
    const user = userEvent.setup();
    renderApp();
    expect(screen.queryByTestId('krkn-ai-page')).not.toBeInTheDocument();

    await screen.findByText('Krkn AI');
    await user.click(screen.getByText('Krkn AI'));
    await waitFor(() => expect(screen.getByTestId('krkn-ai-page')).toBeInTheDocument());
  });

  it('hides the Krkn AI listing and navigation when the operator feature is disabled', async () => {
    appMocks.krknAI.getStatus.mockResolvedValueOnce({ enabled: false });
    renderApp();

    await waitFor(() => expect(appMocks.krknAI.getStatus).toHaveBeenCalledTimes(1));
    expect(screen.queryByText('Krkn AI')).not.toBeInTheDocument();
    expect(screen.queryByTestId('krkn-ai-page')).not.toBeInTheDocument();
  });

  it('authorizes a Krkn AI child replay before creating a target', async () => {
    const user = userEvent.setup();
    vi.mocked(operatorApi.getScenarioRunReplayConfig).mockRejectedValue(new Error('Forbidden'));
    renderApp();

    await user.click(await screen.findByText('Krkn AI'));
    await user.click(screen.getByRole('button', { name: 'Replay AI child' }));

    await waitFor(() => expect(operatorApi.getScenarioRunReplayConfig).toHaveBeenCalledWith('ai-child-run'));
    expect(operatorApi.createTargetRequest).not.toHaveBeenCalled();
  });

  it('fetches run config, dispatches the replay intent, and starts target creation', async () => {
    const user = userEvent.setup();
    vi.mocked(operatorApi.getScenarioRunReplayConfig).mockResolvedValue(config);
    vi.mocked(operatorApi.createTargetRequest).mockResolvedValue({ uuid: 'uuid-1' });
    renderApp();

    await user.click(screen.getByText('rerun-run-1'));

    // Replay authorization receives the scenario run name, then target creation
    // starts. Reaching createTargetRequest proves the RERUN_SCENARIO dispatch
    // (buildRerunIntent) between the two calls did not throw.
    await waitFor(() => {
      expect(operatorApi.getScenarioRunReplayConfig).toHaveBeenCalledWith('run-1');
      expect(operatorApi.createTargetRequest).toHaveBeenCalled();
    });
    // INIT_SUCCESS advances to the polling phase, which renders LoadingScreen.
    await waitFor(() => expect(screen.getByText('LoadingScreen')).toBeInTheDocument());
  });

  it('keeps the jobs list open and does not create targets when replay authorization fails', async () => {
    const user = userEvent.setup();
    vi.mocked(operatorApi.getScenarioRunReplayConfig).mockRejectedValue(new Error('Replay requires run permission on every cluster in the original run'));
    renderApp();

    await user.click(screen.getByText('rerun-run-1'));

    await waitFor(() => expect(operatorApi.getScenarioRunReplayConfig).toHaveBeenCalledWith('run-1'));
    expect(screen.getByText('rerun-run-1')).toBeInTheDocument();
    expect(screen.queryByText('ErrorDisplay')).not.toBeInTheDocument();
    expect(operatorApi.createTargetRequest).not.toHaveBeenCalled();
  });

  it('returns to Jobs if the replay is cancelled before target creation completes', async () => {
    const user = userEvent.setup();
    vi.mocked(operatorApi.getScenarioRunReplayConfig).mockResolvedValue(config);
    let completeTarget!: (value: { uuid: string }) => void;
    vi.mocked(operatorApi.createTargetRequest).mockReturnValueOnce(
      new Promise(resolve => { completeTarget = resolve; }),
    );
    renderApp();

    await user.click(screen.getByRole('button', { name: 'rerun-run-1' }));
    await user.click(await screen.findByRole('button', { name: 'Back to Job List' }));
    expect(screen.getByRole('button', { name: 'rerun-run-1' })).toBeInTheDocument();
    expect(operatorApi.deleteTargetRequest).not.toHaveBeenCalled();

    await act(async () => { completeTarget({ uuid: 'cancelled-target' }); });
    expect(operatorApi.deleteTargetRequest).toHaveBeenCalledExactlyOnceWith('cancelled-target');
    expect(screen.getByRole('button', { name: 'rerun-run-1' })).toBeInTheDocument();
    expect(screen.queryByText('LoadingScreen')).not.toBeInTheDocument();
  });

  it('ignores a polling response that arrives after cancelling replay', async () => {
    const user = userEvent.setup();
    vi.mocked(operatorApi.getScenarioRunReplayConfig).mockResolvedValue(config);
    vi.mocked(operatorApi.createTargetRequest).mockResolvedValueOnce({ uuid: 'uuid-1' });
    let reportStatus!: (status: number) => void;
    vi.mocked(operatorApi.getTargetStatus).mockReturnValueOnce(
      new Promise(resolve => { reportStatus = resolve; }),
    );
    renderApp();

    await user.click(screen.getByRole('button', { name: 'rerun-run-1' }));
    await waitFor(() => expect(operatorApi.getTargetStatus).toHaveBeenCalledOnce());
    await user.click(screen.getByRole('button', { name: 'Back to Job List' }));
    expect(vi.mocked(operatorApi.getTargetStatus).mock.calls[0][1]?.signal?.aborted).toBe(true);
    expect(operatorApi.deleteTargetRequest).toHaveBeenCalledExactlyOnceWith('uuid-1');

    await act(async () => { reportStatus(200); });
    expect(screen.getByRole('button', { name: 'rerun-run-1' })).toBeInTheDocument();
    expect(screen.queryByText('ClusterMultiSelector')).not.toBeInTheDocument();
  });

  it('ignores an older replay configuration that arrives after the newer replay is cancelled', async () => {
    const user = userEvent.setup();
    let completeOlderConfig!: (value: JobConfigResponse) => void;
    vi.mocked(operatorApi.getScenarioRunReplayConfig)
      .mockReturnValueOnce(new Promise(resolve => { completeOlderConfig = resolve; }))
      .mockResolvedValueOnce(config);
    vi.mocked(operatorApi.createTargetRequest).mockResolvedValueOnce({ uuid: 'newer-target' });
    renderApp();

    const replayButton = screen.getByRole('button', { name: 'rerun-run-1' });
    await user.click(replayButton);
    await user.click(replayButton);
    await waitFor(() => expect(operatorApi.getTargetStatus).toHaveBeenCalledWith('newer-target', expect.anything()));
    await user.click(screen.getByRole('button', { name: 'Back to Job List' }));
    await act(async () => { completeOlderConfig(config); });

    expect(operatorApi.createTargetRequest).toHaveBeenCalledOnce();
    expect(operatorApi.deleteTargetRequest).toHaveBeenCalledExactlyOnceWith('newer-target');
    expect(screen.getByRole('button', { name: 'rerun-run-1' })).toBeInTheDocument();
  });

  it('releases the target when returning from scenario-detail loading', async () => {
    const user = userEvent.setup();
    vi.mocked(operatorApi.getScenarioRunReplayConfig).mockResolvedValueOnce(config);
    vi.mocked(operatorApi.createTargetRequest).mockResolvedValueOnce({ uuid: 'detail-target' });
    vi.mocked(operatorApi.getTargetStatus).mockResolvedValueOnce(200);
    vi.mocked(operatorApi.getClusters).mockResolvedValueOnce({ targetData: {}, status: 'completed' });
    renderApp();

    await user.click(screen.getByRole('button', { name: 'rerun-run-1' }));
    await user.click(await screen.findByRole('button', { name: 'Proceed with replay' }));
    await user.click(await screen.findByRole('button', { name: 'Back from scenario loading' }));

    expect(operatorApi.deleteTargetRequest).toHaveBeenCalledExactlyOnceWith('detail-target');
    expect(screen.getByRole('button', { name: 'rerun-run-1' })).toBeInTheDocument();
  });
});

describe('App Resiliency History navigation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
      removeItem: (key: string) => void store.delete(key),
      clear: () => store.clear(),
    });
  });

  it('renders ResiliencyHistoryPage after choosing its sidebar destination', async () => {
    const user = userEvent.setup();
    renderApp();

    expect(screen.queryByTestId('resiliency-history-page')).not.toBeInTheDocument();
    await user.click(screen.getByText('Resiliency History'));
    await waitFor(() => expect(screen.getByTestId('resiliency-history-page')).toBeInTheDocument());
  });
});

/**
 * Scenario creation (handleCreateJob) runs its target-creation work through a
 * `proceed` callback that is gated by the Studio unsaved-work guard. These tests
 * cover the three guard states: clean (not in Studio, so no guard), confirmed
 * (guard returns true), and cancelled (guard returns false).
 */
describe('App scenario creation guard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(operatorApi.createTargetRequest).mockResolvedValue({ uuid: 't1' });
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
      clear: () => store.clear(),
    });
  });

  afterEach(() => {
    // The guard is a module-level ref; reset it so tests do not leak state.
    studioLeaveGuard.current = null;
  });

  it('creates the target directly when not in Studio (clean, no guard)', async () => {
    const user = userEvent.setup();
    renderApp();

    // Default jobs_list phase: checkStudioGuard is a no-op, proceed runs.
    await user.click(screen.getByText('Run Scenario'));

    await waitFor(() =>
      expect(operatorApi.createTargetRequest).toHaveBeenCalledTimes(1),
    );
  });

  it('creates the target when the Studio guard confirms the leave', async () => {
    const user = userEvent.setup();
    renderApp();

    // Enter Studio so checkStudioGuard consults the registered guard.
    await user.click(screen.getByText('Chaos Studio'));
    // Guard confirms: returns true, leaving proceed() for the caller to run.
    const guard = vi.fn().mockReturnValue(true);
    studioLeaveGuard.current = guard;

    await user.click(screen.getByText('Run Scenario'));

    await waitFor(() =>
      expect(operatorApi.createTargetRequest).toHaveBeenCalledTimes(1),
    );
    expect(guard).toHaveBeenCalledTimes(1);
  });

  it('skips target creation when the Studio guard cancels the leave', async () => {
    const user = userEvent.setup();
    renderApp();

    await user.click(screen.getByText('Chaos Studio'));
    // Guard cancels: returns false, so handleCreateJob bails before proceed().
    const guard = vi.fn().mockReturnValue(false);
    studioLeaveGuard.current = guard;

    await user.click(screen.getByText('Run Scenario'));

    expect(guard).toHaveBeenCalledTimes(1);
    expect(operatorApi.createTargetRequest).not.toHaveBeenCalled();
  });
});
describe('App Krkn-AI status', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    appMocks.krknAI.getStatus.mockReset().mockResolvedValue({ enabled: true });
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
      removeItem: (key: string) => void store.delete(key),
      clear: () => store.clear(),
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('offers an accessible retry after a failed status request and enables without reload', async () => {
    const user = userEvent.setup();
    appMocks.krknAI.getStatus.mockRejectedValueOnce(Object.assign(new Error('temporary outage'), { status: 503 }))
      .mockResolvedValueOnce({ enabled: true });
    const { unmount } = renderApp();

    const retry = await screen.findByRole('button', { name: 'Retry Krkn-AI status check' });
    expect(screen.queryByText('Krkn AI')).not.toBeInTheDocument();
    await user.click(retry);

    await waitFor(() => {
      expect(appMocks.krknAI.getStatus).toHaveBeenCalledTimes(2);
      expect(screen.getByText('Krkn AI')).toBeInTheDocument();
    });
    unmount();
  });

  it('automatically restores navigation after an HTTP 503 without reloading', async () => {
    vi.useFakeTimers();
    appMocks.krknAI.getStatus.mockRejectedValueOnce(Object.assign(new Error('temporary outage'), { status: 503 }));
    const { unmount } = renderApp();
    await act(async () => { await Promise.resolve(); });
    expect(screen.queryByText('Krkn AI')).not.toBeInTheDocument();
    await act(async () => { await vi.advanceTimersByTimeAsync(10_000); });
    expect(screen.getByText('Krkn AI')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Retry Krkn-AI status check' })).not.toBeInTheDocument();
    unmount();
  });

  it('retries transient status failures at bounded intervals', async () => {
    vi.useFakeTimers();
    appMocks.krknAI.getStatus.mockRejectedValue(new Error('temporary outage'));
    const { unmount } = renderApp();
    await act(async () => { await Promise.resolve(); });
    expect(appMocks.krknAI.getStatus).toHaveBeenCalledTimes(1);

    await act(async () => { await vi.advanceTimersByTimeAsync(9_999); });
    expect(appMocks.krknAI.getStatus).toHaveBeenCalledTimes(1);
    await act(async () => { await vi.advanceTimersByTimeAsync(1); });
    expect(appMocks.krknAI.getStatus).toHaveBeenCalledTimes(2);
    await act(async () => { await vi.advanceTimersByTimeAsync(20_000); });
    expect(appMocks.krknAI.getStatus).toHaveBeenCalledTimes(3);
    await act(async () => { await vi.advanceTimersByTimeAsync(40_000); });
    expect(appMocks.krknAI.getStatus).toHaveBeenCalledTimes(4);
    await act(async () => { await vi.advanceTimersByTimeAsync(120_000); });
    expect(appMocks.krknAI.getStatus).toHaveBeenCalledTimes(4);
    unmount();
  });

  it('does not retry a confirmed disabled status', async () => {
    vi.useFakeTimers();
    appMocks.krknAI.getStatus.mockResolvedValue({ enabled: false });
    const { unmount } = renderApp();
    await act(async () => { await Promise.resolve(); });
    expect(appMocks.krknAI.getStatus).toHaveBeenCalledTimes(1);

    await act(async () => { await vi.advanceTimersByTimeAsync(120_000); });
    expect(appMocks.krknAI.getStatus).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Krkn AI')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Retry Krkn-AI status check' })).not.toBeInTheDocument();
    unmount();
  });
});
