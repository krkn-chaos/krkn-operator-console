import { Page, PageSection, Masthead, MastheadMain, MastheadBrand, MastheadToggle, MastheadContent, Alert, AlertActionCloseButton, AlertGroup, Button, Modal, ModalVariant, Spinner } from '@patternfly/react-core';
import { BarsIcon } from '@patternfly/react-icons';
import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAppContext } from './context/AppContext';
import { useAuth } from './context/AuthContext';
import { useTargetPoller } from './hooks';
import { useScenarioRunsPoller } from './hooks/useScenarioRunsPoller';
import { useGraphRunsPoller } from './hooks/useGraphRunsPoller';
import { LoadingScreen, ErrorDisplay, ClusterMultiSelector, RegistrySelector, ScenariosList, JobsList, Settings, TerminalContent, Studio, ElasticsearchDataView, VisualizePage } from './components';
import { FileManagementPage } from './components/FileManagement';
import { CategoryManagementPage } from './components/CategoryManagement';
import { ResiliencyHistoryPage } from './components/ResiliencyHistory';
import { AppSidebar, SIDEBAR_RAIL_WIDTH } from './components/AppSidebar';
import { ComponentVersionsAccess } from './components/ComponentVersionsAccess';
import { useRole } from './hooks/useRole';
import { studioLeaveGuard } from './components/Studio/studioLeaveGuard';
import { ScenarioDetail } from './components/ScenarioDetail';
import { UserForm } from './components/UserForm';
import { ChangePasswordForm } from './components/ChangePasswordForm';
import { operatorApi } from './services/operatorApi';
import { graphRunsApi } from './services';
import { usersApi } from './services/usersApi';
import { useNotifications } from './hooks';
import { krknAiApi } from './services/krknAiApi';
import type { SelectedCluster, UpdateUserRequest, ChangePasswordRequest, ScenarioRunState, JobConfigResponse } from './types/api';
import { KrknAIPage } from './components/KrknAI/KrknAIPage';
import { buildRerunIntent } from './utils/rerunIntent';
import { loadGraphRunReplay } from './utils/graphRunReplay';

const KRKN_AI_STATUS_RETRY_BASE_MS = 10_000;
const KRKN_AI_STATUS_MAX_RETRIES = 3;

function releaseReplayTarget(uuid: string) {
  void operatorApi.deleteTargetRequest(uuid).catch(() => {});
}

function App() {
  const { state, dispatch } = useAppContext();
  const { state: authState, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { showSuccess, showError } = useNotifications();
  const replayRequest = useRef<{ uuid?: string } | null>(null);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [isSidebarPinned, setIsSidebarPinned] = useState(false);
  const [linkedAiRunName, setLinkedAiRunName] = useState<string | null>(null);
  const [krknAIStatus, setKrknAIStatus] = useState<'pending' | 'enabled' | 'disabled' | 'error'>('pending');
  const [krknAIStatusRetryVersion, setKrknAIStatusRetryVersion] = useState(0);
  const krknAIEnabled = krknAIStatus === 'enabled';
  const handleInitialAiRunHandled = useCallback(() => setLinkedAiRunName(null), []);
  const { isAdmin } = useRole();
  const [isDarkTheme, setIsDarkTheme] = useState(() => {
    const saved = localStorage.getItem('theme');
    return saved === 'dark';
  });

  // Apply theme to document root
  useEffect(() => {
    if (isDarkTheme) {
      document.documentElement.classList.add('pf-v5-theme-dark');
    } else {
      document.documentElement.classList.remove('pf-v5-theme-dark');
    }
    localStorage.setItem('theme', isDarkTheme ? 'dark' : 'light');
  }, [isDarkTheme]);

  // Honor entry deep links like /app?page=settings&tab=workspaces so other
  // surfaces can link to a console page that opens in a new tab. Runs once on
  // load: the query only describes the entry point, not live navigation.
  useEffect(() => {
    if (searchParams.get('page') === 'settings') {
      dispatch({ type: 'NAVIGATE_TO_SETTINGS' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Resolve operator enablement before exposing Krkn-AI navigation and job origins.
  useEffect(() => {
    let disposed = false;
    let retries = 0;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let controller: AbortController | undefined;

    const loadStatus = () => {
      const requestController = new AbortController();
      controller = requestController;
      setKrknAIStatus('pending');
      void krknAiApi.getStatus({ signal: requestController.signal }).then(({ enabled }) => {
        if (!disposed && !requestController.signal.aborted) {
          setKrknAIStatus(enabled ? 'enabled' : 'disabled');
        }
      }).catch((error: unknown) => {
        if (disposed || requestController.signal.aborted) return;
        // A failed check is not a disabled feature; retry transient failures with bounded exponential backoff.
        setKrknAIStatus('error');
        const status = typeof error === 'object' && error !== null && 'status' in error
          ? error.status
          : undefined;
        const transient = typeof status !== 'number' || status === 408 || status === 429 || status >= 500;
        if (transient && retries < KRKN_AI_STATUS_MAX_RETRIES) {
          const delay = KRKN_AI_STATUS_RETRY_BASE_MS * 2 ** retries;
          retryTimer = setTimeout(() => {
            retryTimer = undefined;
            loadStatus();
          }, delay);
          retries += 1;
        }
      });
    };

    loadStatus();
    return () => {
      disposed = true;
      clearTimeout(retryTimer);
      controller?.abort();
    };
  }, [krknAIStatusRetryVersion]);

  const handleRetryKrknAIStatus = () => {
    setKrknAIStatus('pending');
    setKrknAIStatusRetryVersion((version) => version + 1);
  };

  // Initialize and manage the workflow
  useTargetPoller();
  const { fetchRunDetails } = useScenarioRunsPoller();
  useGraphRunsPoller(); // Poll graph runs for status updates

  const handleRetry = () => {
    dispatch({ type: 'RETRY' });
  };

  // Multi-cluster workflow handlers
  const handleClusterToggle = (cluster: SelectedCluster) => {
    dispatch({ type: 'TOGGLE_CLUSTER', payload: { cluster } });
  };

  const handleClustersProceed = () => {
    // No need to create multiple targets - we reuse the original targetRequestId
    dispatch({ type: 'CLUSTERS_SELECTED' });
  };

  const handleWorkflowCancel = () => {
    const uuid = replayRequest.current?.uuid;
    replayRequest.current = null;
    if (state.isRerunFlow && uuid) {
      releaseReplayTarget(uuid);
    }
    dispatch({ type: 'CANCEL_WORKFLOW' });
  };

  const handleHideNotification = (id: string) => {
    dispatch({ type: 'HIDE_NOTIFICATION', payload: { id } });
  };

  // Jobs management handlers
  const handleDeleteScenarioRun = async (scenarioRunName: string) => {
    try {
      await operatorApi.deleteScenarioRun(scenarioRunName);
      // Remove the scenario run from state only after successful deletion
      const updatedRuns = state.scenarioRuns.filter(
        (run) => run.scenarioRunName !== scenarioRunName
      );
      dispatch({
        type: 'LOAD_SCENARIO_RUNS_SUCCESS',
        payload: { runs: updatedRuns }
      });
      showSuccess('Scenario run deleted', `Successfully deleted ${scenarioRunName}`);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to delete scenario run';

      // Check if it's a 403 Forbidden error
      if (errorMessage.includes('403') || errorMessage.toLowerCase().includes('forbidden')) {
        showError('Permission denied', 'You do not have permission to delete this scenario run');
      } else {
        showError('Failed to delete scenario run', errorMessage);
      }
    }
  };

  const handleDeleteJob = async (jobId: string) => {
    try {
      await operatorApi.deleteJob(jobId);
      // The poller will update the scenario run status automatically
      // which will reflect the job deletion
      showSuccess('Job deleted', `Successfully deleted job ${jobId}`);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to delete job';

      // Check if it's a 403 Forbidden error
      if (errorMessage.includes('403') || errorMessage.toLowerCase().includes('forbidden')) {
        showError('Permission denied', 'You do not have permission to delete this job');
      } else {
        showError('Failed to delete job', errorMessage);
      }
    }
  };

  const handleDeleteGraphRun = async (graphRunName: string) => {
    try {
      await graphRunsApi.deleteGraphRun(graphRunName);
      // Remove the graph run from state immediately
      dispatch({
        type: 'DELETE_GRAPH_RUN',
        payload: { graphRunName }
      });
      showSuccess('Graph run deleted', `Successfully deleted ${graphRunName}`);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to delete graph run';

      // Check if it's a 403 Forbidden error
      if (errorMessage.includes('403') || errorMessage.toLowerCase().includes('forbidden')) {
        showError('Permission denied', 'You do not have permission to delete this graph run');
      } else {
        showError('Failed to delete graph run', errorMessage);
      }
    }
  };

  const handleReplayWorkflow = async (graphRunName: string) => {
    dispatch({ type: 'START_WORKFLOW_REPLAY' });
    try {
      const { workflow, categories } = await loadGraphRunReplay(graphRunName);
      dispatch({ type: 'OPEN_STUDIO_REPLAY', payload: { workflow, categories } });
    } catch (error) {
      dispatch({ type: 'WORKFLOW_REPLAY_FAILED' });
      showError('Failed to replay workflow', error instanceof Error ? error.message : 'Unable to load workflow');
    }
  };

  const handleCreateJob = () => {
    const proceed = async () => {
      // Create initial target for fetching clusters
      dispatch({ type: 'INIT_START' });

      try {
        const response = await operatorApi.createTargetRequest();
        dispatch({
          type: 'INIT_SUCCESS',
          payload: { uuid: response.uuid },
        });
      } catch (error) {
        dispatch({
          type: 'INIT_ERROR',
          payload: {
            type: 'network',
            message: error instanceof Error ? error.message : 'Failed to create target',
          },
        });
      }
    };

    if (!checkStudioGuard(proceed)) return;
    proceed();
  };

  const startScenarioReplay = async (
    run: Pick<ScenarioRunState, 'scenarioName' | 'registryName' | 'resiliencyScoreEnabled' | 'resiliencyScoreBaseline'>,
    loadConfig: () => Promise<JobConfigResponse>,
  ) => {
    const request: { uuid?: string } = {};
    replayRequest.current = request;
    let config: JobConfigResponse;
    try {
      config = await loadConfig();
    } catch (error) {
      if (replayRequest.current !== request) return;
      replayRequest.current = null;
      showError('Replay unavailable', error instanceof Error ? error.message : 'Unable to authorize replay');
      return;
    }
    if (replayRequest.current !== request) return;

    dispatch({ type: 'INIT_START' });
    try {
      dispatch({ type: 'RERUN_SCENARIO', payload: buildRerunIntent(config, run) });

      // Keep the POST alive so cancellation can still release a created target.
      const { uuid } = await operatorApi.createTargetRequest();
      if (replayRequest.current !== request) {
        releaseReplayTarget(uuid);
        return;
      }
      request.uuid = uuid;
      dispatch({
        type: 'INIT_SUCCESS',
        payload: { uuid },
      });
    } catch (error) {
      if (replayRequest.current !== request) return;
      replayRequest.current = null;
      dispatch({
        type: 'INIT_ERROR',
        payload: {
          type: 'network',
          message: error instanceof Error ? error.message : 'Failed to start re-run',
        },
      });
    }
  };

  const renderContent = () => {
    switch (state.phase) {
      case 'initializing':
        return <LoadingScreen phase="initializing" onCancel={state.isRerunFlow ? handleWorkflowCancel : undefined} />;

      case 'polling':
        return (
          <LoadingScreen
            phase="polling"
            pollAttempts={state.pollAttempts}
            onCancel={state.isRerunFlow ? handleWorkflowCancel : undefined}
          />
        );

      case 'jobs_list': {
        return (
          <PageSection>
            <JobsList
              expandedRunIds={state.expandedRunIds}
              expandedJobIds={state.expandedClusterJobs}
              onToggleRunAccordion={(scenarioRunName) => {
                const isExpanding = !state.expandedRunIds.has(scenarioRunName);
                dispatch({ type: 'TOGGLE_RUN_ACCORDION', payload: { scenarioRunName } });
                if (isExpanding) {
                  const run = state.scenarioRuns.find(r => r.scenarioRunName === scenarioRunName);
                  if (run && (!run.clusterJobs || run.clusterJobs.length === 0)) {
                    fetchRunDetails(scenarioRunName, run);
                  }
                }
              }}
              onToggleJobAccordion={(jobId) =>
                dispatch({ type: 'TOGGLE_CLUSTER_JOB_ACCORDION', payload: { jobId } })
              }
              onDeleteScenarioRun={handleDeleteScenarioRun}
              onDeleteJob={handleDeleteJob}
              onRerunScenario={(run) => startScenarioReplay(run, () => operatorApi.getScenarioRunReplayConfig(run.scenarioRunName))}
              onLoadRunDetails={(run) => fetchRunDetails(run.scenarioRunName, run)}
              scenarioRunDetails={state.scenarioRuns}
              expandedGraphRunIds={state.expandedGraphRunIds}
              onToggleGraphRunAccordion={(graphRunName) =>
                dispatch({ type: 'TOGGLE_GRAPH_RUN_ACCORDION', payload: { graphRunName } })
              }
              onDeleteGraphRun={handleDeleteGraphRun}
              onReplayWorkflow={handleReplayWorkflow}
              krknAIEnabled={krknAIEnabled}
              onOpenKrknAIRun={krknAIEnabled ? (name) => {
                setLinkedAiRunName(name);
                dispatch({ type: 'NAVIGATE_TO_KRKN_AI' });
              } : undefined}
              loadingRunDetails={state.loadingRunDetails}
            />
          </PageSection>
        );
      }

      case 'krkn_ai':
        return krknAIEnabled
          ? (
            <PageSection>
              <KrknAIPage
                initialRunName={linkedAiRunName}
                onInitialRunHandled={handleInitialAiRunHandled}
                onReplayScenario={(scenario) => {
                  const childRunName = scenario.childRunName;
                  if (!childRunName) return;
                  void startScenarioReplay(
                    { scenarioName: scenario.scenarioType ?? '', registryName: scenario.registryName },
                    () => operatorApi.getScenarioRunReplayConfig(childRunName),
                  );
                }}
              />
            </PageSection>
          )
          : (
            <PageSection>
              <Alert variant="info" title="Krkn-AI is unavailable" isInline>
                Enable <code>krknAI.enabled: true</code> in the operator Helm chart and deploy a compatible operator release.
              </Alert>
            </PageSection>
          );

      case 'settings':
        return <Settings />;

      case 'elasticsearch_data':
        return (
          <PageSection>
            <ElasticsearchDataView />
          </PageSection>
        );

      case 'resiliency_history':
        return (
          <PageSection isFilled>
            <ResiliencyHistoryPage />
          </PageSection>
        );

      case 'visualize':
        return (
          <PageSection isFilled padding={{ default: 'noPadding' }} style={{ height: '100%' }}>
            <VisualizePage />
          </PageSection>
        );

      case 'terminal':
        return (
          <PageSection isFilled padding={{ default: 'noPadding' }} style={{ height: '100%' }}>
            <div className="terminal-page">
              <TerminalContent isOpen={true} onClose={handleNavigateToHome} />
            </div>
          </PageSection>
        );

      case 'files':
        return (
          <PageSection isFilled>
            <FileManagementPage />
          </PageSection>
        );

      case 'categories':
        return (
          <PageSection isFilled>
            <CategoryManagementPage />
          </PageSection>
        );

      case 'studio':
        return (
          <PageSection>
            <Studio
              initialWorkflow={state.studioReplayWorkflow ?? undefined}
              initialCategories={state.studioReplayCategories ?? undefined}
            />
          </PageSection>
        );

      case 'selecting_clusters':
        return (
          <PageSection>
            <ClusterMultiSelector
              clusters={state.clusters}
              selectedClusters={state.selectedClusters}
              onToggle={handleClusterToggle}
              onProceed={handleClustersProceed}
              onCancel={handleWorkflowCancel}
            />
          </PageSection>
        );

      case 'configuring_registry':
        return (
          <PageSection>
            <RegistrySelector />
          </PageSection>
        );

      case 'loading_scenarios':
        return <LoadingScreen phase="loading_scenarios" />;

      case 'selecting_scenarios':
        return (
          <PageSection>
            <ScenariosList />
          </PageSection>
        );

      case 'loading_scenario_detail':
      case 'configuring_scenario':
        return (
          <PageSection>
            {state.selectedScenario && (
              <ScenarioDetail
                scenarioName={state.selectedScenario}
                registryConfig={state.registryConfig}
                onCancelReplayLoading={handleWorkflowCancel}
              />
            )}
          </PageSection>
        );

      case 'error':
        return (
          <PageSection>
            {state.error && <ErrorDisplay error={state.error} onRetry={handleRetry} />}
          </PageSection>
        );

      default:
        return null;
    }
  };

  const checkStudioGuard = (proceed: () => void): boolean => {
    if (state.phase !== 'studio') return true;
    if (studioLeaveGuard.current && !studioLeaveGuard.current(proceed)) return false;
    return true;
  };


  const handleNavigateToKrknAI = () => {
    if (!krknAIEnabled) return;
    const proceed = () => dispatch({ type: 'NAVIGATE_TO_KRKN_AI' });
    if (!checkStudioGuard(proceed)) return;
    proceed();
  };
  const handleNavigateToSettings = () => {
    const proceed = () => dispatch({ type: 'NAVIGATE_TO_SETTINGS' });
    if (!checkStudioGuard(proceed)) return;
    proceed();
  };

  const handleNavigateToStudio = () => {
    dispatch({ type: 'NAVIGATE_TO_STUDIO' });
  };

  const handleNavigateToTerminal = () => {
    const proceed = () => dispatch({ type: 'NAVIGATE_TO_TERMINAL' });
    if (!checkStudioGuard(proceed)) return;
    proceed();
  };

  const handleNavigateToFiles = () => {
    const proceed = () => dispatch({ type: 'NAVIGATE_TO_FILES' });
    if (!checkStudioGuard(proceed)) return;
    proceed();
  };

  const handleNavigateToCategories = () => {
    const proceed = () => dispatch({ type: 'NAVIGATE_TO_CATEGORIES' });
    if (!checkStudioGuard(proceed)) return;
    proceed();
  };

  const handleNavigateToElasticsearchData = () => {
    const proceed = () => dispatch({ type: 'NAVIGATE_TO_ELASTICSEARCH_DATA' });
    if (!checkStudioGuard(proceed)) return;
    proceed();
  };

  const handleNavigateToResiliencyHistory = () => {
    const proceed = () => dispatch({ type: 'NAVIGATE_TO_RESILIENCY_HISTORY' });
    if (!checkStudioGuard(proceed)) return;
    proceed();
  };

  const handleNavigateToVisualize = () => {
    const proceed = () => dispatch({ type: 'NAVIGATE_TO_VISUALIZE' });
    if (!checkStudioGuard(proceed)) return;
    proceed();
  };

  const handleNavigateToHome = () => {
    const proceed = () => dispatch({ type: 'JOBS_LIST_READY' });
    if (!checkStudioGuard(proceed)) return;
    proceed();
  };

  const handleLogout = () => {
    void logout().then(didLogout => { if (didLogout) navigate('/login'); }).catch(() => {
      showError('Logout failed', 'Your session is still active. Please try again.');
    });
  };

  const handleEditProfile = () => {
    setIsEditProfileOpen(true);

  };

  const handleChangePassword = () => {
    setIsChangePasswordOpen(true);

  };

  const handleProfileSubmit = async (data: UpdateUserRequest) => {
    if (!authState.user) return;

    try {
      await usersApi.updateUser(authState.user.userId, data);
      showSuccess('Profile updated', 'Your profile has been updated successfully');
      setIsEditProfileOpen(false);
      // Reload user data - for now just close the modal
      // In a real app, you'd want to refresh the user data in AuthContext
    } catch (error) {
      showError('Failed to update profile', error instanceof Error ? error.message : 'Unknown error');
    }
  };

  const handlePasswordChangeSubmit = async (data: ChangePasswordRequest) => {
    if (!authState.user) return;

    try {
      await usersApi.changePassword(authState.user.userId, data);
      showSuccess('Password changed', 'Your password has been changed successfully');
      setIsChangePasswordOpen(false);
    } catch (error) {
      showError('Failed to change password', error instanceof Error ? error.message : 'Unknown error');
    }
  };



  const appSidebar = (
    <AppSidebar
      pinned={isSidebarPinned}
      activePhase={state.phase}
      showKrknAI={krknAIEnabled}
      isAdmin={isAdmin}
      userName={`${authState.user?.name ?? ''} ${authState.user?.surname ?? ''}`.trim()}
      isDarkTheme={isDarkTheme}
      onNavigateJobs={handleNavigateToHome}
      onNavigateKrknAI={handleNavigateToKrknAI}
      onRunScenario={handleCreateJob}
      onNavigateStudio={handleNavigateToStudio}
      onOpenFiles={handleNavigateToFiles}
      onNavigateCategories={handleNavigateToCategories}
      onNavigateTerminal={handleNavigateToTerminal}
      onNavigateElasticsearchData={handleNavigateToElasticsearchData}
      onNavigateResiliencyHistory={handleNavigateToResiliencyHistory}
      onNavigateVisualize={handleNavigateToVisualize}
      onNavigateSettings={handleNavigateToSettings}
      onEditProfile={handleEditProfile}
      onChangePassword={handleChangePassword}
      onToggleTheme={() => setIsDarkTheme(!isDarkTheme)}
      onLogout={handleLogout}
    />
  );

  const header = (
    <Masthead>
      <MastheadToggle>
        <Button
          variant="plain"
          onClick={() => setIsSidebarPinned(prev => !prev)}
          aria-label="Pin or unpin sidebar"
          style={{ color: 'white' }}
        >
          <BarsIcon />
        </Button>
      </MastheadToggle>
      <MastheadMain>
        <MastheadBrand>
          <div
            onClick={handleNavigateToHome}
            style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer' }}
          >
            <img
              src={`${import.meta.env.BASE_URL}logo.png`}
              alt="Krkn Logo"
              style={{ height: '32px', width: 'auto' }}
            />
            <div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'white' }}>
              Krkn Operator Console
            </div>
          </div>
        </MastheadBrand>
      </MastheadMain>
      <MastheadContent style={{ justifyContent: 'flex-end' }}>
        <ComponentVersionsAccess />
      </MastheadContent>
    </Masthead>
  );

  return (
    <Page header={header}>
      {appSidebar}
      <div className="app-content--with-sidebar" style={{ height: '100%', display: 'flex', flexDirection: 'column', paddingLeft: SIDEBAR_RAIL_WIDTH }}>
        {import.meta.env.VITE_PREVIEW_MODE === 'true' && (
          <PageSection style={{ padding: '0.75rem 1.5rem 0', flexShrink: 0 }}>
            <Alert isInline variant="info" title="Mock preview — API data is simulated; no cluster operations are performed" />
          </PageSection>
        )}
        {state.notifications.length > 0 && (
          <div>
            <AlertGroup isToast isLiveRegion>
              {state.notifications.map((notification) => (
                <Alert
                  key={notification.id}
                  variant={notification.variant}
                  title={notification.title}
                  actionClose={
                    <AlertActionCloseButton onClose={() => handleHideNotification(notification.id)} />
                  }
                  isInline
                >
                  {notification.message}
                </Alert>
              ))}
            </AlertGroup>
          </div>
        )}
        {krknAIStatus === 'error' && (
          <PageSection>
            <Alert variant="warning" title="Krkn-AI status is unavailable" isInline>
              Krkn-AI features are unavailable until the operator status can be checked.
              {' '}
              <Button
                variant="link"
                aria-label="Retry Krkn-AI status check"
                onClick={handleRetryKrknAIStatus}
              >
                Retry
              </Button>
            </Alert>
          </PageSection>
        )}
        <PageSection isFilled>{renderContent()}</PageSection>
      </div>

      {state.isWorkflowReplayLoading && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(0, 0, 0, 0.38)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              padding: '1rem 1.25rem',
              color: 'var(--pf-v5-global--Color--100)',
              backgroundColor: 'var(--pf-v5-global--BackgroundColor--100)',
              border: '1px solid var(--pf-v5-global--BorderColor--100)',
              borderRadius: 'var(--pf-v5-global--BorderRadius--sm)',
              boxShadow: 'var(--pf-v5-global--BoxShadow--lg)',
            }}
          >
            <Spinner size="md" aria-label="Loading workflow" />
            <span>Opening workflow in Chaos Studio…</span>
          </div>
        </div>
      )}

      <Modal
        variant={ModalVariant.medium}
        title="Edit Profile"
        isOpen={isEditProfileOpen}
        onClose={() => setIsEditProfileOpen(false)}
      >
        {authState.user && (
          <UserForm
            initialData={{
              ...authState.user,
              active: true,
              created: undefined,
              lastLogin: undefined,
            }}
            onSubmit={handleProfileSubmit}
            onCancel={() => setIsEditProfileOpen(false)}
            isSelfEdit={true}
          />
        )}
      </Modal>

      <Modal
        variant={ModalVariant.small}
        title="Change Password"
        isOpen={isChangePasswordOpen}
        onClose={() => setIsChangePasswordOpen(false)}
      >
        <ChangePasswordForm
          isSelfChange={true}
          onSubmit={handlePasswordChangeSubmit}
          onCancel={() => setIsChangePasswordOpen(false)}
        />
      </Modal>
    </Page>
  );
}

export default App;
