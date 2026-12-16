import { render, act } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { AppProvider, useAppContext } from '../AppContext';
import type { GraphRunState, AppAction } from '../../types/api';

let capturedDispatch: React.Dispatch<AppAction>;
let capturedState: ReturnType<typeof useAppContext>['state'];

function StateReader() {
  const { state, dispatch } = useAppContext();
  capturedDispatch = dispatch;
  capturedState = state;
  return <div data-testid="loading-details">{JSON.stringify([...state.loadingRunDetails])}</div>;
}

function renderWithProvider() {
  return render(
    <AppProvider>
      <StateReader />
    </AppProvider>,
  );
}

const makeGraphRun = (overrides: Partial<GraphRunState> = {}): GraphRunState => ({
  name: 'graph-run-1',
  namespace: 'krkn-operator-system',
  creationTimestamp: '2026-01-01T00:00:00Z',
  phase: 'Running',
  ownerUserId: 'admin@test.com',
  targetRequestId: 'target-001',
  summary: { totalNodes: 2, completedNodes: 0, runningNodes: 2, failedNodes: 0, pendingNodes: 0 },
  ...overrides,
});

describe('AppContext reducer', () => {
  it('clears rerun score settings before starting a new workflow after cancellation', () => {
    renderWithProvider();

    act(() => {
      capturedDispatch({
        type: 'RERUN_SCENARIO',
        payload: {
          scenario: { name: 'pod-scenarios', private: false },
          clusters: [{ operatorName: 'operator', clusterName: 'cluster' }],
          environment: {},
          kubeconfigPath: '/tmp/kubeconfig',
          resiliencyScoreEnabled: true,
          resiliencyScoreBaseline: 75,
        },
      });
      capturedDispatch({
        type: 'SCENARIO_DETAIL_SUCCESS',
        payload: { scenarioDetail: { name: 'pod-scenarios', title: 'Pod Scenarios', description: '', fields: [] } },
      });
    });
    expect(capturedState.rerunResiliencyScoreEnabled).toBe(true);
    expect(capturedState.rerunResiliencyScoreBaseline).toBe(75);

    act(() => capturedDispatch({ type: 'CANCEL_WORKFLOW' }));
    expect(capturedState.rerunResiliencyScoreEnabled).toBeUndefined();
    expect(capturedState.rerunResiliencyScoreBaseline).toBeUndefined();

    act(() => capturedDispatch({ type: 'START_CREATE_WORKFLOW' }));
    expect(capturedState.rerunResiliencyScoreEnabled).toBeUndefined();
    expect(capturedState.rerunResiliencyScoreBaseline).toBeUndefined();
  });

  describe('Krkn AI navigation', () => {
    it('returns from the mock AI page to the jobs list', () => {
      renderWithProvider();

      act(() => {
        capturedDispatch({ type: 'NAVIGATE_TO_KRKN_AI' });
      });
      expect(capturedState.phase).toBe('krkn_ai');

      act(() => {
        capturedDispatch({ type: 'GO_BACK' });
      });
      expect(capturedState.phase).toBe('jobs_list');
    });
  });
  describe('resiliency history navigation', () => {
    it('returns from resiliency history to the jobs list', () => {
      renderWithProvider();

      act(() => {
        capturedDispatch({ type: 'NAVIGATE_TO_RESILIENCY_HISTORY' });
      });
      expect(capturedState.phase).toBe('resiliency_history');

      act(() => {
        capturedDispatch({ type: 'GO_BACK' });
      });
      expect(capturedState.phase).toBe('jobs_list');
    });
  });

  describe('rerun cluster refresh', () => {
    it('refreshes clusters before loading rerun details', () => {
      renderWithProvider();

      act(() => {
        capturedDispatch({
          type: 'RERUN_SCENARIO',
          payload: {
            scenario: { name: 'pod-scenarios', private: false },
            clusters: [{ operatorName: 'operator', clusterName: 'cluster' }],
            environment: {},
            kubeconfigPath: '/tmp/kubeconfig',
            categories: ['network'],
          },
        });
        capturedDispatch({ type: 'INIT_SUCCESS', payload: { uuid: 'target-1' } });
        capturedDispatch({ type: 'POLL_SUCCESS' });
      });

      expect(capturedState.phase).toBe('selecting_clusters');
      expect(capturedState.clusters).toBeNull();
      expect(capturedState.selectedClusters).toEqual([
        { operatorName: 'operator', clusterName: 'cluster', clusterApiUrl: '' },
      ]);
      expect(capturedState.rerunCategories).toEqual(['network']);

      act(() => {
        capturedDispatch({
          type: 'CLUSTERS_SUCCESS',
          payload: {
            clusters: {
              operator: [
                { 'cluster-name': 'cluster', 'cluster-api-url': 'https://cluster.example', online: false },
              ],
            },
          },
        });
      });
      expect(capturedState.clusters?.operator[0].online).toBe(false);

      act(() => capturedDispatch({ type: 'CLUSTERS_SELECTED' }));
      expect(capturedState.phase).toBe('loading_scenario_detail');
      expect(capturedState.selectedScenario).toBe('pod-scenarios');
    });
  });

  describe('GO_BACK from rerun detail', () => {
    it('returns to the jobs list when cached scenarios are stale', () => {
      renderWithProvider();

      act(() => {
        capturedDispatch({
          type: 'SCENARIOS_SUCCESS',
          payload: { scenarios: [{ name: 'stale-scenario' }] },
        });
        capturedDispatch({
          type: 'RERUN_SCENARIO',
          payload: {
            scenario: { name: 'pod-scenarios', private: false },
            clusters: [{ operatorName: 'operator', clusterName: 'cluster' }],
            environment: {},
            kubeconfigPath: '/tmp/kubeconfig',
          },
        });
        capturedDispatch({ type: 'SCENARIO_DETAIL_LOADING' });
      });

      expect(capturedState.isRerunFlow).toBe(true);
      expect(capturedState.scenarios).toEqual([{ name: 'stale-scenario' }]);

      act(() => capturedDispatch({ type: 'GO_BACK' }));

      expect(capturedState.phase).toBe('jobs_list');
      expect(capturedState.isRerunFlow).toBe(false);
      expect(capturedState.scenarios).toEqual([{ name: 'stale-scenario' }]);
    });
  });

  describe('SCENARIO_DETAIL_SUCCESS with a rerun intent', () => {
    it('leaves managed-file fields unset instead of restoring the replayed mount path', () => {
      renderWithProvider();

      act(() => {
        capturedDispatch({
          type: 'RERUN_SCENARIO',
          payload: {
            scenario: { name: 'pod-scenarios', private: false },
            clusters: [{ operatorName: 'operator', clusterName: 'cluster' }],
            // The replayed environment carries the resolved mount path for
            // the file field, not a selectable fileId.
            environment: {
              NAMESPACE: 'default',
              ALERTS_PATH: '/home/krkn/alerts.yaml',
            },
            kubeconfigPath: '/tmp/kubeconfig',
          },
        });
        capturedDispatch({ type: 'SCENARIO_DETAIL_LOADING' });
        capturedDispatch({
          type: 'SCENARIO_DETAIL_SUCCESS',
          payload: {
            scenarioDetail: {
              name: 'pod-scenarios',
              title: 'Pod Scenarios',
              description: '',
              digest: 'sha256:abc',
              fields: [
                { name: 'namespace', variable: 'NAMESPACE', short_description: 'Namespace', description: 'Namespace to target', type: 'string', required: true, default: 'default' },
                {
                  name: 'alerts-path', variable: 'ALERTS_PATH', short_description: 'Alerts path',
                  description: 'Alert profile to use', type: 'file', required: false,
                  default: 'config/alerts.yaml', mount_path: '/home/krkn/alerts.yaml',
                },
              ],
            },
          },
        });
      });

      expect(capturedState.phase).toBe('configuring_scenario');
      // The string field restores from the replayed environment...
      expect(capturedState.scenarioFormValues?.NAMESPACE).toBe('default');
      // ...but the managed-file field must stay unset: the replayed value is
      // a mount path, not a fileId, and restoring it would populate the
      // dropdown with an unusable selection.
      expect(capturedState.scenarioFormValues?.ALERTS_PATH).toBeUndefined();
    });

    it('restores managed-file selections from the run file references', () => {
      renderWithProvider();

      act(() => {
        capturedDispatch({
          type: 'RERUN_SCENARIO',
          payload: {
            scenario: { name: 'pod-scenarios', private: false },
            clusters: [{ operatorName: 'operator', clusterName: 'cluster' }],
            environment: {
              NAMESPACE: 'default',
              ALERTS_PATH: '/home/krkn/alerts.yaml',
            },
            kubeconfigPath: '/tmp/kubeconfig',
            fileReferences: [
              { fileId: 'original-alerts-file', mountPath: '/home/krkn/alerts.yaml' },
            ],
          },
        });
        capturedDispatch({ type: 'SCENARIO_DETAIL_LOADING' });
        capturedDispatch({
          type: 'SCENARIO_DETAIL_SUCCESS',
          payload: {
            scenarioDetail: {
              name: 'pod-scenarios',
              title: 'Pod Scenarios',
              description: '',
              digest: 'sha256:abc',
              fields: [
                { name: 'namespace', variable: 'NAMESPACE', short_description: 'Namespace', description: 'Namespace to target', type: 'string', required: true, default: 'default' },
                {
                  name: 'alerts-path', variable: 'ALERTS_PATH', short_description: 'Alerts path',
                  description: 'Alert profile to use', type: 'file', required: true,
                  default: 'config/alerts.yaml', mount_path: '/home/krkn/alerts.yaml',
                },
              ],
            },
          },
        });
      });

      // The selection is restored by matching the field's mount path to the
      // original run's file reference, so a required file field does not
      // start unset on replay.
      expect(capturedState.scenarioFormValues?.ALERTS_PATH).toBe('original-alerts-file');
    });

    it('carries maxRetries from the rerun intent into the wizard state', () => {
      renderWithProvider();

      act(() => {
        capturedDispatch({
          type: 'RERUN_SCENARIO',
          payload: {
            scenario: { name: 'pod-scenarios', private: false },
            clusters: [{ operatorName: 'operator', clusterName: 'cluster' }],
            environment: {},
            kubeconfigPath: '/tmp/kubeconfig',
            maxRetries: 5,
          },
        });
        capturedDispatch({
          type: 'SCENARIO_DETAIL_SUCCESS',
          payload: {
            scenarioDetail: { name: 'pod-scenarios', title: 'Pod Scenarios', description: '', fields: [] },
          },
        });
      });

      // The wizard reads the replayed run's retry setting from here instead
      // of falling back to the default of 3.
      expect(capturedState.rerunMaxRetries).toBe(5);

      // Leaving the rerun flow drops the restored value so the next fresh
      // run falls back to the wizard default.
      act(() => capturedDispatch({ type: 'CANCEL_WORKFLOW' }));
      expect(capturedState.rerunMaxRetries).toBeUndefined();

      // Older backends send no maxRetries: the wizard falls back to 3.
      act(() => {
        capturedDispatch({
          type: 'RERUN_SCENARIO',
          payload: {
            scenario: { name: 'pod-scenarios', private: false },
            clusters: [{ operatorName: 'operator', clusterName: 'cluster' }],
            environment: {},
            kubeconfigPath: '/tmp/kubeconfig',
          },
        });
        capturedDispatch({
          type: 'SCENARIO_DETAIL_SUCCESS',
          payload: {
            scenarioDetail: { name: 'pod-scenarios', title: 'Pod Scenarios', description: '', fields: [] },
          },
        });
      });
      expect(capturedState.rerunMaxRetries).toBeUndefined();
    });
  });

  describe('SET_RUN_DETAILS_LOADING', () => {
    it('adds a run name when loading is true', () => {
      renderWithProvider();

      act(() => {
        capturedDispatch({ type: 'SET_RUN_DETAILS_LOADING', payload: { scenarioRunName: 'run-1', loading: true } });
      });

      expect(capturedState.loadingRunDetails.has('run-1')).toBe(true);
    });

    it('removes a run name when loading is false', () => {
      renderWithProvider();

      act(() => {
        capturedDispatch({ type: 'SET_RUN_DETAILS_LOADING', payload: { scenarioRunName: 'run-1', loading: true } });
      });
      act(() => {
        capturedDispatch({ type: 'SET_RUN_DETAILS_LOADING', payload: { scenarioRunName: 'run-1', loading: false } });
      });

      expect(capturedState.loadingRunDetails.has('run-1')).toBe(false);
    });

    it('tracks multiple runs independently', () => {
      renderWithProvider();

      act(() => {
        capturedDispatch({ type: 'SET_RUN_DETAILS_LOADING', payload: { scenarioRunName: 'run-1', loading: true } });
        capturedDispatch({ type: 'SET_RUN_DETAILS_LOADING', payload: { scenarioRunName: 'run-2', loading: true } });
      });
      act(() => {
        capturedDispatch({ type: 'SET_RUN_DETAILS_LOADING', payload: { scenarioRunName: 'run-1', loading: false } });
      });

      expect(capturedState.loadingRunDetails.has('run-1')).toBe(false);
      expect(capturedState.loadingRunDetails.has('run-2')).toBe(true);
    });
  });

  describe('ADD_GRAPH_RUN', () => {
    it('adds a new graph run to state', () => {
      renderWithProvider();
      const run = makeGraphRun();

      act(() => {
        capturedDispatch({ type: 'ADD_GRAPH_RUN', payload: { run } });
      });

      expect(capturedState.graphRuns).toHaveLength(1);
      expect(capturedState.graphRuns[0].name).toBe('graph-run-1');
    });

    it('merges with existing run using ?? for resiliency fields', () => {
      renderWithProvider();

      act(() => {
        capturedDispatch({
          type: 'ADD_GRAPH_RUN',
          payload: {
            run: makeGraphRun({
              resiliencyScoreEnabled: true,
              resiliencyScoreBaseline: 80,
              resiliencyScore: { calculated: 90, baseline: 80, status: 'pass', message: 'ok' },
            }),
          },
        });
      });

      act(() => {
        capturedDispatch({
          type: 'ADD_GRAPH_RUN',
          payload: {
            run: makeGraphRun({
              phase: 'Completed',
              resiliencyScoreEnabled: undefined,
              resiliencyScoreBaseline: undefined,
              resiliencyScore: undefined,
            }),
          },
        });
      });

      const run = capturedState.graphRuns.find(r => r.name === 'graph-run-1')!;
      expect(run.phase).toBe('Completed');
      expect(run.resiliencyScoreEnabled).toBe(true);
      expect(run.resiliencyScoreBaseline).toBe(80);
      expect(run.resiliencyScore?.calculated).toBe(90);
    });
  });

  describe('UPDATE_GRAPH_RUN', () => {
    it('preserves existing resiliency fields when incoming is undefined', () => {
      renderWithProvider();

      act(() => {
        capturedDispatch({
          type: 'LOAD_GRAPH_RUNS_SUCCESS',
          payload: {
            runs: [makeGraphRun({
              resiliencyScoreEnabled: true,
              resiliencyScoreBaseline: 80,
              resiliencyScore: { calculated: 85, baseline: 80, status: 'pass', message: 'ok' },
            })],
          },
        });
      });

      act(() => {
        capturedDispatch({
          type: 'UPDATE_GRAPH_RUN',
          payload: {
            run: makeGraphRun({
              phase: 'Completed',
              resiliencyScoreEnabled: undefined,
              resiliencyScoreBaseline: undefined,
              resiliencyScore: undefined,
            }),
          },
        });
      });

      const run = capturedState.graphRuns[0];
      expect(run.phase).toBe('Completed');
      expect(run.resiliencyScoreEnabled).toBe(true);
      expect(run.resiliencyScoreBaseline).toBe(80);
      expect(run.resiliencyScore?.calculated).toBe(85);
    });

    it('overwrites resiliency fields when incoming has values', () => {
      renderWithProvider();

      act(() => {
        capturedDispatch({
          type: 'LOAD_GRAPH_RUNS_SUCCESS',
          payload: {
            runs: [makeGraphRun({
              resiliencyScore: { calculated: 70, baseline: 80, status: 'fail', message: 'old' },
            })],
          },
        });
      });

      act(() => {
        capturedDispatch({
          type: 'UPDATE_GRAPH_RUN',
          payload: {
            run: makeGraphRun({
              resiliencyScore: { calculated: 90, baseline: 80, status: 'pass', message: 'new' },
            }),
          },
        });
      });

      expect(capturedState.graphRuns[0].resiliencyScore?.calculated).toBe(90);
      expect(capturedState.graphRuns[0].resiliencyScore?.status).toBe('pass');
    });
  });

  describe('NAVIGATE_TO_TERMINAL', () => {
    it('transitions to terminal phase', () => {
      renderWithProvider();

      act(() => {
        capturedDispatch({ type: 'NAVIGATE_TO_TERMINAL' });
      });

      expect(capturedState.phase).toBe('terminal');
    });
  });

  describe('NAVIGATE_TO_RESILIENCY_HISTORY', () => {
    it('transitions to resiliency history and GO_BACK returns to jobs', () => {
      renderWithProvider();

      act(() => capturedDispatch({ type: 'NAVIGATE_TO_RESILIENCY_HISTORY' }));
      expect(capturedState.phase).toBe('resiliency_history');

      act(() => capturedDispatch({ type: 'GO_BACK' }));
      expect(capturedState.phase).toBe('jobs_list');
    });
  });

  describe('GO_BACK from terminal', () => {
    it('navigates from terminal back to jobs_list', () => {
      renderWithProvider();

      act(() => {
        capturedDispatch({ type: 'NAVIGATE_TO_TERMINAL' });
      });

      act(() => {
        capturedDispatch({ type: 'GO_BACK' });
      });

      expect(capturedState.phase).toBe('jobs_list');
    });
  });

  describe('NAVIGATE_TO_FILES', () => {
    it('transitions to files phase', () => {
      renderWithProvider();

      act(() => {
        capturedDispatch({ type: 'NAVIGATE_TO_FILES' });
      });

      expect(capturedState.phase).toBe('files');
    });
  });

  describe('GO_BACK from files', () => {
    it('navigates from files back to jobs_list', () => {
      renderWithProvider();

      act(() => {
        capturedDispatch({ type: 'NAVIGATE_TO_FILES' });
      });

      act(() => {
        capturedDispatch({ type: 'GO_BACK' });
      });

      expect(capturedState.phase).toBe('jobs_list');
    });
  });

  describe('NAVIGATE_TO_ELASTICSEARCH_DATA', () => {
    it('transitions to elasticsearch_data phase', () => {
      renderWithProvider();

      act(() => {
        capturedDispatch({ type: 'NAVIGATE_TO_ELASTICSEARCH_DATA' });
      });

      expect(capturedState.phase).toBe('elasticsearch_data');
    });
  });

  describe('GO_BACK from elasticsearch_data', () => {
    it('navigates from elasticsearch_data back to jobs_list', () => {
      renderWithProvider();

      act(() => {
        capturedDispatch({ type: 'NAVIGATE_TO_ELASTICSEARCH_DATA' });
      });

      act(() => {
        capturedDispatch({ type: 'GO_BACK' });
      });

      expect(capturedState.phase).toBe('jobs_list');
    });
  });
});
