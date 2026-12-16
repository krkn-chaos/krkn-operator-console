import { createContext, useContext, useReducer, ReactNode, Dispatch } from 'react';
import type { AppState, AppAction } from '../types/api';

// Initial state
const initialState: AppState = {
  phase: 'jobs_list', // Start directly on jobs list (no initial target creation)

  // Initialization
  uuid: null,
  pollAttempts: 0,

  // Scenario runs list (NEW: ScenarioRun-centric)
  scenarioRuns: [],
  scenarioRunsRefreshTrigger: 0,
  pollingRunNames: new Set<string>(),
  expandedRunIds: new Set<string>(),
  expandedClusterJobs: new Set<string>(),
  loadingRunDetails: new Set<string>(),

  // Graph runs list (GraphRun orchestration)
  graphRuns: [],
  expandedGraphRunIds: new Set<string>(),
  studioReplayWorkflow: null,
  studioReplayCategories: [],
  isWorkflowReplayLoading: false,

  // Workflow state
  clusters: null,
  selectedClusters: [],

  // Registry & scenario configuration
  registryType: null,
  registryConfig: null,
  scenarios: null,
  selectedScenarios: null,
  selectedScenario: null,
  scenarioDetail: null,
  scenarioFormValues: null,
  scenarioGlobals: null,
  globalFormValues: null,
  globalTouchedFields: null,

  // Re-run workflow
  isRerunFlow: false,
  rerunIntent: null,
  rerunCategories: [],
  startInPreview: false,
  rerunScenario: null,
  rerunKubeconfigPath: null,
  rerunCloudCredentialRef: null,
  rerunWorkspace: null,
  rerunRollbackEnabled: false,
  rerunResiliencyScoreEnabled: undefined,
  rerunResiliencyScoreBaseline: undefined,
  rerunMaxRetries: undefined,

  // Error handling
  error: null,

  // Provider configuration
  providers: null,
  providerConfigUuid: null,
  providerConfigStatus: 'idle',
  providerConfigData: null,

  // Global notifications
  notifications: [],
};

// Reducer
function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'INIT_START':
      return {
        ...state,
        phase: 'initializing',
        uuid: null,
        clusters: null,
        pollAttempts: 0,
        isRerunFlow: false,
        error: null,
      };

    case 'INIT_SUCCESS':
      return {
        ...state,
        phase: 'polling',
        uuid: action.payload.uuid,
        pollAttempts: 0,
        error: null,
      };

    case 'INIT_ERROR':
      return {
        ...state,
        phase: 'error',
        error: action.payload,
      };

    case 'POLL_ATTEMPT':
      return {
        ...state,
        pollAttempts: action.payload.attempt,
      };

    case 'POLL_SUCCESS':
      if (state.rerunIntent) {
        return {
          ...state,
          phase: 'selecting_clusters',
          clusters: null,
          selectedClusters: state.rerunIntent.clusters.map(c => ({
            operatorName: c.operatorName,
            clusterName: c.clusterName,
            clusterApiUrl: '',
          })),
          registryType: state.rerunIntent.scenario.private ? 'private' : 'public',
          registryConfig: state.rerunIntent.scenario.registryName
            ? { registryName: state.rerunIntent.scenario.registryName }
            : {},
          selectedScenario: state.rerunIntent.scenario.name,
          startInPreview: true,
          error: null,
        };
      }
      return {
        ...state,
        phase: 'selecting_clusters',
        clusters: null,
        error: null,
      };

    case 'POLL_ERROR':
      return {
        ...state,
        phase: 'error',
        error: action.payload,
      };

    case 'CLUSTERS_SUCCESS':
      return {
        ...state,
        clusters: action.payload.clusters,
        error: null,
      };

    case 'CLUSTERS_ERROR':
      return {
        ...state,
        phase: 'error',
        error: action.payload,
      };

    // Scenario runs list management (NEW: ScenarioRun-centric)
    case 'JOBS_LIST_READY':
      return {
        ...state,
        phase: 'jobs_list',
        scenarioRunsRefreshTrigger: state.scenarioRunsRefreshTrigger + 1, // Force immediate refresh
        isRerunFlow: false,
        rerunIntent: null,
        rerunCategories: [],
        startInPreview: false,
        rerunScenario: null,
        rerunKubeconfigPath: null,
        rerunCloudCredentialRef: null,
        rerunWorkspace: null,
        rerunRollbackEnabled: false,
        rerunResiliencyScoreEnabled: undefined,
        rerunResiliencyScoreBaseline: undefined,
        rerunMaxRetries: undefined,
        error: null,
      };

    case 'SCENARIO_RUN_CREATED':
      // Just for tracking - actual run added via ADD_SCENARIO_RUN
      return state;

    case 'ADD_SCENARIO_RUN': {
      const incoming = action.payload.run;
      const existingRun = state.scenarioRuns.find(
        r => r.scenarioRunName === incoming.scenarioRunName
      );
      if (existingRun) {
        const merged = {
          ...incoming,
          clusterJobs: incoming.clusterJobs.length > 0 ? incoming.clusterJobs : existingRun.clusterJobs,
        };
        return {
          ...state,
          scenarioRuns: state.scenarioRuns.map(r =>
            r.scenarioRunName === incoming.scenarioRunName ? merged : r
          ),
        };
      }
      return {
        ...state,
        scenarioRuns: [incoming, ...state.scenarioRuns],
      };
    }

    case 'UPDATE_SCENARIO_RUN': {
      const updatedRuns = state.scenarioRuns.map(run => {
        if (run.scenarioRunName !== action.payload.run.scenarioRunName) return run;
        const inc = action.payload.run;
        return {
          ...inc,
          clusterJobs: inc.clusterJobs.length > 0 ? inc.clusterJobs : run.clusterJobs,
        };
      });

      // Clean up expandedClusterJobs to remove deleted jobs
      const allJobIds = new Set(
        updatedRuns.flatMap(run => run.clusterJobs.map(job => job.jobId))
      );
      const cleanedExpandedJobs = new Set(
        Array.from(state.expandedClusterJobs).filter(id => allJobIds.has(id))
      );

      return {
        ...state,
        scenarioRuns: updatedRuns,
        expandedClusterJobs: cleanedExpandedJobs,
      };
    }

    case 'LOAD_SCENARIO_RUNS_SUCCESS': {
      const currentRunIds = new Set(action.payload.runs.map(run => run.scenarioRunName));
      const cleanedExpandedRuns = new Set(
        Array.from(state.expandedRunIds).filter(id => currentRunIds.has(id))
      );

      const allJobIds = new Set(
        action.payload.runs.flatMap(run => run.clusterJobs.map(job => job.jobId))
      );
      const cleanedExpandedJobs = new Set(
        Array.from(state.expandedClusterJobs).filter(id => allJobIds.has(id))
      );

      return {
        ...state,
        scenarioRuns: action.payload.runs,
        expandedRunIds: cleanedExpandedRuns,
        expandedClusterJobs: cleanedExpandedJobs,
        error: null,
      };
    }

    case 'TOGGLE_RUN_ACCORDION': {
      const newExpandedRuns = new Set(state.expandedRunIds);

      if (newExpandedRuns.has(action.payload.scenarioRunName)) {
        newExpandedRuns.delete(action.payload.scenarioRunName);
      } else {
        newExpandedRuns.add(action.payload.scenarioRunName);
      }

      return {
        ...state,
        expandedRunIds: newExpandedRuns,
      };
    }

    case 'SET_RUN_DETAILS_LOADING': {
      const newLoading = new Set(state.loadingRunDetails);
      if (action.payload.loading) {
        newLoading.add(action.payload.scenarioRunName);
      } else {
        newLoading.delete(action.payload.scenarioRunName);
      }
      return { ...state, loadingRunDetails: newLoading };
    }

    case 'TOGGLE_CLUSTER_JOB_ACCORDION': {
      const newExpandedJobs = new Set(state.expandedClusterJobs);
      if (newExpandedJobs.has(action.payload.jobId)) {
        newExpandedJobs.delete(action.payload.jobId);
      } else {
        newExpandedJobs.add(action.payload.jobId);
      }
      return {
        ...state,
        expandedClusterJobs: newExpandedJobs,
      };
    }

    // Graph runs management
    case 'GRAPH_RUN_CREATED':
      return state; // Graph run created notification - actual data comes via polling

    case 'ADD_GRAPH_RUN': {
      const existingRun = state.graphRuns.find(r => r.name === action.payload.run.name);
      const incoming = action.payload.run;
      if (existingRun) {
        const merged = {
          ...existingRun,
          ...incoming,
          resiliencyScoreEnabled: incoming.resiliencyScoreEnabled ?? existingRun.resiliencyScoreEnabled,
          resiliencyScoreBaseline: incoming.resiliencyScoreBaseline ?? existingRun.resiliencyScoreBaseline,
          resiliencyScore: incoming.resiliencyScore ?? existingRun.resiliencyScore,
          summary: incoming.summary || existingRun.summary,
        };
        return {
          ...state,
          graphRuns: state.graphRuns.map(r =>
            r.name === incoming.name ? merged : r
          ),
        };
      }
      return {
        ...state,
        graphRuns: [incoming, ...state.graphRuns],
      };
    }

    case 'UPDATE_GRAPH_RUN': {
      const updatedGraphRuns = state.graphRuns.map(run => {
        if (run.name !== action.payload.run.name) return run;
        const incoming = action.payload.run;
        return {
          ...run,
          ...incoming,
          resiliencyScoreEnabled: incoming.resiliencyScoreEnabled ?? run.resiliencyScoreEnabled,
          resiliencyScoreBaseline: incoming.resiliencyScoreBaseline ?? run.resiliencyScoreBaseline,
          resiliencyScore: incoming.resiliencyScore ?? run.resiliencyScore,
          summary: incoming.summary || run.summary,
        };
      });
      return {
        ...state,
        graphRuns: updatedGraphRuns,
      };
    }

    case 'LOAD_GRAPH_RUNS_SUCCESS':
      return {
        ...state,
        graphRuns: action.payload.runs,
      };

    case 'TOGGLE_GRAPH_RUN_ACCORDION': {
      const newExpandedGraphRuns = new Set(state.expandedGraphRunIds);

      if (newExpandedGraphRuns.has(action.payload.graphRunName)) {
        newExpandedGraphRuns.delete(action.payload.graphRunName);
      } else {
        newExpandedGraphRuns.add(action.payload.graphRunName);
      }

      return {
        ...state,
        expandedGraphRunIds: newExpandedGraphRuns,
      };
    }

    case 'DELETE_GRAPH_RUN':
      return {
        ...state,
        graphRuns: state.graphRuns.filter(run => run.name !== action.payload.graphRunName),
        expandedGraphRunIds: new Set(
          [...state.expandedGraphRunIds].filter(id => id !== action.payload.graphRunName)
        ),
      };

    case 'OPEN_STUDIO_REPLAY':
      return {
        ...state,
        phase: 'studio',
        isWorkflowReplayLoading: false,
        studioReplayWorkflow: action.payload.workflow,
        studioReplayCategories: action.payload.categories ?? [],
      };

    case 'START_WORKFLOW_REPLAY':
      return {
        ...state,
        isWorkflowReplayLoading: true,
        studioReplayWorkflow: null,
        studioReplayCategories: [],
      };

    case 'WORKFLOW_REPLAY_FAILED':
      return {
        ...state,
        isWorkflowReplayLoading: false,
      };

    // Workflow control
    case 'START_CREATE_WORKFLOW':
      return {
        ...state,
        phase: 'selecting_clusters',
        error: null,
      };

    case 'CANCEL_WORKFLOW':
      return {
        ...state,
        phase: 'jobs_list',
        // Clear workflow state
        uuid: null,
        clusters: null,
        selectedClusters: [],
        registryType: null,
        registryConfig: null,
        scenarios: null,
        selectedScenarios: null,
        selectedScenario: null,
        scenarioDetail: null,
        scenarioFormValues: null,
        scenarioGlobals: null,
        globalFormValues: null,
        globalTouchedFields: null,
        isRerunFlow: false,
        rerunIntent: null,
        rerunCategories: [],
        startInPreview: false,
        rerunScenario: null,
        rerunKubeconfigPath: null,
        rerunWorkspace: null,
        rerunRollbackEnabled: false,
        rerunResiliencyScoreEnabled: undefined,
        rerunResiliencyScoreBaseline: undefined,
        rerunMaxRetries: undefined,
        error: null,
      };

    // Multi-cluster selection
    case 'TOGGLE_CLUSTER': {
      const { cluster } = action.payload;
      const isSelected = state.selectedClusters.some(
        c => c.operatorName === cluster.operatorName && c.clusterName === cluster.clusterName
      );

      const newSelectedClusters = isSelected
        ? state.selectedClusters.filter(
          c => !(c.operatorName === cluster.operatorName && c.clusterName === cluster.clusterName)
        )
        : [...state.selectedClusters, cluster];

      return {
        ...state,
        selectedClusters: newSelectedClusters,
      };
    }

    case 'CLUSTERS_SELECTED':
      if (state.rerunIntent) {
        return {
          ...state,
          phase: 'loading_scenario_detail',
          registryType: state.rerunIntent.scenario.private ? 'private' : 'public',
          registryConfig: state.rerunIntent.scenario.registryName
            ? { registryName: state.rerunIntent.scenario.registryName }
            : {},
          selectedScenario: state.rerunIntent.scenario.name,
          startInPreview: true,
          error: null,
        };
      }

      // Proceed directly to registry configuration (no need to create targets)
      return {
        ...state,
        phase: 'configuring_registry',
        error: null,
      };

    case 'CONFIGURE_REGISTRY':
      return {
        ...state,
        phase: 'configuring_registry',
        error: null,
      };

    case 'REGISTRY_CONFIGURED':
      return {
        ...state,
        registryType: action.payload.registryType,
        registryConfig: action.payload.registryConfig,
      };

    case 'SCENARIOS_LOADING':
      return {
        ...state,
        phase: 'loading_scenarios',
        error: null,
      };

    case 'SCENARIOS_SUCCESS':
      return {
        ...state,
        phase: 'selecting_scenarios',
        scenarios: action.payload.scenarios,
        error: null,
      };

    case 'SCENARIOS_ERROR':
      return {
        ...state,
        phase: 'error',
        error: action.payload,
      };

    case 'SELECT_SCENARIOS':
      return {
        ...state,
        selectedScenarios: action.payload.scenarios,
      };

    case 'RERUN_SCENARIO':
      return {
        ...state,
        isRerunFlow: true,
        rerunIntent: action.payload,
        rerunCategories: action.payload.categories ?? [],
      };

    case 'SELECT_SCENARIO_FOR_DETAIL':
      return {
        ...state,
        selectedScenario: action.payload.scenarioName,
        rerunCategories: [],
        phase: 'loading_scenario_detail',
      };

    case 'SCENARIO_DETAIL_LOADING':
      return {
        ...state,
        phase: 'loading_scenario_detail',
        error: null,
      };

    case 'SCENARIO_DETAIL_SUCCESS': {
      const detail = action.payload.scenarioDetail;
      let formValues = state.scenarioFormValues;

      if (state.rerunIntent) {
        const initialValues: import('../types/api').ScenarioFormValues = {};
        const secretVars = new Set(detail.fields.filter(f => f.secret).map(f => f.variable));
        const knownVars = new Set(detail.fields.map(f => f.variable));
        // Managed-file fields are stored as fileIds in the form, but replay
        // data only carries the resolved environment (a mount path) and no
        // fileReferences, so leave them unset and fall back to the default.
        const managedFileVars = new Set(
          detail.fields
            .filter(f => f.type === 'file')
            .map(f => f.variable)
        );
        detail.fields.forEach(f => {
          if (managedFileVars.has(f.variable)) return;
          if (f.default !== undefined) initialValues[f.variable] = f.default;
        });
        Object.entries(state.rerunIntent.environment).forEach(([key, value]) => {
          if (knownVars.has(key) && !secretVars.has(key) && !managedFileVars.has(key)) {
            initialValues[key] = value;
          }
        });
        // Managed-file fields stay out of the environment restore above (the
        // replayed value is a mount path, not a selectable fileId). Restore
        // them from the original run's file references by matching the
        // field's mount path, so a required file field does not start unset
        // on replay. A selection whose file was deleted is rejected with an
        // actionable message at validation time.
        const runFileReferences = state.rerunIntent.fileReferences;
        if (runFileReferences) {
          detail.fields.forEach((f) => {
            if (f.type !== 'file' || !f.mount_path) return;
            const reference = runFileReferences.find(
              (ref) => ref.mountPath === f.mount_path,
            );
            if (reference) {
              initialValues[f.variable] = reference.fileId;
            }
          });
        }
        formValues = initialValues;
      } else if (!formValues) {
        const initialValues: import('../types/api').ScenarioFormValues = {};
        detail.fields.forEach((f) => {
          if (f.type === 'group') return;
          // "Use default" is represented by an unset value for managed files.
          if (f.type === 'file') return;
          if (f.default !== undefined) {
            initialValues[f.variable] = f.default;
          }
        });
        formValues = initialValues;
      }

      return {
        ...state,
        phase: 'configuring_scenario',
        scenarioDetail: detail,
        scenarioFormValues: formValues,
        rerunScenario: state.rerunIntent?.scenario ?? null,
        rerunKubeconfigPath: state.rerunIntent?.kubeconfigPath ?? null,
        rerunCloudCredentialRef: state.rerunIntent?.cloudCredentialRef ?? null,
        rerunWorkspace: state.rerunIntent?.workspace ?? null,
        rerunRollbackEnabled: state.rerunIntent?.rollbackEnabled ?? false,
        rerunResiliencyScoreEnabled: state.rerunIntent?.resiliencyScoreEnabled,
        rerunResiliencyScoreBaseline: state.rerunIntent?.resiliencyScoreBaseline,
        rerunMaxRetries: state.rerunIntent?.maxRetries,
        rerunIntent: null,
        error: null,
      };
    }

    case 'SCENARIO_DETAIL_ERROR':
      return {
        ...state,
        phase: 'error',
        error: action.payload,
      };

    case 'UPDATE_SCENARIO_FORM':
      return {
        ...state,
        scenarioFormValues: action.payload.formValues,
      };

    case 'SCENARIO_GLOBALS_SUCCESS':
      return {
        ...state,
        scenarioGlobals: action.payload.scenarioGlobals,
        error: null,
      };

    case 'SCENARIO_GLOBALS_ERROR':
      return {
        ...state,
        error: action.payload,
      };

    case 'UPDATE_GLOBAL_FORM':
      return {
        ...state,
        globalFormValues: action.payload.formValues,
        globalTouchedFields: action.payload.touchedFields,
      };

    // Batch scenario execution
    case 'SCENARIOS_RUN_BATCH_SUCCESS':
      // ScenarioRun already added via ADD_SCENARIO_RUN - just reset workflow state
      return {
        ...state,
        phase: 'jobs_list',
        scenarioRunsRefreshTrigger: state.scenarioRunsRefreshTrigger + 1, // Force immediate refresh
        // Clear workflow state
        uuid: null,
        clusters: null,
        selectedClusters: [],
        registryType: null,
        registryConfig: null,
        scenarios: null,
        selectedScenarios: null,
        selectedScenario: null,
        scenarioDetail: null,
        scenarioFormValues: null,
        scenarioGlobals: null,
        globalFormValues: null,
        globalTouchedFields: null,
        isRerunFlow: false,
        rerunIntent: null,
        rerunCategories: [],
        startInPreview: false,
        rerunScenario: null,
        rerunKubeconfigPath: null,
        rerunCloudCredentialRef: null,
        rerunWorkspace: null,
        rerunRollbackEnabled: false,
        rerunResiliencyScoreEnabled: undefined,
        rerunResiliencyScoreBaseline: undefined,
        rerunMaxRetries: undefined,
        error: null,
      };

    case 'SCENARIOS_RUN_BATCH_ERROR':
      return {
        ...state,
        phase: 'error',
        error: action.payload,
      };

    case 'GO_BACK':
      // Navigate back to previous phase based on current phase
      switch (state.phase) {
        case 'settings':
          // From settings → back to jobs list
          return {
            ...state,
            phase: 'jobs_list',
          };

        case 'studio':
          // From studio → back to jobs list
          return {
            ...state,
            phase: 'jobs_list',
          };

        case 'terminal':
          // From terminal → back to jobs list
          return {
            ...state,
            phase: 'jobs_list',
          };

        case 'files':
          // From files → back to jobs list
          return {
            ...state,
            phase: 'jobs_list',
          };

        case 'categories':
          // From categories → back to jobs list
          return {
            ...state,
            phase: 'jobs_list',
          };

        case 'elasticsearch_data':
          // From Elasticsearch telemetry data view → back to jobs list
          return {
            ...state,
            phase: 'jobs_list',
          };

        case 'krkn_ai':
        case 'resiliency_history':
          // From the AI or resiliency history page → back to jobs list
          return {
            ...state,
            phase: 'jobs_list',
          };

        case 'selecting_clusters':
          // From cluster selection → cancel workflow, back to jobs list
          return {
            ...state,
            phase: 'jobs_list',
            selectedClusters: [],
          };

        case 'configuring_registry':
          // From registry config → back to cluster selection
          return {
            ...state,
            phase: 'selecting_clusters',
            registryType: null,
            registryConfig: null,
          };

        case 'selecting_scenarios':
          // From scenarios list → back to registry config
          return {
            ...state,
            phase: 'configuring_registry',
            scenarios: null,
            selectedScenarios: null,
          };

        case 'loading_scenario_detail':
        case 'configuring_scenario':
          if (state.isRerunFlow) {
            // Came from rerun — go back to jobs list
            return {
              ...state,
              phase: 'jobs_list',
              uuid: null,
              clusters: null,
              selectedClusters: [],
              registryType: null,
              registryConfig: null,
              selectedScenario: null,
              scenarioDetail: null,
              scenarioFormValues: null,
              scenarioGlobals: null,
              globalFormValues: null,
              globalTouchedFields: null,
              isRerunFlow: false,
              rerunIntent: null,
              rerunCategories: [],
              startInPreview: false,
              rerunScenario: null,
              rerunKubeconfigPath: null,
              rerunCloudCredentialRef: null,
              rerunWorkspace: null,
              rerunRollbackEnabled: false,
              rerunResiliencyScoreEnabled: undefined,
              rerunResiliencyScoreBaseline: undefined,
              rerunMaxRetries: undefined,
            };
          }
          // Normal flow — back to scenarios list
          return {
            ...state,
            phase: 'selecting_scenarios',
            selectedScenario: null,
            scenarioDetail: null,
            scenarioFormValues: null,
            scenarioGlobals: null,
            globalFormValues: null,
            globalTouchedFields: null,
            isRerunFlow: false,
            startInPreview: false,
            rerunScenario: null,
            rerunKubeconfigPath: null,
            rerunCloudCredentialRef: null,
            rerunWorkspace: null,
            rerunRollbackEnabled: false,
            rerunResiliencyScoreEnabled: undefined,
            rerunResiliencyScoreBaseline: undefined,
            rerunMaxRetries: undefined,
          };

        default:
          return state;
      }

    case 'RETRY':
      return {
        ...initialState,
      };

    case 'NAVIGATE_TO_SETTINGS':
      return {
        ...state,
        phase: 'settings',
      };

    case 'NAVIGATE_TO_STUDIO':
      return {
        ...state,
        phase: 'studio',
      };

    case 'NAVIGATE_TO_TERMINAL':
      return {
        ...state,
        phase: 'terminal',
      };

    case 'NAVIGATE_TO_FILES':
      return {
        ...state,
        phase: 'files',
      };

    case 'NAVIGATE_TO_CATEGORIES':
      return {
        ...state,
        phase: 'categories',
      };

    case 'NAVIGATE_TO_ELASTICSEARCH_DATA':
      return {
        ...state,
        phase: 'elasticsearch_data',
      };

    case 'NAVIGATE_TO_KRKN_AI':
      return {
        ...state,
        phase: 'krkn_ai',
      };

    case 'NAVIGATE_TO_RESILIENCY_HISTORY':
      return {
        ...state,
        phase: 'resiliency_history',
      };

    case 'NAVIGATE_TO_VISUALIZE':
      return {
        ...state,
        phase: 'visualize',
      };

    // Notifications
    case 'SHOW_NOTIFICATION':
      return {
        ...state,
        notifications: [...state.notifications, action.payload.notification],
      };

    case 'HIDE_NOTIFICATION':
      return {
        ...state,
        notifications: state.notifications.filter(n => n.id !== action.payload.id),
      };

    // Provider configuration
    case 'PROVIDERS_LOADED':
      return {
        ...state,
        providers: action.payload.providers,
      };

    case 'PROVIDER_STATUS_UPDATED': {
      // Update provider active status in providers list
      const updatedProviders = state.providers?.map(p =>
        p.name === action.payload.name
          ? { ...p, active: action.payload.active }
          : p
      ) || null;
      return {
        ...state,
        providers: updatedProviders,
      };
    }

    case 'PROVIDER_CONFIG_CREATE_START':
      return {
        ...state,
        providerConfigStatus: 'creating',
        providerConfigUuid: null,
        providerConfigData: null,
      };

    case 'PROVIDER_CONFIG_CREATE_SUCCESS':
      return {
        ...state,
        providerConfigStatus: 'polling',
        providerConfigUuid: action.payload.uuid,
      };

    case 'PROVIDER_CONFIG_READY':
      return {
        ...state,
        providerConfigStatus: 'ready',
        providerConfigData: action.payload.data,
      };

    case 'PROVIDER_CONFIG_ERROR':
      return {
        ...state,
        providerConfigStatus: 'error',
      };

    case 'PROVIDER_CONFIG_SUBMIT_SUCCESS':
      // Config submitted successfully - could show notification via UI
      return state;

    case 'PROVIDER_CONFIG_RESET':
      // Reset provider config to idle state (used when re-entering tab)
      return {
        ...state,
        providerConfigStatus: 'idle',
        providerConfigUuid: null,
        providerConfigData: null,
      };

    default:
      return state;
  }
}

// Context
interface AppContextType {
  state: AppState;
  dispatch: Dispatch<AppAction>;
}

// Export AppContext for testing purposes
// eslint-disable-next-line react-refresh/only-export-components
export const AppContext = createContext<AppContextType | undefined>(undefined);

// Provider
interface AppProviderProps {
  children: ReactNode;
}

export function AppProvider({ children }: AppProviderProps) {
  const [state, dispatch] = useReducer(appReducer, initialState);

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
}

// Custom hook
// eslint-disable-next-line react-refresh/only-export-components
export function useAppContext() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
}
