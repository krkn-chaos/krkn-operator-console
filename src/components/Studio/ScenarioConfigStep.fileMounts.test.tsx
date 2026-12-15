/**
 * Managed-file regression tests for the Studio scenario configuration step,
 * driven through the real component stack (ScenarioConfigStep + form
 * builders) and verified against the exported graph (buildGraph).
 *
 * Regression 1 (cleared selection): selecting "Use default" on a managed-file
 * field must remove the selection from the form values and the node's file
 * mounts, so the exported node carries no mount for it and its env var falls
 * back to the schema default. The parent used to spread-merge the builder's
 * next value set over the previous form values, resurrecting the deleted key
 * and keeping the stale mount in every export.
 *
 * Regression 2 (duplicate file, distinct mount paths): two fields selecting
 * one file at different mount paths used to silently drop one mount, because
 * the exported volumes map is keyed by fileId. The second field's dropdown
 * must reject the conflicting file with an explanation instead.
 */

import { useState } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import userEvent from '@testing-library/user-event';
import { ScenarioConfigStep } from './ScenarioConfigStep';
import { buildGraph } from './StudioContext';
import { operatorApi } from '../../services/operatorApi';
import { elasticsearchApi } from '../../services/elasticsearchApi';
import { cloudCredentialsApi } from '../../services/cloudCredentialsApi';
import type {
  ScenarioDetail,
  ScenarioFormValues,
  StudioNode,
  StudioNodeFileMounts,
  StudioWorkflow,
  TouchedFields,
} from '../../types/api';

vi.mock('../../services/operatorApi');
vi.mock('../../services/elasticsearchApi');
vi.mock('../../services/cloudCredentialsApi');

const ALERTS_DEFAULT = 'config/alerts.yaml';
const METRICS_DEFAULT = 'config/metrics.yaml';
const ALERTS_MOUNT = '/home/krkn/alerts.yaml';
const METRICS_MOUNT = '/home/krkn/metrics.yaml';

const makeDetail = (): ScenarioDetail => ({
  name: 'pod-scenarios',
  title: 'Pod Scenarios',
  description: 'desc',
  digest: 'sha256:abc',
  fields: [
    {
      name: 'alerts-path',
      variable: 'ALERTS_PATH',
      short_description: 'Alerts path',
      title: 'Alerts path',
      description: 'Alerts profile',
      type: 'file',
      required: true,
      default: ALERTS_DEFAULT,
      mount_path: ALERTS_MOUNT,
    },
    {
      name: 'metrics-path',
      variable: 'METRICS_PATH',
      short_description: 'Metrics path',
      title: 'Metrics path',
      description: 'Metrics profile',
      type: 'file',
      required: true,
      default: METRICS_DEFAULT,
      mount_path: METRICS_MOUNT,
    },
  ],
});

/**
 * Controlled harness mirroring StudioNodeEditorModal: form values and file
 * mounts live in parent state, and the defaults reported on load are merged
 * into the saved node exactly like the wizard's handleSave does. Callbacks
 * and empty objects are hoisted to module scope: ScenarioConfigStep's
 * effects depend on their identities, so inline literals would loop.
 */
const EMPTY_VALUES: ScenarioFormValues = {};
const EMPTY_TOUCHED = {} as TouchedFields;
const noop = () => {};

function Harness() {
  const [formValues, setFormValues] = useState<ScenarioFormValues>({});
  const [fileMounts, setFileMounts] = useState<StudioNodeFileMounts>({});
  const [defaults, setDefaults] = useState<ScenarioFormValues>({});

  const node: StudioNode = {
    nodeId: 'node-under-test',
    status: 'configured',
    position: { x: 0, y: 0 },
    config: {
      registryType: 'public',
      registryConfig: {},
      scenarioName: 'pod-scenarios',
      scenarioImage: 'quay.io/krkn-chaos/krkn-hub:pod-scenarios',
      // handleSave merges the schema defaults under the user's values so
      // untouched (or cleared) fields fall back to their default path.
      scenarioFormValues: { ...defaults, ...formValues },
      fileMounts: Object.keys(fileMounts).length > 0 ? fileMounts : undefined,
    },
  };
  const graph = buildGraph({ nodes: [node], edges: [], nextNodeNumber: 2 } as StudioWorkflow);

  return (
    <>
      <ScenarioConfigStep
        scenarioName="pod-scenarios"
        registryName=""
        formValues={formValues}
        globalFormValues={EMPTY_VALUES}
        globalTouchedFields={EMPTY_TOUCHED}
        onFormChange={setFormValues}
        onGlobalFormChange={noop}
        onDefaultValuesLoad={setDefaults}
        onFileMountsChange={setFileMounts}
        onLoadStatusChange={noop}
        sessionId={1}
      />
      <div data-testid="exported-graph">{JSON.stringify(graph['node-under-test'])}</div>
    </>
  );
}

const readExportedGraph = (): { env?: Record<string, string>; volumes?: Record<string, string> } =>
  JSON.parse(screen.getByTestId('exported-graph').textContent ?? '{}');

describe('ScenarioConfigStep managed-file regressions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(operatorApi.getScenarioDetail).mockResolvedValue(makeDetail());
    vi.mocked(operatorApi.getAvailableFiles).mockResolvedValue({
      files: [{ fileId: 'shared-file', fileName: 'shared.yaml', description: 'Shared profile', availableToAll: true }],
    });
    vi.mocked(operatorApi.getScenarioGlobals).mockResolvedValue({
      name: 'pod-scenarios', title: 'Globals', description: '', fields: [],
    });
    vi.mocked(elasticsearchApi.listConfigs).mockResolvedValue([]);
    vi.mocked(cloudCredentialsApi.listAvailable).mockResolvedValue([]);
  });

  it('drops the file mount and uses the schema default after "Use default" is chosen', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await screen.findByText('Pod Scenarios');

    // Select a managed file for ALERTS_PATH.
    await user.click(await screen.findByText(`Use default (${ALERTS_DEFAULT})`));
    await user.click(await screen.findByText('shared.yaml'));

    await waitFor(() => {
      const exported = readExportedGraph();
      expect(exported.volumes).toEqual({ 'shared-file': ALERTS_MOUNT });
      expect(exported.env?.ALERTS_PATH).toBe(ALERTS_MOUNT);
    });

    // Switch back to "Use default": the mount must disappear and the env
    // var must fall back to the schema default path.
    await user.click(await screen.findByText('shared.yaml'));
    await user.click(await screen.findByText(`Use default (${ALERTS_DEFAULT})`));

    await waitFor(() => {
      const exported = readExportedGraph();
      expect(exported.volumes).toBeUndefined();
      expect(exported.env?.ALERTS_PATH).toBe(ALERTS_DEFAULT);
    });
  });

  it('rejects selecting one file for two fields at different mount paths', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await screen.findByText('Pod Scenarios');

    // First field takes the shared file.
    await user.click(await screen.findByText(`Use default (${ALERTS_DEFAULT})`));
    await user.click(await screen.findByText('shared.yaml'));
    await waitFor(() => {
      expect(readExportedGraph().volumes).toEqual({ 'shared-file': ALERTS_MOUNT });
    });

    // The second field must refuse the same file at a different path. The
    // first field's toggle also shows "shared.yaml", so scope to the option.
    await user.click(await screen.findByText(`Use default (${METRICS_DEFAULT})`));
    const sharedLabels = await screen.findAllByText('shared.yaml');
    const menuOption = sharedLabels.find((el) => el.closest('[role="option"]'));
    expect(menuOption).toBeDefined();
    expect(menuOption?.closest('[role="option"]')).toBeDisabled();
    expect(screen.getByText(/one file can be mounted at only one path per node/)).toBeInTheDocument();

    // Leave METRICS_PATH on its default: the export keeps exactly one mount.
    const exported = readExportedGraph();
    expect(exported.volumes).toEqual({ 'shared-file': ALERTS_MOUNT });
    expect(exported.env?.ALERTS_PATH).toBe(ALERTS_MOUNT);
    expect(exported.env?.METRICS_PATH).toBe(METRICS_DEFAULT);
  });
});
