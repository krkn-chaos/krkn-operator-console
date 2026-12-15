import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { GraphRunListItem, UnifiedJobItem } from '../../types/api';
import { setMockJobs, setMockSnapshotVersion, resetJobsMock } from '../../hooks/__mocks__/useJobs';
import { operatorApi } from '../../services/operatorApi';

vi.mock('../../hooks/useJobs');
vi.mock('../../services/operatorApi', () => ({
  operatorApi: {
    getCategories: vi.fn(),
    updateCategoryAssociation: vi.fn(),
  },
}));

vi.mock('../../hooks/useRole', () => ({
  useRole: () => ({ isAdmin: false, role: 'user' }),
}));

vi.mock('../../hooks/useNotifications', () => ({
  useNotifications: () => ({ showSuccess: vi.fn(), showError: vi.fn() }),
}));

vi.mock('../../hooks/useActiveRunsPoller', () => ({
  useActiveRunsPoller: () => ({ activeRuns: null, loading: false, error: null }),
}));

vi.mock('../GraphRunDetail', () => ({
  GraphRunDetail: ({ graphRunName }: { graphRunName: string }) => (
    <div data-testid={`graph-detail-${graphRunName}`}>Graph Detail Mock</div>
  ),
}));

vi.mock('../LogViewer', () => ({
  LogViewer: () => <div data-testid="log-viewer-mock" />,
}));

vi.mock('../ActiveRunsSummary', () => ({
  ActiveRunsSummary: () => <div data-testid="active-runs-summary" />,
}));

vi.mock('../FileManagement', () => ({
  FileManagementModal: () => null,
}));

vi.mock('react-icons/hi2', () => ({
  HiOutlineRocketLaunch: () => <span data-testid="rocket-icon" />,
}));

const { JobsList } = await import('../JobsList');

const makeGraphJobItem = (
  name: string,
  phase: GraphRunListItem['phase'] = 'Completed',
  overrides: Partial<GraphRunListItem> = {},
): UnifiedJobItem => ({
  type: 'graphRun',
  name,
  createdAt: overrides.creationTimestamp || '2026-07-02T08:00:00Z',
  graphRun: {
    name,
    namespace: 'krkn-operator-system',
    creationTimestamp: '2026-07-02T08:00:00Z',
    phase,
    ownerUserId: 'admin@test.com',
    targetRequestId: 'target-001',
    summary: { totalNodes: 3, completedNodes: 3, runningNodes: 0, failedNodes: 0, pendingNodes: 0 },
    resiliencyScoreEnabled: true,
    resiliencyScoreBaseline: 80.0,
    resiliencyScores: [
      { clusterName: 'cluster1', calculated: 87.5, baseline: 80.0, status: 'pass' as const, message: 'Meets baseline', nodeContributions: {} },
    ],
    ...overrides,
  },
});

const makeScenarioJobItem = (
  name: string,
  overrides: Partial<UnifiedJobItem> = {},
): UnifiedJobItem => ({
  type: 'scenarioRun',
  name,
  createdAt: '2026-06-01T00:00:00Z',
  scenarioRun: {
    scenarioRunName: name,
    scenarioName: 'dummy',
    phase: 'Succeeded',
    totalTargets: 1,
    successfulJobs: 1,
    failedJobs: 0,
    runningJobs: 0,
    clusterJobs: [],
    ownerUserId: 'system@test.com',
  },
  ...overrides,
});

const defaultProps = () => ({
  expandedRunIds: new Set<string>(),
  expandedJobIds: new Set<string>(),
  onToggleRunAccordion: vi.fn(),
  onToggleJobAccordion: vi.fn(),
  onDeleteScenarioRun: vi.fn().mockResolvedValue(undefined),
  onDeleteJob: vi.fn().mockResolvedValue(undefined),
  expandedGraphRunIds: new Set<string>(),
  onToggleGraphRunAccordion: vi.fn(),
  onDeleteGraphRun: vi.fn().mockResolvedValue(undefined),
  onRerunScenario: vi.fn(),
  loadingRunDetails: new Set<string>(),
});

describe('JobsList', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetJobsMock();
    vi.mocked(operatorApi.getCategories).mockResolvedValue({
      categories: [
        { name: 'resilience', color: '#0066CC', availableToAll: true },
        { name: 'network-chaos', color: '#CB7832', availableToAll: true },
      ],
      total: 2,
    });
    vi.mocked(operatorApi.updateCategoryAssociation).mockResolvedValue({} as never);
  });

  it('shows red when any calculated cluster score misses scenario baseline', () => {
    const job = makeScenarioJobItem('scored-run');
    job.scenarioRun = {
      ...job.scenarioRun!,
      resiliencyScoreEnabled: true,
      resiliencyScoreBaseline: 80,
      resiliencyScores: [
        { clusterName: 'passing', score: 100, status: 'calculated' },
        { clusterName: 'failing', score: 70, status: 'calculated' },
      ],
    };
    setMockJobs([job]);

    render(<JobsList {...defaultProps()} />);
    expect(screen.getByText('85.0 (avg)').closest('.pf-v5-c-label')).toHaveClass('pf-m-red');
  });

  it('shows mixed calculated and extraction-error clusters without a passing label', async () => {
    const job = makeScenarioJobItem('mixed-score-run');
    job.scenarioRun = {
      ...job.scenarioRun!,
      resiliencyScoreEnabled: true,
      resiliencyScoreBaseline: 80,
      resiliencyScores: [
        { clusterName: 'passing', score: 100, status: 'calculated' },
        { clusterName: 'unavailable', score: 0, status: 'error', message: 'failed to fetch pod logs' },
      ],
    };
    setMockJobs([job]);

    render(<JobsList {...defaultProps()} />);
    const scoreCell = screen.getByRole('list', { name: 'Scenario runs list' })
      .querySelector('.jobs-list-summary-cell--score');
    const label = scoreCell?.querySelector('.pf-v5-c-label');
    expect(label).toHaveClass('pf-m-red');
    expect(label).toHaveTextContent('100.0');
    expect(label).not.toHaveTextContent('50.0');

    fireEvent.mouseEnter(label!);
    expect(await screen.findByText('Unavailable')).toBeInTheDocument();
    expect(screen.getByText('passing')).toBeInTheDocument();
    expect(screen.getByText('unavailable')).toBeInTheDocument();
    expect(screen.getByText('failed to fetch pod logs')).toBeInTheDocument();
  });

  it('shows green when scenario score meets zero baseline', () => {
    const job = makeScenarioJobItem('zero-baseline-run');
    job.scenarioRun = {
      ...job.scenarioRun!,
      resiliencyScoreEnabled: true,
      resiliencyScoreBaseline: 0,
      resiliencyScores: [{ clusterName: 'cluster-a', score: 0, status: 'calculated' }],
    };
    setMockJobs([job]);

    render(<JobsList {...defaultProps()} />);
    expect(screen.getByText('0.0').closest('.pf-v5-c-label')).toHaveClass('pf-m-green');
  });

  it('shows unavailable with cluster details when score extraction fails', async () => {
    const job = makeScenarioJobItem('failed-score-run');
    job.scenarioRun = {
      ...job.scenarioRun!,
      resiliencyScoreEnabled: true,
      resiliencyScoreBaseline: 80,
      resiliencyScores: [{ clusterName: 'cluster-a', score: 0, status: 'error', message: 'pod logs unavailable' }],
    };
    setMockJobs([job]);

    render(<JobsList {...defaultProps()} />);
    const label = screen.getByText('Unavailable');
    expect(label).toBeInTheDocument();
    expect(screen.queryByText('0.0')).not.toBeInTheDocument();
    fireEvent.mouseEnter(label.closest('.pf-v5-c-label')!);
    expect(await screen.findByText('cluster-a')).toBeInTheDocument();
    expect(screen.getByText('pod logs unavailable')).toBeInTheDocument();
  });

  describe('Empty State', () => {
    it('should show empty state when no runs', () => {
      const props = defaultProps();
      render(<JobsList {...props} />);
      expect(screen.getByText('No Scenario Runs')).toBeInTheDocument();
    });
  });

  describe('GraphRun Rendering', () => {
    it('should render graph run workflow name', () => {
      setMockJobs([makeGraphJobItem('test-graph-run')]);
      render(<JobsList {...defaultProps()} />);
      expect(screen.getByText('test-graph-run')).toBeInTheDocument();
    });

    it('should show owner', () => {
      setMockJobs([makeGraphJobItem('test-graph-run')]);
      render(<JobsList {...defaultProps()} />);
      expect(screen.getByText('admin@test.com')).toBeInTheDocument();
    });

    it('should show node count', () => {
      setMockJobs([makeGraphJobItem('test-graph-run')]);
      render(<JobsList {...defaultProps()} />);
      const nodeCount = screen.getByRole('list', { name: 'Scenario runs list' })
        .querySelector('.jobs-list-graph-node-counts');
      expect(nodeCount?.textContent).toBe('3/3');
    });

    it('should show Succeeded phase label for Completed graph run', () => {
      setMockJobs([makeGraphJobItem('test-graph-run', 'Completed')]);
      render(<JobsList {...defaultProps()} />);
      expect(screen.getAllByText('Succeeded').length).toBeGreaterThanOrEqual(1);
    });

    it('should show Running phase for running graph run', () => {
      setMockJobs([makeGraphJobItem('test-graph-run', 'Running', {
        summary: { totalNodes: 3, completedNodes: 1, runningNodes: 1, failedNodes: 0, pendingNodes: 1 },
      })]);
      render(<JobsList {...defaultProps()} />);
      expect(screen.getByText('Running')).toBeInTheDocument();
      const nodeCount = screen.getByRole('list', { name: 'Scenario runs list' })
        .querySelector('.jobs-list-graph-node-counts');
      expect(nodeCount?.textContent).toBe('1/3');
    });
  });

  describe('Resiliency Score Display', () => {
    it('should show score when enabled with single cluster', () => {
      setMockJobs([makeGraphJobItem('test-graph-run')]);
      render(<JobsList {...defaultProps()} />);
      expect(screen.getByText('87.5')).toBeInTheDocument();
    });

    it('should show avg label for multi-cluster scores', () => {
      setMockJobs([makeGraphJobItem('test-graph-run', 'Completed', {
        resiliencyScores: [
          { clusterName: 'cluster-a', calculated: 90.0, baseline: 80.0, status: 'pass' as const, message: '', nodeContributions: {} },
          { clusterName: 'cluster-b', calculated: 75.0, baseline: 80.0, status: 'fail' as const, message: '', nodeContributions: {} },
        ],
      })]);
      render(<JobsList {...defaultProps()} />);
      expect(screen.getByText(/\(avg\)/)).toBeInTheDocument();
    });

    it('should show Calculating when scores have sentinel value -1', () => {
      setMockJobs([makeGraphJobItem('test-graph-run', 'Running', {
        resiliencyScores: [
          { clusterName: 'cluster-a', calculated: -1, baseline: 80.0, status: 'pass' as const, message: '' },
        ],
        summary: { totalNodes: 3, completedNodes: 0, runningNodes: 1, failedNodes: 0, pendingNodes: 2 },
      })]);
      render(<JobsList {...defaultProps()} />);
      expect(screen.getByText('Calculating...')).toBeInTheDocument();
    });

    it('should show N/A when resiliency not enabled', () => {
      setMockJobs([makeGraphJobItem('test-graph-run', 'Completed', {
        resiliencyScoreEnabled: false,
        resiliencyScores: undefined,
        resiliencyScoreBaseline: undefined,
      })]);
      render(<JobsList {...defaultProps()} />);
      const naElements = screen.getAllByText('N/A');
      expect(naElements.length).toBeGreaterThan(0);
    });

    it('should show Calculating for standalone run with scoring enabled while running', () => {
      setMockJobs([makeScenarioJobItem('running-with-score', {
        scenarioRun: {
          scenarioRunName: 'running-with-score',
          scenarioName: 'network-chaos',
          phase: 'Running',
          totalTargets: 1,
          successfulJobs: 0,
          failedJobs: 0,
          runningJobs: 1,
          clusterJobs: [],
          ownerUserId: 'admin@test.com',
          resiliencyScoreEnabled: true,
          resiliencyScores: [],
        },
      })]);
      render(<JobsList {...defaultProps()} />);
      expect(screen.getByText('Calculating...')).toBeInTheDocument();
    });

    it('should show N/A for standalone run without scoring enabled while running', () => {
      setMockJobs([makeScenarioJobItem('running-no-score', {
        scenarioRun: {
          scenarioRunName: 'running-no-score',
          scenarioName: 'network-chaos',
          phase: 'Running',
          totalTargets: 1,
          successfulJobs: 0,
          failedJobs: 0,
          runningJobs: 1,
          clusterJobs: [],
          ownerUserId: 'admin@test.com',
        },
      })]);
      render(<JobsList {...defaultProps()} />);
      const naElements = screen.getAllByText('N/A');
      expect(naElements.length).toBeGreaterThan(0);
    });

  });

  describe('Delete Confirmation', () => {
    it('should show confirmation modal when delete clicked', () => {
      setMockJobs([makeGraphJobItem('test-graph-run')]);
      render(<JobsList {...defaultProps()} />);
      fireEvent.click(screen.getByLabelText('Actions for run test-graph-run'));
      fireEvent.click(screen.getByRole('menuitem', { name: 'Delete' }));
      expect(screen.getByText('Delete Graph Run')).toBeInTheDocument();
      expect(screen.getByText(/Are you sure you want to delete graph run/)).toBeInTheDocument();
    });

    it('should call onDeleteGraphRun on confirm', async () => {
      setMockJobs([makeGraphJobItem('test-graph-run')]);
      const props = defaultProps();
      render(<JobsList {...props} />);
      fireEvent.click(screen.getByLabelText('Actions for run test-graph-run'));
      fireEvent.click(screen.getByRole('menuitem', { name: 'Delete' }));
      fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
      await waitFor(() => {
        expect(props.onDeleteGraphRun).toHaveBeenCalledWith('test-graph-run');
      });
    });

    it('should close modal on cancel', () => {
      setMockJobs([makeGraphJobItem('test-graph-run')]);
      render(<JobsList {...defaultProps()} />);
      fireEvent.click(screen.getByLabelText('Actions for run test-graph-run'));
      fireEvent.click(screen.getByRole('menuitem', { name: 'Delete' }));
      expect(screen.getByText('Delete Graph Run')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
      expect(screen.queryByText('Delete Graph Run')).not.toBeInTheDocument();
    });
  });

  describe('Category assignment', () => {
    it('keeps categorized and uncategorized run toggles aligned', async () => {
      setMockJobs([
        { ...makeGraphJobItem('categorized-run'), categories: ['resilience'] },
        makeGraphJobItem('uncategorized-run'),
      ]);
      render(<JobsList {...defaultProps()} />);

      expect(await screen.findByLabelText('Categories: resilience')).toBeInTheDocument();
      const categorizedToggle = document.getElementById('toggle-graph-categorized-run');
      const uncategorizedToggle = document.getElementById('toggle-graph-uncategorized-run');

      expect(categorizedToggle).toBeTruthy();
      expect(uncategorizedToggle).toBeTruthy();
      expect(categorizedToggle!.style.marginLeft).toBe(uncategorizedToggle!.style.marginLeft);
    });

    it('keeps categorized and uncategorized standalone scenario-run toggles aligned', async () => {
      setMockJobs([
        makeScenarioJobItem('categorized-scenario-run', { categories: ['resilience'] }),
        makeScenarioJobItem('uncategorized-scenario-run'),
      ]);
      render(<JobsList {...defaultProps()} />);

      expect(await screen.findByLabelText('Categories: resilience')).toBeInTheDocument();
      const categorizedToggle = document.getElementById('toggle-run-categorized-scenario-run');
      const uncategorizedToggle = document.getElementById('toggle-run-uncategorized-scenario-run');

      expect(categorizedToggle).toBeTruthy();
      expect(uncategorizedToggle).toBeTruthy();
      expect(categorizedToggle!.style.marginLeft).toBe(uncategorizedToggle!.style.marginLeft);
    });

    it('refreshes the jobs snapshot after an assignment and reconciles optimistic categories', async () => {
      const original = { ...makeGraphJobItem('category-run'), categories: ['resilience'] };
      const updated = { ...makeGraphJobItem('category-run'), categories: ['network-chaos'] };
      setMockJobs([original]);
      const props = defaultProps();
      const { rerender } = render(<JobsList {...props} />);

      expect(await screen.findByLabelText('Categories: resilience')).toBeInTheDocument();
      fireEvent.click(screen.getByLabelText('Actions for run category-run'));
      fireEvent.mouseEnter(screen.getByText('Category'));
      const resilienceItem = await screen.findByRole('menuitem', { name: 'Remove category resilience' });
      fireEvent.click(resilienceItem.querySelector('input[type="checkbox"]')!);

      await waitFor(() => {
        expect(operatorApi.updateCategoryAssociation).toHaveBeenCalledWith(
          'resilience', 'graph-runs', 'category-run', false,
        );
      });
      expect(operatorApi.getCategories).toHaveBeenCalled();

      setMockJobs([updated]);
      setMockSnapshotVersion(1);
      rerender(<JobsList {...props} />);
      expect(await screen.findByLabelText('Categories: network-chaos')).toBeInTheDocument();
    });
  });

  describe('Expand/Collapse', () => {
    it('should call onToggleGraphRunAccordion when toggle clicked', () => {
      setMockJobs([makeGraphJobItem('test-graph-run')]);
      const props = defaultProps();
      render(<JobsList {...props} />);
      const toggle = document.getElementById('toggle-graph-test-graph-run');
      expect(toggle).toBeTruthy();
      fireEvent.click(toggle!);
      expect(props.onToggleGraphRunAccordion).toHaveBeenCalledWith('test-graph-run');
    });

    it('should render GraphRunDetail when expanded', () => {
      setMockJobs([makeGraphJobItem('test-graph-run')]);
      const props = defaultProps();
      props.expandedGraphRunIds = new Set(['test-graph-run']);
      render(<JobsList {...props} />);
      expect(screen.getByTestId('graph-detail-test-graph-run')).toBeInTheDocument();
    });

    it('should not render GraphRunDetail when collapsed', () => {
      setMockJobs([makeGraphJobItem('test-graph-run')]);
      render(<JobsList {...defaultProps()} />);
      expect(screen.queryByTestId('graph-detail-test-graph-run')).not.toBeInTheDocument();
    });
  });

  describe('Mixed Runs', () => {
    it('should show both graph runs and standalone scenario runs', () => {
      setMockJobs([
        makeGraphJobItem('test-graph-run'),
        makeScenarioJobItem('standalone-run', {
          scenarioRun: {
            scenarioRunName: 'standalone-run',
            scenarioName: 'cpu-hog',
            phase: 'Succeeded',
            totalTargets: 1,
            successfulJobs: 1,
            failedJobs: 0,
            runningJobs: 0,
            clusterJobs: [],
            ownerUserId: 'user@test.com',
          },
        }),
      ]);
      render(<JobsList {...defaultProps()} />);
      expect(screen.getByText('test-graph-run')).toBeInTheDocument();
      expect(screen.getByText('cpu-hog')).toBeInTheDocument();
    });
  });

  describe('Grouped rollback runs', () => {
    it('shows rollback progress beneath the source cluster without changing the scenario phase', () => {
      setMockJobs([makeScenarioJobItem('source-run', {
        scenarioRun: {
          scenarioRunName: 'source-run', scenarioName: 'node-cpu-hog', phase: 'Failed',
          totalTargets: 1, successfulJobs: 0, failedJobs: 1, runningJobs: 0,
          clusterJobs: [{ providerName: 'provider', clusterName: 'cluster-a', jobId: 'source-attempt', podName: 'source-pod', phase: 'Failed' }],
        },
        rollbackRuns: [{ scenarioRunName: 'rollback-run', sourceJobId: 'source-attempt', phase: 'Running', ownerUserId: 'rollback-user@test.com', createdAt: '2026-11-10T10:00:00Z' }],
      })]);
      const props = defaultProps();
      props.expandedRunIds = new Set(['source-run']);
      render(<JobsList {...props} />);

      expect(screen.getByText('Rolling back')).toBeInTheDocument();
      expect(screen.getAllByText('Failed').length).toBeGreaterThan(0);
      expect(screen.getByLabelText('Rollback history for cluster-a').querySelector('summary strong')).toHaveTextContent('Rollback');
      expect(screen.getByText(/rollback-user@test.com/)).toBeInTheDocument();
    });

    it('derives the indicator from the latest rollback execution for an attempt', () => {
      setMockJobs([makeScenarioJobItem('source-run', {
        scenarioRun: {
          scenarioRunName: 'source-run', scenarioName: 'node-cpu-hog', phase: 'Failed',
          totalTargets: 1, successfulJobs: 0, failedJobs: 1, runningJobs: 0,
          clusterJobs: [{ providerName: 'provider', clusterName: 'cluster-a', jobId: 'source-attempt', podName: 'source-pod', phase: 'Failed' }],
        },
        rollbackRuns: [
          { scenarioRunName: 'rollback-2', sourceJobId: 'source-attempt', phase: 'Succeeded', createdAt: '2026-11-10T11:00:00Z' },
          { scenarioRunName: 'rollback-1', sourceJobId: 'source-attempt', phase: 'Failed', createdAt: '2026-11-10T10:00:00Z' },
        ],
      })]);
      render(<JobsList {...defaultProps()} />);
      expect(screen.getByText('Rolled back')).toBeInTheDocument();
    });

    it('shows partial rollback until every target cluster has a successful rollback', () => {
      const sourceRun = {
        scenarioRunName: 'source-run', scenarioName: 'node-cpu-hog', phase: 'Failed' as const,
        totalTargets: 2, successfulJobs: 0, failedJobs: 2, runningJobs: 0,
        clusterJobs: [
          { providerName: 'provider', clusterName: 'cluster-a', jobId: 'attempt-a', podName: 'pod-a', phase: 'Failed' as const },
          { providerName: 'provider', clusterName: 'cluster-b', jobId: 'attempt-b', podName: 'pod-b', phase: 'Failed' as const },
        ],
      };
      const firstRollback = { scenarioRunName: 'rollback-a', sourceJobId: 'attempt-a', phase: 'Succeeded' as const, createdAt: '2026-11-10T11:00:00Z' };
      const secondRollback = { scenarioRunName: 'rollback-b', sourceJobId: 'attempt-b', phase: 'Succeeded' as const, createdAt: '2026-11-10T11:01:00Z' };

      setMockJobs([makeScenarioJobItem('source-run', { scenarioRun: sourceRun, rollbackRuns: [firstRollback] })]);
      const { rerender } = render(<JobsList {...defaultProps()} />);
      expect(screen.getByText('Partially rolled back')).toBeInTheDocument();

      setMockJobs([makeScenarioJobItem('source-run', { scenarioRun: sourceRun, rollbackRuns: [firstRollback, secondRollback] })]);
      rerender(<JobsList {...defaultProps()} />);
      expect(screen.getByText('Rolled back')).toBeInTheDocument();
      expect(screen.queryByText('Partially rolled back')).not.toBeInTheDocument();
    });

    it('does not count two attempts on one cluster as two rolled-back targets', () => {
      const sourceRun = {
        scenarioRunName: 'source-run', scenarioName: 'node-cpu-hog', phase: 'Failed' as const,
        totalTargets: 2, successfulJobs: 0, failedJobs: 2, runningJobs: 0,
        clusterJobs: [
          { providerName: 'provider', clusterName: 'cluster-a', jobId: 'attempt-a2', podName: 'pod-a', phase: 'Failed' as const,
            attemptHistory: [{ jobId: 'attempt-a1' }, { jobId: 'attempt-a2' }] },
          { providerName: 'provider', clusterName: 'cluster-b', jobId: 'attempt-b', podName: 'pod-b', phase: 'Failed' as const },
        ],
      };
      const rollbackA1 = { scenarioRunName: 'rollback-a1', sourceJobId: 'attempt-a1', phase: 'Succeeded' as const, createdAt: '2026-11-10T11:00:00Z' };
      const rollbackA2 = { scenarioRunName: 'rollback-a2', sourceJobId: 'attempt-a2', phase: 'Succeeded' as const, createdAt: '2026-11-10T11:01:00Z' };
      const rollbackB = { scenarioRunName: 'rollback-b', sourceJobId: 'attempt-b', phase: 'Succeeded' as const, createdAt: '2026-11-10T11:02:00Z' };

      setMockJobs([makeScenarioJobItem('source-run', { scenarioRun: sourceRun, rollbackRuns: [rollbackA1, rollbackA2] })]);
      const { rerender } = render(<JobsList {...defaultProps()} />);
      expect(screen.getByText('Partially rolled back')).toBeInTheDocument();

      setMockJobs([makeScenarioJobItem('source-run', { scenarioRun: sourceRun, rollbackRuns: [rollbackA1, rollbackA2, rollbackB] })]);
      rerender(<JobsList {...defaultProps()} />);
      expect(screen.getByText('Rolled back')).toBeInTheDocument();
    });
  });

  describe('Loading Run Details', () => {
    it('should show spinner when run details are loading', () => {
      setMockJobs([makeScenarioJobItem('loading-run', {
        scenarioRun: {
          scenarioRunName: 'loading-run',
          scenarioName: 'cpu-hog',
          phase: 'Running',
          totalTargets: 1,
          successfulJobs: 0,
          failedJobs: 0,
          runningJobs: 1,
          clusterJobs: [],
          ownerUserId: 'user@test.com',
        },
      })]);
      const props = defaultProps();
      props.expandedRunIds = new Set(['loading-run']);
      props.loadingRunDetails = new Set(['loading-run']);
      render(<JobsList {...props} />);
      expect(screen.getByLabelText('Loading run details')).toBeInTheDocument();
    });

    it('should show "No jobs available" when not loading and no jobs', () => {
      setMockJobs([makeScenarioJobItem('empty-run', {
        scenarioRun: {
          scenarioRunName: 'empty-run',
          scenarioName: 'cpu-hog',
          phase: 'Running',
          totalTargets: 1,
          successfulJobs: 0,
          failedJobs: 0,
          runningJobs: 1,
          clusterJobs: [],
          ownerUserId: 'user@test.com',
        },
      })]);
      const props = defaultProps();
      props.expandedRunIds = new Set(['empty-run']);
      props.loadingRunDetails = new Set();
      render(<JobsList {...props} />);
      expect(screen.getByText('No jobs available for this scenario run')).toBeInTheDocument();
    });
  });
});
