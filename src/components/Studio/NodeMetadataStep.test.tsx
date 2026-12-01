/**
 * NodeMetadataStep.test.tsx - volume-mount editor tests for the node
 * metadata step, covering the legacy volumes mapping a node may carry.
 */

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NodeMetadataStep } from './NodeMetadataStep';
import { operatorApi } from '../../services/operatorApi';

vi.mock('../WorkspaceSelector', () => ({ WorkspaceSelector: () => <div>Workspace selector</div> }));
vi.mock('../../services/operatorApi');

const baseProps = {
  nodeId: 'pod-delete-1',
  onNodeIdChange: () => {},
  resiliencyWeight: 1,
  onResiliencyWeightChange: () => {},
};

describe('NodeMetadataStep volume mounts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders existing volume mappings with resolved file names', async () => {
    vi.mocked(operatorApi.getAvailableFiles).mockResolvedValue({
      files: [{ fileId: 'legacy-file', fileName: 'legacy-config.yaml', availableToAll: true }],
    });

    render(
      <NodeMetadataStep
        {...baseProps}
        volumes={{ 'legacy-file': '/etc/config/legacy.yaml' }}
        onVolumesChange={vi.fn()}
      />,
    );

    expect(await screen.findByText('legacy-config.yaml')).toBeInTheDocument();
    expect(
      screen.getByLabelText('Mount path for legacy-config.yaml'),
    ).toHaveValue('/etc/config/legacy.yaml');
  });

  it('shows the raw fileId when the catalog cannot resolve it', async () => {
    vi.mocked(operatorApi.getAvailableFiles).mockResolvedValue({ files: [] });

    render(
      <NodeMetadataStep
        {...baseProps}
        volumes={{ 'unknown-file': '/mnt/unknown' }}
        onVolumesChange={vi.fn()}
      />,
    );

    expect(await screen.findByText('unknown-file')).toBeInTheDocument();
  });

  it('reports an edited mount path through onVolumesChange', async () => {
    vi.mocked(operatorApi.getAvailableFiles).mockResolvedValue({ files: [] });
    const onVolumesChange = vi.fn();
    render(
      <NodeMetadataStep
        {...baseProps}
        volumes={{ 'legacy-file': '/etc/config/legacy.yaml' }}
        onVolumesChange={onVolumesChange}
      />,
    );

    const input = await screen.findByLabelText('Mount path for legacy-file');
    await userEvent.setup().type(input, 'x');

    expect(onVolumesChange).toHaveBeenLastCalledWith({
      'legacy-file': '/etc/config/legacy.yamlx',
    });
  });

  it('removes an entry through onVolumesChange', async () => {
    vi.mocked(operatorApi.getAvailableFiles).mockResolvedValue({ files: [] });
    const onVolumesChange = vi.fn();
    render(
      <NodeMetadataStep
        {...baseProps}
        volumes={{
          'legacy-file': '/etc/config/legacy.yaml',
          'other-file': '/etc/config/other.yaml',
        }}
        onVolumesChange={onVolumesChange}
      />,
    );

    await userEvent.setup().click(await screen.findByLabelText('Remove legacy-file'));

    expect(onVolumesChange).toHaveBeenCalledWith({
      'other-file': '/etc/config/other.yaml',
    });
  });

  it('renders no volume section when the node has no mappings', () => {
    vi.mocked(operatorApi.getAvailableFiles).mockResolvedValue({ files: [] });

    render(<NodeMetadataStep {...baseProps} volumes={{}} onVolumesChange={vi.fn()} />);

    expect(screen.queryByText('Volume Mounts')).not.toBeInTheDocument();
    expect(operatorApi.getAvailableFiles).not.toHaveBeenCalled();
  });
});
