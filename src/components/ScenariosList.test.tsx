import { render, screen, within } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import userEvent from '@testing-library/user-event';
import { ScenariosList } from './ScenariosList';
import { AppContext } from '../context/AppContext';
import type { AppState, ScenarioTag } from '../types/api';

vi.mock('../hooks', () => ({
  useNotifications: () => ({
    showSuccess: vi.fn(),
    showError: vi.fn(),
  }),
}));

// Signature verification is mocked as enabled with all test scenarios signed,
// so Configure buttons are active and clicks dispatch directly.
vi.mock('../hooks/useSignatureVerification', () => ({
  useSignatureVerification: () => ({
    enabled: true,
    error: undefined,
    isLoading: false,
  }),
}));

describe('ScenariosList', () => {
  const mockDispatch = vi.fn();

  const mockScenarios: ScenarioTag[] = [
    {
      name: 'pod-scenarios',
      digest: 'sha256:abc123',
      size: 1024 * 512,
      lastModified: '2024-01-15T10:30:00Z',
      signature_status: 'signed',
    },
    {
      name: 'node-scenarios',
      digest: 'sha256:def456',
      size: 1024 * 768,
      lastModified: '2024-01-20T14:45:00Z',
      signature_status: 'signed',
    },
  ];

  const baseState: AppState = {
    phase: 'selecting_scenarios',
    uuid: 'test-uuid-123',
    selectedClusters: [
      { operatorName: 'krkn-operator', clusterName: 'cluster1', clusterApiUrl: 'https://api.cluster1.example.com:6443' },
    ],
    scenarios: mockScenarios,
    scenarioDetail: null,
    scenarioFormValues: null,
    scenarioGlobals: null,
    globalFormValues: null,
    globalTouchedFields: null,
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
    isRerunFlow: false,
    rerunIntent: null,
    rerunCategories: [],
    startInPreview: false,
    rerunScenario: null,
    rerunKubeconfigPath: null,
    rerunCloudCredentialRef: null,
    rerunWorkspace: null,
    rerunRollbackEnabled: false,
    rerunMaxRetries: undefined,
    notifications: [],
  };

  const renderWithContext = (state: Partial<AppState> = {}) => {
    const fullState = { ...baseState, ...state };

    return render(
      <AppContext.Provider value={{ state: fullState, dispatch: mockDispatch }}>
        <ScenariosList />
      </AppContext.Provider>
    );
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Cancellation flow', () => {
    it('should open cancel confirmation modal when Cancel button is clicked', async () => {
      const user = userEvent.setup();
      renderWithContext();

      const cancelButton = screen.getByRole('button', { name: /cancel/i });
      await user.click(cancelButton);

      // Modal should be visible
      expect(screen.getByText(/Are you sure you want to cancel/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /yes, cancel/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /no, continue browsing/i })).toBeInTheDocument();
    });

    it('should close modal when "No, continue browsing" is clicked', async () => {
      const user = userEvent.setup();
      renderWithContext();

      // Open modal
      const cancelButton = screen.getByRole('button', { name: /cancel/i });
      await user.click(cancelButton);

      expect(screen.getByText(/Are you sure you want to cancel/i)).toBeInTheDocument();

      // Dismiss modal
      const dismissButton = screen.getByRole('button', { name: /no, continue browsing/i });
      await user.click(dismissButton);

      // Modal should be closed (text no longer in document)
      expect(screen.queryByText(/Are you sure you want to cancel/i)).not.toBeInTheDocument();

      // CANCEL_WORKFLOW should NOT be dispatched
      expect(mockDispatch).not.toHaveBeenCalledWith({ type: 'CANCEL_WORKFLOW' });
    });

    it('should dispatch CANCEL_WORKFLOW when "Yes, cancel" is clicked', async () => {
      const user = userEvent.setup();
      renderWithContext();

      // Open modal
      const cancelButton = screen.getByRole('button', { name: /cancel/i });
      await user.click(cancelButton);

      expect(screen.getByText(/Are you sure you want to cancel/i)).toBeInTheDocument();

      // Confirm cancellation
      const confirmButton = screen.getByRole('button', { name: /yes, cancel/i });
      await user.click(confirmButton);

      // CANCEL_WORKFLOW should be dispatched
      expect(mockDispatch).toHaveBeenCalledWith({ type: 'CANCEL_WORKFLOW' });

      // Modal should be closed
      expect(screen.queryByText(/Are you sure you want to cancel/i)).not.toBeInTheDocument();
    });
  });

  describe('Empty state', () => {
    it('should render empty state when no scenarios are available', () => {
      renderWithContext({ scenarios: [] });

      expect(screen.getByText('No Scenarios Found')).toBeInTheDocument();
      expect(screen.getByText(/No chaos scenarios were found in the registry/i)).toBeInTheDocument();
    });

    it('should render empty state when scenarios is null', () => {
      renderWithContext({ scenarios: null });

      expect(screen.getByText('No Scenarios Found')).toBeInTheDocument();
    });
  });

  describe('Scenario list rendering', () => {
    it('should render all scenarios', () => {
      renderWithContext();

      expect(screen.getByText('pod-scenarios')).toBeInTheDocument();
      expect(screen.getByText('node-scenarios')).toBeInTheDocument();
    });

    it('should have Configure button for each scenario', () => {
      renderWithContext();

      const configureButtons = screen.getAllByRole('button', { name: /configure/i });
      expect(configureButtons).toHaveLength(mockScenarios.length);
    });

    it('should dispatch SELECT_SCENARIO_FOR_DETAIL when Configure is clicked', async () => {
      const user = userEvent.setup();
      renderWithContext();

      // The list is sorted by last-modified, so target the DataList item
      // belonging to the scenario instead of relying on button order.
      const podRow = screen.getByText('pod-scenarios').closest('li');
      expect(podRow).not.toBeNull();
      const configureButton = within(podRow!).getByRole('button', { name: /configure/i });
      await user.click(configureButton);

      expect(mockDispatch).toHaveBeenCalledWith({
        type: 'SELECT_SCENARIO_FOR_DETAIL',
        payload: { scenarioName: 'pod-scenarios' },
      });
    });
  });
});
